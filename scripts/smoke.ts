import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {get} from 'node:https';
import {setTimeout as delay} from 'node:timers/promises';
const origin=process.env.SMOKE_ORIGIN||'https://music-worlds.maki26.workers.dev';
const expectedCommit=process.env.EXPECTED_COMMIT||process.env.GITHUB_SHA;
const healthUrl=new URL('/api/health',origin);
if(expectedCommit)healthUrl.searchParams.set('release',expectedCommit);
const deadline=Date.now()+120_000;
const pages=['/','/spiele','/ueber','/en','/en/games','/en/about'];
const renderedPaths=[...pages,'/sitemap.xml','/robots.txt'];
const assets=['/app.js','/style.css'];
const expectedAssets=new Map(expectedCommit?await Promise.all(assets.map(async path=>
  [path,await readFile(new URL('../public'+path,import.meta.url),'utf8')] as const)) : []);
async function releasedPage(path:string){
  while(true){
    const response=await fetch(origin+path,{signal:AbortSignal.timeout(8000)});
    const content=await response.text();
    const expected=expectedAssets.get(path);
    const ready=response.status===200&&(!expectedCommit||(renderedPaths.includes(path)
      ?response.headers.get('X-Music-Worlds-Release')===expectedCommit
      :expected===undefined||content===expected));
    if(ready)return {response,content};
    assert.ok(expectedCommit&&Date.now()<deadline,`${path} did not reach release ${expectedCommit??'(current)'} (HTTP ${response.status})`);
    await delay(2000);
  }
}
async function readHealth(){
  const response=await fetch(healthUrl,{signal:AbortSignal.timeout(5000)});
  assert.equal(response.status,200);
  return await response.json() as {ok:boolean;database:boolean;hubAuth:boolean;commit:string|null};
}
let health=await readHealth();
while(expectedCommit&&health.commit!==expectedCommit&&Date.now()<deadline){
  await delay(2000);
  health=await readHealth();
}
if(expectedCommit)assert.equal(health.commit,expectedCommit);
assert.equal(health.ok,true);assert.equal(health.database,true);
for(const path of [...renderedPaths,...assets]){
  const {response:r,content}=await releasedPage(path);
  if(pages.includes(path)){assert.match(content,/rel="canonical"/);assert.match(content,/application\/ld\+json/);assert.match(content,/Music-Worlds/);assert.match(content,/hreflang="de"/);assert.match(content,/hreflang="en"/);
    const landing=['/','/en'].includes(path);assert.equal(/<meta name="robots" content="([^"]+)"/.exec(content)?.[1],landing?'index,follow':'noindex,nofollow');
    if(!['/ueber','/en/about'].includes(path)){assert.match(content,/Song Battle/);assert.match(content,/Blind Ranking/);assert.match(content,/Playlist Challenge/);assert.match(content,/Music Timeline/);assert.match(content,/Higher or Lower/);assert.match(content,/Genre Detective/);assert.match(content,/Music Jeopardy/);assert.match(content,/Music Connections/);assert.doesNotMatch(content,/Errate das Lied|Guess the Song/);}
    const english=path.startsWith('/en');
    assert.equal(r.headers.get('X-Robots-Tag'),landing?'index, follow':'noindex, nofollow');
    assert.ok(content.includes(`<html lang="${english?'en':'de'}"`));
    const hubURL=`https://worlds-hub.maki26.workers.dev/${english?'en/':''}`;
    assert.deepEqual(Array.from(content.matchAll(/class="hub-link" href="([^"]+)"/g),match=>match[1]),[hubURL,hubURL]);
    assert.ok(content.includes(`property="og:locale" content="${english?'en_GB':'de_DE'}"`));}
  if(path==='/sitemap.xml')assert.equal((content.match(/<url>/g)||[]).length,2);
  console.log(`${path}: 200`);
}
if(process.env.EXPECT_WORLDS_AUTH==='true'){
  const worldsStatus=await fetch(origin+'/api/worlds/status',{cache:'no-store'});
  assert.equal(worldsStatus.status,200);
  const status=await worldsStatus.json() as {enabled:boolean;legacyGuest:boolean};
  assert.equal(status.enabled,true);
  assert.equal(status.legacyGuest,false,'Only the Worlds login may be available in production');
  assert.equal(health.hubAuth,true);
  for(const [locale,profile] of [['de','/#profil'],['en','/en#profil']]){
    const query=new URLSearchParams({next:profile,ui_locales:locale});
    const start=await new Promise<{status?:number;location?:string;cookies:string[]}>((resolve,reject)=>{
      const request=get(origin+'/auth/start?'+query,{
        headers:{'Sec-Fetch-Mode':'navigate','Sec-Fetch-Dest':'document'},timeout:10_000,
      },response=>{
        response.resume();
        resolve({status:response.statusCode,location:response.headers.location,cookies:response.headers['set-cookie']??[]});
      });
      request.on('error',reject);
      request.on('timeout',()=>request.destroy(new Error('Worlds login timed out')));
    });
    assert.equal(start.status,303);
    const target=new URL(start.location!);
    assert.equal(target.searchParams.get('redirect_uri'),origin+'/auth/callback');
    assert.equal(target.searchParams.get('code_challenge_method'),'S256');
    assert.equal(target.searchParams.get('ui_locales'),locale);
    const binding=start.cookies.find(cookie=>cookie.startsWith('__Host-worlds-transaction='));
    assert.match(binding??'',/HttpOnly; Secure; SameSite=Lax/i);
    assert.doesNotMatch(binding??'',/Domain=/i);
    const interrupted=await fetch(origin+'/auth/callback',{headers:{Accept:'text/html','Accept-Language':locale}});
    assert.equal(interrupted.status,400);
    assert.equal(interrupted.headers.get('referrer-policy'),'no-referrer');
    assert.ok((await interrupted.text()).includes('href="'+profile+'"'));
  }
}
const catalog=await (await fetch(origin+'/api/catalog')).json() as any;assert.ok(catalog.available>=8);assert.ok(catalog.songs.length>=8);
const privateRoute=await fetch(origin+'/api/me');assert.equal(privateRoute.status,401);assert.match(privateRoute.headers.get('cache-control')||'',/no-store/);
const csrf=await fetch(origin+'/api/session',{method:'POST',headers:{Origin:'https://attacker.test','Content-Type':'application/json'},body:JSON.stringify({name:'Must not exist'})});assert.equal(csrf.status,403);
if(process.env.EXPECT_WORLDS_AUTH==='true'){
  const anonymous=await fetch(origin+'/api/session',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'});
  assert.equal(anonymous.status,403,'Worlds must be required for new profiles');
  assert.equal(anonymous.headers.get('set-cookie'),null);
  const unsigned=await fetch(origin+'/auth/events/session-revoked',{
    method:'POST',redirect:'manual',headers:{'Content-Type':'application/secevent+jwt'},body:'unsigned-release-readiness-check',
  });
  assert.equal(unsigned.status,400,'Worlds sign-out receiver must remain active');
  assert.deepEqual(await unsigned.json(),{err:'invalid_request'});
}
console.log('Production health, catalogue, privacy and CSRF checks passed.');
