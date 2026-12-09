import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Play, Pause } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { Game } from '../../types/database';
import { getGameTheme } from '../../lib/gameTheme';

export function GameShowcase({ games, onSelectGame }: { games: Game[]; onSelectGame: (game: Game) => void }) {
  const featured = games.filter(game => getGameTheme(game.slug));
  const [index, setIndex] = useState(2);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [interacting, setInteracting] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const count = featured.length;
  const active = count ? index % count : 0;
  useEffect(() => {
    if (paused || interacting || count < 2) return;
    const id = window.setInterval(() => { if (!document.hidden) setIndex(i => (i + 1) % count); }, 4400);
    return () => window.clearInterval(id);
  }, [paused, interacting, count]);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setPaused(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  if (!count) return null;
  const move = (delta: number) => setIndex(i => (i + delta + count) % count);
  return (
    <section className="jb-showcase" aria-label="Jeux à découvrir" aria-roledescription="carrousel"
      onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)}
      onFocus={() => setInteracting(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setInteracting(false); }}
      onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); move(e.key === 'ArrowLeft' ? -1 : 1); } }}>
      <div className="jb-stage" onTouchStart={e => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; swiped.current = false; }}
        onTouchEnd={e => { if (!touch.current) return; const dx = e.changedTouches[0].clientX - touch.current.x; const dy = e.changedTouches[0].clientY - touch.current.y; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { swiped.current = true; move(dx < 0 ? 1 : -1); } touch.current = null; }}>
        {featured.map((game, i) => {
          let offset = (i - active + count) % count;
          if (offset > count / 2) offset -= count;
          const distance = Math.abs(offset);
          return <button type="button" key={game.id} className={'jb-slide' + (offset === 0 ? ' is-active' : '')} tabIndex={offset === 0 ? 0 : -1} aria-hidden={distance > 2} aria-label={offset === 0 ? 'Jouer à ' + game.name : 'Sélectionner ' + game.name}
            style={{ '--offset': offset, '--distance': distance, '--rotation': offset * 9 + 'deg', '--game-accent': getGameTheme(game.slug)?.accent } as CSSProperties}
            onClick={() => { if (swiped.current) { swiped.current = false; return; } if (offset !== 0) setIndex(i); else onSelectGame(game); }}>
            <img src={getGameTheme(game.slug)?.artwork} alt="" width={360} height={480} draggable={false} />
            {offset === 0 && <span className="jb-slide-play"><Play size={14} fill="currentColor" /> Jouer</span>}
          </button>;
        })}
      </div>
      <div className="jb-showcase-controls">
        <div className="jb-control-pair"><button type="button" className="jb-icon-button" onClick={() => move(-1)} aria-label="Jeu précédent"><ArrowLeft size={18}/></button><button type="button" className="jb-icon-button" onClick={() => move(1)} aria-label="Jeu suivant"><ArrowRight size={18}/></button></div>
        <div className="jb-featured-label"><span>{String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span><strong>{featured[active].name}</strong></div>
        <button type="button" className="jb-icon-button" onClick={() => setPaused(!paused)} aria-label={paused ? 'Relancer le défilement' : 'Mettre en pause'}>{paused ? <Play size={16}/> : <Pause size={16}/>}</button>
      </div>
      <div className="jb-dots">{featured.map((game, i) => <button key={game.id} type="button" aria-label={game.name} aria-current={i === active ? 'true' : undefined} onClick={() => setIndex(i)} />)}</div>
    </section>
  );
}
