import type { GroupBoardId, GroupCopy, GroupRelation, LinkCopy, LinkId } from '../core/connection-puzzles';

export const connectionLinks = {
  sweden: { prompt: "What home country do these four bands share?", hint: "Look in Scandinavia.",
    answer: "Sweden", alternatives: ["Norway", "Denmark", "Finland"], reason: "All four bands come from Sweden." },
  williams: { prompt: "Who composed the original scores for all four films?", hint: "This composer also scored the first three Harry Potter films.",
    answer: "John Williams", alternatives: ["Howard Shore", "Hans Zimmer", "Alan Silvestri"],
    reason: "John Williams composed the scores for these films. The Los Angeles Philharmonic lists all four among his scores." },
  miles: { prompt: "Which jazz musician released all four albums?", hint: "The musician played trumpet.",
    answer: "Miles Davis", alternatives: ["John Coltrane", "Herbie Hancock", "Bill Evans"],
    reason: "All four albums appear in Miles Davis’s official discography under his name." },
  seventyNine: { prompt: "In what year were all four albums originally released?", hint: "It was the last year of a decade.",
    answer: "1979", alternatives: ["1978", "1980", "1981"],
    reason: "The Wall and London Calling were released in the UK in 1979. Voulez-Vous came out in Sweden and Off the Wall in the US that year." },
  prince: { prompt: "Who wrote all four songs?", hint: "This musician’s own albums include Purple Rain.",
    answer: "Prince", alternatives: ["Stevie Wonder", "David Bowie", "George Michael"],
    reason: "Prince wrote each song. The Bangles, Sheila E., Sinéad O’Connor and Chaka Khan released well-known versions, respectively." },
} satisfies Record<LinkId, LinkCopy>;

export const connectionBoards = {
  instruments: "Group the instruments by their usual orchestral family.",
  albumArtists: "Group the albums by their original recording artist.",
  decades: "Group the albums by their original release decade.",
  screenScores: "Group the films by the composer of their original score.",
} satisfies Record<GroupBoardId, string>;

export const connectionGroups = {
  strings: { label: "Bowed strings", reason: "In an orchestra, players usually sound these strings with a bow." },
  woodwind: { label: "Woodwind", reason: "The air is set vibrating with a reed or across the opening of a flute." },
  brass: { label: "Brass", reason: "Players buzz their lips against a mouthpiece." },
  percussion: { label: "Percussion", reason: "Players strike these instruments or clash the cymbals together." },
  beatles: { label: "The Beatles", reason: "All four studio albums appear in the Beatles’ original UK catalogue." },
  pinkFloyd: { label: "Pink Floyd", reason: "Pink Floyd’s archive documents all four original UK releases." },
  abba: { label: "ABBA", reason: "These studio albums appear in ABBA’s Swedish discography." },
  depeche: { label: "Depeche Mode", reason: "All four titles are listed as albums in the band’s official discography." },
  sixties: { label: "1960s", reason: "Each original release is documented between 1960 and 1969." },
  seventies: { label: "1970s", reason: "Each original release is documented between 1970 and 1979." },
  eighties: { label: "1980s", reason: "Each original release is documented between 1980 and 1989." },
  nineties: { label: "1990s", reason: "Each original release is documented between 1990 and 1999." },
  williams: { label: "John Williams", reason: "The Los Angeles Philharmonic credits Williams with the four scores." },
  shore: { label: "Howard Shore", reason: "All four scores appear in Shore’s official catalogue." },
  zimmer: { label: "Hans Zimmer", reason: "Zimmer’s credits list the scores for these four films, including the 1994 Lion King and 2021 Dune." },
  silvestri: { label: "Alan Silvestri", reason: "Silvestri’s official filmography includes all four scores." },
} satisfies Record<GroupRelation, GroupCopy>;
