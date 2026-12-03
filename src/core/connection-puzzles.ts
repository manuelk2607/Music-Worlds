import { timelineReleases } from './timeline-releases';

type Difficulty = 'standard' | 'expert';
type Localized = { de: string; en: string };
export type LinkCopy = {
  prompt: string;
  hint: string;
  answer: string;
  alternatives: readonly [string, string, string];
  reason: string;
};
export type GroupCopy = { label: string; reason: string };

const williams = 'https://www.hollywoodbowl.com/posts/la-phil-dedicates-the-hollywood-bowls-iconic-stage-to-john-williams';
const williamsFilms = ['Jaws', 'E.T. the Extra-Terrestrial', 'Jurassic Park', 'Star Wars (1977)'];
const miles = 'https://www.milesdavis.com/news/miles-smiles-inducted-into-2016-grammy-hall-of-fame/';
const nirvana = 'https://www.nirvana.com/releases-archive/nevermind/';
const orchestra = 'https://philharmonia-assets.s3.amazonaws.com/uploads/2022/10/A4-Schools-Resource-bookletFINALOCT2022.pdf#page=6';
const percussion = 'https://philharmonia.co.uk/resources/instruments/percussion/';

type LinkData = { difficulty: Difficulty; terms: readonly string[]; sources: readonly string[] };
export const links = {
  sweden: { difficulty: 'standard', terms: ['ABBA', 'Roxette', 'Europe', 'The Hives'],
    sources: ['https://abbasite.com/story/', 'https://roxette.se/index.php', 'https://www.europetheband.com/about', 'https://thehives.com/bio/'] },
  williams: { difficulty: 'standard', terms: williamsFilms, sources: [williams] },
  miles: { difficulty: 'standard', terms: ['Kind of Blue', 'Milestones', 'Sketches of Spain', 'In a Silent Way'], sources: [miles] },
  seventyNine: { difficulty: 'expert', terms: ['The Wall', 'Voulez-Vous', 'Off the Wall', 'London Calling'],
    sources: ['https://archive.pinkfloyd.com/history/timeline_1979', 'https://abbasite.com/discography/',
      'https://www.michaeljackson.com/albums/off-the-wall/', 'https://www.theclash.com/music/london-calling/'] },
  prince: { difficulty: 'expert', terms: ['Manic Monday', 'The Glamorous Life', 'Nothing Compares 2 U', 'I Feel for You'],
    sources: ['https://discography.prince.com/albums/originals', 'https://discography.prince.com/albums/chaka-khan-come-2-my-house'] },
} as const satisfies Record<string, LinkData>;
export type LinkId = keyof typeof links;

export const groupRelations = [
  'strings', 'woodwind', 'brass', 'percussion', 'beatles', 'pinkFloyd', 'abba', 'depeche',
  'sixties', 'seventies', 'eighties', 'nineties', 'williams', 'shore', 'zimmer', 'silvestri',
] as const;
export type GroupRelation = typeof groupRelations[number];
export type GroupEntry = {
  id: string;
  term: Localized;
  source: string;
  relations: readonly GroupRelation[];
};
export type GroupBoard = {
  difficulty: Difficulty;
  entries: GroupEntry[];
  groups: readonly GroupRelation[];
};

const same = (name: string): Localized => ({ de: name, en: name });
const entries = (relation: GroupRelation, source: string, terms: readonly (string | Localized)[]): GroupEntry[] =>
  terms.map((term, index) => ({ id: relation + '-' + index, term: typeof term === 'string' ? same(term) : term, source, relations: [relation] }));

function releases(ids: readonly string[], relation: (artist: string, year: number) => GroupRelation): GroupEntry[] {
  return ids.map(id => {
    const release = timelineReleases.find(album => album.id === id);
    if (!release) throw new Error('Missing sourced release: ' + id);
    return { id, term: same(release.title), source: release.source, relations: [relation(release.artist, Number(release.date.slice(0, 4)))] };
  });
}

const artists: Record<string, GroupRelation> = { 'The Beatles': 'beatles', 'Pink Floyd': 'pinkFloyd', ABBA: 'abba', 'Depeche Mode': 'depeche' };
const decades: Record<number, GroupRelation> = { 196: 'sixties', 197: 'seventies', 198: 'eighties', 199: 'nineties' };

export const groupBoards = {
  instruments: {
    difficulty: 'standard', groups: ['strings', 'woodwind', 'brass', 'percussion'],
    entries: [
      ...entries('strings', orchestra, [{ de: 'Violine', en: 'Violin' }, { de: 'Bratsche', en: 'Viola' }, { de: 'Cello', en: 'Cello' },
        { de: 'Kontrabass', en: 'Double bass' }]),
      ...entries('woodwind', orchestra, [{ de: 'Querflöte', en: 'Flute' }, { de: 'Oboe', en: 'Oboe' },
        { de: 'Klarinette', en: 'Clarinet' }, { de: 'Fagott', en: 'Bassoon' }]),
      ...entries('brass', orchestra, [{ de: 'Trompete', en: 'Trumpet' }, { de: 'Waldhorn', en: 'French horn' },
        { de: 'Posaune', en: 'Trombone' }, { de: 'Tuba', en: 'Tuba' }]),
      ...entries('percussion', percussion, [{ de: 'Große Trommel', en: 'Bass drum' }, { de: 'Kleine Trommel', en: 'Snare drum' },
        { de: 'Becken', en: 'Cymbals' }, { de: 'Triangel', en: 'Triangle' }]),
    ],
  },
  albumArtists: {
    difficulty: 'standard', groups: ['beatles', 'pinkFloyd', 'abba', 'depeche'],
    entries: releases(['help', 'rubber-soul', 'revolver', 'abbey-road', 'atom-heart-mother', 'meddle', 'obscured-by-clouds', 'the-wall',
      'waterloo', 'arrival', 'the-visitors', 'super-trouper', 'construction-time-again', 'black-celebration', 'violator', 'ultra'],
    artist => artists[artist]),
  },
  decades: {
    difficulty: 'expert', groups: ['sixties', 'seventies', 'eighties', 'nineties'],
    entries: [
      ...releases(['please-please-me', 'revolver', 'the-beatles', 'abbey-road', 'meddle', 'the-wall', 'waterloo', 'arrival',
        'super-trouper', 'the-visitors', 'a-broken-frame', 'black-celebration', 'violator', 'songs-of-faith-and-devotion', 'ultra'],
      (_artist, year) => decades[Math.floor(year / 10)]),
      ...entries('nineties', nirvana, ['Nevermind']),
    ],
  },
  screenScores: {
    difficulty: 'expert', groups: ['williams', 'shore', 'zimmer', 'silvestri'],
    entries: [
      ...entries('williams', williams, williamsFilms),
      ...entries('shore', 'https://howardshore.com/the-essential-howard-shore/', ['The Aviator', 'Se7en', 'Ed Wood', 'The Departed']),
      ...entries('zimmer', 'https://www.hanszimmerlive.com/hans-zimmer-live-the-next-level/', ['Dune (2021)', 'The Lion King (1994)', 'Inception', 'Interstellar']),
      ...entries('silvestri', 'https://www.alansilvestri.com/filmography-back-to-the-future-80.htm', ['Back to the Future', 'Forrest Gump', 'Cast Away', 'The Avengers (2012)']),
    ],
  },
} as const satisfies Record<string, GroupBoard>;
export type GroupBoardId = keyof typeof groupBoards;

export function exactGroupCovers(board: GroupBoard): number {
  const { entries, groups } = board;
  const matching = new Map(groups.map(relation => [relation, entries.filter(entry => entry.relations.includes(relation)).map(entry => entry.id)]));
  const cover = (remaining: readonly string[], available: readonly GroupRelation[]): number => {
    if (!remaining.length) return Number(!available.length);
    const first = remaining[0];
    let solutions = 0;
    for (const relation of available) {
      const candidates = matching.get(relation)!.filter(id => id !== first && remaining.includes(id));
      if (!matching.get(relation)!.includes(first)) continue;
      for (let a = 0; a < candidates.length - 2; a++) {
        for (let b = a + 1; b < candidates.length - 1; b++) {
          for (let c = b + 1; c < candidates.length; c++) {
            const group = [first, candidates[a], candidates[b], candidates[c]];
            solutions += cover(remaining.filter(id => !group.includes(id)), available.filter(item => item !== relation));
            if (solutions > 1) return 2;
          }
        }
      }
    }
    return solutions;
  };
  return cover(entries.map(entry => entry.id), groups);
}
