import assert from 'node:assert/strict';
import test from 'node:test';
import { groupBoards, type GroupRelation } from '../src/core/connection-puzzles';
import { createRoom, join } from '../src/core/game';
import { actConnections, connectionsView, enableConnections, tickConnections } from '../src/core/music-connections';

const now = 15_000;

function setup(teammate = false) {
  const room = createRoom('ABCD2345', 'host', 'Host', now);
  if (teammate) join(room, 'friend', 'Friend', now);
  enableConnections(room);
  const act = (id: string, action: string, options: Partial<Parameters<typeof actConnections>[2]> = {}, at = now) =>
    actConnections(room, id, { action, match: room.match, round: room.roundIndex, ...options }, at);
  const current = (id: string) => connectionsView(room, id, now).connections;
  return { room, state: room.connections!, act, current };
}

test('one connection allows private wrong tries and hints, then reveals scores and sources', () => {
  const { room, state, act, current } = setup(true);
  assert.throws(() => act('friend', 'start'), /error.hostOnly/);
  act('host', 'settings', { connectionSettings: { variant: 'link', difficulty: 'expert' } });
  act('host', 'start');
  assert.equal(state.deadline, now + 90_000);
  const puzzle = state.puzzle!;
  assert.equal(puzzle.variant, 'link');
  if (puzzle.variant !== 'link') throw new Error('Expected shared connection');
  const [correct, wrong, second] = [0, 1, 2].map(index => puzzle.choices.find(choice => choice.index === index)!.id);
  assert.equal(current('host').puzzle?.solution, null);
  assert.throws(() => act('outsider', 'answer', { answer: correct }), /error.member/);
  assert.throws(() => act('host', 'answer', { answer: correct, round: 1 }), /error.staleRound/);
  act('host', 'hint');
  assert.ok(current('host').puzzle?.hint);
  assert.equal(current('friend').puzzle?.hint, null);
  assert.throws(() => act('host', 'hint'), /connections.hintsUsed/);
  act('host', 'answer', { answer: wrong });
  assert.equal(current('host').own.tries, 1);
  assert.equal(current('friend').own.tries, 2);
  assert.throws(() => act('host', 'answer', { answer: wrong }), /connections.duplicate/);
  join(room, 'host', 'Host');
  const restored = current('host').puzzle;
  assert.ok(restored?.variant === 'link' && restored.choices.find(choice => choice.id === wrong)?.tried);
  act('host', 'answer', { answer: correct });
  assert.equal(room.phase, 'voting');
  assert.equal(current('host').own.done, true);
  assert.throws(() => act('host', 'answer', { answer: correct }), /error.alreadyAnswered/);
  act('friend', 'answer', { answer: wrong });
  act('friend', 'answer', { answer: second });
  assert.equal(room.phase, 'finished');
  assert.deepEqual(room.history[0].scores.map(player => player.score), [2, 0]);
  const solved = current('friend').puzzle;
  assert.ok(solved?.variant === 'link' && solved.solution?.sources.length);
  const previous = puzzle.id;
  act('host', 'rematch');
  act('host', 'start');
  assert.notEqual(room.connections!.puzzle!.id, previous);
});

test('sixteen terms are opaque and become four evidenced groups with persistent partial progress', () => {
  const { room, state, act, current } = setup(true);
  act('host', 'settings', { connectionSettings: { variant: 'groups', difficulty: 'standard' } });
  act('host', 'start');
  const puzzle = state.puzzle!;
  assert.ok(puzzle.variant === 'groups');
  const board = groupBoards[puzzle.id];
  const terms = (relation: GroupRelation) => puzzle.terms.filter(
    term => board.entries.find(entry => entry.id === term.entry)!.relations.includes(relation)).map(term => term.id);
  const [a, b, c, d] = board.groups.map(terms);
  const displayed = current('host').puzzle;
  assert.equal(displayed?.terms.length, 16);
  assert.ok(displayed?.terms.every(term => typeof term !== 'string' && !('relations' in term) && !('source' in term) && /^[a-f0-9-]{36}$/.test(term.id)));
  assert.equal(displayed?.solution, null);
  assert.throws(() => act('host', 'answer', { terms: a.slice(0, 3) }), /connections.chooseFour/);
  assert.throws(() => act('host', 'answer', { terms: [a[0], a[0], a[1], a[2]] }), /connections.chooseFour/);
  act('host', 'hint');
  assert.deepEqual(current('friend').puzzle?.hint, []);
  const wrong = [a[0], a[1], b[0], b[1]];
  act('host', 'answer', { terms: wrong });
  assert.throws(() => act('host', 'answer', { terms: [...wrong].reverse() }), /connections.duplicate/);
  act('host', 'answer', { terms: a });
  assert.equal(current('host').puzzle?.terms.length, 12);
  assert.equal(current('friend').puzzle?.terms.length, 16);
  join(room, 'host', 'Host');
  const after = current('host').puzzle;
  assert.ok(after?.variant === 'groups' && after.solved.length === 1);
  assert.throws(() => act('host', 'answer', { terms: a }), /connections.chooseFour/);
  act('host', 'answer', { terms: b });
  act('host', 'answer', { terms: c });
  act('host', 'answer', { terms: d });
  assert.equal(room.phase, 'voting');
  act('friend', 'answer', { terms: d });
  assert.equal(tickConnections(room, state.deadline - 1), false);
  assert.equal(tickConnections(room, state.deadline), true);
  assert.deepEqual(room.players.map(player => player.score), [6, 2]);
  const result = current('friend').puzzle;
  assert.ok(result?.variant === 'groups' && result.solution?.length === 4);
  assert.ok(result.solution.every(group => group.sources.length && group.copy.de.reason && group.copy.en.reason));
});

test('passing records partial results, and abortion clears the round without recording scores', () => {
  const { room, act, current } = setup(true);
  act('host', 'start');
  act('friend', 'pass');
  assert.equal(current('host').completed, 1);
  act('host', 'abort');
  assert.equal(room.phase, 'aborted');
  assert.equal(current('host').puzzle, null);
  assert.equal(room.history.length, 0);
  act('host', 'rematch');
  act('host', 'start');
  act('friend', 'pass');
  act('host', 'leave');
  assert.equal(room.phase, 'finished');
  assert.equal(room.history[0].scores[0].score, 0);
});
