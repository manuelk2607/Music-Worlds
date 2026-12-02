import { AppError } from '../domain';
import { fail, roomSummary, shuffle, type Action, type Room } from './game';
import { jeopardySizes, jeopardyTimers, type JeopardyCategory } from './game-options';
import { jeopardyBoard, jeopardyQuestion, matchesJeopardyText, type JeopardyQuestionId } from './jeopardy-questions';
import { beginScoredMatch, completeScoredRound, leaveScoredRoom } from './scored-round';

type Settings = { categories: number; seconds: number };
type JeopardyAction = Action & {
  jeopardySettings?: Settings;
  tile?: { category: JeopardyCategory; points: number };
};
type Team = { members: string[]; score: number };
type Result = 'correct' | 'incorrect' | 'passed' | 'expired';
type Turn = {
  question: JeopardyQuestionId;
  choices: { id: string; index: number }[];
  deadline: number | null;
};
export type Jeopardy = {
  settings: Settings;
  board: ReturnType<typeof jeopardyBoard>;
  teams: Team[];
  active: number;
  current?: Turn;
  outcomes: { question: JeopardyQuestionId; team: number; result: Result; points: number }[];
};

const empty = (settings: Settings): Jeopardy => ({ settings, board: [], teams: [], active: 0, outcomes: [] });
export function enableJeopardy(room: Room) {
  room.jeopardy = empty({ categories: 4, seconds: 60 });
}

function next(room: Room, state: Jeopardy) {
  const other = 1 - state.active;
  if (state.teams[other]?.members.length) state.active = other;
  room.phase = 'selecting';
}

function reveal(room: Room, state: Jeopardy, result: Result) {
  const question = state.current!.question;
  const points = result === 'correct' ? jeopardyQuestion(question).points : 0;
  const team = state.teams[state.active];
  team.score += points;
  for (const player of room.players) {
    if (team.members.includes(player.id)) player.score = team.score;
  }
  state.outcomes.push({ question, team: state.active, result, points });
  delete state.current;
  completeScoredRound(room, state.board.reduce((total, column) => total + column.tiles.length, 0));
}

function abort(room: Room, state: Jeopardy) {
  room.jeopardy = empty(state.settings);
  room.roundIndex = -1;
  room.phase = 'aborted';
}

export function tickJeopardy(room: Room, now = Date.now(), absent: readonly string[] = []) {
  const state = room.jeopardy!;
  if (room.phase !== 'selecting' && room.phase !== 'voting') return false;
  const onlineOpponent = state.teams[1 - state.active]?.members.some(id => !absent.includes(id));
  const absentTeam = onlineOpponent && state.teams[state.active].members.every(id => absent.includes(id));
  if (room.phase === 'selecting') {
    if (!absentTeam) return false;
    next(room, state);
    return true;
  }
  const deadline = state.current!.deadline;
  if (!absentTeam && (deadline === null || now < deadline)) return false;
  reveal(room, state, 'expired');
  return true;
}

export function actJeopardy(room: Room, id: string, input: JeopardyAction, now = Date.now()) {
  const state = room.jeopardy!;
  fail(room.players.some(player => player.id === id), 'error.member', 403);
  if (input.action === 'leave') {
    leaveScoredRoom(room, {}, id);
    for (const team of state.teams) team.members = team.members.filter(member => member !== id);
    const playing = room.phase === 'selecting' || room.phase === 'voting' || room.phase === 'reveal';
    if (!playing) return;
    if (!room.players.length) abort(room, state);
    else if (!state.teams[state.active].members.length) {
      if (room.phase === 'voting') reveal(room, state, 'passed');
      else if (room.phase === 'selecting') next(room, state);
    }
    return;
  }
  fail(input.match === room.match, 'error.staleGame');
  if (input.action === 'pick' || input.action === 'answer' || input.action === 'pass') {
    fail(input.round === room.roundIndex, 'error.staleRound');
    fail(state.teams[state.active]?.members.includes(id), 'jeopardy.turnOnly', 403);
    if (input.action === 'pick') {
      fail(room.phase === 'selecting', 'jeopardy.boardClosed');
      const tile = state.board.find(column => column.category === input.tile?.category)?.tiles
        .find(tile => tile.points === input.tile?.points);
      fail(tile && !state.outcomes.some(result => result.question === tile.question), 'jeopardy.tileUnavailable');
      const question = tile!.question;
      const format = jeopardyQuestion(question).format;
      const choices = format === 'choice' ? shuffle([0, 1, 2, 3]).map(index => ({ index, id: crypto.randomUUID() })) : [];
      const deadline = state.settings.seconds ? Math.min(room.expires, now + 1000 * state.settings.seconds) : null;
      state.current = { question, choices, deadline };
      room.roundIndex++;
      room.phase = 'voting';
      return;
    }
    fail(room.phase === 'voting' && state.current, 'error.roundClosed');
    const current = state.current!;
    fail(current.deadline === null || now < current.deadline, 'error.deadline');
    if (input.action === 'pass') {
      reveal(room, state, 'passed');
      return;
    }
    const answer = input.answer?.trim();
    fail(answer && answer.length <= 180, 'error.answerInvalid', 400);
    const question = jeopardyQuestion(current.question);
    if (question.format === 'choice') {
      const choice = current.choices.find(choice => choice.id === answer);
      fail(choice, 'error.choiceInvalid', 400);
      reveal(room, state, choice!.index === 0 ? 'correct' : 'incorrect');
    } else {
      reveal(room, state, matchesJeopardyText(current.question, answer!) ? 'correct' : 'incorrect');
    }
    return;
  }
  fail(room.host === id, 'error.hostOnly', 403);
  switch (input.action) {
    case 'settings': {
      fail(room.phase === 'lobby', 'error.settingsLobby');
      const settings = input.jeopardySettings;
      fail(settings && jeopardySizes.some(size => size === settings.categories) &&
        jeopardyTimers.some(seconds => seconds === settings.seconds), 'error.settingsInvalid', 400);
      state.settings = settings!;
      return;
    }
    case 'start': {
      fail(room.phase === 'lobby', 'error.gameRunning');
      state.board = jeopardyBoard(state.settings.categories);
      const sides = Math.min(2, room.players.length);
      state.teams = Array.from({ length: sides }, (_, index) => ({
        members: room.players.filter((_, position) => position % sides === index).map(player => player.id), score: 0,
      }));
      beginScoredMatch(room);
      room.phase = 'selecting';
      return;
    }
    case 'next':
      fail(room.phase === 'reveal' && input.round === room.roundIndex, 'error.roundIncomplete');
      next(room, state);
      return;
    case 'abort':
      fail(room.phase === 'selecting' || room.phase === 'voting' || room.phase === 'reveal', 'error.roundClosed');
      abort(room, state);
      return;
    case 'rematch':
      fail(room.phase === 'finished' || room.phase === 'aborted', 'error.gameNotFinished');
      room.jeopardy = empty(state.settings);
      room.roundIndex = -1;
      room.phase = 'lobby';
      return;
    default:
      throw new AppError(400, 'error.actionUnknown');
  }
}

export function jeopardyView(room: Room, id: string, now = Date.now()) {
  fail(room.players.some(player => player.id === id), 'error.member', 403);
  const state = room.jeopardy!;
  const board = state.board.map(({ category, tiles }) => ({
    category, tiles: tiles.map(({ points, question }) => ({
      points, used: state.outcomes.some(result => result.question === question),
    })),
  }));
  const { current } = state;
  function displayQuestion(turn: Turn) {
    const { category, points, format, copy } = jeopardyQuestion(turn.question);
    const labels = (language: 'de' | 'en') => [copy[language].answer, ...(copy[language].alternatives ?? [])];
    return {
      category, points, format, deadline: turn.deadline,
      prompt: { de: copy.de.prompt, en: copy.en.prompt },
      choices: turn.choices.map(({ id, index }) => ({ id, label: { de: labels('de')[index], en: labels('en')[index] } })),
    };
  }
  const outcomes = state.outcomes.map(({ question, ...result }) => {
    const { category, copy, source } = jeopardyQuestion(question);
    return { ...result, category, source, copy: {
      de: { prompt: copy.de.prompt, solution: copy.de.answer, reason: copy.de.reason },
      en: { prompt: copy.en.prompt, solution: copy.en.answer, reason: copy.en.reason },
    } };
  });
  return { ...roomSummary(room, now), mode: 'music-jeopardy' as const, jeopardy: {
    settings: state.settings, board, active: state.active, teams: state.teams, outcomes,
    canPlay: state.teams[state.active]?.members.includes(id) ?? false,
    current: current ? displayQuestion(current) : null,
  } };
}
