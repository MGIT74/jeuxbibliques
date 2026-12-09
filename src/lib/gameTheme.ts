// The same artwork and accent palette as the Astro site.
export const gameThemes: Record<string, { accent: string; deep: string; artwork: string }> = {
  'word-search': { accent: '#76edb7', deep: '#126c56', artwork: '/games/word-search.svg' },
  memory: { accent: '#a8a2ff', deep: '#4a45bb', artwork: '/games/memory.svg' },
  quiz: { accent: '#ffce70', deep: '#9b5020', artwork: '/games/quiz.svg' },
  'guess-word': { accent: '#73baff', deep: '#204ccb', artwork: '/games/guess-word.svg' },
  pectoral: { accent: '#c79bff', deep: '#663598', artwork: '/games/pectoral.svg' },
  'who-said': { accent: '#ff94c2', deep: '#b43269', artwork: '/games/who-said.svg' },
  'true-false': { accent: '#78dfdc', deep: '#126c7a', artwork: '/games/true-false.svg' },
  'verse-order': { accent: '#ffac72', deep: '#a14725', artwork: '/games/verse-order.svg' },
  'character-match': { accent: '#89d8fa', deep: '#185c93', artwork: '/games/character-match.svg' },
  'complete-verse': { accent: '#d3ef83', deep: '#507f31', artwork: '/games/complete-verse.svg' },
};
export const gameOrder = Object.keys(gameThemes);
export function getGameTheme(slug: string | undefined) {
  return slug ? gameThemes[slug] : undefined;
}


// Keep the public catalogue and administration aligned. The saved cover remains
// available for native/mobile clients and for games without a bundled poster.
export function getGameArtwork(game: { slug: string; cover_image_url?: string | null }) {
  return getGameTheme(game.slug)?.artwork || game.cover_image_url || null;
}
