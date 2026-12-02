import assert from 'node:assert/strict';
import test from 'node:test';
import { comparisonDeck, comparisonPool } from '../src/core/comparison-facts';
import { createRoom, join } from '../src/core/game';
import { actComparisons, comparisonsView, enableComparisons, tickComparisons } from '../src/core/higher-or-lower';

const now = 150_000;
const setup = (players = 1) => {
  const room = createRoom('ABCD2345','host','Host',now);
  enableComparisons(room);
  if (players > 1) join(room,'friend','Friend',now);
  const state = room.comparisons!;
  const act = (id: string, action: string, extra: Partial<Parameters<typeof actComparisons>[2]> = {}, at = now) =>
    actComparisons(room, id, { action, match: room.match, round: room.roundIndex, ...extra }, at);
  function directions() {
    const { reference, candidate } = state.deck[room.roundIndex];
    return candidate.value > reference.value
      ? { correct: 'higher', wrong: 'lower' }
      : { correct: 'lower', wrong: 'higher' };
  }
  return { room, state, act, directions };
};

test('comparison pools use sourced editions, skip ties, and tighten expert gaps', () => {
  for (const [metric, limit] of [['release',4*365*86_400_000],['debut',10*365*86_400_000],['tracks',3]] as const) {
    const normal = comparisonPool(metric,'standard'), expert = comparisonPool(metric,'expert');
    assert.ok(expert.length >= 3);
    assert.ok(expert.length < normal.length);
    assert.equal(new Set(normal.map(({reference, candidate}) => [reference.id, candidate.id].sort().join('/'))).size, normal.length);
    assert.ok(expert.every(({reference, candidate}) => Math.abs(reference.value-candidate.value) <= limit));
    for (const { reference, candidate } of normal) {
      assert.notEqual(reference.value,candidate.value);
      assert.notEqual(reference.id,candidate.id);
      for (const fact of [reference,candidate]) {
        assert.match(fact.source,/^https:\/\//);
        assert.ok(Number.isInteger(fact.value));
        assert.ok(fact.market==='GB'||fact.market==='SE');
      }
    }
  }
  const counts = comparisonPool('tracks','standard').flatMap(({reference,candidate})=>[reference,candidate]);
  assert.equal(counts.find(fact=>fact.id==='the-beatles')?.value,30);
  assert.equal(counts.find(fact=>fact.id==='meddle')?.value,6);
  assert.equal(counts.find(fact=>fact.id==='voyage')?.value,10);
  const debut = comparisonPool('debut','standard').find(pair=>pair.candidate.id==='piper-at-the-gates');
  assert.equal(new Date(debut!.candidate.value).toISOString().slice(0,10),'1967-08-04');
  for (const difficulty of ['standard','expert'] as const) {
    const deck=comparisonDeck(difficulty,8);
    assert.equal(deck.length,8);
    assert.equal(new Set(deck.map(({metric,reference,candidate})=>metric+'/'+[reference.id,candidate.id].sort().join('/'))).size,8);
    for(let i=0;i<6;i+=3)assert.equal(new Set(deck.slice(i,i+3).map(question=>question.metric)).size,3);
  }
});

test('solo gives one disclosed reference per round, reveals both sources and awards streak points', () => {
  const { room, state, act, directions } = setup();
  act('host','settings',{comparisonSettings:{difficulty:'expert',rounds:3}});
  act('host','start');
  assert.equal(state.deadline,now+30_000);
  for (let round=0;round<3;round++) {
    const active=comparisonsView(room,'host').comparisons;
    assert.deepEqual(Object.keys(active.current!.candidate).sort(),['artist','market','title']);
    assert.deepEqual(Object.keys(active.current!.reference).sort(),['artist','market','title','value']);
    assert.equal(active.outcomes.length,round);
    act('host','answer',{answer:directions().correct});
    const result=comparisonsView(room,'host').comparisons.outcomes.at(-1)!;
    assert.equal(result.own?.correct,true);
    assert.equal(result.own?.points,round<2?2:3);
    assert.ok(result.comparison.reference.source&&result.comparison.candidate.source);
    if(round<2)act('host','next');
  }
  assert.equal(room.phase,'finished');
  assert.deepEqual(comparisonsView(room,'host').comparisons.playerResults,
    [{id:'host',name:'Host',score:7,correct:3,bestStreak:3}]);
  assert.equal(room.history.length,1);
  act('host','rematch');
  assert.equal(room.phase,'lobby');
  assert.equal(room.comparisons?.settings.difficulty,'expert');
  assert.deepEqual(comparisonsView(room,'host').comparisons.outcomes,[]);
});

test('only members can answer, other choices are private, and late answers reset streaks', () => {
  const { room,state,act,directions }=setup(2);
  assert.throws(()=>act('friend','start'),/error.hostOnly/);
  assert.throws(()=>act('host','settings',{comparisonSettings:{difficulty:'standard',rounds:4}}),/error.settingsInvalid/);
  act('host','start');
  assert.equal(state.deadline,now+60_000);
  assert.throws(()=>act('other','answer',{answer:'lower'}),/error.member/);
  assert.throws(()=>act('host','answer',{answer:'same'}),/error.choiceInvalid/);
  act('host','answer',{answer:directions().correct});
  assert.throws(()=>act('host','answer',{answer:directions().wrong}),/error.alreadyAnswered/);
  assert.equal(comparisonsView(room,'friend').comparisons.own,undefined);
  assert.equal(comparisonsView(room,'friend').comparisons.answered,1);
  assert.equal(comparisonsView(room,'friend').comparisons.playerResults.length,0);
  join(room,'host','Host');
  assert.equal(comparisonsView(room,'host').comparisons.own,directions().correct);
  act('friend','answer',{answer:directions().wrong});
  assert.equal(comparisonsView(room,'friend').comparisons.outcomes[0].own?.correct,false);
  assert.equal(room.phase,'reveal');
  act('host','next',{},now+1);
  assert.throws(()=>act('friend','answer',{answer:'lower',round:0}),/error.staleRound/);
  assert.throws(()=>act('friend','answer',{answer:'lower',match:'old'}),/error.staleGame/);
  act('friend','answer',{answer:directions().correct});
  assert.throws(()=>act('host','answer',{answer:'lower'},state.deadline),/error.roundClosed/);
  assert.equal(tickComparisons(room,state.deadline-1),false);
  assert.equal(tickComparisons(room,state.deadline),true);
  assert.equal(comparisonsView(room,'host').comparisons.outcomes[1].own?.answer,null);
  assert.equal(state.progress.host.streak,0);
  assert.equal(state.progress.host.bestStreak,1);
  assert.equal(state.progress.friend.streak,1);
});

test('a remaining player can host, and leaving the last active game aborts without a score history', () => {
  const {room,act,directions}=setup(2);
  act('host','start');
  act('friend','answer',{answer:directions().correct});
  act('host','leave');
  assert.equal(room.host,'friend');
  assert.equal(room.phase,'reveal');
  act('friend','next');
  act('friend','leave');
  assert.equal(room.phase,'aborted');
  assert.equal(room.comparisons?.deck.length,0);
  assert.deepEqual(room.history,[]);
});
