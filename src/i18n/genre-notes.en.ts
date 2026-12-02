import type { GenreCardId } from '../core/genre-cards';

export const genreNotes = {
  'starset': { features: "Listen for heavy guitars, synths and soundtrack-like arcs.",
    reason: "The label describes STARSET as cinematic rock and highlights guitars and electronic pulses. Heavy sections can suggest metal, so that choice is neutral." },
  'carnivore': { features: "Powerful electric guitars support a melodic chorus.",
    reason: "Concord highlights this song’s combination of heaviness and melody. The guitars support hard rock and the album context supports cinematic rock. Metal remains a borderline choice." },
  'smash': { features: "Forceful rock guitars meet elements from DJ sets and electronic production.",
    reason: "The press kit identifies cinematic rock. Guitarist Per Bergquist explains how the band combines a rock lineup with elements of a DJ set. Heavier passages make alternative metal plausible." },
  'neofuture': { features: "Short repeated hooks and electronic rhythms meet rock guitars.",
    reason: "Per Bergquist describes this song’s EDM structure. EDM and electronic music therefore count as influences. Cinematic rock fits the band’s wider style and stays neutral for this song." },
  'sleep-token': { features: "Very heavy sections sit alongside melodic vocals and a variety of grooves.",
    reason: "Drummer II cites gospel drumming, R&B and pop as influences. The interview places the band in rock and alternative metal. Progressive metal remains a plausible reading." },
  'the-summoning': { features: "A heavy opening gives way to a bass-led, syncopated groove.",
    reason: "Heavy guitars and drums shape the metal sections. The closing bass groove supports a funk influence. The changes between sections make several metal subgenres plausible." },
  'nina-simone': { features: "Voice and piano connect different traditions, from spirituals to classical piano technique.",
    reason: "The official discography documents jazz and blues. Her expression and repertoire also place her within soul. Her training and early repertoire support classical, gospel and folk influences." },
  'nirvana': { features: "Rough guitars, direct rhythms and memorable melodies meet strong dynamic contrasts.",
    reason: "The Rock & Roll Hall of Fame identifies grunge, a punk influence and the early recordings’ metal roots. Hard rock is a plausible broader description and scores neutrally." },
} satisfies Record<GenreCardId, { features: string; reason: string }>;
