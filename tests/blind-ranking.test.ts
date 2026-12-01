import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRoom,join } from '../src/core/game';
import { actRanking,enableRanking,rankingView,tickRanking,type RankAction } from '../src/core/blind-ranking';

const tracks=Array.from({length:8},(_,i)=>({title:'Track '+(i+1),artist:'Artist '+(i+1)}));
function fixture(multiplayer=true){
  const now=1000,r=createRoom('ABCD2345','one','One',now);
  enableRanking(r);
  if(multiplayer)join(r,'two','Two',now);
  const act=(id:string,action:string,extra:Partial<RankAction>={})=>
    actRanking(r,id,{action,match:r.match,round:r.roundIndex,...extra},tracks,now);
  const view=(id:string)=>rankingView(r,id,now);
  return {now,r,act,view};
}

test('ranking reveals one track at a time and a locked place survives room reload',()=>{
  const {r,act,view,now}=fixture();
  act('one','start');
  assert.equal(view('one').ranking.settings.count,5);
  assert.equal(view('two').ranking.tracks.length,1);
  assert.doesNotMatch(JSON.stringify(view('two')),new RegExp(r.ranking!.tracks[1].title));
  act('one','answer',{answer:'5'});
  assert.equal(rankingView(JSON.parse(JSON.stringify(r)),'one',now).ranking.own[0],5);
  assert.deepEqual(view('two').ranking.own,{});
  assert.deepEqual(view('two').ranking.comparisons,[]);
  assert.throws(()=>act('one','answer',{answer:'4'}),/error.alreadyAnswered/);
  act('two','answer',{answer:'1'});
  assert.equal(view('one').ranking.tracks.length,2);
  assert.throws(()=>act('one','answer',{answer:'5'}),/rank.occupied/);
  assert.throws(()=>act('stranger','answer',{answer:'4'}),/error.member/);
  assert.throws(()=>act('one','answer',{answer:'4',round:0}),/error.staleRound/);
});

test('rank comparison keeps agreements and differences, with missing places after a timeout',()=>{
  const {r,act,view}=fixture();
  act('one','settings',{rankSettings:{count:3,seconds:30,source:'catalog'}});
  act('one','start');
  act('one','answer',{answer:'1'});act('two','answer',{answer:'1'});
  act('one','answer',{answer:'2'});act('two','answer',{answer:'3'});
  tickRanking(r,r.ranking!.deadline);
  const results=view('one').ranking;
  assert.equal(r.phase,'finished');
  assert.deepEqual(results.comparisons.map(x=>x.spread),[0,1,null]);
  assert.deepEqual(results.comparisons[2].positions,[{id:'one',rank:null},{id:'two',rank:null}]);
  assert.equal(r.history.length,1);
});

test('solo custom ranking accepts temporary official links, offers reports and drops media on finish',()=>{
  const {r,act,view}=fixture(false);
  act('one','settings',{rankSettings:{count:3,seconds:60,source:'links'}});
  act('one','start');
  const submit=(n:number)=>act('one','submit',{title:'Example '+n,video:'https://youtu.be/'+String(n).repeat(11),official:true});
  submit(1);
  assert.equal(view('one').ranking.tracks.length,0);
  assert.throws(()=>submit(1),/battle.duplicateVideo/);
  submit(2);submit(3);
  assert.match(view('one').ranking.current!.external!,/^https:\/\/www\.youtube\.com\/watch/);
  act('one','report-link');
  assert.equal(view('one').ranking.current!.external,null);
  for(const rank of ['3','1','2'])act('one','answer',{answer:rank});
  assert.equal(r.phase,'finished');
  assert.doesNotMatch(JSON.stringify(r),/11111111111|22222222222|33333333333/);
  assert.deepEqual(view('one').ranking.comparisons.map(x=>x.positions[0].rank),[3,1,2]);
});
