import type { JeopardyQuestionId, QuestionCopy } from '../core/jeopardy-questions';

export const jeopardyQuestions = {
  phonograph: {
    prompt: "Who developed the tinfoil phonograph in 1877?",
    answer: "Thomas Edison", alternatives: ["Alexander Graham Bell", "Guglielmo Marconi", "Nikola Tesla"],
    reason: "Edison devised a way to record and play back sound using a cylinder wrapped in tinfoil.",
  },
  gramophone: {
    prompt: "What shape was the recording surface on Emile Berliner’s gramophone?",
    answer: "A flat disc", alternatives: ["A cylinder", "A tape loop", "A sphere"],
    reason: "Berliner’s gramophone traced a groove across a flat disc. The Edison phonograph used a rotating cylinder.",
  },
  compactDisc: {
    prompt: "In what year did Sony launch its CDP-101 compact disc player in Japan?",
    answer: "1982",
    reason: "The CDP-101 went on sale in Japan on 1 October 1982, alongside an initial selection of albums on CD.",
  },
  queenSinger: {
    prompt: "Who joined Brian May and Roger Taylor as Queen’s original lead singer?",
    answer: "Freddie Mercury", alternatives: ["David Bowie", "Elton John", "Robert Plant"],
    reason: "Freddie Mercury joined May and Taylor as lead singer as their earlier band Smile became Queen.",
  },
  beatlesDrummer: {
    prompt: "Who took over from Pete Best on drums in the Beatles in 1962?",
    answer: "Ringo Starr", alternatives: ["George Harrison", "John Lennon", "Paul McCartney"],
    reason: "Ringo Starr replaced Pete Best shortly before the band’s early Parlophone recordings.",
  },
  nirvanaDrummer: {
    prompt: "Who played drums on Nirvana’s 1991 recording of ‘Smells Like Teen Spirit’?",
    answer: "Dave Grohl", aliases: ["David Grohl", "Grohl"],
    reason: "Dave Grohl was Nirvana’s drummer for the song and most of the recordings on Nevermind.",
  },
  nevermind: {
    prompt: "Which Nirvana studio album opens with ‘Smells Like Teen Spirit’?",
    answer: "Nevermind", alternatives: ["Bleach", "In Utero", "Incesticide"],
    reason: "‘Smells Like Teen Spirit’ opens Nevermind, Nirvana’s second studio album.",
  },
  discovery: {
    prompt: "Which Daft Punk studio album opens with ‘One More Time’?",
    answer: "Discovery", alternatives: ["Homework", "Human After All", "Random Access Memories"],
    reason: "‘One More Time’ is the opening track on Discovery, released in 2001.",
  },
  kindOfBlue: {
    prompt: "What is the title of the original 1959 Miles Davis album that opens with ‘So What’?",
    answer: "Kind of Blue",
    reason: "Miles Davis recorded ‘So What’ for Kind of Blue, released by Columbia in 1959.",
  },
  ramones: {
    prompt: "Which music movement did the Ramones help launch in New York in the 1970s?",
    answer: "Punk rock", alternatives: ["Progressive rock", "Glam metal", "Grunge"],
    reason: "The Ramones were early figures in New York punk rock and helped bring the sound to London.",
  },
  warehouse: {
    prompt: "Which city was home to The Warehouse, the nightclub where Frankie Knuckles helped shape house music?",
    answer: "Chicago", alternatives: ["Detroit", "New York", "Philadelphia"],
    reason: "The Warehouse stood on South Jefferson Street in Chicago. Frankie Knuckles was a resident DJ there.",
  },
  dub: {
    prompt: "What three-letter genre developed in Jamaica through producers such as King Tubby reshaping reggae recordings at the mixing desk?",
    answer: "Dub", aliases: ["Dub reggae"],
    reason: "Dub producers reworked existing recordings, often emphasizing bass and drums and using echo or reverb.",
  },
  starWars: {
    prompt: "Who composed the original score for the 1977 film Star Wars?",
    answer: "John Williams", alternatives: ["Jerry Goldsmith", "John Barry", "Alan Silvestri"],
    reason: "John Williams won the 1978 Academy Award for the original Star Wars score.",
  },
  zelda: {
    prompt: "Who composed the opening music for the original The Legend of Zelda on the NES?",
    answer: "Koji Kondo", alternatives: ["Nobuo Uematsu", "Yoko Shimomura", "Hirokazu Tanaka"],
    reason: "Koji Kondo recalls writing the opening piece himself before the game’s release.",
  },
  fellowship: {
    prompt: "Who won the 2002 Oscar for the original score of The Lord of the Rings: The Fellowship of the Ring?",
    answer: "Howard Shore", aliases: ["Shore"],
    reason: "The Academy awarded Howard Shore the Oscar for the score at its 74th ceremony.",
  },
  saxophone: {
    prompt: "Which of these wind instruments uses a vibrating reed on its mouthpiece?",
    answer: "Saxophone", alternatives: ["Trumpet", "Concert flute", "Trombone"],
    reason: "A saxophone has a single reed attached to the mouthpiece. Air from the player sets it vibrating.",
  },
  sustainPedal: {
    prompt: "Which pedal on an acoustic grand piano lifts all the dampers from the strings at once?",
    answer: "The right pedal", alternatives: ["The left pedal", "The middle pedal", "None of the pedals"],
    reason: "The right pedal lifts the dampers so strings can keep vibrating. It is called the damper or sustain pedal.",
  },
  midi: {
    prompt: "Which four-letter standard, first published in 1983, lets instruments and computers exchange musical performance messages?",
    answer: "MIDI", aliases: ["Musical Instrument Digital Interface", "MIDI 1.0", "MIDI 1"],
    reason: "MIDI 1.0 specifies messages such as which note to start and which program to select.",
  },
} satisfies Record<JeopardyQuestionId, QuestionCopy>;
