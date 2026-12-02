import type { GenreCardId } from '../core/genre-cards';

export const genreNotes = {
  'starset': { features: "Achte auf schwere Gitarren, Synthesizer und Spannungsbögen wie in einem Soundtrack.",
    reason: "Das Label beschreibt STARSET als Cinematic Rock und hebt Gitarren und elektronische Pulse hervor. Schwere Passagen können an Metal erinnern, deshalb zählt diese Wahl neutral." },
  'carnivore': { features: "Wuchtige E-Gitarren tragen einen melodischen Refrain.",
    reason: "Concord hebt bei diesem Song die Verbindung aus Schwere und Melodie hervor. Die Gitarren stützen Hard Rock, der Albumkontext Cinematic Rock. Metal bleibt als Grenzfall offen." },
  'smash': { features: "Druckvolle Rockgitarren treffen auf Elemente aus DJ-Sets und elektronischer Produktion.",
    reason: "Das Pressekit nennt Cinematic Rock. Gitarrist Per Bergquist erläutert, wie sich die Band zwischen Rockbesetzung und DJ-Set bewegt. Härtere Passagen lassen Alternative Metal plausibel erscheinen." },
  'neofuture': { features: "Kurze wiederkehrende Hook-Phrasen und elektronische Rhythmik treffen auf Rockgitarren.",
    reason: "Per Bergquist beschreibt die EDM-Struktur dieses Songs. Darum zählen EDM und elektronische Musik hier als Einflüsse. Cinematic Rock ist im Bandkontext plausibel und bleibt für den einzelnen Song neutral." },
  'sleep-token': { features: "Sehr schwere Passagen stehen neben melodischem Gesang und unterschiedlich geprägten Grooves.",
    reason: "Der Schlagzeuger II nennt Gospel-Schlagzeug, R&B und Pop als Einflüsse. Das Interview ordnet die Band Rock und Alternative Metal zu. Progressive Metal bleibt eine plausible Lesart." },
  'the-summoning': { features: "Ein schwerer Beginn geht in einen bassbetonten, synkopierten Groove über.",
    reason: "Schwere Gitarren und die Schlagzeugarbeit prägen die Metal-Passagen. Im Schlussabschnitt stützt der rhythmische Bass einen Funk-Einfluss. Die Wechsel lassen mehrere Metal-Subgenres plausibel erscheinen." },
  'nina-simone': { features: "Stimme und Klavier verbinden unterschiedliche Traditionen, von spirituellen Liedern bis zu klassischen Pianotechniken.",
    reason: "Die offizielle Diskografie belegt Jazz und Blues. Ausdruck und Repertoire sind auch prägend für Soul. Ausbildung und frühes Repertoire belegen klassische Musik, Gospel und Folk als Einflüsse." },
  'nirvana': { features: "Raue Gitarren, direkte Rhythmen und eingängige Melodien treffen auf starke Dynamikwechsel.",
    reason: "Die Rock & Roll Hall of Fame beschreibt Grunge, Punk-Einfluss und metallische Wurzeln der frühen Aufnahmen. Hard Rock ist als breitere Beschreibung plausibel und zählt neutral." },
} satisfies Record<GenreCardId, { features: string; reason: string }>;
