export const genreTypes = {
  rock: 'family', metal: 'family', electronic: 'family', pop: 'family', jazz: 'family',
  soul: 'family', blues: 'family', classical: 'family', folk: 'family', funk: 'family',
  reggae: 'family', country: 'family', gospel: 'family', rnb: 'family',
  cinematicRock: 'style', hardRock: 'style', altMetal: 'style', progMetal: 'style', grunge: 'style',
  punk: 'style', edm: 'style', disco: 'style', techno: 'style', bluegrass: 'style', deathMetal: 'style',
} as const;
export type GenreId = keyof typeof genreTypes;
