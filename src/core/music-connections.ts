import { AppError } from '../domain';
import * as de from '../i18n/connection-puzzles.de';
import * as en from '../i18n/connection-puzzles.en';
import { groupBoards, links, type GroupBoardId, type GroupRelation, type LinkId } from './connection-puzzles';
import { fail, roomSummary, shuffle, type Action, type Room } from './game';
import { connectionVariants, scoredDifficulty, type ConnectionVariant, type ScoredDifficulty } from './game-options';
import { beginScoredMatch, completeScoredRound, leaveScoredRoom, openTimedRound } from './scored-round';

type Settings = { variant: ConnectionVariant; difficulty: ScoredDifficulty };
type ConnectionAction = Action & { connectionSettings?: Settings; terms?: string[] };
type Puzzle = { variant: 'link'; id: LinkId; choices: { id: string; index: number }[] } |
  { variant: 'groups'; id: GroupBoardId; terms: { id: string; entry: string }[] };
type Move = {
  solved: GroupRelation[];
  tried: string[];
  hinted: boolean;
  hints: GroupRelation[];
  done: boolean;
  correct: boolean;
  last?: 'correct' | 'wrong';
};
export type Connections = {
  settings: Settings;
  previous?: LinkId | GroupBoardId;
  puzzle?: Puzzle;
  moves: Record<string, Move>;
  deadline: number;
};

const empty = (settings: Settings, previous?: Connections['previous']): Connections =>
  ({ settings, previous, moves: {}, deadline: 0 });
const emptyMove = (): Move => ({ solved: [], tried: [], hinted: false, hints: [], done: false, correct: false });
export function enableConnections(room: Room) {
  room.connections = empty({ variant: 'link', difficulty: 'standard' });
}

function limits(settings: Settings) {
  const expert = settings.difficulty === 'expert';
  return settings.variant === 'link' ? { tries: expert ? 2 : 3, hints: 1, seconds: expert ? 90 : 120 } :
    { tries: expert ? 3 : 4, hints: expert ? 1 : 2, seconds: expert ? 180 : 240 };
}

function draw(settings: Settings, previous: Connections['previous']): Puzzle {
  if (settings.variant === 'link') {
    const ids = (Object.keys(links) as LinkId[]).filter(id => id !== previous && links[id].difficulty === settings.difficulty);
    return { variant: 'link', id: shuffle(ids)[0],
      choices: shuffle([0, 1, 2, 3]).map(index => ({ index, id: crypto.randomUUID() })) };
  }
  const ids = (Object.keys(groupBoards) as GroupBoardId[]).filter(id => id !== previous && groupBoards[id].difficulty === settings.difficulty);
  const id = shuffle(ids)[0];
  return { variant: 'groups', id, terms: shuffle(groupBoards[id].entries.map(({ id: entry }) => ({ entry, id: crypto.randomUUID() }))) };
}

function finish(room: Room, state: Connections) {
  for (const player of room.players) {
    const move = state.moves[player.id] ?? emptyMove();
    const base = state.settings.variant === 'link' ? (move.correct ? 4 : 0) : move.solved.length * 2;
    player.score = Math.max(0, base - move.tried.length - move.hints.length - Number(move.hinted));
  }
  completeScoredRound(room, 1);
}

export function tickConnections(room: Room, now = Date.now()) {
  const state = room.connections!;
  if (room.phase !== 'voting' || now < state.deadline) return false;
  finish(room, state);
  return true;
}

function settle(room: Room, state: Connections) {
  if (room.players.every(player => state.moves[player.id]?.done)) finish(room, state);
}

function cancel(room: Room, state: Connections) {
  room.connections = empty(state.settings, state.puzzle?.id ?? state.previous);
  room.roundIndex = -1;
  room.phase = 'aborted';
}

function moveLink(puzzle: Extract<Puzzle, { variant: 'link' }>, move: Move, input: ConnectionAction, maxTries: number) {
  const choice = puzzle.choices.find(choice => choice.id === input.answer);
  fail(choice, 'error.choiceInvalid', 400);
  if (choice!.index === 0) {
    move.correct = true;
    move.done = true;
    move.last = 'correct';
    return;
  }
  fail(!move.tried.includes(choice!.id), 'connections.duplicate');
  move.tried.push(choice!.id);
  move.last = 'wrong';
  move.done = move.tried.length >= maxTries;
}

function moveGroups(puzzle: Extract<Puzzle, { variant: 'groups' }>, move: Move, input: ConnectionAction, maxTries: number) {
  const terms = input.terms ?? [];
  fail(terms.length === 4 && new Set(terms).size === 4, 'connections.chooseFour', 400);
  const board = groupBoards[puzzle.id];
  const entries = terms.map(id => board.entries.find(entry => entry.id === puzzle.terms.find(term => term.id === id)?.entry));
  fail(entries.every(entry => entry && !entry.relations.some(relation => move.solved.includes(relation))), 'connections.chooseFour', 400);
  const relation = board.groups.find(relation => entries.every(entry => entry?.relations.includes(relation)));
  if (relation) {
    move.solved.push(relation);
    move.last = 'correct';
    move.correct = move.solved.length === board.groups.length;
    move.done = move.correct;
    return;
  }
  const key = [...terms].sort().join('/');
  fail(!move.tried.includes(key), 'connections.duplicate');
  move.tried.push(key);
  move.last = 'wrong';
  move.done = move.tried.length >= maxTries;
}

export function actConnections(room: Room, id: string, input: ConnectionAction, now = Date.now()) {
  const state = room.connections!;
  fail(room.players.some(player => player.id === id), 'error.member', 403);
  if (input.action === 'leave') {
    leaveScoredRoom(room, state.moves, id);
    if (room.phase === 'voting') {
      if (!room.players.length) cancel(room, state);
      else settle(room, state);
    }
    return;
  }
  fail(input.match === room.match, 'error.staleGame');
  if (input.action === 'answer' || input.action === 'hint' || input.action === 'pass') {
    fail(input.round === room.roundIndex, 'error.staleRound');
    fail(room.phase === 'voting' && now < state.deadline, 'error.roundClosed');
    const move = state.moves[id] ?? emptyMove(), puzzle = state.puzzle!;
    const { hints, tries } = limits(state.settings);
    fail(!move.done, 'error.alreadyAnswered');
    if (input.action === 'pass') move.done = true;
    else if (input.action === 'hint') {
      if (puzzle.variant === 'link') {
        fail(!move.hinted, 'connections.hintsUsed');
        move.hinted = true;
      } else {
        const group = groupBoards[puzzle.id].groups.find(group => !move.solved.includes(group) && !move.hints.includes(group));
        fail(group && move.hints.length < hints, 'connections.hintsUsed');
        move.hints.push(group!);
      }
    } else if (puzzle.variant === 'link') moveLink(puzzle, move, input, tries);
    else moveGroups(puzzle, move, input, tries);
    state.moves[id] = move;
    settle(room, state);
    return;
  }
  fail(room.host === id, 'error.hostOnly', 403);
  switch (input.action) {
    case 'settings': {
      fail(room.phase === 'lobby', 'error.settingsLobby');
      const settings = input.connectionSettings;
      fail(settings && connectionVariants.includes(settings.variant) && scoredDifficulty.includes(settings.difficulty), 'error.settingsInvalid', 400);
      state.settings = settings!;
      return;
    }
    case 'start':
      fail(room.phase === 'lobby', 'error.gameRunning');
      state.puzzle = draw(state.settings, state.previous);
      beginScoredMatch(room);
      openTimedRound(room, state, limits(state.settings).seconds, now);
      return;
    case 'abort':
      fail(room.phase === 'voting', 'error.roundClosed');
      cancel(room, state);
      return;
    case 'rematch':
      fail(room.phase === 'finished' || room.phase === 'aborted', 'error.gameNotFinished');
      room.connections = empty(state.settings, state.puzzle?.id ?? state.previous);
      room.roundIndex = -1;
      room.phase = 'lobby';
      return;
    default:
      throw new AppError(400, 'error.actionUnknown');
  }
}

function groupSolution(board: GroupBoardId, relation: GroupRelation) {
  const entries = groupBoards[board].entries.filter(entry => entry.relations.includes(relation));
  return {
    copy: { de: de.connectionGroups[relation], en: en.connectionGroups[relation] },
    terms: entries.map(entry => entry.term),
    sources: [...new Set(entries.map(entry => entry.source))],
  };
}

export function connectionsView(room: Room, id: string, now = Date.now()) {
  fail(room.players.some(player => player.id === id), 'error.member', 403);
  const state = room.connections!, move = state.moves[id] ?? emptyMove();
  const data = state.puzzle, finished = room.phase === 'finished';
  const { tries, hints } = limits(state.settings);
  function displayLink(puzzle: Extract<Puzzle, { variant: 'link' }>) {
    const { terms, sources } = links[puzzle.id];
    const german = de.connectionLinks[puzzle.id], english = en.connectionLinks[puzzle.id];
    const deOptions = [german.answer, ...german.alternatives], enOptions = [english.answer, ...english.alternatives];
    return {
      variant: 'link' as const, terms,
      prompt: { de: german.prompt, en: english.prompt },
      hint: move.hinted ? { de: german.hint, en: english.hint } : null,
      choices: puzzle.choices.map(({ id, index }) => ({
        id, label: { de: deOptions[index], en: enOptions[index] }, tried: move.tried.includes(id),
      })),
      solution: finished ? { de: { answer: german.answer, reason: german.reason },
        en: { answer: english.answer, reason: english.reason }, sources } : null,
    };
  }
  function displayGroups(puzzle: Extract<Puzzle, { variant: 'groups' }>) {
    const board = groupBoards[puzzle.id];
    const matching = (relation: GroupRelation) => board.entries.find(entry => entry.relations.includes(relation))!;
    return {
      variant: 'groups' as const, prompt: { de: de.connectionBoards[puzzle.id], en: en.connectionBoards[puzzle.id] },
      terms: puzzle.terms.flatMap(({ id, entry }) => {
        const item = board.entries.find(candidate => candidate.id === entry)!;
        return item.relations.some(relation => move.solved.includes(relation)) ? [] : [{ id, label: item.term }];
      }),
      hint: move.hints.map(relation => ({ label: { de: de.connectionGroups[relation].label, en: en.connectionGroups[relation].label },
        example: matching(relation).term })),
      solved: move.solved.map(relation => {
        const { copy, terms } = groupSolution(puzzle.id, relation);
        return { label: { de: copy.de.label, en: copy.en.label }, terms };
      }),
      solution: finished ? board.groups.map(relation => groupSolution(puzzle.id, relation)) : null,
    };
  }
  const puzzle = !data ? null : data.variant === 'link' ? displayLink(data) : displayGroups(data);
  return { ...roomSummary(room, now), mode: 'music-connections' as const, connections: {
    settings: state.settings, deadline: state.deadline, puzzle, own: {
      done: move.done, last: move.last, tries: tries - move.tried.length,
      hints: hints - (move.hints.length + Number(move.hinted)),
    },
    completed: room.players.filter(player => state.moves[player.id]?.done).length,
  } };
}
