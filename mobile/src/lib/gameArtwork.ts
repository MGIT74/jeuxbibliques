import type { Game } from './types';
// Rasterized official web artwork, bundled locally to avoid iOS CoreSVG decoding crashes.
export const gameArt: Record<string, { source: number; accent: string; deep: string }> = {
  'word-search': { source: require('../../assets/games/word-search.png'), accent: '#76edb7', deep: '#126c56' },
  memory: { source: require('../../assets/games/memory.png'), accent: '#a8a2ff', deep: '#4a45bb' },
  quiz: { source: require('../../assets/games/quiz.png'), accent: '#ffce70', deep: '#9b5020' },
  'guess-word': { source: require('../../assets/games/guess-word.png'), accent: '#73baff', deep: '#204ccb' },
  pectoral: { source: require('../../assets/games/pectoral.png'), accent: '#c79bff', deep: '#663598' },
  'who-said': { source: require('../../assets/games/who-said.png'), accent: '#ff94c2', deep: '#b43269' },
  'true-false': { source: require('../../assets/games/true-false.png'), accent: '#78dfdc', deep: '#126c7a' },
  'verse-order': { source: require('../../assets/games/verse-order.png'), accent: '#ffac72', deep: '#a14725' },
  'character-match': { source: require('../../assets/games/character-match.png'), accent: '#89d8fa', deep: '#185c93' },
  'complete-verse': { source: require('../../assets/games/complete-verse.png'), accent: '#d3ef83', deep: '#507f31' },
};
export function getGameArtwork(game: Pick<Game, 'slug' | 'cover_image_url'>) {
  return gameArt[game.slug]?.source ?? (game.cover_image_url ? { uri: game.cover_image_url } : null);
}
