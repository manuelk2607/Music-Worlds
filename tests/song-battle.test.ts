import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRoom,join } from '../src/core/game';
import { actBattle,battleView,enableBattle,tickBattle,type BattleAction } from '../src/core/song-battle';

function fixture(tournament=false) {
  const now=1000;
  const r=createRoom('ABCD2345','a','A',now);
  enableBattle(r);
  join(r,'b','B',now);
  const act=(id:string,action:string,extras:Partial<BattleAction>={},time=now)=>
    actBattle(r,id,{action,match:r.match,round:r.roundIndex,...extras},time);
  const submit=(id:string,video:string)=>act(id,'submit',{video,official:true});
  const view=(id:string)=>battleView(r,id,now);
  const vote=(id:string,n:number)=>act(id,'answer',{answer:String(n)});
  if(tournament)act('a','settings',{battleSettings:{format:'tournament',seconds:90}});
  act('a','start');
  return {r,act,submit,vote,view,now};
}
const sample=(n:number)=>'https://youtu.be/'+String(n).repeat(11);

test('Song Battle requires room membership and a canonical YouTube video with official upload confirmation',()=>{
  const {act,submit,view}=fixture();
  assert.throws(()=>submit('x',sample(1)),/error.member/);
  assert.throws(()=>act('a','submit',{video:sample(1)}),/battle.officialRequired/);
  assert.throws(()=>submit('a','https://youtu.be.invalid/11111111111'),/error.youtubeUrl/);
  submit('a',sample(1)+'?si=discarded');
  assert.equal(view('b').battle.choices.length,0);
  assert.throws(()=>submit('b','https://www.youtube.com/watch?v=11111111111'),/battle.duplicateVideo/);
  submit('b',sample(2));
  assert.equal(view('b').phase,'voting');
  assert.deepEqual(view('b').battle.choices.map(x=>x.url).sort(),[
    'https://www.youtube.com/watch?v=11111111111','https://www.youtube.com/watch?v=22222222222',
  ]);
});

test('votes stay private across reload and the tied final keeps points but removes video references',()=>{
  const {act,r,submit,view,vote}=fixture();
  submit('a',sample(1));submit('b',sample(2));
  vote('a',1);
  assert.equal(battleView(JSON.parse(JSON.stringify(r)),'a',1000).battle.myVote,1);
  assert.equal(view('b').battle.myVote,undefined);
  assert.deepEqual(view('b').battle.outcomes,[]);
  assert.throws(()=>vote('a',2),/error.alreadyAnswered/);
  assert.throws(()=>act('b','answer',{answer:'2',round:-1}),/error.staleRound/);
  assert.throws(()=>vote('b',10),/error.choiceInvalid/);
  vote('b',2);
  assert.equal(r.phase,'finished');
  assert.deepEqual(view('a').battle.champions.sort(),[1,2]);
  assert.deepEqual(r.players.map(p=>p.score),[1,1]);
  assert.doesNotMatch(JSON.stringify(r),/11111111111|22222222222/);
  assert.equal(r.history.length,1);
});

test('every bracket size reaches a final after exactly one elimination per preceding duel',()=>{
  for(let count=3;count<=8;count++){
    const {r,act,submit,vote,view}=fixture(true);
    for(let n=1;n<=count;n++)submit(n<=4?'a':'b',sample(n));
    if(count<8)act('a','close-entries');
    for(let duel=0;duel<count-1;duel++){
      const [left,right]=view('a').battle.choices;
      vote('a',left.number);vote('b',right.number);
      if(duel<count-2){
        assert.equal(r.phase,'reveal');
        assert.equal(r.battle!.outcomes.at(-1)!.draw,true);
        act('a','next');
      }
    }
    assert.equal(r.phase,'finished');
    assert.equal(r.battle!.outcomes.length,count-1);
    assert.equal(r.battle!.champions.length,2);
    assert.equal(r.battle!.entries.length,0);
  }
});

test('reports hide URLs for the reporter, alert the host, and are cleared by abort and timeout',()=>{
  const {r,act,submit,vote,view}=fixture();
  submit('a',sample(1));submit('b',sample(2));
  act('b','report-link',{answer:'1'});
  assert.equal(view('b').battle.choices.find(s=>s.number===1)?.url,null);
  assert.equal(view('a').battle.choices.find(s=>s.number===1)?.needsReview,true);
  assert.throws(()=>vote('b',1),/error.choiceInvalid/);
  assert.throws(()=>act('b','abort'),/error.hostOnly/);
  act('a','abort');
  assert.equal(r.phase,'aborted');
  assert.equal(r.battle!.entries.length,0);
  assert.deepEqual(r.battle!.reports,{});
  act('a','rematch');act('a','start');submit('b',sample(2));
  tickBattle(r,r.battle!.deadline);
  assert.equal(r.phase,'aborted');
  assert.equal(r.battle!.entries.length,0);
});

test('deadline finishes the duel without declaring a winner if nobody voted',()=>{
  const {r,submit,view}=fixture();
  submit('a',sample(1));submit('b',sample(2));
  assert.equal(tickBattle(r,r.battle!.deadline),true);
  assert.equal(r.phase,'finished');
  assert.deepEqual(view('a').battle.champions,[]);
  assert.deepEqual(r.players.map(p=>p.score),[0,0]);
});
