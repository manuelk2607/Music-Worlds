import type { JeopardyQuestionId, QuestionCopy } from '../core/jeopardy-questions';

export const jeopardyQuestions = {
  phonograph: {
    prompt: "Wer entwickelte 1877 den Stanniol-Phonographen?",
    answer: "Thomas Edison", alternatives: ["Alexander Graham Bell", "Guglielmo Marconi", "Nikola Tesla"],
    reason: "Edison entwickelte eine Methode, Ton auf einer mit Zinnfolie umwickelten Walze aufzunehmen und wiederzugeben.",
  },
  gramophone: {
    prompt: "Welche Form hatte der Tonträger von Emil Berliners Grammophon?",
    answer: "Eine flache Scheibe", alternatives: ["Eine Walze", "Eine Bandschleife", "Eine Kugel"],
    reason: "Beim Grammophon lief die Nadel durch die Rille einer flachen Scheibe. Edisons Phonograph nutzte eine drehende Walze.",
  },
  compactDisc: {
    prompt: "In welchem Jahr brachte Sony den CD-Spieler CDP-101 in Japan auf den Markt?",
    answer: "1982",
    reason: "Der CDP-101 kam am 1. Oktober 1982 in Japan in den Handel, zusammen mit einer ersten Auswahl von Alben auf CD.",
  },
  queenSinger: {
    prompt: "Wer kam als erster Leadsänger von Queen zu Brian May und Roger Taylor?",
    answer: "Freddie Mercury", alternatives: ["David Bowie", "Elton John", "Robert Plant"],
    reason: "Mit Freddie Mercury als Leadsänger wurde aus der Vorgängerband Smile die Band Queen.",
  },
  beatlesDrummer: {
    prompt: "Wer löste Pete Best 1962 am Schlagzeug der Beatles ab?",
    answer: "Ringo Starr", alternatives: ["George Harrison", "John Lennon", "Paul McCartney"],
    reason: "Ringo Starr ersetzte Pete Best kurz vor den frühen Aufnahmen für Parlophone.",
  },
  nirvanaDrummer: {
    prompt: "Wer spielte auf Nirvanas Aufnahme von „Smells Like Teen Spirit“ aus dem Jahr 1991 Schlagzeug?",
    answer: "Dave Grohl", aliases: ["David Grohl", "Grohl"],
    reason: "Dave Grohl spielte auf diesem Song und auf den meisten Aufnahmen für Nevermind Schlagzeug.",
  },
  nevermind: {
    prompt: "Welches Studioalbum von Nirvana beginnt mit „Smells Like Teen Spirit“?",
    answer: "Nevermind", alternatives: ["Bleach", "In Utero", "Incesticide"],
    reason: "„Smells Like Teen Spirit“ eröffnet Nevermind, das zweite Studioalbum von Nirvana.",
  },
  discovery: {
    prompt: "Welches Studioalbum von Daft Punk beginnt mit „One More Time“?",
    answer: "Discovery", alternatives: ["Homework", "Human After All", "Random Access Memories"],
    reason: "„One More Time“ ist der erste Titel auf Discovery. Das Album erschien 2001.",
  },
  kindOfBlue: {
    prompt: "Wie heißt das Originalalbum von Miles Davis aus dem Jahr 1959, das mit „So What“ eröffnet?",
    answer: "Kind of Blue",
    reason: "Miles Davis nahm „So What“ für Kind of Blue auf. Columbia veröffentlichte das Album 1959.",
  },
  ramones: {
    prompt: "Welche Musikbewegung haben die Ramones im New York der 1970er mitgeprägt?",
    answer: "Punkrock", alternatives: ["Progressive Rock", "Glam Metal", "Grunge"],
    reason: "Die Ramones gehörten zu den frühen Punkrockbands in New York und trugen den Stil bis nach London.",
  },
  warehouse: {
    prompt: "In welcher Stadt lag The Warehouse, der Nachtclub, in dem Frankie Knuckles House mitprägte?",
    answer: "Chicago", alternatives: ["Detroit", "New York", "Philadelphia"],
    reason: "The Warehouse lag an der South Jefferson Street in Chicago. Frankie Knuckles legte dort regelmäßig auf.",
  },
  dub: {
    prompt: "Welche Musikrichtung mit drei Buchstaben entstand in Jamaika, als Produzenten wie King Tubby Reggae-Aufnahmen am Mischpult umgestalteten?",
    answer: "Dub", aliases: ["Dub-Reggae"],
    reason: "Dub-Produzenten bearbeiteten bestehende Aufnahmen, betonten oft Bass und Schlagzeug und setzten Echo oder Hall ein.",
  },
  starWars: {
    prompt: "Wer komponierte die Filmmusik zum ersten Star-Wars-Kinofilm von 1977?",
    answer: "John Williams", alternatives: ["Jerry Goldsmith", "John Barry", "Alan Silvestri"],
    reason: "John Williams gewann 1978 für die Filmmusik von Star Wars einen Oscar.",
  },
  zelda: {
    prompt: "Wer komponierte die Titelmusik des ursprünglichen The Legend of Zelda für das NES?",
    answer: "Koji Kondo", alternatives: ["Nobuo Uematsu", "Yoko Shimomura", "Hirokazu Tanaka"],
    reason: "Koji Kondo erzählt im Nintendo-Interview, wie er das Stück für den Spielauftakt schrieb.",
  },
  fellowship: {
    prompt: "Wer gewann 2002 für Der Herr der Ringe: Die Gefährten den Oscar für die beste Filmmusik?",
    answer: "Howard Shore", aliases: ["Shore"],
    reason: "Die Filmakademie zeichnete Howard Shore bei der 74. Oscarverleihung für diese Musik aus.",
  },
  saxophone: {
    prompt: "Welches dieser Blasinstrumente erzeugt den Ton mit einem schwingenden Rohrblatt am Mundstück?",
    answer: "Saxofon", alternatives: ["Trompete", "Querflöte", "Posaune"],
    reason: "Auf dem Mundstück eines Saxofons sitzt ein einzelnes Rohrblatt. Die Atemluft versetzt es in Schwingung.",
  },
  sustainPedal: {
    prompt: "Welches Pedal am akustischen Flügel hebt alle Dämpfer gleichzeitig von den Saiten?",
    answer: "Das rechte Pedal", alternatives: ["Das linke Pedal", "Das mittlere Pedal", "Keines der Pedale"],
    reason: "Das rechte Pedal hebt die Dämpfer, damit die Saiten weiter schwingen. Es heißt Dämpferpedal oder Haltepedal.",
  },
  midi: {
    prompt: "Über welchen 1983 erstmals veröffentlichten Standard mit vier Buchstaben tauschen Instrumente und Computer Spieldaten aus?",
    answer: "MIDI", aliases: ["Musical Instrument Digital Interface", "MIDI 1.0", "MIDI 1"],
    reason: "MIDI 1.0 definiert unter anderem Nachrichten zum Start einer Note und zur Auswahl eines Klangprogramms.",
  },
} satisfies Record<JeopardyQuestionId, QuestionCopy>;
