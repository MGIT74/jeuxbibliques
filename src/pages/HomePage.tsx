import { trUI, getLocale } from '../lib/i18n';
import { Loader2, Sparkles } from 'lucide-react';
import { GameCard } from '../components/layout/GameCard';
import { BannerSlider } from '../components/shared/BannerSlider';
import { useGames } from '../hooks/useGameData';
import { useAuth } from '../contexts/AuthContext';
import { gameOrder } from '../lib/gameTheme';
import type { Game } from '../types/database';

interface HomePageProps {
  onSelectGame: (game: Game) => void;
  darkMode: boolean;
}

export function HomePage({ onSelectGame }: HomePageProps) {
  const { games, loading } = useGames();
  const { profile } = useAuth();
  const ordered = [...games].sort((a, b) => {
    const order = (slug: string) => gameOrder.indexOf(slug) < 0 ? gameOrder.length : gameOrder.indexOf(slug);
    return order(a.slug) - order(b.slug);
  });

  if (loading) {
    return <div className="flex items-center justify-center min-h-[60vh]" role="status" aria-label={trUI("Chargement des jeux")}><Loader2 className="animate-spin text-gold" size={40} /></div>;
  }

  return (
    <main className="jb-home">
      <div className="jb-home-content">
        <BannerSlider />
        <section id="tous-les-jeux" className="jb-catalog">
          <div className="jb-section-heading"><div><div className="jb-eyebrow"><span/> {trUI("À TOI DE JOUER")}</div><h1 className="jb-catalog-title">{profile?.username ? `Salut, ${profile.username} !` : trUI('Choisis ton aventure.')}</h1>{profile?.username && <p className="jb-catalog-subtitle">{trUI("Choisis ton jeu")} <Sparkles size={16} aria-hidden="true"/></p>}</div><p>{games.length} jeux bibliques · Explore les histoires, les personnages et les versets.</p></div>
          {getLocale()!=='fr' && <p className="jb-muted py-2">{trUI('Les versets traduits sont des adaptations pédagogiques. Certains contenus personnalisés peuvent rester en français.')}</p>}
          <div className="jb-catalog-grid">{ordered.map(game => <GameCard key={game.id} game={game} onClick={() => onSelectGame(game)}/>)}</div>
          {!ordered.length && <p className="jb-muted py-8">{trUI("Aucun jeu disponible pour le moment.")}</p>}
        </section>
      </div>
    </main>
  );
}
