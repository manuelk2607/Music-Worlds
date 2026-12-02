import { AppError } from '../domain';
import { comparisonDeck, type Comparison, type ComparisonFact } from './comparison-facts';
import { fail, roomSummary, type Action, type Room } from './game';
import { comparisonLengths, scoredDifficulty, type ScoredDifficulty } from './game-options';
import { allAnswered, awardStreak, beginScoredMatch, completeScoredRound, leaveScoredRoom, openTimedRound, type Streak } from './scored-round';

type Direction = 'lower' | 'higher';
type Settings = { difficulty: ScoredDifficulty; rounds: number };
type ComparisonAction = Action & { comparisonSettings?: Settings };
type Outcome = { answer: Direction | null; correct: boolean; points: number; streak: number };
export type Comparisons = {
  settings: Settings;
  deck: Comparison[];
  progress: Record<string, Streak>;
  moves: Record<string, Direction>;
  outcomes: Record<string, Outcome>[];
  deadline: number;
};

const empty = (settings: Settings): Comparisons => ({
  settings, deck: [], progress: {}, moves: {}, outcomes: [], deadline: 0,
});
export function enableComparisons(room: Room) {
  room.comparisons = empty({ difficulty: 'standard', rounds: 5 });
}

function direction(comparison: Comparison): Direction {
  return comparison.candidate.value > comparison.reference.value ? 'higher' : 'lower';
}
function next(room: Room, state: Comparisons, now: number) {
  openTimedRound(room, state, state.settings.difficulty === 'expert' ? 30 : 60, now);
}
function reveal(room: Room, state: Comparisons) {
  const expected = direction(state.deck[room.roundIndex]);
  const outcomes: Record<string, Outcome> = {};
  for (const player of room.players) {
    const answer = state.moves[player.id] ?? null;
    const correct = answer === expected, progress = state.progress[player.id];
    const points = awardStreak(progress, correct);
    player.score += points;
    outcomes[player.id] = { answer, correct, points, streak: progress.streak };
  }
  state.outcomes.push(outcomes);
  completeScoredRound(room, state.settings.rounds);
}

export function tickComparisons(room: Room, now = Date.now()) {
  const state = room.comparisons!;
  if (room.phase !== 'voting' || now < state.deadline) return false;
  reveal(room, state);
  return true;
}

export function actComparisons(room: Room, id: string, input: ComparisonAction, now = Date.now()) {
  const state = room.comparisons!;
  fail(room.players.some(player => player.id === id), 'error.member', 403);
  if (input.action === 'leave') {
    leaveScoredRoom(room, state.moves, id);
    if (!room.players.length && (room.phase === 'voting' || room.phase === 'reveal')) {
      room.comparisons = empty(state.settings);
      room.roundIndex = -1;
      room.phase = 'aborted';
    } else if (room.phase === 'voting' && allAnswered(room, state.moves)) reveal(room, state);
    return;
  }
  fail(input.match === room.match, 'error.staleGame');
  if (input.action === 'answer') {
    fail(room.phase === 'voting' && now < state.deadline, 'error.roundClosed');
    fail(input.round === room.roundIndex, 'error.staleRound');
    fail(!Object.hasOwn(state.moves, id), 'error.alreadyAnswered');
    if (input.answer !== 'lower' && input.answer !== 'higher') throw new AppError(400, 'error.choiceInvalid');
    state.moves[id] = input.answer;
    if (allAnswered(room, state.moves)) reveal(room, state);
    return;
  }
  fail(room.host === id, 'error.hostOnly', 403);
  switch (input.action) {
    case 'settings': {
      fail(room.phase === 'lobby', 'error.settingsLobby');
      const settings = input.comparisonSettings;
      fail(settings && scoredDifficulty.includes(settings.difficulty) &&
        comparisonLengths.some(rounds => rounds === settings.rounds), 'error.settingsInvalid', 400);
      state.settings = settings!;
      return;
    }
    case 'start': {
      fail(room.phase === 'lobby', 'error.gameRunning');
      const deck = comparisonDeck(state.settings.difficulty, state.settings.rounds);
      fail(deck.length === state.settings.rounds, 'compare.notEnough', 409, { count: deck.length });
      state.deck = deck;
      state.progress = Object.fromEntries(room.players.map(player => [player.id, { streak: 0, bestStreak: 0, correct: 0 }]));
      beginScoredMatch(room);
      next(room, state, now);
      return;
    }
    case 'next':
      fail(room.phase === 'reveal' && input.round === room.roundIndex, 'error.roundIncomplete');
      next(room, state, now);
      return;
    case 'abort':
      fail(room.phase === 'voting' || room.phase === 'reveal', 'error.roundClosed');
      room.comparisons = empty(state.settings);
      room.roundIndex = -1;
      room.phase = 'aborted';
      return;
    case 'rematch':
      fail(room.phase === 'aborted' || room.phase === 'finished', 'error.gameNotFinished');
      room.comparisons = empty(state.settings);
      room.roundIndex = -1;
      room.phase = 'lobby';
      return;
    default:
      throw new AppError(400, 'error.actionUnknown');
  }
}

const subject = ({ artist, title, market }: ComparisonFact) => ({ artist, title, market });
export function comparisonsView(room: Room, id: string, now = Date.now()) {
  fail(room.players.some(player => player.id === id), 'error.member', 403);
  const state = room.comparisons!, question = state.deck[room.roundIndex];
  const current = room.phase === 'voting' && question ? {
    metric: question.metric,
    reference: { ...subject(question.reference), value: question.reference.value },
    candidate: subject(question.candidate),
  } : null;
  const outcomes = state.outcomes.map((results, index) => {
    const comparison = state.deck[index];
    return { comparison, correct: direction(comparison), own: results[id] ?? null };
  });
  return { ...roomSummary(room, now), mode: 'higher-or-lower' as const, comparisons: {
    settings: state.settings, deadline: state.deadline, answered: Object.keys(state.moves).length, own: state.moves[id],
    current, outcomes,
    playerResults: room.phase === 'finished' ? room.players.map(player => ({
      id: player.id, name: player.name, score: player.score, correct: state.progress[player.id].correct,
      bestStreak: state.progress[player.id].bestStreak,
    })) : [],
  } };
}
