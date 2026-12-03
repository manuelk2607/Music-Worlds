import type { GroupBoardId, GroupCopy, GroupRelation, LinkCopy, LinkId } from '../core/connection-puzzles';

export const connectionLinks = {
  sweden: { prompt: "Aus welchem Land stammen diese vier Bands?", hint: "Das Land liegt in Skandinavien.",
    answer: "Schweden", alternatives: ["Norwegen", "Dänemark", "Finnland"], reason: "Alle vier Bands kommen aus Schweden." },
  williams: { prompt: "Wer komponierte die Originalmusik zu diesen vier Filmen?", hint: "Die Musik der ersten drei Harry-Potter-Filme stammt ebenfalls von ihm.",
    answer: "John Williams", alternatives: ["Howard Shore", "Hans Zimmer", "Alan Silvestri"],
    reason: "John Williams komponierte die Musik zu diesen Filmen. Das Los Angeles Philharmonic führt alle vier in seiner Werkliste auf." },
  miles: { prompt: "Welcher Jazzmusiker veröffentlichte alle vier Alben?", hint: "Er spielte Trompete.",
    answer: "Miles Davis", alternatives: ["John Coltrane", "Herbie Hancock", "Bill Evans"],
    reason: "Alle vier Alben stehen in Miles Davis’ offizieller Diskografie unter seinem Namen." },
  seventyNine: { prompt: "In welchem Jahr erschienen alle vier Alben ursprünglich?", hint: "Es war das letzte Jahr eines Jahrzehnts.",
    answer: "1979", alternatives: ["1978", "1980", "1981"],
    reason: "The Wall und London Calling erschienen 1979 in Großbritannien. Voulez-Vous kam in Schweden und Off the Wall in den USA im selben Jahr heraus." },
  prince: { prompt: "Wer schrieb alle vier Songs?", hint: "Purple Rain ist eines seiner eigenen Alben.",
    answer: "Prince", alternatives: ["Stevie Wonder", "David Bowie", "George Michael"],
    reason: "Prince schrieb alle vier Songs. The Bangles, Sheila E., Sinéad O’Connor und Chaka Khan veröffentlichten in dieser Reihenfolge bekannte Versionen." },
} satisfies Record<LinkId, LinkCopy>;

export const connectionBoards = {
  instruments: "Ordne die Instrumente nach ihren üblichen Gruppen im Orchester.",
  albumArtists: "Ordne die Alben nach den Künstlern, unter deren Namen sie ursprünglich erschienen.",
  decades: "Gruppiere die Alben nach ihrem ursprünglichen Veröffentlichungsjahrzehnt.",
  screenScores: "Ordne die Filme nach den Komponisten ihrer Originalmusik.",
} satisfies Record<GroupBoardId, string>;

export const connectionGroups = {
  strings: { label: "Streichinstrumente", reason: "Im Orchester bringen Spieler die Saiten dieser Instrumente meist mit einem Bogen zum Schwingen." },
  woodwind: { label: "Holzblasinstrumente", reason: "Ein Rohrblatt oder die Anblaskante einer Flöte bringt die Luft zum Schwingen." },
  brass: { label: "Blechblasinstrumente", reason: "Spieler bringen ihre Lippen am Mundstück zum Schwingen." },
  percussion: { label: "Schlaginstrumente", reason: "Spieler schlagen diese Instrumente an oder schlagen die Becken gegeneinander." },
  beatles: { label: "The Beatles", reason: "Alle vier Studioalben stehen im britischen Originalkatalog der Beatles." },
  pinkFloyd: { label: "Pink Floyd", reason: "Das Archiv von Pink Floyd dokumentiert alle vier britischen Originalveröffentlichungen." },
  abba: { label: "ABBA", reason: "Diese Studioalben stehen in der schwedischen Diskografie von ABBA." },
  depeche: { label: "Depeche Mode", reason: "Die offizielle Diskografie der Band führt alle vier Titel als Alben auf." },
  sixties: { label: "1960er", reason: "Die dokumentierten Originalausgaben erschienen zwischen 1960 und 1969." },
  seventies: { label: "1970er", reason: "Die dokumentierten Originalausgaben erschienen zwischen 1970 und 1979." },
  eighties: { label: "1980er", reason: "Die dokumentierten Originalausgaben erschienen zwischen 1980 und 1989." },
  nineties: { label: "1990er", reason: "Die dokumentierten Originalausgaben erschienen zwischen 1990 und 1999." },
  williams: { label: "John Williams", reason: "Das Los Angeles Philharmonic nennt Williams als Komponisten der vier Filmmusiken." },
  shore: { label: "Howard Shore", reason: "Alle vier Filmmusiken stehen in Shores offizieller Werkliste." },
  zimmer: { label: "Hans Zimmer", reason: "Zimmers Werkliste nennt alle vier Filme, darunter die Fassungen von Der König der Löwen von 1994 und Dune von 2021." },
  silvestri: { label: "Alan Silvestri", reason: "Silvestris offizielle Filmografie führt alle vier Filmmusiken auf." },
} satisfies Record<GroupRelation, GroupCopy>;
