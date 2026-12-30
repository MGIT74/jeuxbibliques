import { trUI } from '../../lib/i18n';
import { ArrowUpRight, Play, BookOpen } from 'lucide-react';
import type { Game } from '../../types/database';
import { getGameTheme, getGameArtwork } from '../../lib/gameTheme';
import type { CSSProperties } from 'react';

interface GameCardProps {
  game: Game;
  onClick: () => void;
}

export function GameCard({ game, onClick }: GameCardProps) {
  const theme = getGameTheme(game.slug);
  const artwork = getGameArtwork(game);
  return (
    <button type="button" onClick={onClick} className="jb-game-card group" style={{ '--game-accent': theme?.accent || '#d8f8a0', '--game-deep': theme?.deep || '#536843' } as CSSProperties} aria-label={trUI('Jouer à')+' '+trUI(game.name)}>
      <div className="jb-card-art">
        {artwork ? <img src={artwork} alt="" width={360} height={480} loading="lazy" decoding="async" /> : <BookOpen size={64} />}
        <div className="jb-age">{game.min_age}+ {trUI('ans')}</div>
        <span className="jb-card-play" aria-hidden="true"><Play size={18} fill="currentColor" /></span>
      </div>
      <div className="jb-card-info">
        <div><h3>{trUI(game.name)}</h3><p>{trUI(game.description ?? '')}</p></div>
        <span className="jb-card-arrow" aria-hidden="true"><ArrowUpRight size={19} /></span>
      </div>
      <div className="jb-card-footer"><span>{game.difficulty_levels.length} {trUI('niveaux')}</span><strong>{trUI("Jouer")}</strong></div>
    </button>
  );
}
