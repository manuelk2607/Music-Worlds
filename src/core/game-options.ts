export const gameModes = ['song-battle', 'blind-ranking', 'playlist-challenge', 'music-timeline'] as const;
export type GameMode = typeof gameModes[number];

export const playlistTopics = ['roadtrip', 'credits', 'motivation', 'genreShift', 'mustHear', 'custom'] as const;
export const playlistTimers = [90, 120, 180, 300] as const;

export const timelinePeriods = ['all', '1960s', '1970s', '1980s', 'since1990'] as const;
export const timelineDifficulty = ['standard', 'expert'] as const;
export const timelineLengths = [3, 5] as const;
