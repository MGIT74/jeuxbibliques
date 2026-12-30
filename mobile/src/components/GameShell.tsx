import { trUI } from '../lib/i18n';
import { useTheme } from '../contexts/ThemeContext';
import type { Palette } from '../theme';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { GameMotion } from './GameMotion';
import { Confetti } from './Confetti';
import { StyleSheet, Text, View } from 'react-native';
import { useReportRoundScore } from '../contexts/RoundScoreContext';
import type { Card, Difficulty } from '../lib/types';
import { useAuth } from '../contexts/AuthContext';
import { Button } from './ui';
import { Icon } from './Icon';
import { tap } from '../lib/feedback';
import { colors, fonts } from '../theme';

const LEVELS: { key: Difficulty; label: string }[] = [
  { key: 'easy', label: 'Facile' },
  { key: 'medium', label: 'Moyen' },
  { key: 'hard', label: 'Difficile' },
];

export interface ShellApi {
  difficulty: Difficulty;
  onFinish: (score: number, max: number) => void;
}

/**
 * Enveloppe commune des jeux : choix du niveau, écran de fin, envoi du score
 * au serveur (points, cœurs, cartes débloquées) et bouton « Rejouer ».
 */
export function GameShell({
  slug, onExit, render, skipDifficulty,
}: {
  slug: string;
  onExit: () => void;
  render: (p: ShellApi) => ReactNode;
  skipDifficulty?: boolean;
}) {
  const { colors } = useTheme();
  const s = make_s(colors);
  const { saveScore } = useAuth();
  const [difficulty, setDifficulty] = useState<Difficulty | null>(skipDifficulty ? 'easy' : null);
  const [result, setResult] = useState<{ score: number; max: number } | null>(null);
  const [unlocked, setUnlocked] = useState<Card[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const startedAt = useRef(Date.now());
  const saved = useRef(false);

  useEffect(() => { startedAt.current = Date.now(); saved.current = false; }, [runKey, difficulty]);

  async function onFinish(score: number, max: number) {
    if (saved.current) return;
    saved.current = true;
    setResult({ score, max });
    if (score / max >= 0.5) tap('success');
    setSaving(true); setSaveError(false);
    try {
      const res = await saveScore({
        game_slug: slug,
        score,
        max_score: max,
        difficulty,
        time_spent: Math.floor((Date.now() - startedAt.current) / 1000),
      });
      if (res.newly_unlocked_cards?.length) setUnlocked(res.newly_unlocked_cards);
    } catch { setSaveError(true); } finally { setSaving(false); }
  }

  if (!difficulty) {
    return (
      <View style={s.center}>
        <Text style={s.h2}>{trUI("Choisis ton niveau")}</Text>
        {LEVELS.map((l) => (
          <Button key={l.key} title={trUI(l.label)} onPress={() => setDifficulty(l.key)} style={{ alignSelf: 'stretch' }} />
        ))}
      </View>
    );
  }

  if (result) {
    const pct = Math.round((result.score / result.max) * 100);
    const victory = pct >= 50;
    return (
      <View style={{ flex: 1 }}>
      <ResultScore score={result.score} max={result.max} />
      <View style={s.center}>
        <GameMotion effect="success" style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.inverseSurface, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.gold }}>
          <Icon name={pct >= 70 ? 'trophy' : pct >= 40 ? 'ribbon' : 'book'} size={46} color={colors.goldBright} />
        </GameMotion>
        <View style={{flexDirection:"row", gap:8}}>{[1,2,3].map((n) => <GameMotion key={n} delay={n*120} effect="enter"><Icon name={n <= (pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 50 ? 1 : 0) ? "star" : "star-outline"} size={29} color={colors.goldBright}/></GameMotion>)}</View>
        <Text style={s.h2}>{result.score} / {result.max}</Text>
        {victory && <Text style={s.victory}>{trUI("Victoire !")}</Text>}
        <Text style={s.body}>{pct}% {trUI('de réussite')}</Text>
        {saving && <Text style={s.body}>{trUI("Enregistrement des points…")}</Text>}
        {saveError && <Text style={[s.body, { color: colors.red }]}>{trUI("Les points n’ont pas pu être confirmés. Vérifie ta connexion.")}</Text>}
        {unlocked.map((c) => (
          <Text key={c.id} style={s.unlock}><Icon name="albums" size={15} color={colors.goldDim} /> {trUI('Nouvelle carte débloquée :')} {c.name}</Text>
        ))}
        <Button disabled={saving} title={trUI("Rejouer")} onPress={() => { setResult(null); setUnlocked([]); setRunKey((k) => k + 1); }} style={{ alignSelf: 'stretch' }} />
        {!skipDifficulty && <Button disabled={saving} title={trUI("Changer de niveau")} variant="ghost" onPress={() => { setResult(null); setUnlocked([]); setDifficulty(null); }} style={{ alignSelf: 'stretch' }} />}
        <Button title={trUI("Retour aux jeux")} variant="ghost" onPress={onExit} style={{ alignSelf: 'stretch' }} />
      </View>
      {victory && <Confetti />}
      </View>
    );
  }

  return <View style={{ flex: 1 }} key={`${difficulty}-${runKey}`}>{render({ difficulty, onFinish })}</View>;
}

function ResultScore({ score, max }: { score: number; max: number }) {
  useReportRoundScore(score, max);
  return null;
}

export function GameMessage({ text, onExit }: { text: string; onExit: () => void }) {
  const { colors } = useTheme();
  const s = make_s(colors);
  return (
    <View style={s.center}>
      <Text style={s.body}>{trUI(text)}</Text>
      <Button title={trUI("Retour")} onPress={onExit} />
    </View>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 14 },
  h2: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink, textAlign: 'center' },
  body: { fontFamily: fonts.body, fontSize: 16, color: (colors.ink + 'b3'), textAlign: 'center' },
  victory: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.goldDim, textAlign: 'center' },
  unlock: { fontFamily: fonts.bodyBold, color: colors.goldDim, textAlign: 'center' },
});
