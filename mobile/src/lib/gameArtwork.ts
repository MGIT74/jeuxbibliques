import type { Game } from './types';
// Bundled copies of the official web artwork; available even before the network responds.
export const gameArt: Record<string, { source: number; accent: string; deep: string }> = {
  'word-search': { source: require('../../assets/games/word-search.svg'), accent: '#76edb7', deep: '#126c56' },
  memory: { source: require('../../assets/games/memory.svg'), accent: '#a8a2ff', deep: '#4a45bb' },
  quiz: { source: require('../../assets/games/quiz.svg'), accent: '#ffce70', deep: '#9b5020' },
  'guess-word': { source: require('../../assets/games/guess-word.svg'), accent: '#73baff', deep: '#204ccb' },
  pectoral: { source: require('../../assets/games/pectoral.svg'), accent: '#c79bff', deep: '#663598' },
  'who-said': { source: require('../../assets/games/who-said.svg'), accent: '#ff94c2', deep: '#b43269' },
  'true-false': { source: require('../../assets/games/true-false.svg'), accent: '#78dfdc', deep: '#126c7a' },
  'verse-order': { source: require('../../assets/games/verse-order.svg'), accent: '#ffac72', deep: '#a14725' },
  'character-match': { source: require('../../assets/games/character-match.svg'), accent: '#89d8fa', deep: '#185c93' },
  'complete-verse': { source: require('../../assets/games/complete-verse.svg'), accent: '#d3ef83', deep: '#507f31' },
};
export function getGameArtwork(game: Pick<Game, 'slug' | 'cover_image_url'>) {
  return gameArt[game.slug]?.source ?? (game.cover_image_url ? { uri: game.cover_image_url } : null);
}
