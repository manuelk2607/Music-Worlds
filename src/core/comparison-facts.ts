import { shuffle } from './game';
import { timelineReleases, type TimelineRelease } from './timeline-releases';
import type { ScoredDifficulty } from './game-options';

export type Metric = 'release' | 'debut' | 'tracks';
type Subject = Pick<TimelineRelease, 'id' | 'title' | 'artist' | 'market'>;
export type ComparisonFact = Subject & { value: number; source: string };
export type Comparison = { metric: Metric; reference: ComparisonFact; candidate: ComparisonFact };
const year = 365 * 86_400_000;

const dateFact = (release: TimelineRelease): ComparisonFact => ({
  id: release.id, title: release.title, artist: release.artist, market: release.market,
  value: Date.parse(release.date), source: release.source,
});

const byId = new Map(timelineReleases.map(release => [release.id, release]));
function original(id: string) {
  const release = byId.get(id);
  if (!release) throw new Error('Unlisted original album: ' + id);
  return release;
}

function trackFact(id: string, value: number, source: string): ComparisonFact {
  const { title, artist, market } = original(id);
  return { id, title, artist, market, value, source };
}

const debutFacts = [
  dateFact({ ...original('please-please-me'), source: 'https://www.thebeatles.com/please-please-me' }),
  dateFact({ id: 'piper-at-the-gates', title: 'The Piper At The Gates Of Dawn', artist: 'Pink Floyd',
    date: '1967-08-04', market: 'GB', edition: 'original', source: 'https://archive.pinkfloyd.com/history/timeline_1967' }),
  dateFact(original('ring-ring')),
  dateFact(original('speak-and-spell')),
];

// Counts refer to the regular original vinyl track listing in the stated market.
const trackFacts = [
  trackFact('please-please-me', 14, 'https://www.thebeatles.com/please-please-me'),
  trackFact('the-beatles', 30, 'https://www.thebeatles.com/red-and-blue-timeline'),
  trackFact('let-it-be', 12, 'https://www.thebeatles.com/let-it-be-1'),
  trackFact('atom-heart-mother', 5, 'https://www.pinkfloyd.com/albums/atom-heart-mother/'),
  trackFact('meddle', 6, 'https://www.pinkfloyd.com/albums/meddle/'),
  trackFact('obscured-by-clouds', 10, 'https://www.pinkfloyd.com/albums/obscured-by-clouds/'),
  trackFact('the-wall', 26, 'https://www.pinkfloyd.com/albums/the-wall/'),
  trackFact('voyage', 10, 'https://shop.abbasite.com/products/voyage-vinyl-lp'),
];

const facts: Record<Metric, ComparisonFact[]> = {
  release: timelineReleases.map(dateFact),
  debut: debutFacts,
  tracks: trackFacts,
};
// Expert uses tighter gaps within each metric as well as a shorter timer.
const limit: Record<Metric, number> = { release: 4 * year, debut: 10 * year, tracks: 3 };

export function comparisonPool(metric: Metric, difficulty: ScoredDifficulty): Comparison[] {
  return facts[metric].flatMap((reference, index) => facts[metric].slice(index + 1)
    .filter(candidate => candidate.value !== reference.value &&
      (difficulty === 'standard' || Math.abs(candidate.value - reference.value) <= limit[metric]))
    .map(candidate => ({ metric, reference, candidate })));
}

export function comparisonDeck(difficulty: ScoredDifficulty, rounds: number) {
  const metrics = shuffle(['release', 'debut', 'tracks'] satisfies Metric[]);
  const pools = {
    release: shuffle(comparisonPool('release', difficulty)),
    debut: shuffle(comparisonPool('debut', difficulty)),
    tracks: shuffle(comparisonPool('tracks', difficulty)),
  };
  const seen = new Set<string>();
  const deck: Comparison[] = [];
  for (let round = 0; round < rounds; round++) {
    const pool = pools[metrics[round % metrics.length]];
    if (!pool.length) break;
    const unused = pool.findIndex(({ reference, candidate }) => !seen.has(reference.id) && !seen.has(candidate.id));
    const [item] = pool.splice(Math.max(0, unused), 1);
    seen.add(item.reference.id);
    seen.add(item.candidate.id);
    deck.push(crypto.getRandomValues(new Uint8Array(1))[0] % 2 ?
      { ...item, reference: item.candidate, candidate: item.reference } : item);
  }
  return deck;
}
