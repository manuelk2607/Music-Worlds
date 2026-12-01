export const gameModes = ['song-battle', 'blind-ranking', 'playlist-challenge'] as const;
export type GameMode = typeof gameModes[number];

export const playlistTopics = ['roadtrip', 'credits', 'motivation', 'genreShift', 'mustHear', 'custom'] as const;
export const playlistTimers = [90, 120, 180, 300] as const;
