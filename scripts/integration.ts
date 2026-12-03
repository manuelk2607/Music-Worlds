import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {neon} from '@neondatabase/serverless';
import {SESSION_COOKIE,token} from '@worlds-hub/auth';
import {hash} from '@worlds-hub/auth/store';
import {sessionEventContentType,sessionRevocationPath,signSessionRevocation} from '@worlds-hub/auth/session-revocation';
import worker,{type Env} from '../src/worker';
import {t} from '../src/i18n';
import {hubConfig} from '../src/worlds-auth';
import {timelineReleases} from '../src/core/timeline-releases';
import {jeopardyQuestion,jeopardyQuestionIds} from '../src/core/jeopardy-questions';
import {groupBoards,links} from '../src/core/connection-puzzles';
import {connectionLinks} from '../src/i18n/connection-puzzles.en';
import {seedContributions} from '../src/seed-data';
import {migrate} from './migrate';
import {seed} from './seed';
// Uses only an explicitly isolated target; never production. The local connections file is gitignored.
const connection=process.env.TEST_DATABASE_URL||JSON.parse(await readFile('private/connections.json','utf8')).qa;
assert.ok(connection,'TEST_DATABASE_URL is required');
if(process.env.TEST_DATABASE_URL&&!process.env.CONFIRM_ISOLATED_TEST_DATABASE)throw new Error('Set CONFIRM_ISOLATED_TEST_DATABASE=1 for an explicitly isolated test database.');
const direct=new URL(connection);direct.hostname=direct.hostname.replace('-pooler','');await migrate(direct.href);await migrate(direct.href);await seed(connection);
const sql=neon(connection),origin='https://music-worlds.test';
const env:Env={DATABASE_URL:connection,SESSION_PEPPER:'test-only-'+crypto.randomUUID(),ADMIN_TOKEN:'test-only-admin-token-with-at-least-32-characters',SITE_ORIGIN:origin,HUB_ORIGIN:'https://hub.test',HUB_AUTH_ENABLED:'false',LEGACY_GUEST_AUTH_ENABLED:'true',ASSETS:{fetch:async()=>new Response(await readFile('public/index.html','utf8'),{headers:{'Content-Type':'text/html'}})}};
let checks=0;
type Client={cookie:string;id:string;ip:string;language:'de'|'en'};
async function request(c:Client|null,path:string,method='GET',data?:unknown,admin=false,foreign=false){
  const headers:Record<string,string>={Origin:foreign?'https://attacker.test':origin,'X-MW-Language':c?.language||'de','CF-Connecting-IP':c?.ip||'2001:db8::1',...(c?{Cookie:c.cookie}:{}),...(data?{'Content-Type':'application/json'}:{}),...(admin?{Authorization:'Bearer '+env.ADMIN_TOKEN}:{})};
  const r=await worker.fetch(new Request(origin+'/api'+path,{method,headers,body:data?JSON.stringify(data):undefined}),env);
  const value=await r.json() as any;return {status:r.status,body:value,cookie:r.headers.get('Set-Cookie')?.split(';')[0]||''};
}
const eq=(actual:unknown,expected:unknown)=>{assert.deepEqual(actual,expected);checks++;};
async function newClient(name:string,language:'de'|'en'='de'){
  const subnet=Array.from(crypto.getRandomValues(new Uint16Array(6)),part=>part.toString(16));
  const client={cookie:'',id:'',language,ip:['2001','db8',...subnet].join(':')};
  const r=await request(client,'/session','POST',{name,theme:'dark',language});
  eq(r.status,201);return {...client,cookie:r.cookie,id:r.body.id};
}
let a:Client,b:Client,c:Client,genreHost:Client,genreGuest:Client;
const quizPlayers:Client[]=[];
const connectionPlayers:Client[]=[];
async function checkCentralSignOut(linked:Client,unrelated:Client){
  const pair=await crypto.subtle.generateKey('Ed25519',true,['sign','verify']);
  const {kty,crv,x}=await crypto.subtle.exportKey('jwk',pair.publicKey);
  const kid='integration-test',issuer='https://identity.test',subject=token(),cutoff=Math.floor(Date.now()/1000)*1000;
  const settings:Env={...env,HUB_AUTH_ENABLED:'true',HUB_OIDC_ISSUER:issuer,HUB_OIDC_CLIENT_ID:'music-fixture',
    WORLDS_HUB_SESSION_EVENT_JWK:JSON.stringify({kid,kty,crv,x})};
  const {store}=hubConfig(settings)!;
  const audience=origin+sessionRevocationPath;
  const event={eventId:token(),identityIssuer:issuer,subject,revokedThrough:cutoff};
  const deliver=(body:string)=>worker.fetch(new Request(audience,{method:'POST',headers:{'Content-Type':sessionEventContentType},body}),settings);
  const me=(cookie:string)=>worker.fetch(new Request(origin+'/api/me',{headers:{cookie}}),settings);
  const oldToken=token(),freshToken=token(),oldKey=await hash(oldToken),freshKey=await hash(freshToken);
  const session={issuer,sub:subject,csrf:token(),expires:Date.now()+60_000};
  try{
    await sql`INSERT INTO worlds_identity_links(issuer,subject,local_profile_id) VALUES(${issuer},${subject},${linked.id})`;
    await store.putSession(oldKey,{...session,authenticatedAt:cutoff-1000});
    eq((await me(SESSION_COOKIE+'='+oldToken)).status,200);
    eq((await deliver(await signSessionRevocation(event,'https://wrong.test',audience,{kid,privateKey:pair.privateKey}))).status,400);
    eq((await me(linked.cookie)).status,200);
    const signed=await signSessionRevocation(event,'https://worlds-hub.maki26.workers.dev',audience,{kid,privateKey:pair.privateKey});
    eq((await deliver(signed)).status,202);
    eq((await deliver(signed)).status,202);
    eq((await me(SESSION_COOKIE+'='+oldToken)).status,401);
    eq((await me(linked.cookie)).status,401);
    eq((await me(unrelated.cookie)).status,200);
    eq((await sql`SELECT COUNT(*)::int n FROM sessions WHERE profile_id=${linked.id}`)[0].n,0);
    await store.putSession(freshKey,{...session,authenticatedAt:cutoff+1000});
    const fresh=await me(SESSION_COOKIE+'='+freshToken);
    eq(fresh.status,200);
    eq((await fresh.json() as {id:string}).id,linked.id);
    eq((await deliver(signed)).status,202);
    eq((await me(SESSION_COOKIE+'='+freshToken)).status,200);
  }finally{
    await store.deleteSession(oldKey);
    await store.deleteSession(freshKey);
    await sql`DELETE FROM worlds_identity_links WHERE issuer=${issuer} AND subject=${subject}`;
    await sql`DELETE FROM worlds_session_revocations WHERE issuer=${issuer} AND subject=${subject}`;
  }
}
try{
  a=await newClient('Integration A','en');b=await newClient('Integration B');c=await newClient('Integration C');
  eq((await request(a,'/me')).body.id,a.id);eq((await request(a,'/me')).body.language,'en');eq((await request(null,'/me')).status,401);
  const localizedError=await request(a,'/rooms/ABCD2345');eq(localizedError.status,404);eq(localizedError.body.error,'Room not found or expired.');
  eq((await request(a,'/me','PATCH',{name:'Integration A',theme:'light',language:'de'})).status,200);a.language='de';eq((await request(a,'/me')).body.language,'de');
  eq((await request(a,'/me/language','PATCH',{language:'en'})).status,200);
  const updatedLanguage=(await request(a,'/me')).body;
  eq(updatedLanguage.id,a.id);eq(updatedLanguage.language,'en');eq(updatedLanguage.theme,'light');eq(updatedLanguage.name,'Integration A');
  eq((await request(a,'/me/language','PATCH',{language:'fr'})).status,400);
  eq((await request(a,'/me/language','PATCH',{language:'de',name:'unexpected'})).status,400);
  eq((await request(null,'/me/language','PATCH',{language:'de'})).status,401);
  eq((await request(a,'/me/language','PATCH',{language:'de'})).status,200);
  const sameSession=await request(a,'/session','POST',{name:'Must not replace an existing profile',theme:'dark',language:'en'});eq(sameSession.status,200);eq(sameSession.body.id,a.id);
  eq((await request(a,'/rooms','POST',{},false,true)).status,403);
  eq((await request(a,'/rooms','POST',{mode:'guess-song'})).status,400);
  let r=await request(a,'/rooms','POST',{mode:'song-battle'});eq(r.status,201);let room=r.body;const code=room.code;
  eq(room.mode,'song-battle');
  eq((await request(b,'/rooms/'+code)).status,403);eq((await request(b,'/rooms/'+code+'/join','POST',{})).status,200);
  room=(await request(a,'/rooms/'+code)).body;
  const action=(client:Client,action:string,extra:any={})=>request(client,'/rooms/'+code+'/action','POST',{version:room.version,match:room.match,round:room.roundIndex,action,...extra});
  eq((await action(b,'settings',{battleSettings:{format:'duel',seconds:60}})).status,403);
  room=(await action(a,'settings',{battleSettings:{format:'duel',seconds:60}})).body;
  room=(await action(a,'start')).body;eq(room.phase,'submitting');
  eq((await request(c,'/rooms/'+code+'/join','POST',{})).status,409);
  eq((await action(c,'submit',{video:'https://youtu.be/33333333333',official:true})).status,403);
  room=(await action(a,'submit',{video:'https://youtu.be/11111111111',official:true})).body;
  eq((await request(b,'/rooms/'+code)).body.battle.choices.length,0);
  room=(await action(b,'submit',{video:'https://www.youtube.com/watch?v=22222222222',official:true})).body;
  eq(room.phase,'voting');const before=room.version,answer='1';
  const parallel=await Promise.all([action(a,'answer',{answer}),action(b,'answer',{answer})]);
  eq(parallel.map(x=>x.status).sort(),[200,409]);
  room=(await request(a,'/rooms/'+code)).body;eq(room.version,before+1);
  const loser=parallel[0].status===409?a:b,winningRequest=loser===a?b:a;
  eq((await request(loser,'/rooms/'+code)).body.battle.myVote,undefined);
  eq((await request(winningRequest,'/rooms/'+code)).body.battle.myVote,1);
  eq((await action(winningRequest,'answer',{answer})).status,409);
  room=(await action(loser,'answer',{answer})).body;eq(room.phase,'finished');
  eq((await action(a,'answer',{answer})).status,409);
  eq((await request(b,'/rooms/'+code)).body.battle.champions,[1]);
  eq((await sql`SELECT state FROM rooms WHERE code=${code}`)[0].state.battle.entries,[]);
  eq((await request(a,'/me')).body.stats.battlePoints,1);
  eq((await request(a,'/me')).body.stats.games,1);await request(a,'/rooms/'+code);eq((await request(a,'/me')).body.stats.games,1);
  room=(await action(a,'rematch')).body;eq(room.phase,'lobby');
  room=(await action(a,'leave')).body;room=(await request(b,'/rooms/'+code)).body;eq(room.host,b.id);
  eq((await request(c,'/rooms/'+code+'/join','POST',{})).status,200);
  await sql`UPDATE room_presence SET last_seen_at=now()-interval '3 minutes' WHERE room_code=${code} AND profile_id=${b.id}`;
  room=(await request(c,'/rooms/'+code)).body;eq(room.host,c.id);eq((await request(b,'/rooms/'+code)).status,200);
  room=(await action(c,'start')).body;
  room=(await action(b,'submit',{video:'https://youtu.be/44444444444',official:true})).body;
  await sql`UPDATE rooms SET state=jsonb_set(state,'{battle,expires}','0'::jsonb) WHERE code=${code}`;
  await worker.scheduled({},env);
  const expired=(await sql`SELECT state,version FROM rooms WHERE code=${code}`)[0];
  eq(expired.state.phase,'aborted');eq(expired.state.battle.entries,[]);eq(expired.state.version,expired.version);
  const ranking=(await request(a,'/rooms','POST',{mode:'blind-ranking'})).body;
  const rankPath='/rooms/'+ranking.code;
  eq(ranking.mode,'blind-ranking');eq(ranking.ranking.settings.count,5);
  let rankRoom=(await request(b,rankPath+'/join','POST',{})).body;
  const rankAct=async(client:Client,command:string,extra:Record<string,unknown>={})=>{
    const response=await request(client,rankPath+'/action','POST',{version:rankRoom.version,match:rankRoom.match,
      round:rankRoom.roundIndex,action:command,...extra});
    eq(response.status,200);rankRoom=response.body;
  };
  await rankAct(a,'settings',{rankSettings:{count:3,seconds:60,source:'catalog'}});
  await rankAct(a,'start');eq(rankRoom.ranking.tracks.length,1);
  await rankAct(a,'answer',{answer:'2'});
  eq((await request(a,rankPath)).body.ranking.own[0],2);
  eq((await request(b,rankPath)).body.ranking.own,{});
  await rankAct(b,'answer',{answer:'1'});
  await rankAct(a,'answer',{answer:'3'});await rankAct(b,'answer',{answer:'2'});
  await rankAct(a,'answer',{answer:'1'});await rankAct(b,'answer',{answer:'3'});
  eq(rankRoom.phase,'finished');
  eq(rankRoom.ranking.comparisons.map((s:any)=>s.spread),[1,1,2]);
  eq((await request(a,'/me')).body.stats.rankingGames,1);
  await rankAct(a,'rematch');
  await rankAct(a,'settings',{rankSettings:{count:3,seconds:60,source:'links'}});
  await rankAct(a,'start');
  await rankAct(b,'submit',{title:'Temporary ranking test',video:'https://youtu.be/55555555555',official:true});
  await sql`UPDATE rooms SET state=jsonb_set(state,'{ranking,expires}','0'::jsonb) WHERE code=${ranking.code}`;
  await worker.scheduled({},env);
  const expiredRanking=(await sql`SELECT state,version FROM rooms WHERE code=${ranking.code}`)[0];
  eq(expiredRanking.state.phase,'aborted');eq(expiredRanking.state.ranking.tracks,[]);eq(expiredRanking.state.version,expiredRanking.version);
  const playlist=(await request(a,'/rooms','POST',{mode:'playlist-challenge'})).body;
  const playlistPath='/rooms/'+playlist.code;
  eq(playlist.mode,'playlist-challenge');
  let plRoom=playlist;
  const plRequest=(client:Client,action:string,extra:Record<string,unknown>={})=>
    request(client,playlistPath+'/action','POST',{version:plRoom.version,match:plRoom.match,round:plRoom.roundIndex,action,...extra});
  const plAct=async(client:Client,action:string,extra:Record<string,unknown>={})=>{
    const response=await plRequest(client,action,extra);
    eq(response.status,200);plRoom=response.body;
  };
  const missingPlayers=await plRequest(a,'start');
  eq(missingPlayers.status,409);eq(missingPlayers.body.error,t('de','playlist.needPlayers'));
  eq((await request(c,playlistPath)).status,403);
  eq((await request(b,playlistPath+'/join','POST',{})).status,200);
  plRoom=(await request(c,playlistPath+'/join','POST',{})).body;
  const settings={playlistSettings:{topic:'custom',custom:'Late night test',voting:'ranked',seconds:120}};
  eq((await plRequest(b,'settings',settings)).status,403);
  await plAct(a,'settings',settings);
  await plAct(a,'start');
  const playlistEntry=(title:string,id:string)=>({title,video:'https://youtu.be/'+id,official:true});
  await plAct(a,'submit',playlistEntry('Entry A','66666666666'));
  eq((await request(b,playlistPath)).body.playlist.candidates,[]);
  const extraPlaylistEntry=await plRequest(a,'submit',playlistEntry('Extra','AAAAAAAAAAA'));
  eq(extraPlaylistEntry.status,409);eq(extraPlaylistEntry.body.error,t('de','battle.entryLimit'));
  await plAct(b,'submit',playlistEntry('Entry B','77777777777'));
  await plAct(c,'submit',playlistEntry('Entry C','99999999999'));
  eq(plRoom.phase,'voting');
  const candidate=(title:string)=>plRoom.playlist.candidates.find((entry:any)=>entry.title===title).id;
  const [entryA,entryB,entryC]=['Entry A','Entry B','Entry C'].map(candidate);
  eq(plRoom.playlist.candidates.every((entry:any)=>entry.owner===undefined),true);
  eq(plRoom.playlist.results,[]);
  const own=await plRequest({...b,language:'en'},'answer',{ballot:[entryB]});
  eq(own.status,400);eq(own.body.error,'You can’t vote for your own song.');
  const repeatedPick=await plRequest(a,'answer',{ballot:[entryB,entryB]});
  eq(repeatedPick.status,400);eq(repeatedPick.body.error,t('de','playlist.invalidBallot'));
  const doubleBallot=await Promise.all([plRequest(a,'answer',{ballot:[entryC,entryB]}),plRequest(a,'answer',{ballot:[entryC,entryB]})]);
  eq(doubleBallot.map(ballot=>ballot.status).sort(),[200,409]);
  plRoom=(await request(a,playlistPath)).body;
  eq(plRoom.playlist.ownBallot,[entryC,entryB]);
  eq((await request(b,playlistPath)).body.playlist.ownBallot,undefined);
  await plAct(b,'answer',{ballot:[entryC,entryA]});
  await plAct(c,'answer',{ballot:[entryA,entryB]});
  eq(plRoom.phase,'finished');
  eq(plRoom.playlist.results.map((entry:any)=>[entry.owner.name,entry.score,entry.winner]),[
    ['Integration C',6,true],['Integration A',5,false],['Integration B',4,false],
  ]);
  eq(plRoom.playlist.candidates,[]);
  const finishedPlaylist=(await sql`SELECT state FROM rooms WHERE code=${playlist.code}`)[0].state;
  eq(finishedPlaylist.playlist.entries,[]);
  eq(finishedPlaylist.playlist.ballots,{});
  eq(finishedPlaylist.playlist.reports,{});
  eq((await sql`SELECT score,won,mode FROM results WHERE match_id=${plRoom.match} ORDER BY score DESC`)
    .map(row=>[row.score,row.won,row.mode]),[[6,true,'playlist-challenge'],[5,false,'playlist-challenge'],[4,false,'playlist-challenge']]);
  eq((await request(c,'/me')).body.stats.playlistGames,1);
  eq((await request(c,'/me')).body.stats.playlistPoints,6);
  await plAct(a,'rematch');
  await plAct(a,'start');
  await plAct(b,'submit',playlistEntry('Expiring Entry','ABABABABABA'));
  await sql`UPDATE rooms SET state=jsonb_set(state,'{playlist,expires}','0'::jsonb) WHERE code=${playlist.code}`;
  await worker.scheduled({},env);
  const expiredPlaylist=(await sql`SELECT state,version FROM rooms WHERE code=${playlist.code}`)[0];
  eq(expiredPlaylist.state.phase,'aborted');eq(expiredPlaylist.state.playlist.entries,[]);
  eq(expiredPlaylist.state.version,expiredPlaylist.version);
  const timelineRoom=await request(a,'/rooms','POST',{mode:'music-timeline'});
  eq(timelineRoom.status,201);
  let timeline=timelineRoom.body;
  const timelinePath='/rooms/'+timeline.code;
  const timelineRequest=(client:Client,action:string,extra:Record<string,unknown>={})=>
    request(client,timelinePath+'/action','POST',{version:timeline.version,match:timeline.match,round:timeline.roundIndex,action,...extra});
  const timelineAct=async(client:Client,action:string,extra:Record<string,unknown>={})=>{
    const response=await timelineRequest(client,action,extra);
    eq(response.status,200);timeline=response.body;
  };
  eq(timeline.mode,'music-timeline');
  eq((await request(c,timelinePath)).status,403);
  const timelineJoin=await request(b,timelinePath+'/join','POST',{});
  eq(timelineJoin.status,200);timeline=timelineJoin.body;
  const notHost=await timelineRequest({...b,language:'en'},'start');
  eq(notHost.status,403);eq(notHost.body.error,t('en','error.hostOnly'));
  const invalidRounds=await timelineRequest(a,'settings',{timelineSettings:{period:'1980s',difficulty:'expert',rounds:9}});
  eq(invalidRounds.status,400);eq(invalidRounds.body.error,t('de','error.settingsInvalid'));
  await timelineAct(a,'settings',{timelineSettings:{period:'1980s',difficulty:'expert',rounds:3}});
  await timelineAct(a,'start');
  const timelineMatch=timeline.match;
  const uninvited=await request(c,timelinePath+'/join','POST',{});
  eq(uninvited.status,409);
  eq(Object.keys(timeline.timeline.current).sort(),['artist','market','title']);
  eq(timeline.timeline.board.length,1);
  eq(timeline.timeline.anchor,null);
  eq(timeline.timeline.outcomes,[]);
  const correctSlot=(state:any)=>{
    const {current,board}=state.timeline;
    const target=timelineReleases.find(release=>release.title===current.title&&release.artist===current.artist);
    assert.ok(target);
    return board.filter((release:{date:string})=>release.date<target.date).length;
  };
  const slotForA=correctSlot(timeline),wrongForB=1-slotForA;
  const invalidSlot=await timelineRequest(a,'answer',{answer:'9'});
  eq(invalidSlot.status,400);eq(invalidSlot.body.error,t('de','error.choiceInvalid'));
  const timelineRace=await Promise.all([timelineRequest(a,'answer',{answer:String(slotForA)}),
    timelineRequest(a,'answer',{answer:String(slotForA)})]);
  eq(timelineRace.map(response=>response.status).sort(),[200,409]);
  timeline=(await request(a,timelinePath)).body;
  eq(timeline.timeline.ownSlot,slotForA);
  const friendTimeline=(await request(b,timelinePath)).body;
  eq(friendTimeline.timeline.ownSlot,undefined);eq(friendTimeline.timeline.answered,1);
  const duplicateTimeline=await timelineRequest(a,'answer',{answer:String(wrongForB)});
  eq(duplicateTimeline.status,409);eq(duplicateTimeline.body.error,t('de','error.alreadyAnswered'));
  await timelineAct(b,'answer',{answer:String(wrongForB)});
  eq(timeline.phase,'reveal');
  eq(timeline.timeline.board.length,1);
  eq(timeline.timeline.outcomes[0].own.correct,false);
  const revealed=(await request(a,timelinePath)).body;
  eq(revealed.timeline.board.length,2);
  eq(revealed.timeline.outcomes[0].own.points,2);
  eq(revealed.timeline.outcomes[0].release.edition,'original');
  assert.match(revealed.timeline.outcomes[0].release.source,/^https:\/\//);checks++;
  await timelineAct(a,'next');
  const staleTimeline=await timelineRequest(a,'answer',{round:0,answer:'0'});
  eq(staleTimeline.status,409);
  await timelineAct(a,'answer',{answer:String(correctSlot(timeline))});
  const beforeDeadline=(await request(b,timelinePath)).body;
  await timelineAct(b,'answer',{answer:String(1-correctSlot(beforeDeadline))});
  await timelineAct(a,'next');
  await timelineAct(a,'answer',{answer:String(correctSlot(timeline))});
  await sql`UPDATE rooms SET state=jsonb_set(state,'{timeline,deadline}','0'::jsonb) WHERE code=${timeline.code}`;
  timeline=(await request(b,timelinePath)).body;
  eq(timeline.phase,'finished');
  eq(timeline.timeline.outcomes.at(-1).own.slot,null);
  eq(timeline.timeline.playerResults.map((item:{score:number;bestStreak:number})=>[item.score,item.bestStreak]),[[7,3],[0,0]]);
  eq(timeline.timeline.anchor.edition,'original');
  eq((await sql`SELECT score,rounds,won,mode FROM results WHERE match_id=${timelineMatch} ORDER BY score DESC`)
    .map(row=>[row.score,row.rounds,row.won,row.mode]),[[7,3,true,'music-timeline'],[0,3,false,'music-timeline']]);
  const timelineStats=(await request(a,'/me')).body.stats;
  eq(timelineStats.timelineGames,1);eq(timelineStats.timelinePoints,7);
  eq(timelineStats.rankingGames,1);eq(timelineStats.playlistGames,1);
  await timelineAct(a,'rematch');
  eq(timeline.phase,'lobby');eq(timeline.timeline.outcomes,[]);
  eq(timeline.timeline.settings.period,'1980s');
  await timelineAct(a,'start');
  await timelineAct(a,'abort');eq(timeline.phase,'aborted');eq(timeline.timeline.board,[]);
  eq((await request(a,'/me')).body.stats.timelineGames,1);
  const comparisonRoom=await request(a,'/rooms','POST',{mode:'higher-or-lower'});
  eq(comparisonRoom.status,201);
  let comparison=comparisonRoom.body;
  const comparisonPath='/rooms/'+comparison.code;
  const compareRequest=(client:Client,action:string,extra:Record<string,unknown>={})=>
    request(client,comparisonPath+'/action','POST',{version:comparison.version,match:comparison.match,
      round:comparison.roundIndex,action,...extra});
  const compareAct=async(client:Client,action:string,extra:Record<string,unknown>={})=>{
    const response=await compareRequest(client,action,extra);
    eq(response.status,200);comparison=response.body;
  };
  eq(comparison.mode,'higher-or-lower');
  eq((await request(c,comparisonPath)).status,403);
  const comparisonJoin=await request(b,comparisonPath+'/join','POST',{});
  eq(comparisonJoin.status,200);comparison=comparisonJoin.body;
  const denied=await compareRequest({...b,language:'en'},'settings',{comparisonSettings:{difficulty:'expert',rounds:3}});
  eq(denied.status,403);eq(denied.body.error,t('en','error.hostOnly'));
  await compareAct(a,'settings',{comparisonSettings:{difficulty:'expert',rounds:3}});
  await compareAct(a,'start');eq(comparison.phase,'voting');
  const comparisonMatch=comparison.match;
  const compareDirection=async()=>{
    const [stored]=await sql`SELECT state FROM rooms WHERE code=${comparison.code}`;
    const {reference,candidate}=stored.state.comparisons.deck[comparison.roundIndex];
    return candidate.value>reference.value?'higher':'lower';
  };
  const answeredMetrics=new Set<string>();
  for(let round=0;round<3;round++){
    eq(Object.keys(comparison.comparisons.current.candidate).sort(),['artist','market','title']);
    eq(Object.keys(comparison.comparisons.current.reference).sort(),['artist','market','title','value']);
    answeredMetrics.add(comparison.comparisons.current.metric);
    const answer=await compareDirection();
    if(round===0){
      const invalid=await compareRequest(a,'answer',{answer:'same'});
      eq(invalid.status,400);eq(invalid.body.error,t('de','error.choiceInvalid'));
      const race=await Promise.all([compareRequest(a,'answer',{answer}),compareRequest(a,'answer',{answer})]);
      eq(race.map(response=>response.status).sort(),[200,409]);
      comparison=(await request(a,comparisonPath)).body;
      eq(comparison.comparisons.own,answer);
      const friendView=(await request(b,comparisonPath)).body.comparisons;
      eq(friendView.own,undefined);eq(friendView.answered,1);
      const duplicate=await compareRequest(a,'answer',{answer});
      eq(duplicate.status,409);eq(duplicate.body.error,t('de','error.alreadyAnswered'));
    }else await compareAct(a,'answer',{answer});
    await compareAct(b,'answer',{answer:answer==='higher'?'lower':'higher'});
    const result=comparison.comparisons.outcomes.at(-1);
    eq(result.own.correct,false);eq(result.correct,answer);
    assert.ok(result.comparison.reference.source&&result.comparison.candidate.source);checks++;
    if(round<2)await compareAct(a,'next');
  }
  eq([...answeredMetrics].sort(),['debut','release','tracks']);
  eq(comparison.phase,'finished');
  eq(comparison.comparisons.playerResults.map((item:{score:number;bestStreak:number})=>[item.score,item.bestStreak]),[[7,3],[0,0]]);
  eq((await sql`SELECT score,rounds,won,mode FROM results WHERE match_id=${comparisonMatch} ORDER BY score DESC`)
    .map(row=>[row.score,row.rounds,row.won,row.mode]),[[7,3,true,'higher-or-lower'],[0,3,false,'higher-or-lower']]);
  const comparisonStats=(await request(a,'/me')).body.stats;
  eq(comparisonStats.comparisonGames,1);eq(comparisonStats.comparisonPoints,7);
  eq(comparisonStats.timelineGames,1);eq(comparisonStats.timelinePoints,7);
  await compareAct(a,'rematch');
  eq(comparison.phase,'lobby');eq(comparison.comparisons.outcomes,[]);
  await compareAct(a,'start');
  await compareAct(a,'abort');eq(comparison.phase,'aborted');eq(comparison.comparisons.current,null);
  eq((await request(a,'/me')).body.stats.comparisonGames,1);
  genreHost=await newClient('Integration Genre Host');genreGuest=await newClient('Integration Genre Guest','en');
  const genreRoom=await request(genreHost,'/rooms','POST',{mode:'genre-detective'});
  eq(genreRoom.status,201);
  let genre=genreRoom.body;
  const genrePath='/rooms/'+genre.code;
  const genreRequest=(client:Client,action:string,extra:Record<string,unknown>={})=>
    request(client,genrePath+'/action','POST',{version:genre.version,match:genre.match,round:genre.roundIndex,action,...extra});
  const genreAct=async(client:Client,action:string,extra:Record<string,unknown>={})=>{
    const response=await genreRequest(client,action,extra);
    eq(response.status,200);genre=response.body;
  };
  eq(genre.mode,'genre-detective');
  const joinedGenre=await request(genreGuest,genrePath+'/join','POST',{});
  eq(joinedGenre.status,200);genre=joinedGenre.body;
  await genreAct(genreHost,'settings',{genreSettings:{difficulty:'expert',rounds:8}});
  await genreAct(genreHost,'start');
  const genreMatch=genre.match;
  const readGenre=async()=>(await sql`SELECT state FROM rooms WHERE code=${genre.code}`)[0].state.detective;
  const originalDeck=(await readGenre()).deck as {id:string}[];
  const deck=['neofuture','carnivore'].map(id=>originalDeck.find(card=>card.id===id)!);
  deck.push(...originalDeck.filter(card=>!deck.includes(card)));
  await sql`UPDATE rooms SET state=jsonb_set(state,'{detective,deck}',${JSON.stringify(deck)}::jsonb) WHERE code=${genre.code}`;
  genre=(await request(genreHost,genrePath)).body;
  eq(genre.detective.current.id,'neofuture');
  eq(genre.detective.current.options.every((choice:unknown)=>typeof choice==='string'),true);
  eq(genre.detective.current.sources,undefined);eq(genre.detective.outcomes,[]);
  eq(genre.detective.current.reason,undefined);eq(genre.detective.current.features,null);
  const report={card:'neofuture',reason:'The neutral style classification should be reviewed again.'};
  eq((await request(genreHost,genrePath+'/genre-report','POST',report)).status,404);
  eq((await request(c,genrePath+'/genre-report','POST',report)).status,403);
  const emptyPicks=await genreRequest({...genreHost,language:'en'},'answer',{genres:[]});
  eq(emptyPicks.status,400);eq(emptyPicks.body.error,t('en','genre.pickAtLeastOne'));
  eq((await genreRequest(genreHost,'answer',{genres:['rock','rock']})).status,400);
  const sampleOne={video:'https://youtu.be/abcd1234XYZ?si=temporary',official:true};
  eq((await genreRequest(genreHost,'submit',{...sampleOne,official:false})).status,400);
  await genreAct(genreHost,'submit',sampleOne);
  eq((await request(genreGuest,genrePath)).body.detective.sample.url,'https://www.youtube.com/watch?v=abcd1234XYZ');
  await genreAct(genreGuest,'report-link',{answer:'abcd1234XYZ'});
  eq(genre.detective.sample,null);eq(genre.detective.sampleBlocked,true);
  eq((await genreRequest(genreHost,'submit',sampleOne)).status,409);
  const locked=await Promise.all([genreRequest(genreHost,'answer',{genres:['rock','edm','cinematicRock']}),
    genreRequest(genreHost,'answer',{genres:['rock','edm','cinematicRock']})]);
  eq(locked.map(item=>item.status).sort(),[200,409]);
  genre=(await request(genreHost,genrePath)).body;
  eq(genre.detective.own,['rock','edm','cinematicRock']);
  eq((await request(genreGuest,genrePath)).body.detective.own,undefined);
  await genreAct(genreGuest,'answer',{genres:genre.detective.current.options});
  eq(genre.phase,'reveal');eq(genre.detective.outcomes[0].own.points,0);
  const firstGenre=(await request(genreHost,genrePath)).body.detective.outcomes[0];
  eq(firstGenre.own.points,4);
  eq(firstGenre.own.breakdown.find((choice:any)=>choice.genre==='cinematicRock').points,0);
  eq(firstGenre.card.sources.length>0,true);
  eq((await request(genreHost,genrePath+'/genre-report','POST',{...report,reason:'Example https://youtu.be/abcd1234XYZ'})).status,400);
  eq((await request(genreHost,genrePath+'/genre-report','POST',report)).status,201);
  eq((await request(genreHost,genrePath+'/genre-report','POST',report)).status,201);
  eq((await request(genreGuest,'/admin')).status,403);
  let reviewed=(await request(genreHost,'/admin','GET',undefined,true)).body.genreReports.filter((item:any)=>item.reason===report.reason);
  eq(reviewed.length,1);eq(reviewed[0].subject,'NeoFuture · Smash Into Pieces');
  eq((await request(genreHost,'/admin/resolve','POST',{id:reviewed[0].id,kind:'genre'},true)).status,200);
  reviewed=(await request(genreHost,'/admin','GET',undefined,true)).body.genreReports.filter((item:any)=>item.reason===report.reason);
  eq(reviewed.length,0);
  let genrePoints=4;
  for(let round=1;round<8;round++){
    await genreAct(genreHost,'next');
    const card=(await readGenre()).deck[round];
    if(round===1)await genreAct(genreGuest,'submit',{video:'https://youtu.be/EFGH1234XYZ',official:true});
    const picks=card.options.filter((choice:any)=>choice.role!=='unmatched').map((choice:any)=>choice.genre);
    await genreAct(genreHost,'answer',{genres:picks});
    if(round===1){
      await sql`UPDATE rooms SET state=jsonb_set(state,'{detective,deadline}','0'::jsonb) WHERE code=${genre.code}`;
      await worker.scheduled({},env);
      eq((await readGenre()).sample,undefined);
      genre=(await request(genreGuest,genrePath)).body;
      eq(genre.detective.outcomes[round].own,null);
    }else await genreAct(genreGuest,'answer',{genres:genre.detective.current.options});
    const result=(await request(genreHost,genrePath)).body.detective.outcomes[round];
    genrePoints+=result.available;
    eq(result.own.points,result.available);
  }
  eq(genre.phase,'finished');
  const storedGenre=JSON.stringify(await readGenre());
  assert.doesNotMatch(storedGenre,/abcd1234XYZ|EFGH1234XYZ/);checks++;
  eq((await sql`SELECT score,rounds,won,mode FROM results WHERE match_id=${genreMatch} ORDER BY score DESC`)
    .map(row=>[row.score,row.rounds,row.won,row.mode]),[[genrePoints,8,true,'genre-detective'],[0,8,false,'genre-detective']]);
  const genreStats=(await request(genreHost,'/me')).body.stats;
  eq(genreStats.genreGames,1);eq(genreStats.genrePoints,genrePoints);
  const previousStats=(await request(a,'/me')).body.stats;
  eq(previousStats.comparisonGames,1);eq(previousStats.comparisonPoints,7);
  for(const name of ['Integration Quiz Host','Integration Quiz Opponent','Integration Quiz Teammate'])
    quizPlayers.push(await newClient(name,name.endsWith('Opponent')?'en':'de'));
  const [quizHost,quizOpponent,quizTeammate]=quizPlayers;
  const quizRoom=await request(quizHost,'/rooms','POST',{mode:'music-jeopardy'});
  eq(quizRoom.status,201);
  let quiz=quizRoom.body;
  const quizPath='/rooms/'+quiz.code;
  const quizRequest=(client:Client,action:string,extra:Record<string,unknown>={})=>
    request(client,quizPath+'/action','POST',{version:quiz.version,match:quiz.match,round:quiz.roundIndex,action,...extra});
  const quizAct=async(client:Client,action:string,extra:Record<string,unknown>={})=>{
    const response=await quizRequest(client,action,extra);
    eq(response.status,200);quiz=response.body;
  };
  eq(quiz.mode,'music-jeopardy');
  for(const member of [quizOpponent,quizTeammate]){
    const join=await request(member,quizPath+'/join','POST',{});
    eq(join.status,200);quiz=join.body;
  }
  await quizAct(quizHost,'settings',{jeopardySettings:{categories:2,seconds:30}});
  await quizAct(quizHost,'start');
  const quizMatch=quiz.match;
  eq(quiz.jeopardy.teams.map((team:{members:string[]})=>team.members),[[quizHost.id,quizTeammate.id],[quizOpponent.id]]);
  const categories=quiz.jeopardy.board.map((item:{category:string})=>item.category);
  const points=[100,200,300,100,200,300];
  for(let turn=0;turn<6;turn++){
    const category=categories[Math.floor(turn/3)],tier=points[turn];
    const tile={category,points:tier};
    const member=turn%2===0?quizTeammate:quizOpponent;
    if(turn===0){
      const forbidden=await quizRequest(quizOpponent,'pick',{tile});
      eq(forbidden.status,403);eq(forbidden.body.error,t('en','jeopardy.turnOnly'));
      eq((await request(c,quizPath)).status,403);
    }
    if(turn===1)eq((await quizRequest(quizOpponent,'pick',{tile:{category,points:100}})).status,409);
    await quizAct(member,'pick',{tile});
    let question=quiz.jeopardy.current;
    eq(question.source,undefined);eq(question.copy,undefined);
    eq(question.deadline>quiz.serverTime,true);
    const fact=jeopardyQuestion(jeopardyQuestionIds.find(id=>{
      const fact=jeopardyQuestion(id);
      return fact.category===category&&fact.points===tier;
    })!);
    if(turn===0){
      const served=await request(quizTeammate,quizPath+'/join','POST',{});
      eq(served.status,200);quiz=served.body;
      eq(quiz.jeopardy.current,question);
      const answer=question.choices.find((item:{label:{en:string}})=>item.label.en===fact.copy.en.answer).id;
      const race=await Promise.all([quizRequest(quizHost,'answer',{answer}),quizRequest(quizTeammate,'answer',{answer})]);
      eq(race.map(item=>item.status).sort(),[200,409]);
      quiz=(await request(quizOpponent,quizPath)).body;
      eq(quiz.jeopardy.outcomes.length,1);
      eq(quiz.jeopardy.outcomes[0].copy.de.solution,fact.copy.de.answer);
      eq(quiz.jeopardy.outcomes[0].source,fact.source);
    }else if(turn===1){
      await sql`UPDATE rooms SET state=jsonb_set(state,'{jeopardy,current,deadline}','0'::jsonb) WHERE code=${quiz.code}`;
      quiz=(await request(quizHost,quizPath)).body;
      eq(quiz.jeopardy.outcomes.at(-1).result,'expired');
    }else if(turn===3)await quizAct(member,'pass');
    else if(turn===4){
      const wrong=question.choices.find((item:{label:{en:string}})=>item.label.en!==fact.copy.en.answer).id;
      await quizAct(member,'answer',{answer:wrong});
      eq(quiz.jeopardy.outcomes.at(-1).result,'incorrect');
    }else{
      eq(question.format,'text');eq(question.choices,[]);
      await quizAct(member,'answer',{answer:fact.copy.en.answer.toUpperCase()});
    }
    if(turn<5)await quizAct(quizHost,'next');
  }
  eq(quiz.phase,'finished');
  eq(quiz.jeopardy.teams.map((team:{score:number})=>team.score),[400,300]);
  eq((await sql`SELECT score,rounds,won,mode FROM results WHERE match_id=${quizMatch} ORDER BY score DESC`)
    .map(row=>[row.score,row.rounds,row.won,row.mode]),
    [[400,6,true,'music-jeopardy'],[400,6,true,'music-jeopardy'],[300,6,false,'music-jeopardy']]);
  const quizStats=(await request(quizTeammate,'/me')).body.stats;
  eq(quizStats.jeopardyGames,1);eq(quizStats.jeopardyPoints,400);
  connectionPlayers.push(await newClient('Integration Connections Host'));
  connectionPlayers.push(await newClient('Integration Connections Guest','en'));
  const [puzzleHost,puzzleGuest]=connectionPlayers;
  const puzzleRoom=await request(puzzleHost,'/rooms','POST',{mode:'music-connections'});
  eq(puzzleRoom.status,201);
  let puzzle=puzzleRoom.body;
  const puzzlePath='/rooms/'+puzzle.code;
  const puzzleRequest=(client:Client,action:string,extra:Record<string,unknown>={})=>
    request(client,puzzlePath+'/action','POST',{version:puzzle.version,match:puzzle.match,round:puzzle.roundIndex,action,...extra});
  const puzzleAct=async(client:Client,action:string,extra:Record<string,unknown>={})=>{
    const response=await puzzleRequest(client,action,extra);
    eq(response.status,200);puzzle=response.body;
  };
  const puzzleJoin=await request(puzzleGuest,puzzlePath+'/join','POST',{});
  eq(puzzleJoin.status,200);puzzle=puzzleJoin.body;
  await puzzleAct(puzzleHost,'settings',{connectionSettings:{variant:'groups',difficulty:'expert'}});
  await puzzleAct(puzzleHost,'start');
  const groupsMatch=puzzle.match;
  const terms=puzzle.connections.puzzle.terms as {id:string;label:{de:string;en:string}}[];
  eq(terms.length,16);eq(puzzle.connections.puzzle.solution,null);eq(puzzle.connections.own.tries,3);
  eq((await request(c,puzzlePath)).status,403);
  const invalid=await puzzleRequest({...puzzleHost,language:'en'},'answer',{terms:terms.slice(0,3).map(term=>term.id)});
  eq(invalid.status,400);eq(invalid.body.error,t('en','connections.chooseFour'));
  const board=Object.values(groupBoards).find(board=>board.entries.every(entry=>terms.some(term=>term.label.en===entry.term.en)))!;
  const [one,two,three,four]=board.groups.map(relation=>board.entries.filter(entry=>entry.relations.includes(relation))
    .map(entry=>terms.find(term=>term.label.en===entry.term.en)!.id));
  const firstGuess={terms:[one[0],one[1],two[0],two[1]]};
  const puzzleRace=await Promise.all([puzzleRequest(puzzleHost,'answer',firstGuess),puzzleRequest(puzzleHost,'answer',firstGuess)]);
  eq(puzzleRace.map(item=>item.status).sort(),[200,409]);
  puzzle=(await request(puzzleHost,puzzlePath)).body;
  eq(puzzle.connections.own.tries,2);
  eq((await puzzleRequest(puzzleHost,'answer',{terms:[...firstGuess.terms].reverse()})).status,409);
  await puzzleAct(puzzleHost,'hint');
  eq(puzzle.connections.puzzle.hint.length,1);
  const privatePuzzle=(await request(puzzleGuest,puzzlePath)).body.connections;
  eq(privatePuzzle.puzzle.hint,[]);eq(privatePuzzle.own.tries,3);
  await puzzleAct(puzzleHost,'answer',{terms:one});
  const reconnected=await request(puzzleHost,puzzlePath+'/join','POST',{});
  eq(reconnected.status,200);puzzle=reconnected.body;
  eq(puzzle.connections.puzzle.terms.length,12);eq(puzzle.connections.puzzle.solved.length,1);
  for(const terms of [two,three,four])await puzzleAct(puzzleHost,'answer',{terms});
  eq(puzzle.phase,'voting');
  eq((await request(puzzleGuest,puzzlePath)).body.connections.puzzle.solution,null);
  await puzzleAct(puzzleGuest,'answer',{terms:four});
  await sql`UPDATE rooms SET state=jsonb_set(state,'{connections,deadline}','0'::jsonb) WHERE code=${puzzle.code}`;
  puzzle=(await request(puzzleGuest,puzzlePath)).body;
  eq(puzzle.phase,'finished');
  eq(puzzle.connections.puzzle.solution.length,4);
  eq(puzzle.connections.puzzle.solution.every((result:{sources:string[]})=>result.sources.length>0),true);
  eq((await sql`SELECT score,rounds,won,mode FROM results WHERE match_id=${groupsMatch} ORDER BY score DESC`)
    .map(row=>[row.score,row.rounds,row.won,row.mode]),[[6,1,true,'music-connections'],[2,1,false,'music-connections']]);
  await puzzleAct(puzzleHost,'rematch');
  await puzzleAct(puzzleHost,'settings',{connectionSettings:{variant:'link',difficulty:'standard'}});
  await puzzleAct(puzzleHost,'start');
  const link=puzzle.connections.puzzle;
  const linkId=(Object.keys(links) as (keyof typeof links)[]).find(id=>links[id].terms.every(term=>link.terms.includes(term)))!;
  const linkAnswer=link.choices.find((choice:{label:{en:string}})=>choice.label.en===connectionLinks[linkId].answer).id;
  await puzzleAct(puzzleHost,'answer',{answer:linkAnswer});
  eq(puzzle.connections.puzzle.solution,null);
  await puzzleAct(puzzleGuest,'pass');
  eq(puzzle.phase,'finished');
  eq(puzzle.connections.puzzle.solution.en.answer,connectionLinks[linkId].answer);
  const puzzleStats=(await request(puzzleHost,'/me')).body.stats;
  eq(puzzleStats.connectionGames,2);eq(puzzleStats.connectionPoints,10);
  const legacy=await newClient('Legacy fixture'),oldId=crypto.randomUUID(),oldInput=seedContributions[0];
  try{
    await sql`INSERT INTO contributions (id,author_id,body,fingerprint) VALUES(${oldId},${legacy.id},${JSON.stringify(oldInput)}::jsonb,${crypto.randomUUID()})`;
    eq((await request(legacy,'/contributions','POST',oldInput)).status,400);
    eq((await request(legacy,'/contributions/'+oldId,'PATCH',{revision:1,body:oldInput})).status,409);
    eq((await request(legacy,'/contributions')).body.contributions[0].body.prompt,oldInput.prompt);
    eq((await request(legacy,'/contributions/'+oldId,'DELETE',{revision:1})).status,200);
  }finally{await sql`DELETE FROM contributions WHERE id=${oldId}`;await sql`DELETE FROM profiles WHERE id=${legacy.id}`;}
  const input={kind:'metadata',song:{...seedContributions[0].song,title:'Original Integration '+crypto.randomUUID(),source:'https://musicbrainz.org/'}};
  eq((await request(a,'/contributions','POST',{...input,song:{...input.song,source:'https://youtu.be/11111111111'}})).status,400);
  r=await request(a,'/contributions','POST',input);eq(r.status,201);const contributionId=r.body.id;
  eq((await request(a,'/contributions','POST',input)).status,409);
  eq((await request(b,'/contributions/'+contributionId,'PATCH',{revision:1,body:input})).status,404);
  eq((await request(a,'/admin')).status,403);
  const review={id:contributionId,revision:1,status:'approved',reason:'Private original test hint reviewed for rights and accuracy.',evidenceChecked:false};
  eq((await request(a,'/admin/review','POST',review,true)).status,400);
  const race=await Promise.all([request(a,'/contributions/'+contributionId,'PATCH',{revision:1,body:input}),request(a,'/contributions/'+contributionId,'PATCH',{revision:1,body:input})]);eq(race.map(x=>x.status).sort(),[200,409]);
  const events=await sql`SELECT COUNT(*)::int n FROM contribution_events WHERE contribution_id=${contributionId}`;eq(events[0].n,2);
  eq((await request(a,'/admin/review','POST',{...review,revision:2,evidenceChecked:true},true)).status,200);
  eq((await sql`SELECT year FROM songs WHERE title=${input.song.title}`)[0].year,input.song.year);
  eq((await request(b,'/public-contributions')).status,404);
  let pub=(await request(b,'/catalog?q='+encodeURIComponent(input.song.title))).body.songs;eq(pub.some((x:any)=>x.title===input.song.title),true);
  const corrected={...input,song:{...input.song,year:2001,album:'Original corrected test album'}};
  eq((await request(a,'/contributions/'+contributionId,'PATCH',{revision:3,body:corrected})).status,200);
  eq((await request(a,'/admin/review','POST',{...review,revision:4,evidenceChecked:true},true)).status,200);
  eq((await sql`SELECT year FROM songs WHERE title=${input.song.title}`)[0].year,2001);
  eq((await sql`SELECT count(*)::int n FROM songs WHERE title=${input.song.title}`)[0].n,1);
  eq((await request(b,'/report','POST',{id:contributionId,reason:'A test report on an original clue.'})).status,201);
  eq((await request(a,'/contributions/'+contributionId,'DELETE',{revision:5})).status,200);
  pub=(await request(b,'/catalog?q='+encodeURIComponent(input.song.title))).body.songs;eq(pub.some((x:any)=>x.title===input.song.title),false);
  eq((await request(a,'/contributions','POST',{...input,kind:'lyrics',prompt:'Original test text'})).status,400);
  eq((await request(a,'/media','POST',{})).status,503);
  const objects=new Map<string,ArrayBuffer>();
  env.MEDIA={put:async(key,data)=>{objects.set(key,data);},get:async key=>objects.has(key)?{arrayBuffer:async()=>objects.get(key)!}:null,delete:async key=>{objects.delete(key);}};
  const upload=await worker.fetch(new Request(origin+'/api/media?purpose=evidence',{method:'POST',headers:{Origin:origin,Cookie:c.cookie,'Content-Type':'application/pdf'},body:'%PDF-1.7\nOriginal test rights evidence'}),env);
  eq(upload.status,201);const asset=await upload.json() as any;eq(asset.publicationEnabled,false);
  eq((await request(b,'/media/'+asset.id)).status,403);
  const privateFile=await worker.fetch(new Request(origin+'/api/media/'+asset.id,{headers:{Cookie:c.cookie}}),env);
  eq(privateFile.status,200);assert.match(privateFile.headers.get('Content-Disposition')||'',/^attachment/);checks++;
  const unsafe=await worker.fetch(new Request(origin+'/api/media?purpose=evidence',{method:'POST',headers:{Origin:origin,Cookie:c.cookie,'Content-Type':'text/html'},body:'<script>not a PDF</script>'}),env);eq(unsafe.status,415);
  const released={...env,APP_COMMIT:'integration-release'};
  for(const path of ['/en/games','/robots.txt','/sitemap.xml']){
    const response=await worker.fetch(new Request(origin+path),released);
    eq(response.headers.get('X-Music-Worlds-Release'),released.APP_COMMIT);
  }
  const seo=await worker.fetch(new Request(origin+'/en/games'),env);eq(seo.status,200);const seoHTML=await seo.text();assert.match(seoHTML,/rel="canonical"/);assert.match(seoHTML,/<html lang="en"/);assert.match(seoHTML,/hreflang="de"/);checks+=3;
  eq((await request(c,'/me','DELETE',{confirm:'DELETE'})).status,200);eq((await request(c,'/me')).status,401);
  eq(objects.size,0);
  const left=await sql`SELECT count(*)::int n FROM profiles WHERE id=${c.id}`;eq(left[0].n,0);
  eq((await request(a,'/me','DELETE',{confirm:'DELETE'})).status,200);
  const adminAfterDeletion=(await request(b,'/admin','GET',undefined,true)).body;
  eq(adminAfterDeletion.reports.some((report:any)=>report.contribution_id===contributionId),false);
  eq(adminAfterDeletion.contributions.every((entry:any)=>!!entry.body.song?.title),true);
  eq((await sql`SELECT count(*)::int n FROM songs WHERE title=${input.song.title}`)[0].n,0);
  const linked=await newClient('Integration Worlds');
  try{await checkCentralSignOut(linked,b);}
  finally{await sql`DELETE FROM profiles WHERE id=${linked.id}`;}
  console.log(`${checks} integration assertions passed: real isolated PostgreSQL, bilingual profile/error persistence, concurrent votes/edits, moderation, rights, reports, deletion, reload, localized SEO and signed central sign-out.`);
}finally{
  for(const client of [a!,b!,c!,genreHost!,genreGuest!,...quizPlayers,...connectionPlayers].filter(Boolean)){try{await request(client,'/me','DELETE',{confirm:'DELETE'});}catch{}}
}
