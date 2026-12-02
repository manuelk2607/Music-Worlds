import { normalized } from '../domain';
import { jeopardyCategories, jeopardyTiers, type JeopardyCategory, type JeopardyTier } from './game-options';
import { shuffle } from './game';
import { jeopardyQuestions as de } from '../i18n/jeopardy-questions.de';
import { jeopardyQuestions as en } from '../i18n/jeopardy-questions.en';

type Format = 'choice' | 'text';
type QuestionDefinition = readonly [JeopardyCategory, JeopardyTier, Format, string];
export type QuestionCopy = {
  prompt: string;
  answer: string;
  reason: string;
  alternatives?: readonly [string, string, string];
  aliases?: readonly string[];
};

const questions = {
  phonograph: ['history', 100, 'choice', 'https://www.loc.gov/collections/edison-company-motion-pictures-and-sound-recordings/articles-and-essays/history-of-edison-sound-recordings/'],
  gramophone: ['history', 200, 'choice', 'https://www.loc.gov/collections/emile-berliner/articles-and-essays/gramophone/'],
  compactDisc: ['history', 300, 'text', 'https://www.sony.com/en/SonyInfo/CorporateInfo/History/SonyHistory/2-07.html'],
  queenSinger: ['artists', 100, 'choice', 'https://www.queenonline.com/freddie_mercury'],
  beatlesDrummer: ['artists', 200, 'choice', 'https://www.thebeatles.com/congratulations-ringo-his-induction-rock-and-roll-hall-fame'],
  nirvanaDrummer: ['artists', 300, 'text', 'https://catalog.rockhall.com/rrhof-ais/Details/archive/110000221'],
  nevermind: ['albums', 100, 'choice', 'https://www.nirvana.com/releases-archive/nevermind/'],
  discovery: ['albums', 200, 'choice', 'https://daftpunk.com/discovery/'],
  kindOfBlue: ['albums', 300, 'text', 'https://www.milesdavis.com/albums/kind-of-blue/'],
  ramones: ['genres', 100, 'choice', 'https://rockhall.com/inductees/ramones/'],
  warehouse: ['genres', 200, 'choice', 'https://www.choosechicago.com/blog/music/chicago-house-music-itinerary/'],
  dub: ['genres', 300, 'text', 'https://jis.gov.jm/jamaica/dub/'],
  starWars: ['soundtracks', 100, 'choice', 'https://www.starwars.com/news/star-wars-best-of-2022'],
  zelda: ['soundtracks', 200, 'choice', 'https://www.nintendo.com/en-gb/News/2016/November/Nintendo-Classic-Mini-NES-special-interview-Volume-4-The-Legend-of-Zelda-1160048.html'],
  fellowship: ['soundtracks', 300, 'text', 'https://www.oscars.org/oscars/ceremonies/2002'],
  saxophone: ['instruments', 100, 'choice', 'https://www.yamaha.com/en/musical_instrument_guide/saxophone/mechanism/mechanism002.html'],
  sustainPedal: ['instruments', 200, 'choice', 'https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/'],
  midi: ['instruments', 300, 'text', 'https://midi.org/midi-1-0'],
} as const satisfies Record<string, QuestionDefinition>;

export type JeopardyQuestionId = keyof typeof questions;
export const jeopardyQuestionIds = Object.keys(questions) as JeopardyQuestionId[];

export function jeopardyQuestion(id: JeopardyQuestionId): {
  category: JeopardyCategory;
  points: JeopardyTier;
  format: Format;
  source: string;
  copy: Record<'de' | 'en', QuestionCopy>;
} {
  const [category, points, format, source] = questions[id];
  return { category, points, format, source, copy: { de: de[id], en: en[id] } };
}

export function jeopardyBoard(size: number) {
  return shuffle([...jeopardyCategories]).slice(0, size).map(category => ({
    category,
    tiles: jeopardyTiers.map(points => {
      const candidates = jeopardyQuestionIds.filter(id => questions[id][0] === category && questions[id][1] === points);
      return { points, question: shuffle(candidates)[0] };
    }),
  }));
}

const comparable = (value: string) => normalized(value).normalize('NFD')
  .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function matchesJeopardyText(id: JeopardyQuestionId, answer: string) {
  const value = comparable(answer);
  return !!value && Object.values(jeopardyQuestion(id).copy)
    .some(copy => [copy.answer, ...(copy.aliases ?? [])].some(candidate => comparable(candidate) === value));
}
