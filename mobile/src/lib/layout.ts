import { useWindowDimensions } from 'react-native';

// Largeurs maximales du contenu : sur iPad, le contenu est centré au lieu
// d'être étiré sur toute la largeur de l'écran.
export const CONTENT_MAX = 760; // formulaires, jeux, admin
export const GRID_MAX = 1100; // grilles (jeux, cartes)

/** Infos de mise en page selon la taille de l'écran (téléphone / tablette). */
export function useLayout() {
  const { width, height } = useWindowDimensions();
  const isTablet = Math.min(width, height) >= 600;
  const gridWidth = Math.min(width, GRID_MAX);
  const columns = gridWidth >= 1000 ? 4 : gridWidth >= 700 ? 3 : 2;
  return { width, height, isTablet, columns, contentWidth: Math.min(width, CONTENT_MAX) };
}
