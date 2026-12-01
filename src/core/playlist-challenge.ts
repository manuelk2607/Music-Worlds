import { AppError } from '../domain';
import { fail, roomSummary, shuffle, type Action, type Room } from './game';
import { submittedVideo, watchURL } from './room-video';

import { playlistTimers, playlistTopics } from './game-options';

type Topic = typeof playlistTopics[number];
type Settings = { topic: Topic; custom?: string; voting: 'favorite' | 'ranked'; seconds: number };
type PlaylistAction = Action & {
  playlistSettings?: Settings;
  ballot?: string[];
  video?: string;
  official?: boolean;
  title?: string;
};
type Entry = { id: string; title: string; owner: { id: string; name: string }; video: string };
type Result = Omit<Entry, 'video'> & { score: number; votes: number; winner: boolean };
export type Playlist = {
  settings: Settings;
  entries: Entry[];
  ballots: Record<string, string[]>;
  reports: Record<string, string[]>;
  results: Result[];
  deadline: number;
  expires: number;
};

const minimumEntries = 2;
const lifetime = 45 * 60_000;
const submissionTime = 180_000;
const active = (r: Room) => r.phase === 'submitting' || r.phase === 'voting';
const initial = (settings: Settings): Playlist => ({
  settings, entries: [], ballots: {}, reports: {}, results: [], deadline: 0, expires: 0,
});
export function enablePlaylist(r: Room) {
  r.playlist = initial({ topic: 'roadtrip', voting: 'favorite', seconds: 180 });
}

function roomLabel(text: string | undefined, max: number) {
  const clean = text?.trim() ?? '';
  return clean.length <= max && !/(?:https?:|www\.|youtu\.be|youtube\.com)/i.test(clean) ? clean : '';
}
function clearReferences(p: Playlist) {
  p.entries = [];
  p.ballots = {};
  p.reports = {};
}
function abort(r: Room, p: Playlist) {
  clearReferences(p);
  r.phase = 'aborted';
}
function beginVoting(r: Room, p: Playlist, now: number) {
  p.entries = shuffle(p.entries);
  p.deadline = Math.min(now + p.settings.seconds * 1000, p.expires);
  r.roundIndex = 0;
  r.phase = 'voting';
}
function resolve(r: Room, p: Playlist) {
  const weight = p.settings.voting === 'favorite' ? [1] : [3, 2, 1];
  const ballots = Object.values(p.ballots);
  const scores = p.entries.map(({ id, title, owner }) => {
    const ranks = ballots.map(ballot => ballot.indexOf(id)).filter(rank => rank >= 0);
    return { id, title, owner, votes: ranks.length, score: ranks.reduce((sum, rank) => sum + weight[rank], 0) };
  });
  const top = Math.max(...scores.map(entry => entry.score));
  p.results = scores.sort((a, b) => b.score - a.score).map(entry => ({ ...entry, winner: top > 0 && entry.score === top }));
  for (const player of r.players) player.score = p.results.find(entry => entry.owner.id === player.id)?.score ?? 0;
  clearReferences(p);
  r.phase = 'finished';
  r.history = [...r.history, { match: r.match, scores: structuredClone(r.players) }].slice(-10);
}
const allVoted = (r: Room, p: Playlist) => r.players.every(player => Object.hasOwn(p.ballots, player.id));

export function tickPlaylist(r: Room, now = Date.now()) {
  const p = r.playlist!;
  if (!active(r)) return false;
  if (now >= p.expires) abort(r, p);
  else if (now < p.deadline) return false;
  else if (r.phase === 'voting') resolve(r, p);
  else if (p.entries.length >= minimumEntries) beginVoting(r, p, now);
  else abort(r, p);
  return true;
}

export function actPlaylist(r: Room, id: string, a: PlaylistAction, now = Date.now()) {
  const p = r.playlist!, player = r.players.find(player => player.id === id);
  fail(player, 'error.member', 403);
  fail(!active(r) || now < p.expires, 'error.deadline');
  if (a.action === 'leave') {
    r.players = r.players.filter(player => player.id !== id);
    if (r.host === id) r.host = r.players[0]?.id || '';
    delete p.ballots[id];
    if (active(r) && !r.players.length) abort(r, p);
    else if (r.phase === 'submitting') {
      p.entries = p.entries.filter(entry => entry.owner.id !== id);
      if (r.players.length < minimumEntries) abort(r, p);
      else if (p.entries.length === r.players.length) beginVoting(r, p, now);
    }
    else if (r.phase === 'voting' && allVoted(r, p)) resolve(r, p);
    return;
  }
  fail(a.match === r.match, 'error.staleGame');
  if (a.action === 'submit') {
    fail(r.phase === 'submitting' && now < p.deadline, 'battle.submissionsClosed');
    fail(!p.entries.some(entry => entry.owner.id === id), 'battle.entryLimit');
    const title = roomLabel(a.title, 140), video = submittedVideo(a.video, a.official);
    fail(title, 'rank.invalidTitle', 400);
    fail(!p.entries.some(entry => entry.video === video), 'battle.duplicateVideo');
    p.entries.push({ id: crypto.randomUUID(), title, owner: { id, name: player!.name }, video });
    if (p.entries.length === r.players.length) beginVoting(r, p, now);
    return;
  }
  if (a.action === 'report-link' || a.action === 'answer') {
    fail(r.phase === 'voting' && now < p.deadline, 'error.roundClosed');
    fail(a.round === r.roundIndex, 'error.staleRound');
    if (a.action === 'report-link') {
      fail(a.answer && p.entries.some(entry => entry.id === a.answer), 'error.choiceInvalid', 400);
      p.reports[a.answer!] = [...new Set([...(p.reports[a.answer!] ?? []), id])];
      return;
    }
    fail(!Object.hasOwn(p.ballots, id), 'error.alreadyAnswered');
    const ballot = a.ballot, maximum = p.settings.voting === 'favorite' ? 1 : 3;
    fail(ballot && ballot.length <= maximum && new Set(ballot).size === ballot.length, 'playlist.invalidBallot', 400);
    for (const choice of ballot!) {
      const entry = p.entries.find(entry => entry.id === choice);
      fail(entry && !p.reports[choice]?.includes(id), 'error.choiceInvalid', 400);
      fail(entry!.owner.id !== id, 'playlist.selfVote', 400);
    }
    p.ballots[id] = [...ballot!];
    if (allVoted(r, p)) resolve(r, p);
    return;
  }
  fail(r.host === id, 'error.hostOnly', 403);
  switch (a.action) {
    case 'settings': {
      fail(r.phase === 'lobby', 'error.settingsLobby');
      const s = a.playlistSettings;
      fail(s && playlistTopics.includes(s.topic) && playlistTimers.some(seconds => seconds === s.seconds) &&
        ['favorite', 'ranked'].includes(s.voting), 'error.settingsInvalid', 400);
      const custom = s!.topic === 'custom' ? roomLabel(s!.custom, 120) : '';
      fail(s!.topic !== 'custom' || custom.length >= 3, 'playlist.invalidTopic', 400);
      p.settings = { topic: s!.topic, voting: s!.voting, seconds: s!.seconds, ...(custom ? { custom } : {}) };
      return;
    }
    case 'start':
      fail(r.phase === 'lobby', 'error.gameRunning');
      fail(r.players.length >= minimumEntries, 'playlist.needPlayers');
      r.match = crypto.randomUUID();
      r.players.forEach(player => player.score = 0);
      r.roundIndex = -1;
      r.phase = 'submitting';
      p.expires = Math.min(r.expires, now + lifetime);
      p.deadline = Math.min(now + submissionTime, p.expires);
      return;
    case 'close-entries':
      fail(r.phase === 'submitting' && now < p.deadline, 'battle.submissionsClosed');
      fail(p.entries.length >= minimumEntries, 'battle.needEntries', 409, { count: minimumEntries });
      beginVoting(r, p, now);
      return;
    case 'abort':
      fail(active(r), 'error.roundClosed');
      abort(r, p);
      return;
    case 'rematch':
      fail(r.phase === 'aborted' || r.phase === 'finished', 'error.gameNotFinished');
      r.playlist = initial(p.settings);
      r.roundIndex = -1;
      r.phase = 'lobby';
      return;
    default:
      throw new AppError(400, 'error.actionUnknown');
  }
}

export function playlistView(r: Room, id: string, now = Date.now()) {
  fail(r.players.some(player => player.id === id), 'error.member', 403);
  const p = r.playlist!, voting = r.phase === 'voting' && now < p.expires;
  return { ...roomSummary(r, now), mode: 'playlist-challenge' as const, playlist: {
    settings: p.settings, deadline: p.deadline, minimum: minimumEntries,
    submitted: p.entries.length, ownSubmission: p.entries.some(entry => entry.owner.id === id),
    voted: Object.keys(p.ballots).length, ownBallot: p.ballots[id],
    candidates: voting ? p.entries.map(entry => {
      const reported = p.reports[entry.id]?.includes(id) ?? false;
      return { id: entry.id, title: entry.title, own: entry.owner.id === id, reported,
        needsReview: r.host === id && !!p.reports[entry.id]?.length, url: reported ? null : watchURL(entry.video) };
    }) : [],
    results: r.phase === 'finished' ? p.results : [],
  } };
}
