import { AppError } from '../domain';
import { genreNotes as notesDE } from '../i18n/genre-notes.de';
import { genreNotes as notesEN } from '../i18n/genre-notes.en';
import { fail, roomSummary, type Action, type Room } from './game';
import { genreLengths, scoredDifficulty, type ScoredDifficulty } from './game-options';
import { genreDeck, genreScore, type GenreQuestion } from './genre-cards';
import type { GenreId } from './genre-options';
import { submittedVideo, watchURL } from './room-video';
import { allAnswered, beginScoredMatch, completeScoredRound, leaveScoredRoom, openTimedRound } from './scored-round';

type Settings = { difficulty: ScoredDifficulty; rounds: number };
type GenreAction = Action & { genreSettings?: Settings; genres?: GenreId[]; video?: string; official?: boolean };
type Score = ReturnType<typeof genreScore>;
type Sample = { videoId: string; owner: string };

export type Detective = {
  settings: Settings;
  deck: GenreQuestion[];
  moves: Record<string, GenreId[]>;
  outcomes: Record<string, Score | null>[];
  deadline: number;
  sample?: Sample;
  sampleBlocked: boolean;
};

const empty = (settings: Settings): Detective => ({
  settings, deck: [], moves: {}, outcomes: [], deadline: 0, sampleBlocked: false,
});
export function enableDetective(room: Room) {
  room.detective = empty({ difficulty: 'standard', rounds: 5 });
}

function next(room: Room, state: Detective, now: number) {
  delete state.sample;
  state.sampleBlocked = false;
  openTimedRound(room, state, state.settings.difficulty === 'expert' ? 60 : 90, now);
}

function reveal(room: Room, state: Detective) {
  const { options } = state.deck[room.roundIndex];
  const outcomes: Record<string, Score | null> = {};
  for (const player of room.players) {
    const pick = state.moves[player.id];
    const score = pick ? genreScore(options, pick) : null;
    player.score += score?.points ?? 0;
    outcomes[player.id] = score;
  }
  state.outcomes.push(outcomes);
  delete state.sample;
  state.moves = {};
  completeScoredRound(room, state.settings.rounds);
}

export function tickDetective(room: Room, now = Date.now()) {
  const state = room.detective!;
  if (room.phase !== 'voting' || now < state.deadline) return false;
  reveal(room, state);
  return true;
}

export function actDetective(room: Room, id: string, input: GenreAction, now = Date.now()) {
  const state = room.detective!;
  fail(room.players.some(player => player.id === id), 'error.member', 403);
  if (input.action === 'leave') {
    leaveScoredRoom(room, state.moves, id);
    if (state.sample?.owner === id) delete state.sample;
    if (!room.players.length && (room.phase === 'voting' || room.phase === 'reveal')) {
      room.detective = empty(state.settings);
      room.roundIndex = -1;
      room.phase = 'aborted';
    } else if (room.phase === 'voting' && allAnswered(room, state.moves)) reveal(room, state);
    return;
  }
  fail(input.match === room.match, 'error.staleGame');
  if (input.action === 'answer' || input.action === 'submit' || input.action === 'report-link') {
    fail(room.phase === 'voting' && now < state.deadline, 'error.roundClosed');
    fail(input.round === room.roundIndex, 'error.staleRound');
    const card = state.deck[room.roundIndex];
    if (input.action === 'submit') {
      fail(card.song && !state.sampleBlocked && !state.sample, 'genre.sampleUnavailable', 409);
      state.sample = { videoId: submittedVideo(input.video, input.official), owner: id };
      return;
    }
    if (input.action === 'report-link') {
      fail(state.sample && input.answer === state.sample.videoId, 'genre.sampleUnavailable', 409);
      delete state.sample;
      state.sampleBlocked = true;
      return;
    }
    fail(!Object.hasOwn(state.moves, id), 'error.alreadyAnswered');
    const picks = input.genres;
    fail(picks?.length, 'genre.pickAtLeastOne', 400);
    fail(picks && new Set(picks).size === picks.length &&
      picks.every(genre => card.options.some(option => option.genre === genre)), 'error.choiceInvalid', 400);
    state.moves[id] = picks!;
    if (allAnswered(room, state.moves)) reveal(room, state);
    return;
  }
  fail(room.host === id, 'error.hostOnly', 403);
  switch (input.action) {
    case 'settings': {
      fail(room.phase === 'lobby', 'error.settingsLobby');
      const settings = input.genreSettings;
      fail(settings && scoredDifficulty.includes(settings.difficulty) &&
        genreLengths.some(rounds => rounds === settings.rounds), 'error.settingsInvalid', 400);
      state.settings = settings!;
      return;
    }
    case 'start': {
      fail(room.phase === 'lobby', 'error.gameRunning');
      const deck = genreDeck(state.settings.difficulty, state.settings.rounds);
      fail(deck.length === state.settings.rounds, 'genre.notEnough', 409, { count: deck.length });
      state.deck = deck;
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
      room.detective = empty(state.settings);
      room.roundIndex = -1;
      room.phase = 'aborted';
      return;
    case 'rematch':
      fail(room.phase === 'aborted' || room.phase === 'finished', 'error.gameNotFinished');
      room.detective = empty(state.settings);
      room.roundIndex = -1;
      room.phase = 'lobby';
      return;
    default:
      throw new AppError(400, 'error.actionUnknown');
  }
}

export function detectiveView(room: Room, id: string, now = Date.now()) {
  fail(room.players.some(player => player.id === id), 'error.member', 403);
  const state = room.detective!, question = state.deck[room.roundIndex];
  const current = room.phase === 'voting' && question ? {
    id: question.id, artist: question.artist, song: question.song,
    options: question.options.map(option => option.genre),
    features: state.settings.difficulty === 'standard' ? { de: notesDE[question.id].features, en: notesEN[question.id].features } : null,
    penalty: genreScore(question.options, []).penalty,
  } : null;
  const outcomes = state.outcomes.map((results, index) => {
    const card = state.deck[index];
    return { card, own: results[id] ?? null, available: genreScore(card.options, []).available,
      reason: { de: notesDE[card.id].reason, en: notesEN[card.id].reason } };
  });
  const sample = state.sample && current && now < state.deadline ?
    { id: state.sample.videoId, url: watchURL(state.sample.videoId) } : null;
  return { ...roomSummary(room, now), mode: 'genre-detective' as const, detective: {
    settings: state.settings, deadline: state.deadline, current, outcomes,
    answered: Object.keys(state.moves).length, own: state.moves[id],
    sample, sampleBlocked: state.sampleBlocked,
  } };
}

export function revealedGenreCard(room: Room, id: string, cardId: string) {
  fail(room.players.some(player => player.id === id), 'error.member', 403);
  const state = room.detective;
  const card = state?.deck.slice(0, state.outcomes.length).find(question => question.id === cardId);
  if (!card) throw new AppError(404, 'genre.cardNotFound');
  return card;
}
