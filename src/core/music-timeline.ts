import { AppError } from '../domain';
import { fail, roomSummary, shuffle, type Action, type Room } from './game';
import { timelineDifficulty, timelineLengths, timelinePeriods } from './game-options';
import { timelineReleases, type TimelineRelease } from './timeline-releases';

type Settings = {
  period: typeof timelinePeriods[number];
  difficulty: typeof timelineDifficulty[number];
  rounds: number;
};
type TimelineAction = Action & { timelineSettings?: Settings };
type Progress = { board: number[]; streak: number; bestStreak: number; correct: number };
type Placement = { correct: boolean; points: number; streak: number; slot: number | null };
type Outcome = { release: TimelineRelease; own: Placement | null };
export type Timeline = {
  settings: Settings;
  releases: TimelineRelease[];
  progress: Record<string, Progress>;
  moves: Record<string, number>;
  outcomes: Record<string, Placement>[];
  deadline: number;
};

const initial = (settings: Settings): Timeline => ({
  settings, releases: [], progress: {}, moves: {}, outcomes: [], deadline: 0,
});
export function enableTimeline(r: Room) {
  r.timeline = initial({ period: 'all', difficulty: 'standard', rounds: 5 });
}

export function timelinePool(period: Settings['period']) {
  return timelineReleases.filter(release =>
    period === 'all' || (period === 'since1990' ? release.date >= '1990' : release.date.startsWith(period.slice(0, 3))));
}
export function fitsTimelineSlot(dates: readonly string[], target: string, slot: number) {
  return Number.isInteger(slot) && slot >= 0 && slot <= dates.length &&
    (slot === 0 || dates[slot - 1] <= target) && (slot === dates.length || target <= dates[slot]);
}
function next(r: Room, t: Timeline, now: number) {
  r.roundIndex++;
  r.phase = 'voting';
  t.moves = {};
  t.deadline = Math.min(r.expires, now + (t.settings.difficulty === 'expert' ? 30_000 : 60_000));
}
function reveal(r: Room, t: Timeline) {
  const target = t.releases[r.roundIndex + 1], placements: Record<string, Placement> = {};
  for (const player of r.players) {
    const index = t.moves[player.id], progress = t.progress[player.id];
    const correct = fitsTimelineSlot(progress.board.map(card => t.releases[card].date), target.date, index);
    progress.streak = correct ? progress.streak + 1 : 0;
    progress.bestStreak = Math.max(progress.bestStreak, progress.streak);
    if (correct) {
      progress.board.splice(index, 0, r.roundIndex + 1);
      progress.correct++;
    }
    const points = correct ? 2 + Number(progress.streak % 3 === 0) : 0;
    player.score += points;
    placements[player.id] = { correct, points, streak: progress.streak, slot: index ?? null };
  }
  t.outcomes.push(placements);
  if (r.roundIndex + 1 < t.settings.rounds) {
    r.phase = 'reveal';
    return;
  }
  r.phase = 'finished';
  r.history = [...r.history, { match: r.match, scores: structuredClone(r.players) }].slice(-10);
}
const allPlaced = (r: Room, t: Timeline) => r.players.every(player => Object.hasOwn(t.moves, player.id));

export function tickTimeline(r: Room, now = Date.now()) {
  const t = r.timeline!;
  if (r.phase !== 'voting' || now < t.deadline) return false;
  reveal(r, t);
  return true;
}

export function actTimeline(r: Room, id: string, a: TimelineAction, now = Date.now()) {
  const t = r.timeline!;
  fail(r.players.some(player => player.id === id), 'error.member', 403);
  if (a.action === 'leave') {
    r.players = r.players.filter(player => player.id !== id);
    if (r.host === id) r.host = r.players[0]?.id || '';
    delete t.moves[id];
    if (!r.players.length && (r.phase === 'voting' || r.phase === 'reveal')) {
      r.timeline = initial(t.settings);
      r.roundIndex = -1;
      r.phase = 'aborted';
    } else if (r.phase === 'voting' && allPlaced(r, t)) reveal(r, t);
    return;
  }
  fail(a.match === r.match, 'error.staleGame');
  if (a.action === 'answer') {
    fail(r.phase === 'voting' && now < t.deadline, 'error.roundClosed');
    fail(a.round === r.roundIndex, 'error.staleRound');
    fail(!Object.hasOwn(t.moves, id), 'error.alreadyAnswered');
    const slot = Number(a.answer);
    fail(a.answer && /^\d$/.test(a.answer) && slot <= t.progress[id].board.length, 'error.choiceInvalid', 400);
    t.moves[id] = slot;
    if (allPlaced(r, t)) reveal(r, t);
    return;
  }
  fail(r.host === id, 'error.hostOnly', 403);
  switch (a.action) {
    case 'settings': {
      fail(r.phase === 'lobby', 'error.settingsLobby');
      const s = a.timelineSettings;
      fail(s && timelinePeriods.includes(s.period) && timelineDifficulty.includes(s.difficulty) &&
        timelineLengths.some(rounds => rounds === s.rounds), 'error.settingsInvalid', 400);
      t.settings = s!;
      return;
    }
    case 'start': {
      fail(r.phase === 'lobby', 'error.gameRunning');
      const pool = timelinePool(t.settings.period);
      fail(pool.length >= t.settings.rounds + 1, 'timeline.notEnough', 409, { count: pool.length });
      t.releases = shuffle(pool).slice(0, t.settings.rounds + 1);
      t.progress = Object.fromEntries(r.players.map(player => [player.id, { board: [0], streak: 0, bestStreak: 0, correct: 0 }]));
      r.players.forEach(player => player.score = 0);
      r.match = crypto.randomUUID();
      r.roundIndex = -1;
      next(r, t, now);
      return;
    }
    case 'next':
      fail(r.phase === 'reveal' && a.round === r.roundIndex, 'error.roundIncomplete');
      next(r, t, now);
      return;
    case 'abort':
      fail(r.phase === 'voting' || r.phase === 'reveal', 'error.roundClosed');
      r.timeline = initial(t.settings);
      r.roundIndex = -1;
      r.phase = 'aborted';
      return;
    case 'rematch':
      fail(r.phase === 'aborted' || r.phase === 'finished', 'error.gameNotFinished');
      r.timeline = initial(t.settings);
      r.roundIndex = -1;
      r.phase = 'lobby';
      return;
    default:
      throw new AppError(400, 'error.actionUnknown');
  }
}

export function timelineView(r: Room, id: string, now = Date.now()) {
  fail(r.players.some(player => player.id === id), 'error.member', 403);
  const t = r.timeline!, progress = t.progress[id];
  const current = t.releases[r.roundIndex + 1];
  const outcomes: Outcome[] = t.outcomes.map((results, index) => ({ release: t.releases[index + 1], own: results[id] ?? null }));
  return { ...roomSummary(r, now), mode: 'music-timeline' as const, timeline: {
    settings: t.settings, deadline: t.deadline, answered: Object.keys(t.moves).length, ownSlot: t.moves[id],
    board: progress?.board.map(index => t.releases[index]) ?? [],
    current: r.phase === 'voting' && current ? { title: current.title, artist: current.artist, market: current.market } : null,
    outcomes, anchor: r.phase === 'finished' ? t.releases[0] : null,
    playerResults: r.phase === 'finished' ? r.players.map(player => ({
      id: player.id, name: player.name, score: player.score, correct: t.progress[player.id].correct,
      bestStreak: t.progress[player.id].bestStreak,
    })) : [],
  } };
}
