import { AppError } from '../domain';
import { youtube } from '../urls';
import { fail, roomSummary, shuffle, type Action, type Room } from './game';

const expiry = 45 * 60_000;
const submissionTime = 120_000;
export const battleTimers = [30, 60, 90, 120] as const;
export type BattleSettings = { format: 'duel'|'tournament'; seconds: number };
export type BattleAction = Action & { video?: string; official?: boolean; battleSettings?: BattleSettings };
type Entry = { number: number; video: string; owner: string };
type Pair = [number, number];
type Outcome = { pair: Pair; votes: Pair; winners: number[]; draw: boolean };
export type Battle = {
  settings: BattleSettings;
  entries: Entry[];
  pending: Pair[];
  advancing: number[];
  pair?: Pair;
  votes: Record<string,number>;
  reports: Record<number,string[]>;
  outcomes: Outcome[];
  champions: number[];
  deadline: number;
  expires: number;
};

const initial = (settings: BattleSettings): Battle => ({
  settings, entries: [], pending: [], advancing: [], votes: {}, reports: {},
  outcomes: [], champions: [], deadline: 0, expires: 0,
});
export function enableBattle(room: Room) {
  room.battle = initial({ format: 'duel', seconds: 60 });
}
const active = (r: Room) => ['submitting','voting','reveal'].includes(r.phase);
const maximum = (b: Battle) => b.settings.format === 'duel' ? 2 : 8;
const minimum = (b: Battle) => b.settings.format === 'duel' ? 2 : 3;
const pairs = (entries: number[]): Pair[] =>
  Array.from({ length: entries.length / 2 }, (_,i) => [entries[i*2],entries[i*2+1]]);

function clearReferences(b: Battle) {
  b.entries = [];
  b.votes = {};
  b.reports = {};
  b.pending = [];
  b.advancing = [];
  delete b.pair;
}
function abort(r: Room, b: Battle) {
  clearReferences(b);
  r.phase = 'aborted';
}
function nextDuel(r: Room, b: Battle, now: number) {
  if (!b.pending.length) {
    b.pending = pairs(b.advancing);
    b.advancing = [];
  }
  b.pair = b.pending.shift()!;
  b.votes = {};
  b.deadline = Math.min(now + b.settings.seconds * 1000, b.expires);
  r.roundIndex++;
  r.phase = 'voting';
}
function seedBracket(r: Room, b: Battle, now: number) {
  const draw = shuffle(b.entries.map(entry => entry.number));
  const byes = 2 ** Math.ceil(Math.log2(draw.length)) - draw.length;
  b.advancing = draw.slice(0, byes);
  b.pending = pairs(draw.slice(byes));
  nextDuel(r,b,now);
}
function resolve(r: Room,b: Battle) {
  const pair = b.pair!;
  const votes = pair.map(entry => Object.values(b.votes).filter(value => value === entry).length) as Pair;
  const final = !b.pending.length && !b.advancing.length;
  const tied = votes[0] === votes[1];
  const draw = tied && !final;
  const winners = draw ? [shuffle(pair)[0]] :
    tied ? (votes[0] ? [...pair] : []) : [pair[votes[0] > votes[1] ? 0 : 1]];
  b.outcomes.push({ pair, votes, winners, draw });
  if (votes[0]+votes[1] > 0) {
    for (const entry of b.entries.filter(entry => winners.includes(entry.number))) {
      const player = r.players.find(player => player.id === entry.owner);
      if (player) player.score++;
    }
  }
  if (!final) {
    b.advancing.push(winners[0]);
    r.phase = 'reveal';
    return;
  }
  b.champions = winners;
  clearReferences(b);
  r.phase = 'finished';
  r.history = [...r.history,{ match:r.match,scores:structuredClone(r.players) }].slice(-10);
}
function everyoneVoted(r: Room,b: Battle) {
  return r.players.every(player => Object.hasOwn(b.votes, player.id));
}
export function tickBattle(r: Room,now=Date.now()) {
  const b = r.battle!;
  if (!active(r)) return false;
  if (now >= b.expires) abort(r,b);
  else if (r.phase === 'submitting' && now >= b.deadline) {
    if (b.entries.length >= minimum(b)) seedBracket(r,b,now);
    else abort(r,b);
  } else if (r.phase === 'voting' && now >= b.deadline) resolve(r,b);
  else return false;
  return true;
}
export function actBattle(r: Room,id: string,a: BattleAction,now=Date.now()) {
  const b = r.battle!;
  fail(r.players.some(player => player.id === id),'error.member',403);
  fail(!active(r) || now < b.expires,'error.deadline');
  if (a.action === 'leave') {
    r.players = r.players.filter(player => player.id !== id);
    if (r.host === id) r.host = r.players[0]?.id || '';
    delete b.votes[id];
    if (active(r) && !r.players.length) abort(r,b);
    else if (r.phase === 'submitting') b.entries = b.entries.filter(entry => entry.owner !== id);
    else if (r.phase === 'voting' && everyoneVoted(r,b)) resolve(r,b);
    return;
  }
  fail(a.match === r.match,'error.staleGame');
  if (a.action === 'submit') {
    fail(r.phase === 'submitting' && now < b.deadline,'battle.submissionsClosed');
    fail(b.entries.length < maximum(b) && b.entries.filter(entry => entry.owner === id).length < 4,'battle.entryLimit');
    fail(a.official,'battle.officialRequired',400);
    let video: string;
    try { video = youtube(a.video ?? '').id; } catch { throw new AppError(400,'error.youtubeUrl'); }
    fail(!b.entries.some(entry => entry.video === video),'battle.duplicateVideo');
    b.entries.push({ number:1+Math.max(0,...b.entries.map(entry => entry.number)),video,owner:id });
    if (b.entries.length === maximum(b)) seedBracket(r,b,now);
    return;
  }
  if (a.action === 'answer' || a.action === 'report-link') {
    fail((r.phase === 'voting' && now < b.deadline) || (a.action === 'report-link' && r.phase === 'reveal'),'error.roundClosed');
    fail(a.round === r.roundIndex,'error.staleRound');
    const choice = b.pair!.find(number => String(number) === a.answer);
    fail(choice,'error.choiceInvalid',400);
    if (a.action === 'report-link') {
      b.reports[choice!] = [...new Set([...(b.reports[choice!] ?? []),id])];
      return;
    }
    fail(!Object.hasOwn(b.votes,id),'error.alreadyAnswered');
    fail(!b.reports[choice!]?.includes(id),'error.choiceInvalid',400);
    b.votes[id] = choice!;
    if (everyoneVoted(r,b)) resolve(r,b);
    return;
  }
  fail(r.host === id,'error.hostOnly',403);
  switch (a.action) {
    case 'settings':
      fail(r.phase === 'lobby','error.settingsLobby');
      fail(a.battleSettings && battleTimers.some(s => s === a.battleSettings!.seconds) &&
        ['duel','tournament'].includes(a.battleSettings.format),'error.settingsInvalid',400);
      b.settings = a.battleSettings!;
      return;
    case 'start':
      fail(r.phase === 'lobby','error.gameRunning');
      r.match = crypto.randomUUID();
      r.players.forEach(player => player.score = 0);
      r.roundIndex = -1;
      r.phase = 'submitting';
      b.expires = Math.min(r.expires, now + expiry);
      b.deadline = Math.min(b.expires, now + submissionTime);
      return;
    case 'close-entries':
      fail(r.phase === 'submitting' && now < b.deadline,'battle.submissionsClosed');
      fail(b.entries.length >= minimum(b),'battle.needEntries',409,{count:minimum(b)});
      seedBracket(r,b,now);
      return;
    case 'next':
      fail(r.phase === 'reveal' && a.round === r.roundIndex,'error.roundIncomplete');
      nextDuel(r,b,now);
      return;
    case 'abort':
      fail(active(r),'error.roundClosed');
      abort(r,b);
      return;
    case 'rematch':
      fail(r.phase === 'finished' || r.phase === 'aborted','error.gameNotFinished');
      r.battle = initial(b.settings);
      r.roundIndex = -1;
      r.phase = 'lobby';
      return;
    default:
      throw new AppError(400,'error.actionUnknown');
  }
}

export function battleView(r: Room,id: string,now=Date.now()){
  fail(r.players.some(player => player.id === id),'error.member',403);
  const b = r.battle!;
  return {...roomSummary(r,now),mode:'song-battle' as const,battle:{
    settings:b.settings,deadline:b.deadline,expires:b.expires,
    submitted:b.entries.length, mySubmissions:b.entries.filter(entry => entry.owner === id).length,
    minimum:minimum(b),maximum:maximum(b),
    choices:(b.pair ?? []).flatMap(number => {
      const entry = b.entries.find(entry => entry.number === number);
      if (!entry || now >= b.expires) return [];
      const reported = b.reports[number]?.includes(id) ?? false;
      return [{number,url:reported ? null : 'https://www.youtube.com/watch?v='+entry.video,reported,
        needsReview:id === r.host && (b.reports[number]?.length ?? 0) > 0}];
    }),
    voted:Object.keys(b.votes).length,myVote:b.votes[id],
    outcomes:b.outcomes,champions:b.champions,
  }};
}
