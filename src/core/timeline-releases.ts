export type TimelineRelease = {
  id: string;
  title: string;
  artist: string;
  date: string;
  market: 'GB' | 'SE';
  edition: 'original';
  source: string;
};
type Album = [id: string, title: string, date: string];
type SourcedAlbum = [...Album, source: string];

function albums(artist: string, market: TimelineRelease['market'], rows: SourcedAlbum[]): TimelineRelease[];
function albums(artist: string, market: TimelineRelease['market'], rows: Album[], catalog: string): TimelineRelease[];
function albums(artist: string, market: TimelineRelease['market'], rows: (Album | SourcedAlbum)[], catalog = ''): TimelineRelease[] {
  return rows.map(([id, title, date, source]) => ({
    id, title, artist, date, market, edition: 'original', source: source ?? catalog,
  }));
}

const floyd = (year: number) => 'https://archive.pinkfloyd.com/history/timeline_'+year;
const depeche = (slug: string) => 'https://archives.depechemode.com/discography/albums/'+slug+'.html';
const abba = 'https://abbasite.com/discography/';

// Dates are the documented original album release in the named market.
export const timelineReleases: readonly TimelineRelease[] = [
  ...albums('The Beatles', 'GB', [
    ['please-please-me', 'Please Please Me', '1963-03-22'],
    ['with-the-beatles', 'With The Beatles', '1963-11-22'],
    ['hard-days-night', "A Hard Day’s Night", '1964-07-10'],
    ['beatles-for-sale', 'Beatles For Sale', '1964-12-04'],
    ['help', 'Help!', '1965-08-06'],
    ['rubber-soul', 'Rubber Soul', '1965-12-03'],
    ['revolver', 'Revolver', '1966-08-05'],
    ['the-beatles', 'The Beatles (White Album)', '1968-11-22'],
    ['abbey-road', 'Abbey Road', '1969-09-26'],
    ['let-it-be', 'Let It Be', '1970-05-08'],
  ], 'https://www.thebeatles.com/albums'),
  ...albums('Pink Floyd', 'GB', [
    ['atom-heart-mother', 'Atom Heart Mother', '1970-10-02', floyd(1970)],
    ['meddle', 'Meddle', '1971-11-05', floyd(1971)],
    ['obscured-by-clouds', 'Obscured By Clouds', '1972-06-02', floyd(1972)],
    ['the-wall', 'The Wall', '1979-11-30', floyd(1979)],
  ]),
  ...albums('Björn & Benny, Agnetha & Frida (ABBA)', 'SE', [
    ['ring-ring', 'Ring Ring', '1973-03-26'],
  ], abba),
  ...albums('ABBA', 'SE', [
    ['waterloo', 'Waterloo', '1974-03-04'],
    ['arrival', 'Arrival', '1976-10-11'],
    ['abba-the-album', 'ABBA – The Album', '1977-12-12'],
    ['voulez-vous', 'Voulez-Vous', '1979-04-23'],
    ['super-trouper', 'Super Trouper', '1980-11-03'],
    ['the-visitors', 'The Visitors', '1981-11-30'],
  ], abba),
  ...albums('ABBA', 'GB', [
    ['voyage', 'Voyage', '2021-11-05'],
  ], 'https://shop.abbasite.com/products/voyage-vinyl-lp'),
  ...albums('Depeche Mode', 'GB', [
    ['speak-and-spell', 'Speak And Spell', '1981-10-05', depeche('01_speakandspell')],
    ['a-broken-frame', 'A Broken Frame', '1982-09-27', depeche('02_abrokenframe')],
    ['construction-time-again', 'Construction Time Again', '1983-08-22', depeche('03_constructiontimeagain')],
    ['some-great-reward', 'Some Great Reward', '1984-09-24', depeche('05_somegreatreward')],
    ['black-celebration', 'Black Celebration', '1986-03-17', depeche('08_blackcelebration')],
    ['music-for-the-masses', 'Music For The Masses', '1987-09-28', depeche('09_musicforthemasses')],
    ['violator', 'Violator', '1990-03-19', depeche('11_violator')],
    ['songs-of-faith-and-devotion', 'Songs Of Faith And Devotion', '1993-03-22', depeche('12_songsoffaithanddevotion')],
    ['ultra', 'Ultra', '1997-04-14', depeche('14_ultra')],
    ['exciter', 'Exciter', '2001-05-14', depeche('17_exciter')],
    ['playing-the-angel', 'Playing The Angel', '2005-10-17', depeche('19_playingtheangel')],
    ['sounds-of-the-universe', 'Sounds Of The Universe', '2009-04-20', depeche('21_soundsoftheuniverse')],
  ]),
];
