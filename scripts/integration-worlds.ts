import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {neon} from '@neondatabase/serverless';
import {exportJWK,generateKeyPair,SignJWT} from 'jose';
import worker,{type Env} from '../src/worker';
import {stageReviewedGuestReceipt} from '../src/worlds-receipts';
import {migrate} from './migrate';

const connection=new URL(process.env.TEST_DATABASE_URL!);
connection.hostname=connection.hostname.replace(/-pooler\./,'.');
assert.equal(connection.hostname,'ep-raspy-meadow-b94kfjkq.c-7.eu-central-1.aws.neon.tech','Use only the isolated qa-initial branch');
assert.equal(connection.pathname,'/neondb','Use only the Music-Worlds QA database');
await migrate(connection.href);
const db=neon(connection.href);
const origin='https://music.example.invalid',issuer='https://music-issuer.example.invalid',client='music-test';
const subject=randomUUID(),profileName='S '+subject,guestName='G '+subject;
const linkSubject=randomUUID(),otherGuestName='X '+linkSubject;
const key=await generateKeyPair('EdDSA',{extractable:true});
const jwk={...await exportJWK(key.publicKey),kid:'fixture',alg:'EdDSA',use:'sig'};
const env:Env={DATABASE_URL:connection.href,SESSION_PEPPER:randomUUID(),ADMIN_TOKEN:'',SITE_ORIGIN:origin,
 HUB_ORIGIN:'https://worlds-hub.example.invalid',HUB_AUTH_ENABLED:'true',LEGACY_GUEST_AUTH_ENABLED:'true',HUB_OIDC_CLIENT_ID:client,
 HUB_OIDC_ISSUER:issuer,HUB_OIDC_RESOURCE:origin+'/api',ASSETS:{fetch:async()=>new Response('profile fixture')}};
const digest=(text:string)=>createHash('sha256').update(text).digest('hex');
const ip='192.0.2.93',ipKey=digest(ip+env.SESSION_PEPPER);
const rateKeys=['ip:'+ipKey,'session:'+ipKey,...['login','callback','logout'].map(path=>'worlds:/auth/'+path+':'+ipKey)];
const originalFetch=globalThis.fetch;
let authorization:URL|undefined;
const transactions:string[]=[];
let tokenSubject=subject,authTime:number|undefined,linkSessionKey:string|undefined;
globalThis.fetch=async(input,init)=>{
 const url=new URL(input instanceof Request?input.url:String(input));
 if(url.origin!==issuer){
  assert.equal(url.hostname,connection.hostname.replace(/^[^.]+\./,'api.'));
  return originalFetch(input,init);
 }
 if(url.pathname==='/.well-known/openid-configuration')return Response.json({
  issuer,authorization_endpoint:issuer+'/authorize',token_endpoint:issuer+'/token',jwks_uri:issuer+'/jwks',
  response_types_supported:['code'],subject_types_supported:['public'],code_challenge_methods_supported:['S256'],
  id_token_signing_alg_values_supported:['EdDSA'],
 });
 if(url.pathname==='/jwks')return Response.json({keys:[jwk]});
 assert.equal(url.pathname,'/token');
 const form=new URLSearchParams(String(init?.body));
 assert.equal(form.get('client_id'),client);
 assert.equal(form.get('redirect_uri'),origin+'/auth/callback');
 assert.equal(form.get('resource'),env.HUB_OIDC_RESOURCE);
 assert.equal(createHash('sha256').update(form.get('code_verifier')??'').digest('base64url'),authorization?.searchParams.get('code_challenge'));
 const token=await new SignJWT({nonce:authorization?.searchParams.get('nonce'),email:'fixture@example.invalid',email_verified:true,auth_time:authTime})
  .setProtectedHeader({alg:'EdDSA',kid:'fixture'}).setIssuer(issuer).setAudience(client).setSubject(tokenSubject).setIssuedAt().setExpirationTime('5m').sign(key.privateKey);
 return Response.json({access_token:'fixture-only',token_type:'Bearer',id_token:token});
};
const call=(path:string,options:{method?:string;cookie?:string;body?:BodyInit;json?:unknown}={},config=env)=>{
 const headers=new Headers({Origin:origin,'CF-Connecting-IP':ip,Accept:'application/json'});
 if(options.cookie)headers.set('Cookie',options.cookie);
 if(options.json)headers.set('Content-Type','application/json');
 return worker.fetch(new Request(origin+path,{method:options.method,headers,body:options.json?JSON.stringify(options.json):options.body}),config);
};
const cookie=(response:Response,name:string)=>{
 const line=response.headers.getSetCookie().find(header=>header.startsWith(name+'='));
 assert.ok(line);
 assert.match(line,/HttpOnly; Secure; SameSite=Lax/);
 assert.doesNotMatch(line,/Domain=/);
 return line.split(';')[0];
};
try{
 const legacyEnv={...env,HUB_AUTH_ENABLED:'false'};
 const guestInput={name:guestName,theme:'dark',language:'de'};
 assert.equal((await call('/auth/login',{method:'POST'},legacyEnv)).status,404);
 for(const credentials of [undefined,'__Host-mw='+'0'.repeat(64)]){
  const blocked=await call('/api/session',{method:'POST',cookie:credentials,json:guestInput});
  assert.equal(blocked.status,403);
  assert.equal(blocked.headers.get('set-cookie'),null);
 }
 assert.equal((await db`SELECT count(*)::int AS n FROM profiles WHERE name=${guestName}`)[0]?.n,0);
 const guest=await call('/api/session',{method:'POST',json:guestInput},legacyEnv);
 assert.equal(guest.status,201);
 const guestCookie=cookie(guest,'__Host-mw');
 const guestId=(await guest.json() as {id:string}).id;
 const cutover:Env={...env,LEGACY_GUEST_AUTH_ENABLED:'false'};
 for(const settings of [cutover,{...cutover,HUB_AUTH_ENABLED:'false'}]){
  assert.equal((await call('/api/me',{cookie:guestCookie},settings)).status,401);
  const result=await call('/api/session',{method:'POST',cookie:guestCookie,json:guestInput},settings);
  assert.equal(result.status,403);
  assert.equal(result.headers.get('set-cookie'),null);
  const status=await (await call('/api/worlds/status',{cookie:guestCookie},settings)).json() as {legacyGuest:boolean};
  assert.equal(status.legacyGuest,false);
 }
 const reused=await call('/api/session',{method:'POST',cookie:guestCookie,json:guestInput});
 assert.equal(reused.status,200);
 assert.equal((await reused.json() as {id:string}).id,guestId);
 const linkEnv={...env,HUB_GUEST_LINK_ENABLED:'true',HUB_REAUTH_VERIFIED:'true',
  HUB_GUEST_LINK_TARGET:JSON.stringify({subject:linkSubject,profileId:guestId})};
 const begin=await call('/auth/login?next=%2Fen%23profil&ui_locales=en',{method:'POST',cookie:guestCookie});
 assert.equal(begin.status,200);
 const binding=cookie(begin,'__Host-worlds-transaction');
 transactions.push(digest(binding.split('=')[1]));
 authorization=new URL((await begin.json() as {url:string}).url);
 assert.equal(authorization.searchParams.get('code_challenge_method'),'S256');
 const finish=await call('/auth/callback?'+new URLSearchParams({code:'fixture',state:authorization.searchParams.get('state')!}),{cookie:binding});
 assert.equal(finish.status,303);
 assert.equal(finish.headers.get('location'),'/en#profil');
 const centralCookie=cookie(finish,'__Host-worlds-session'),both=centralCookie+'; '+guestCookie;
 assert.equal((await call('/api/me',{cookie:both})).status,403);
 const status=await (await call('/api/worlds/status',{cookie:both})).json() as {authenticated:boolean;linked:boolean;existingGuest:boolean;csrf:string};
 assert.equal(status.authenticated,true);assert.equal(status.linked,false);
 assert.equal(status.existingGuest,true);
 const wrongSubject=await (await call('/api/worlds/status',{cookie:both},linkEnv)).json() as {guestLink:boolean};
 assert.equal(wrongSubject.guestLink,false);
 assert.equal((await call('/api/worlds/link/prepare',{method:'POST',cookie:both,json:{csrf:status.csrf}},linkEnv)).status,404);
 assert.equal((await call('/auth/login?reauth=1',{method:'POST',cookie:both},linkEnv)).status,404);
 const create=(csrf:string,credentials=centralCookie,config=env)=>call('/api/worlds/profile',{method:'POST',cookie:credentials,json:{csrf,name:profileName,theme:'light',language:'en'}},config);
 assert.equal((await create('incorrect')).status,403);
 assert.equal((await create(status.csrf,both)).status,409);
 assert.deepEqual((await Promise.all([create(status.csrf),create(status.csrf)])).map(r=>r.status).sort(),[201,409]);
 assert.equal((await db`SELECT count(*)::int AS n FROM profiles WHERE name=${profileName}`)[0]?.n,1);
 const me=await (await call('/api/me',{cookie:both})).json() as {id:string;language:string;source:string};
 assert.notEqual(me.id,guestId);assert.equal(me.language,'en');assert.equal(me.source,'worlds');
 assert.deepEqual(await (await call('/api/me',{cookie:both},cutover)).json(),me);
 const preference=await call('/api/me/language',{method:'PATCH',cookie:centralCookie,json:{language:'de'}},cutover);
 assert.equal(preference.status,200);
 assert.equal(preference.headers.has('set-cookie'),false);
 assert.deepEqual(await (await call('/api/me',{cookie:centralCookie},cutover)).json(),{...me,language:'de'});
 console.log('PASS: Worlds language preference persists without a new session or profile changes.');
 rateKeys.push('rooms:'+me.id);
 const opened=await call('/api/rooms',{method:'POST',cookie:centralCookie,json:{mode:'song-battle'}});
 assert.equal(opened.status,201);
 let battle=await opened.json() as import('../src/battle-ui').BattleRoom;
 const battleCode=battle.code;
 const play=async(action:string,extra:Record<string,unknown>={})=>{
  const response=await call('/api/rooms/'+battleCode+'/action',{method:'POST',cookie:centralCookie,
   json:{version:battle.version,match:battle.match,round:battle.roundIndex,action,...extra}});
  assert.equal(response.status,200);
  battle=await response.json() as typeof battle;
 };
 try{
  assert.equal(battle.host,me.id);
  assert.equal((await call('/api/rooms/'+battleCode,{cookie:guestCookie})).status,403);
  await play('start');
  await play('submit',{video:'https://youtu.be/11111111111',official:true});
  await play('submit',{video:'https://youtu.be/22222222222',official:true});
  await play('answer',{answer:'1'});
  assert.equal(battle.phase,'finished');
  assert.deepEqual(battle.battle.choices,[]);
  assert.deepEqual(await db`SELECT score,mode FROM results WHERE match_id=${battle.match} AND profile_id=${me.id}`,
   [{score:1,mode:'song-battle'}]);
  console.log('PASS: a Worlds-authenticated profile can complete Song Battle and retain its points.');
 }finally{
  await db`DELETE FROM rooms WHERE code=${battleCode}`;
 }
 const receiptQuery=(text:string,params:unknown[])=>db.query(text,params);
 assert.equal(await stageReviewedGuestReceipt(receiptQuery,issuer,{subject,profileId:me.id}),false);
 assert.equal((await db`SELECT count(*)::int AS n FROM worlds_migration_audit WHERE issuer=${issuer} AND subject=${subject}`)[0]?.n,0);
 const logout=await call('/auth/logout?locale=en',{method:'POST',cookie:both,body:new URLSearchParams({csrf:status.csrf})});
 assert.equal(logout.status,303);
 assert.equal((await call('/api/me',{cookie:both})).status,401);
 assert.equal((await (await call('/api/me',{cookie:guestCookie})).json() as {id:string}).id,guestId);
 const otherGuest=await call('/api/session',{method:'POST',json:{name:otherGuestName,theme:'dark',language:'de'}},legacyEnv);
 assert.equal(otherGuest.status,201);
 const otherGuestCookie=cookie(otherGuest,'__Host-mw');
 const otherGuestId=(await otherGuest.json() as {id:string}).id;
 await db`INSERT INTO results(match_id,profile_id,score,rounds,won) VALUES (${randomUUID()},${guestId},7,9,true)`;
 tokenSubject=linkSubject;
 authTime=Math.floor(Date.now()/1000);
 const signInForLink=async(reauth:boolean,credentials:string)=>{
  const started=await call('/auth/login?next=%2Fen%23profil'+(reauth?'&reauth=1':''),{method:'POST',cookie:credentials},linkEnv);
  assert.equal(started.status,200);
  const binding=cookie(started,'__Host-worlds-transaction');
  transactions.push(digest(binding.split('=')[1]));
  authorization=new URL((await started.json() as {url:string}).url);
  assert.equal(authorization.searchParams.get('max_age'),reauth?'300':null);
  assert.equal(authorization.searchParams.has('prompt'),false);
  const returned=await call('/auth/callback?'+new URLSearchParams({code:'link-fixture',state:authorization.searchParams.get('state')!}),{cookie:binding},linkEnv);
  assert.equal(returned.status,303);
  return cookie(returned,'__Host-worlds-session');
 };
 const firstCookie=await signInForLink(false,guestCookie);
 const linkCookie=await signInForLink(true,firstCookie+'; '+guestCookie);
 linkSessionKey=digest(linkCookie.split('=')[1]);
 const credentials=linkCookie+'; '+guestCookie;
 const linkStatus=await (await call('/api/worlds/status',{cookie:credentials},linkEnv)).json() as {csrf:string;guestLink:boolean};
 assert.equal(linkStatus.guestLink,true);
 const anotherGuest=linkCookie+'; '+otherGuestCookie;
 const ineligible=await (await call('/api/worlds/status',{cookie:anotherGuest},linkEnv)).json() as {guestLink:boolean;guestMigrationPending:boolean};
 assert.equal(ineligible.guestLink,false);
 assert.equal(ineligible.guestMigrationPending,true);
 const noGuest=await (await call('/api/worlds/status',{cookie:linkCookie},linkEnv)).json() as {existingGuest:boolean;guestLink:boolean;guestMigrationPending:boolean};
 assert.deepEqual([noGuest.existingGuest,noGuest.guestLink,noGuest.guestMigrationPending],[false,false,true]);
 assert.equal((await call('/auth/login?reauth=1',{method:'POST',cookie:anotherGuest},linkEnv)).status,404);
 assert.equal((await create(linkStatus.csrf,linkCookie,linkEnv)).status,409);
 const link=(step:string,data:Record<string,unknown>,selected=credentials,config=linkEnv)=>call('/api/worlds/link/'+step,{method:'POST',cookie:selected,json:data},config);
 assert.equal((await link('prepare',{csrf:linkStatus.csrf},credentials,{...linkEnv,HUB_REAUTH_VERIFIED:'false'})).status,404);
 assert.equal((await link('prepare',{csrf:linkStatus.csrf},credentials,{...linkEnv,HUB_GUEST_LINK_TARGET:'invalid'})).status,404);
 assert.equal((await link('prepare',{csrf:'invalid'})).status,403);
 assert.equal((await link('prepare',{csrf:linkStatus.csrf,profileId:otherGuestId})).status,400);
 assert.equal((await link('prepare',{csrf:linkStatus.csrf},anotherGuest)).status,409);
 await db`UPDATE worlds_auth_sessions SET payload=jsonb_set(payload,'{authenticatedAt}',to_jsonb(${Date.now()-301_000}::bigint)) WHERE id=${linkSessionKey}`;
 assert.equal((await link('prepare',{csrf:linkStatus.csrf})).status,403);
 await db`UPDATE worlds_auth_sessions SET payload=jsonb_set(payload,'{authenticatedAt}',to_jsonb(${authTime*1000}::bigint)) WHERE id=${linkSessionKey}`;
 const prepare=()=>link('prepare',{csrf:linkStatus.csrf});
 const stale=await prepare();assert.equal(stale.status,200);
 const staleProof=(await stale.json() as {proof:string}).proof;
 await db`UPDATE worlds_guest_link_proofs SET expires_at=now()-interval '1 second' WHERE proof_hash=${digest(staleProof)}`;
 const confirm=(proof:string,selected=credentials)=>link('confirm',{csrf:linkStatus.csrf,proof},selected);
 assert.equal((await confirm(staleProof)).status,409);
 const review=await prepare();assert.equal(review.status,200);
 const staged=await review.json() as {proof:string;guestName:string;worldsEmail:string};
 assert.equal(staged.guestName,guestName);assert.equal(staged.worldsEmail,'fixture@example.invalid');
 assert.equal((await confirm(staged.proof,linkCookie+'; '+otherGuestCookie)).status,409);
 assert.deepEqual((await Promise.all([confirm(staged.proof),confirm(staged.proof)])).map(r=>r.status).sort(),[200,409]);
 const linked=await (await call('/api/me',{cookie:linkCookie},linkEnv)).json() as {id:string;language:string;stats:{points:number}};
 assert.equal(linked.id,guestId);assert.equal(linked.language,'de');assert.equal(linked.stats.points,7);
 assert.equal(await stageReviewedGuestReceipt(receiptQuery,issuer,{subject:linkSubject,profileId:guestId}),false);
 assert.deepEqual(await db`SELECT local_profile_id,event FROM worlds_migration_audit WHERE issuer=${issuer} AND subject=${linkSubject} ORDER BY id`,
  [{local_profile_id:guestId,event:'linked'}]);
 assert.equal((await call('/api/me',{cookie:guestCookie},{...linkEnv,HUB_AUTH_ENABLED:'false'})).status,200);
 const ended=await call('/auth/logout',{method:'POST',cookie:credentials,body:new URLSearchParams({csrf:linkStatus.csrf})},linkEnv);
 assert.equal(ended.status,303);
 assert.ok(ended.headers.getSetCookie().some(value=>value.startsWith('__Host-mw=;')));
 assert.equal((await call('/api/me',{cookie:guestCookie},linkEnv)).status,401);
 assert.equal((await call('/api/me',{cookie:otherGuestCookie},linkEnv)).status,200);
 await db`DELETE FROM worlds_identity_links WHERE issuer=${issuer} AND subject=${linkSubject} AND local_profile_id=${guestId}`;
 assert.deepEqual(await db`SELECT event FROM worlds_migration_audit WHERE issuer=${issuer} AND subject=${linkSubject} ORDER BY id`,
  [{event:'linked'},{event:'unlinked'}]);
 assert.equal((await db`SELECT score FROM results WHERE profile_id=${guestId}`)[0]?.score,7);
 // Simulate a pre-008 link for the explicitly approved pair.
 await db`INSERT INTO worlds_identity_links(issuer,subject,local_profile_id) VALUES (${issuer},${linkSubject},${guestId})`;
 assert.equal(await stageReviewedGuestReceipt(receiptQuery,issuer,{subject:linkSubject,profileId:otherGuestId}),false);
 assert.equal(await stageReviewedGuestReceipt(receiptQuery,issuer,{subject:linkSubject,profileId:guestId}),true);
 assert.equal(await stageReviewedGuestReceipt(receiptQuery,issuer,{subject:linkSubject,profileId:guestId}),false);
 assert.deepEqual(await db`SELECT event FROM worlds_migration_audit WHERE issuer=${issuer} AND subject=${linkSubject} ORDER BY id`,
  [{event:'linked'},{event:'unlinked'},{event:'linked'}]);
 console.log('PASS: scoped Music guest linking preserves UUID, results and language. Unapproved account pairs, stale proofs and duplicate confirmations are rejected.');
 console.log('PASS: only confirmed guest links produce receipts, history backfills once and unlink preserves underlying results.');
}finally{
 globalThis.fetch=originalFetch;
 await db.transaction([
  db`DELETE FROM worlds_auth_transactions WHERE id=ANY(${transactions}::text[])`,
  db`DELETE FROM worlds_auth_sessions WHERE issuer=${issuer} AND subject IN (${subject},${linkSubject})`,
  db`DELETE FROM profiles WHERE name IN (${profileName},${guestName},${otherGuestName})`,
  db`DELETE FROM worlds_migration_audit WHERE issuer=${issuer} AND subject IN (${subject},${linkSubject})`,
  db`DELETE FROM rate_limits WHERE key=ANY(${[...rateKeys,'worlds:link:'+linkSessionKey]}::text[])`,
 ]);
}
