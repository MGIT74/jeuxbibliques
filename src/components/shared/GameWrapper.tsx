import { trUI } from '../../lib/i18n';
import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';
import { useParams } from 'react-router-dom';
import type { CSSProperties } from 'react';
import type { Difficulty } from '../../types/database';
import { getGameTheme } from '../../lib/gameTheme';
import { DifficultySelector } from './DifficultySelector';

interface GameWrapperProps {
  title: string;
  score: number;
  maxScore: number;
  difficulty: Difficulty;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onBack: () => void;
  onRestart: () => void;
  darkMode: boolean;
  children: React.ReactNode;
  showDifficulty?: boolean;
}

export function GameWrapper({ title, score, maxScore, difficulty, onDifficultyChange, onBack, onRestart, darkMode, children, showDifficulty = true }: GameWrapperProps) {
  const { slug } = useParams();
  const theme = getGameTheme(slug);
  return (
    <main className="jb-game-shell" data-game={slug} style={{ '--game-accent': theme?.accent || '#d8f8a0', '--game-deep': theme?.deep || '#536843' } as CSSProperties}>
      <div className="jb-game-top">
        <button type="button" onClick={onBack} className="jb-back"><ArrowLeft size={18}/> <span>{trUI("Les jeux")}</span></button>
        <div className="jb-game-top-actions"><div className="jb-score" aria-label={'Score : ' + score + ' sur ' + maxScore}><Trophy size={20}/><span><strong>{score}</strong> / {maxScore}</span></div>
          <button type="button" onClick={onRestart} className="jb-icon-button" aria-label={trUI("Recommencer")} title={trUI("Recommencer")}><RotateCcw size={19}/></button></div>
      </div>
      <section className="jb-game-banner">
        {theme && <div className="jb-game-banner-art"><img src={theme.artwork} alt="" width={360} height={480}/></div>}
        <div className="jb-game-banner-copy"><div className="jb-eyebrow"><span/> {trUI("À TOI DE JOUER")}</div><h1>{trUI(title)}</h1><p>{trUI("Un nouveau défi t’attend !")}</p></div>
      </section>
      {showDifficulty && <DifficultySelector selected={difficulty} onChange={onDifficultyChange} darkMode={darkMode}/>}
      <div className="jb-play-content">{children}</div>
    </main>
  );
}
