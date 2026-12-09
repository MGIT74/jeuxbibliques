import { Loader2, ArrowDown, Sparkles } from 'lucide-react';
import { GameCard } from '../components/layout/GameCard';
import { GameShowcase } from '../components/layout/GameShowcase';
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
    return <div className="flex items-center justify-center min-h-[60vh]" role="status" aria-label="Chargement des jeux"><Loader2 className="animate-spin text-gold" size={40} /></div>;
  }

  return (
    <main className="jb-home">
      <section className="jb-hero">
        <div className="jb-grid-plane jb-grid-left" aria-hidden="true" /><div className="jb-grid-plane jb-grid-right" aria-hidden="true" />
        <div className="jb-hero-copy">
          <div className="jb-eyebrow"><span /> {games.length} MINI-JEUX · UN SEUL LIVRE</div>
          {profile?.username && <p className="jb-welcome">Salut, {profile.username} ! <Sparkles size={16} aria-hidden="true"/></p>}
          <h1>Joue. Découvre.<br/><span>Grandis dans la foi.</span></h1>
          <p>Choisis ton défi et pars à la découverte de la Bible. Une aventure pour apprendre en s’amusant !</p>
          <a className="btn-primary jb-hero-cta" href="#tous-les-jeux">Tous les jeux <ArrowDown size={18}/></a>
        </div>
        <GameShowcase games={ordered} onSelectGame={onSelectGame}/>
      </section>
      <div className="jb-home-content">
        <BannerSlider />
        <section id="tous-les-jeux" className="jb-catalog">
          <div className="jb-section-heading"><div><div className="jb-eyebrow"><span/> À TOI DE JOUER</div><h2>Choisis ton aventure.</h2></div><p>Explore les histoires, les personnages et les versets.</p></div>
          <div className="jb-catalog-grid">{ordered.map(game => <GameCard key={game.id} game={game} onClick={() => onSelectGame(game)}/>)}</div>
          {!ordered.length && <p className="jb-muted py-8">Aucun jeu disponible pour le moment.</p>}
        </section>
        {!profile && <p className="jb-home-tip">Connecte-toi pour sauvegarder ta progression et gagner des points !</p>}
      </div>
    </main>
  );
}
