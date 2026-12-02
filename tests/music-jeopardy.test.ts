import assert from 'node:assert/strict';
import test from 'node:test';
import { createRoom, join } from '../src/core/game';
import { jeopardyCategories, jeopardyTiers, type JeopardyCategory } from '../src/core/game-options';
import { jeopardyBoard, jeopardyQuestion, jeopardyQuestionIds, matchesJeopardyText } from '../src/core/jeopardy-questions';
import { actJeopardy, enableJeopardy, jeopardyView, tickJeopardy } from '../src/core/music-jeopardy';

const now = 15_000;

function setup(players: string[] = []) {
  const room = createRoom('ABCD2345', 'host', 'Host', now);
  for (const id of players) join(room, id, id, now);
  enableJeopardy(room);
  const act = (id: string, action: string, options: Partial<Parameters<typeof actJeopardy>[2]> = {}, at = now) =>
    actJeopardy(room, id, { action, match: room.match, round: room.roundIndex, ...options }, at);
  return { room, state: room.jeopardy!, act };
}

test('the verified pool covers all tiers and categories, with identical question formats in both languages', () => {
  const categories = jeopardyBoard(6);
  assert.deepEqual(categories.map(column => column.category).sort(), [...jeopardyCategories].sort());
  for (const column of categories) {
    assert.deepEqual(column.tiles.map(tile => tile.points), [...jeopardyTiers]);
    for (const tile of column.tiles) {
      const question = jeopardyQuestion(tile.question);
      assert.equal(question.category, column.category);
      assert.equal(question.points, tile.points);
      assert.equal(new URL(question.source).protocol, 'https:');
      for (const copy of Object.values(question.copy)) {
        assert.ok(copy.prompt.length > 10);
        assert.ok(copy.reason.length > 10);
        assert.ok(copy.answer.length > 2);
        if (question.format === 'choice') {
          assert.ok(copy.alternatives);
          assert.equal(new Set([copy.answer, ...copy.alternatives]).size, 4);
        } else {
          assert.equal('alternatives' in copy, false);
          assert.equal(matchesJeopardyText(tile.question, copy.answer), true);
        }
      }
    }
  }
  assert.equal(jeopardyQuestionIds.length, 18);
  assert.equal(matchesJeopardyText('dub', '  DUB-Reggae!'), true);
  assert.equal(matchesJeopardyText('midi', 'Musical Instrument Digital Interface'), true);
  assert.equal(matchesJeopardyText('midi', 'MIDI is probably correct'), false);
  assert.equal(matchesJeopardyText('midi', '???'), false);
});

test('only the active team may pick and answer, with one shared score and stable private choices', () => {
  const { room, state, act } = setup(['guest', 'third']);
  assert.throws(() => act('guest', 'start'), /error.hostOnly/);
  assert.throws(() => act('host', 'settings', { jeopardySettings: { categories: 5, seconds: 45 } }), /error.settingsInvalid/);
  act('host', 'settings', { jeopardySettings: { categories: 6, seconds: 60 } });
  act('host', 'start');
  const tile = { category: 'history' as const, points: 100 };
  const board = jeopardyView(room, 'host').jeopardy;
  assert.equal(board.current, null);
  assert.ok(board.board.every(column => column.tiles.every(tile => Object.keys(tile).length === 2)));
  assert.throws(() => act('guest', 'pick', { tile }), /jeopardy.turnOnly/);
  assert.throws(() => act('host', 'pick', { tile: { ...tile, points: 500 } }), /jeopardy.tileUnavailable/);
  act('third', 'pick', { tile });
  const question = jeopardyView(room, 'guest').jeopardy.current!;
  assert.equal(question.deadline, now + 60_000);
  assert.equal(question.choices.length, 4);
  assert.ok(question.choices.every(choice => !('index' in choice)));
  assert.ok(!('copy' in question) && !('source' in question) && !('solution' in question));
  assert.throws(() => act('guest', 'answer', { answer: question.choices[0].id }), /jeopardy.turnOnly/);
  assert.throws(() => act('third', 'answer', { answer: 'Thomas Edison' }), /error.choiceInvalid/);
  join(room, 'third', 'third');
  assert.deepEqual(jeopardyView(room, 'third').jeopardy.current?.choices, question.choices);
  assert.throws(() => join(room, 'new', 'new'), /error.joinLobby/);
  const correct = state.current!.choices.find(choice => choice.index === 0)!.id;
  act('host', 'answer', { answer: correct });
  assert.throws(() => act('third', 'answer', { answer: correct }), /error.roundClosed/);
  assert.deepEqual(room.players.map(player => player.score), [100, 0, 100]);
  const outcome = jeopardyView(room, 'guest').jeopardy.outcomes[0];
  assert.equal(outcome.points, 100);
  assert.equal(outcome.copy.en.solution, 'Thomas Edison');
  assert.match(outcome.copy.de.reason, /Walze/);
  assert.match(outcome.source, /loc.gov/);
  act('host', 'next');
  assert.equal(jeopardyView(room, 'guest').jeopardy.canPlay, true);
  assert.throws(() => act('guest', 'pick', { tile }), /jeopardy.tileUnavailable/);
});

test('an untimed solo board accepts text and choices, records only answers resolved and supports rematch', () => {
  const { room, state, act } = setup();
  act('host', 'settings', { jeopardySettings: { categories: 2, seconds: 0 } });
  act('host', 'start');
  let score = 0;
  for (const column of state.board) {
    for (const tile of column.tiles) {
      act('host', 'pick', { tile: { category: column.category, points: tile.points } });
      assert.equal(tickJeopardy(room, now + 120_000), false);
      assert.equal(jeopardyView(room, 'host').jeopardy.current?.deadline, null);
      if (tile.points === 100) act('host', 'pass');
      else {
        const answer = tile.points === 300 ? jeopardyQuestion(tile.question).copy.en.answer :
          state.current!.choices.find(choice => choice.index === 0)!.id;
        act('host', 'answer', { answer }, now + 120_000);
        score += tile.points;
      }
      if (state.outcomes.length < 6) act('host', 'next');
    }
  }
  assert.equal(room.phase, 'finished');
  assert.equal(score, 1000);
  assert.equal(room.history[0].scores[0].score, score);
  assert.equal(state.outcomes.filter(outcome => outcome.result === 'passed').length, 2);
  assert.equal(jeopardyView(room, 'host').jeopardy.board.flatMap(column => column.tiles).every(tile => tile.used), true);
  const finished = room.match;
  act('host', 'rematch');
  act('host', 'start');
  assert.notEqual(room.match, finished);
  assert.equal(room.history.length, 1);
  assert.equal(room.players[0].score, 0);
  assert.equal(room.jeopardy!.settings.seconds, 0);
});

test('stale teams, elapsed deadlines and departures progress the game without awarding points', () => {
  const { room, state, act } = setup(['guest']);
  act('host', 'settings', { jeopardySettings: { categories: 2, seconds: 30 } });
  act('host', 'start');
  assert.equal(tickJeopardy(room, now, ['host', 'guest']), false);
  assert.equal(tickJeopardy(room, now, ['host']), true);
  const category: JeopardyCategory = state.board[0].category;
  act('guest', 'pick', { tile: { category, points: 100 } });
  assert.equal(tickJeopardy(room, now + 29_999), false);
  assert.throws(() => act('guest', 'answer', { answer: state.current!.choices[0].id }, now + 30_000), /error.deadline/);
  assert.equal(tickJeopardy(room, now + 30_000), true);
  assert.equal(state.outcomes[0].result, 'expired');
  act('host', 'next');
  act('host', 'pick', { tile: { category, points: 200 } });
  act('host', 'leave');
  assert.equal(room.host, 'guest');
  assert.equal(state.outcomes[1].result, 'passed');
  act('guest', 'next');
  act('guest', 'pick', { tile: { category, points: 300 } });
  act('guest', 'answer', { answer: 'This is wrong.' });
  assert.equal(state.outcomes[2].result, 'incorrect');
  assert.equal(room.players[0].score, 0);
  act('guest', 'abort');
  assert.equal(room.phase, 'aborted');
  assert.equal(room.jeopardy!.outcomes.length, 0);
  assert.equal(room.history.length, 0);
});
