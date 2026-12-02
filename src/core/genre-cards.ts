import { shuffle } from './game';
import type { ScoredDifficulty } from './game-options';

import type { GenreId } from './genre-options';

export type GenreRole = 'main' | 'subgenre' | 'influence' | 'ambiguous' | 'unmatched';
export type GenreOption = { genre: GenreId; role: GenreRole };
type Card = {
  id: string;
  artist: string;
  song?: string;
  accepted: readonly (readonly [GenreId, Exclude<GenreRole, 'unmatched'>])[];
  distractors: readonly GenreId[];
  sources: readonly string[];
};


const smashInterview = 'https://rocksound.tv/features/interview-smash-into-pieces-on-new-album-armaheaven';
const drummerInterview = 'https://www.drumeo.com/beat/?p=50124';
const starsetLabel = 'https://concord.com/artist/starset/';
const cards = [
  { id: 'starset', artist: 'STARSET',
    accepted: [['rock','main'],['cinematicRock','subgenre'],['electronic','influence'],['metal','ambiguous']],
    distractors: ['country','reggae','blues','bluegrass','disco'],
    sources: ['https://fearlessrecords.com/artists/starset/', starsetLabel] },
  { id: 'carnivore', artist: 'STARSET', song: 'Carnivore',
    accepted: [['rock','main'],['hardRock','subgenre'],['cinematicRock','subgenre'],['metal','ambiguous']],
    distractors: ['bluegrass','techno','gospel','reggae','deathMetal'],
    sources: [starsetLabel] },
  { id: 'smash', artist: 'Smash Into Pieces',
    accepted: [['rock','main'],['cinematicRock','subgenre'],['electronic','influence'],['edm','influence'],['altMetal','ambiguous']],
    distractors: ['jazz','folk','reggae','bluegrass','deathMetal'],
    sources: ['https://www.smashintopieces.com/epk', smashInterview] },
  { id: 'neofuture', artist: 'Smash Into Pieces', song: 'NeoFuture',
    accepted: [['rock','main'],['electronic','influence'],['edm','influence'],['cinematicRock','ambiguous']],
    distractors: ['country','disco','folk','gospel','techno'],
    sources: [smashInterview] },
  { id: 'sleep-token', artist: 'Sleep Token',
    accepted: [['metal','main'],['rock','main'],['altMetal','subgenre'],['rnb','influence'],
      ['pop','influence'],['gospel','influence'],['progMetal','ambiguous']],
    distractors: ['bluegrass','country','disco','reggae','deathMetal'],
    sources: [drummerInterview] },
  { id: 'the-summoning', artist: 'Sleep Token', song: 'The Summoning',
    accepted: [['metal','main'],['funk','influence'],['progMetal','ambiguous'],['altMetal','ambiguous']],
    distractors: ['bluegrass','techno','country','disco','deathMetal'],
    sources: [drummerInterview, 'https://www.revolvermag.com/music/see-sleep-tokens-ii-break-down-his-insane-drumming-summoning'] },
  { id: 'nina-simone', artist: 'Nina Simone',
    accepted: [['jazz','main'],['soul','main'],['blues','main'],['classical','influence'],
      ['gospel','influence'],['folk','influence']],
    distractors: ['edm','deathMetal','grunge','bluegrass','techno'],
    sources: ['https://www.ninasimone.com/notable-releases/', 'https://lhommage.ninasimone.com/biography.html'] },
  { id: 'nirvana', artist: 'Nirvana',
    accepted: [['rock','main'],['grunge','subgenre'],['punk','influence'],['metal','influence'],['hardRock','ambiguous']],
    distractors: ['techno','soul','reggae','bluegrass','disco'],
    sources: ['https://rockhall.com/inductees/nirvana/'] },
] as const satisfies readonly Card[];
export type GenreCardId = typeof cards[number]['id'];
export type GenreQuestion = Pick<Card, 'artist' | 'song' | 'sources'> & { id: GenreCardId; options: GenreOption[] };

export function genreDeck(difficulty: ScoredDifficulty, rounds: number): GenreQuestion[] {
  return shuffle([...cards]).slice(0, rounds).map(({ id, artist, sources, accepted, distractors, ...card }) => ({
    id, artist, ...('song' in card ? { song: card.song } : {}), sources,
    options: shuffle([...accepted.map(([genre, role]) => ({ genre, role })),
      ...(difficulty === 'expert' ? distractors.slice(0, 4) : distractors.slice(0, 3))
        .map((genre): GenreOption => ({ genre, role: 'unmatched' }))]),
  }));
}

const weight = { main: 3, subgenre: 2, influence: 1, ambiguous: 0, unmatched: 0 };
export function genreScore(options: readonly GenreOption[], selected: readonly GenreId[]) {
  const available = options.reduce((total, option) => total + weight[option.role], 0);
  const unmatched = options.filter(option => option.role === 'unmatched').length;
  const penalty = unmatched ? Math.max(2, Math.ceil(available / unmatched)) : 0;
  const picks = new Set(selected);
  const breakdown = options.filter(option => picks.has(option.genre)).map(option => ({
    ...option, points: option.role === 'unmatched' ? -penalty : weight[option.role],
  }));
  const points = Math.max(0, breakdown.reduce((sum, option) => sum + option.points, 0));
  return { points, available, penalty, breakdown };
}
