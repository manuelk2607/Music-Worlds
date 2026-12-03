export const gameModes = ['song-battle', 'blind-ranking', 'playlist-challenge', 'music-timeline', 'higher-or-lower', 'genre-detective', 'music-jeopardy', 'music-connections'] as const;
export type GameMode = typeof gameModes[number];

export const playlistTopics = ['roadtrip', 'credits', 'motivation', 'genreShift', 'mustHear', 'custom'] as const;
export const playlistTimers = [90, 120, 180, 300] as const;

export const timelinePeriods = ['all', '1960s', '1970s', '1980s', 'since1990'] as const;
export const scoredDifficulty = ['standard', 'expert'] as const;
export type ScoredDifficulty = typeof scoredDifficulty[number];
export const timelineLengths = [3, 5] as const;

export const comparisonLengths = [3, 5, 8] as const;

export const genreLengths = [3, 5, 8] as const;

export const jeopardyCategories = ['history', 'artists', 'albums', 'genres', 'soundtracks', 'instruments'] as const;
export const jeopardyTiers = [100, 200, 300] as const;
export const jeopardySizes = [2, 4, 6] as const;
export const jeopardyTimers = [0, 30, 60] as const;
export type JeopardyCategory = typeof jeopardyCategories[number];
export type JeopardyTier = typeof jeopardyTiers[number];

export const connectionVariants = ['link', 'groups'] as const;
export type ConnectionVariant = typeof connectionVariants[number];
