import assert from 'node:assert/strict';
import test from 'node:test';
import { createRoom, join } from '../src/core/game';
import { timelinePeriods } from '../src/core/game-options';
import { actTimeline, enableTimeline, fitsTimelineSlot, tickTimeline, timelinePool, timelineView } from '../src/core/music-timeline';
import { timelineReleases } from '../src/core/timeline-releases';

const now = 100_000;
const setup = (players = 1) => {
  const room = createRoom('ABCD2345', 'host', 'Host', now);
  enableTimeline(room);
  if (players > 1) join(room, 'friend', 'Friend', now);
  const state = room.timeline!;
  const act = (id: string, action: string, extra: Partial<Parameters<typeof actTimeline>[2]> = {}, at = now) =>
    actTimeline(room, id, { action, match: room.match, round: room.roundIndex, ...extra }, at);
  const slot = (id: string) => {
    const target = state.releases[room.roundIndex + 1].date;
    return state.progress[id].board.filter(index => state.releases[index].date < target).length;
  };
  return { room, state, act, slot };
};

test('Timeline dates identify original editions in named markets and each period supports five rounds', () => {
  assert.equal(new Set(timelineReleases.map(release => release.id)).size, timelineReleases.length);
  for (const release of timelineReleases) {
    assert.match(release.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(new Date(release.date).toISOString().slice(0, 10), release.date);
    const source = new URL(release.source);
    assert.equal(source.protocol, 'https:');
    assert.ok(['www.thebeatles.com','archive.pinkfloyd.com','abbasite.com','shop.abbasite.com','archives.depechemode.com'].includes(source.hostname));
    assert.equal(release.edition, 'original');
  }
  assert.equal(timelineReleases.find(release => release.id === 'meddle')?.date, '1971-11-05');
  assert.equal(timelineReleases.find(release => release.id === 'hard-days-night')?.market, 'GB');
  for (const period of timelinePeriods) assert.ok(timelinePool(period).length >= 6);
  assert.ok(timelinePool('1960s').every(release => release.date.startsWith('196')));
  assert.ok(timelinePool('since1990').every(release => release.date >= '1990-01-01'));
});

test('All adjacent positions at the same date are accepted and other invalid slots are rejected', () => {
  const day = '1986-03-17', dates = ['1985-01-01', day, day, '1987-01-01'];
  for (const index of [1, 2, 3]) assert.ok(fitsTimelineSlot(dates, day, index));
  for (const index of [0, 4, -1, 5, 1.5, NaN]) assert.equal(fitsTimelineSlot(dates, day, index), false);
});

test('Solo timeline reveals original dates, grows on correct guesses and awards a streak bonus', () => {
  const { room, state, act, slot } = setup();
  assert.throws(() => act('host', 'settings', { timelineSettings: { period: 'all', difficulty: 'expert', rounds: 4 } }), /error.settingsInvalid/);
  act('host', 'settings', { timelineSettings: { period: '1970s', difficulty: 'expert', rounds: 3 } });
  act('host', 'start');
  assert.equal(state.deadline, now + 30_000);
  for (let round = 0; round < 3; round++) {
    const before = timelineView(room, 'host', now).timeline;
    assert.equal(before.board.length, round + 1);
    assert.equal(before.anchor, null);
    assert.deepEqual(Object.keys(before.current!).sort(), ['artist','market','title']);
    assert.equal(before.outcomes.length, round);
    assert.ok(before.board.every(release => release.date.startsWith('197')));
    act('host', 'answer', { answer: String(slot('host')) });
    const after = timelineView(room, 'host', now).timeline;
    assert.equal(after.board.length, round + 2);
    assert.deepEqual(after.board.map(release => release.date), after.board.map(release => release.date).sort());
    assert.equal(after.outcomes.at(-1)?.own?.points, round < 2 ? 2 : 3);
    assert.equal(after.outcomes.at(-1)?.release.source, state.releases[round + 1].source);
    if (round < 2) act('host', 'next');
  }
  assert.equal(room.phase, 'finished');
  assert.equal(tickTimeline(room, now + 90_000), false);
  assert.deepEqual(timelineView(room, 'host', now).timeline.playerResults,
    [{ id: 'host', name: 'Host', score: 7, correct: 3, bestStreak: 3 }]);
  assert.equal(room.history[0].scores[0].score, 7);
  act('host', 'rematch');
  assert.equal(room.phase, 'lobby');
  assert.equal(room.timeline?.settings.period, '1970s');
  assert.deepEqual(timelineView(room, 'host', now).timeline.board, []);
});

test('Multiplayer protects placements, rejoins with the same answer, and resets streaks on misses', () => {
  const { room, state, act, slot } = setup(2);
  assert.throws(() => act('friend', 'start'), /error.hostOnly/);
  assert.throws(() => act('unknown', 'answer', { answer: '0' }), /error.member/);
  act('host', 'start');
  assert.equal(state.deadline, now + 60_000);
  const correct = slot('host');
  assert.throws(() => act('host', 'answer', { answer: '9' }), /error.choiceInvalid/);
  assert.throws(() => act('host', 'answer', { answer: '0', match: 'old' }), /error.staleGame/);
  act('host', 'answer', { answer: String(correct) });
  assert.throws(() => act('host', 'answer', { answer: '0' }), /error.alreadyAnswered/);
  join(room, 'host', 'Host', now + 10);
  assert.equal(timelineView(room, 'host', now).timeline.ownSlot, correct);
  assert.equal(timelineView(room, 'friend', now).timeline.ownSlot, undefined);
  assert.equal(timelineView(room, 'friend', now).timeline.answered, 1);
  act('friend', 'answer', { answer: String(1 - correct) });
  assert.equal(room.phase, 'reveal');
  assert.equal(state.progress.friend.board.length, 1);
  act('host', 'next', {}, now + 100);
  assert.throws(() => act('friend', 'answer', { answer: '0', round: 0 }), /error.staleRound/);
  act('friend', 'answer', { answer: String(slot('friend')) });
  assert.equal(tickTimeline(room, state.deadline - 1), false);
  assert.throws(() => act('host', 'answer', { answer: '0' }, state.deadline), /error.roundClosed/);
  assert.equal(tickTimeline(room, state.deadline), true);
  assert.equal(timelineView(room, 'host').timeline.outcomes.at(-1)?.own?.slot, null);
  assert.equal(state.progress.host.streak, 0);
  assert.equal(state.progress.host.bestStreak, 1);
  assert.equal(state.progress.friend.streak, 1);
});

test('Leaving transfers host privileges and an abandoned game produces no results', () => {
  const { room, act, slot } = setup(2);
  act('host', 'start');
  act('friend', 'answer', { answer: String(slot('friend')) });
  act('host', 'leave');
  assert.equal(room.host, 'friend');
  assert.equal(room.phase, 'reveal');
  act('friend', 'next');
  act('friend', 'leave');
  assert.equal(room.phase, 'aborted');
  assert.equal(room.host, '');
  assert.deepEqual(room.history, []);
});
