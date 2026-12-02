import type { Room } from './game';

export type Streak = { streak: number; bestStreak: number; correct: number };

export function beginScoredMatch(room: Room) {
  room.players.forEach(player => player.score = 0);
  room.match = crypto.randomUUID();
  room.roundIndex = -1;
}

export function openTimedRound<Answer>(room: Room, state: { moves: Record<string, Answer>; deadline: number }, seconds: number, now: number) {
  room.roundIndex++;
  room.phase = 'voting';
  state.moves = {};
  state.deadline = Math.min(room.expires, now + seconds * 1000);
}

export function completeScoredRound(room: Room, total: number) {
  if (room.roundIndex + 1 < total) {
    room.phase = 'reveal';
    return;
  }
  room.phase = 'finished';
  room.history = [...room.history, { match: room.match, scores: structuredClone(room.players) }].slice(-10);
}

export function awardStreak(progress: Streak, correct: boolean) {
  progress.streak = correct ? progress.streak + 1 : 0;
  progress.bestStreak = Math.max(progress.bestStreak, progress.streak);
  if (!correct) return 0;
  progress.correct++;
  return 2 + Number(progress.streak % 3 === 0);
}

export function leaveScoredRoom(room: Room, moves: Record<string, unknown>, id: string) {
  room.players = room.players.filter(player => player.id !== id);
  if (room.host === id) room.host = room.players[0]?.id || '';
  delete moves[id];
}

export const allAnswered = (room: Room, moves: Record<string, unknown>) =>
  room.players.every(player => Object.hasOwn(moves, player.id));
