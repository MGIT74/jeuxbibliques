import { trUI } from '../../lib/i18n';
import { Sparkles, Zap, Flame } from 'lucide-react';
import type { Difficulty } from '../../types/database';

interface DifficultySelectorProps {
  selected: Difficulty;
  onChange: (difficulty: Difficulty) => void;
  darkMode: boolean;
}
const difficulties = [
  { value: 'easy' as const, label: 'Facile', Icon: Sparkles },
  { value: 'medium' as const, label: 'Moyen', Icon: Zap },
  { value: 'hard' as const, label: 'Difficile', Icon: Flame },
];

export function DifficultySelector({ selected, onChange }: DifficultySelectorProps) {
  return (
    <div className="jb-difficulty" role="group" aria-label={trUI("Niveau de difficulté")}>
      <span className="jb-difficulty-label">{trUI("Niveau")}</span>
      <div className="jb-difficulty-options">
      {difficulties.map(({value, label, Icon}) => <button key={value} type="button" onClick={() => onChange(value)} aria-pressed={selected === value} className={selected === value ? 'is-selected' : ''}><Icon size={18}/>{trUI(label)}</button>)}
      </div>
    </div>
  );
}
