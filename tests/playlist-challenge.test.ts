import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRoom, join } from '../src/core/game';
import { actPlaylist, enablePlaylist, playlistView, tickPlaylist } from '../src/core/playlist-challenge';

function fixture(count: number) {
  const now = 1000, r = createRoom('ABCD2345', 'p1', 'Player 1', now);
  enablePlaylist(r);
  for (let i = 2; i <= count; i++) join(r, 'p'+i, 'Player '+i, now);
  const act = (id: string, action: string, fields: Partial<Parameters<typeof actPlaylist>[2]> = {}) =>
    actPlaylist(r, id, { action, match: r.match, round: r.roundIndex, ...fields }, now);
  const submit = (n: number) => act('p'+n, 'submit', {
    title: 'Track '+n, official: true, video: 'https://youtu.be/'+String(n).repeat(11),
  });
  const view = (id: string) => playlistView(r, id, now).playlist;
  const entry = (n: number) => view('p1').candidates.find(candidate => candidate.title === 'Track '+n)!.id;
  return { now, r, act, submit, view, entry };
}

test('playlist admits one unique official upload per member and keeps submissions private', () => {
  const solo = fixture(1);
  assert.throws(() => solo.act('p1', 'start'), /playlist.needPlayers/);
  const { r, act, submit, view } = fixture(2);
  assert.throws(() => act('p2', 'settings'), /error.hostOnly/);
  assert.throws(() => act('p1', 'settings', {
    playlistSettings: { topic: 'custom', custom: 'https://youtu.be/11111111111', voting: 'ranked', seconds: 180 },
  }), /playlist.invalidTopic/);
  act('p1', 'start');
  assert.throws(() => act('p1', 'submit', { title: 'Track', video: 'https://youtu.be/11111111111' }), /battle.officialRequired/);
  assert.throws(() => act('p1', 'submit', { title: 'www.youtube.com', official: true, video: 'https://youtu.be/11111111111' }), /rank.invalidTitle/);
  submit(1);
  assert.equal(view('p1').ownSubmission, true);
  assert.equal(view('p2').ownSubmission, false);
  assert.doesNotMatch(JSON.stringify(view('p2')), /Track 1|11111111111/);
  assert.throws(() => submit(1), /battle.entryLimit/);
  assert.throws(() => act('p2','submit',{
    title:'Track 2',official:true,video:'https://www.youtube.com/watch?v=11111111111&feature=share',
  }), /battle.duplicateVideo/);
  assert.throws(() => act('p1', 'close-entries'), /battle.needEntries/);
  submit(2);
  assert.equal(r.phase, 'voting');
  assert.equal(view('p2').candidates.filter(candidate => candidate.own).length, 1);
  assert.ok(view('p2').candidates.every(candidate => !Object.hasOwn(candidate, 'owner')));
  assert.deepEqual(view('p2').results, []);
});

test('ranked ballots persist privately, reject self and repeated picks, and apply 3–2–1 weights', () => {
  const { now, r, act, submit, view, entry } = fixture(4);
  act('p1', 'settings', { playlistSettings: { topic: 'custom', custom: 'After midnight', voting: 'ranked', seconds: 90 } });
  act('p1', 'start');
  for (let n = 1; n <= 4; n++) submit(n);
  const [a,b,c,d] = [1,2,3,4].map(entry);
  assert.throws(() => act('p1', 'answer', { ballot: [a] }), /playlist.selfVote/);
  assert.throws(() => act('p1', 'answer', { ballot: [b,b] }), /playlist.invalidBallot/);
  assert.throws(() => act('p1', 'answer', { ballot: [crypto.randomUUID()] }), /error.choiceInvalid/);
  act('p1', 'answer', { ballot: [b,c,d] });
  assert.deepEqual(playlistView(JSON.parse(JSON.stringify(r)), 'p1', now).playlist.ownBallot, [b,c,d]);
  assert.equal(view('p2').ownBallot, undefined);
  assert.equal(view('p2').voted, 1);
  assert.throws(() => act('p1', 'answer', { ballot: [b] }), /error.alreadyAnswered/);
  act('p2', 'answer', { ballot: [a,c,d] });
  act('p3', 'answer', { ballot: [b,a,d] });
  act('p4', 'answer', { ballot: [c] });
  assert.equal(r.phase, 'finished');
  assert.deepEqual(view('p1').results.map(s => [s.owner.name,s.score,s.votes,s.winner]), [
    ['Player 3',7,3,true], ['Player 2',6,2,false], ['Player 1',5,2,false], ['Player 4',3,3,false],
  ]);
  assert.deepEqual(r.players.map(player => player.score), [5,6,7,3]);
  assert.doesNotMatch(JSON.stringify(r), /11111111111|22222222222|33333333333|44444444444/);
  assert.equal(r.history.length, 1);
  act('p1', 'rematch');
  assert.equal(view('p1').settings.custom, 'After midnight');
  assert.deepEqual(view('p1').results, []);
});

test('favourite voting handles ties, reporting, abstention and the voting deadline', () => {
  const { r, act, submit, view, entry } = fixture(3);
  act('p1', 'start');
  submit(1); submit(2);
  act('p1', 'close-entries');
  const a = entry(1), b = entry(2);
  assert.throws(() => act('p3','answer',{ballot:[a,b]}), /playlist.invalidBallot/);
  act('p3','report-link',{answer:b});
  assert.equal(view('p3').candidates.find(x=>x.id===b)!.url, null);
  assert.equal(view('p1').candidates.find(x=>x.id===b)!.needsReview, true);
  assert.throws(() => act('p3','answer',{ballot:[b]}), /error.choiceInvalid/);
  act('p1','answer',{ballot:[b]}); act('p2','answer',{ballot:[a]});
  assert.ok(tickPlaylist(r, r.playlist!.deadline));
  assert.deepEqual(view('p3').results.map(x=>[x.score,x.winner]), [[1,true],[1,true]]);
  act('p1','rematch'); act('p1','start');
  submit(1); submit(2); submit(3);
  for(const id of ['p1','p2','p3'])act(id,'answer',{ballot:[]});
  assert.ok(view('p1').results.every(x=>x.score===0&&!x.winner));
});

test('unfinished playlists purge links on withdrawal, cancellation and expiry', () => {
  const { r, act, submit, view } = fixture(3);
  act('p1','start'); submit(2);
  act('p2','leave');
  assert.equal(view('p1').submitted, 0);
  assert.doesNotMatch(JSON.stringify(r), /22222222222/);
  submit(1);
  act('p1','abort');
  assert.equal(r.phase,'aborted');
  assert.doesNotMatch(JSON.stringify(r), /11111111111/);
  act('p1','rematch'); act('p1','start');
  submit(1); submit(3);
  assert.equal(r.phase,'voting');
  assert.ok(tickPlaylist(r,r.playlist!.expires));
  assert.equal(r.phase,'aborted');
  assert.deepEqual(view('p1').results,[]);
  assert.doesNotMatch(JSON.stringify(r), /11111111111|33333333333/);
});
