import assert from 'node:assert/strict';
const origin=process.env.SMOKE_ORIGIN||'http://127.0.0.1:8787';let cookie='';
assert.ok(['127.0.0.1','localhost'].includes(new URL(origin).hostname),'Use this fixture only in local QA.');
async function call(path:string,method='GET',data?:unknown){const r=await fetch(origin+'/api'+path,{method,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined});if(r.headers.get('Set-Cookie'))cookie=r.headers.get('Set-Cookie')!.split(';')[0];const value=await r.json() as any;assert.ok(r.ok,`${path}: ${r.status} ${value.error||''}`);return value;}
try{
  await call('/session','POST',{name:'Liveprüfung '+crypto.randomUUID().slice(0,8),theme:'dark',language:'en'});
  assert.equal((await fetch(origin+'/api/public-contributions',{headers:{Cookie:cookie}})).status,404);
  let room=await call('/rooms','POST',{});const path='/rooms/'+room.code+'/action';
  const act=async(action:string,extra:Record<string,unknown>={})=>{room=await call(path,'POST',{version:room.version,match:room.match,round:room.roundIndex,action,...extra});};
  await act('settings',{battleSettings:{format:'duel',seconds:30}});await act('start');
  await act('submit',{video:'https://youtu.be/11111111111',official:true});
  await act('submit',{video:'https://youtu.be/22222222222',official:true});
  assert.equal(room.phase,'voting');
  await act('answer',{answer:'1'});assert.equal(room.phase,'finished');
  assert.equal(room.players[0].score,1);
  assert.deepEqual(room.battle.choices,[]);
  const me=await call('/me');assert.equal(me.stats.games,1);assert.equal(me.stats.battlePoints,1);
  console.log('Solo Song Battle passed: session, settings, submissions, vote, result, reference cleanup and persistent stats.');
}finally{if(cookie)await call('/me','DELETE',{confirm:'DELETE'});console.log('Only the generated smoke identity and its test room/data were deleted.');}
