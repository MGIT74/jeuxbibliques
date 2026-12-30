import { trUI } from '../lib/i18n';
import { useReportRoundScore } from '../contexts/RoundScoreContext';
import { useTheme } from '../contexts/ThemeContext';
import type { Palette } from '../theme';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GameMotion, RoundProgress } from '../components/GameMotion';
import { PressableScale } from '../components/PressableScale';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFetch, shuffle } from '../lib/game';
import type { Difficulty } from '../lib/types';
import { Loading } from '../components/ui';
import { GameMessage } from '../components/GameShell';
import { tap } from '../lib/feedback';
import { colors, fonts } from '../theme';

interface Word { id: string; word: string; hint: string | null; category: string | null }
interface MCard { id: number; content: string; type: 'word' | 'hint'; pairId: number }

export function MemoryGame({ difficulty, onFinish, onExit }: { difficulty: Difficulty; onFinish: (s: number, m: number) => void; onExit: () => void }) {
  const { colors } = useTheme();
  const s = make_s(colors);
  const { data, loading, error } = useFetch<Word[]>(`/bible-words?difficulty=${difficulty}`);
  const pairCount = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;

  const cards = useMemo<MCard[]>(() => {
    if (!data) return [];
    const out: MCard[] = [];
    shuffle(data).slice(0, pairCount).forEach((w, i) => {
      out.push({ id: i * 2, content: w.word, type: 'word', pairId: i });
      out.push({ id: i * 2 + 1, content: w.hint || w.category || 'Bible', type: 'hint', pairId: i });
    });
    return shuffle(out);
  }, [data, pairCount]);

  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [mismatch, setMismatch] = useState<number[]>([]);
  const pending = useRef<number[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  useEffect(() => {
    if (cards.length > 0 && matched.size === cards.length / 2) {
      const t = setTimeout(() => onFinish(cards.length / 2, cards.length / 2), 500);
      return () => clearTimeout(t);
    }
  }, [matched, cards.length, onFinish]);

  useReportRoundScore(matched.size, cards.length / 2, !loading && !error);

  if (loading) return <Loading />;
  if (error || cards.length === 0) return <GameMessage text={error ?? 'Aucune carte disponible.'} onExit={onExit} />;

  function press(card: MCard) {
    if (locked || pending.current.length >= 2 || pending.current.includes(card.id) || matched.has(card.pairId)) return;
    const next = [...pending.current, card.id];
    pending.current = next;
    setFlipped(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      setLocked(true);
      const [a, b] = next.map((id) => cards.find((c) => c.id === id)!);
      if (a.pairId === b.pairId) {
        tap('success');
        timer.current = setTimeout(() => { setMatched((m) => new Set(m).add(a.pairId)); pending.current = []; setFlipped([]); setLocked(false); }, 400);
      } else {
        setMismatch(next); tap("error");
        timer.current = setTimeout(() => { setMismatch([]); pending.current = []; setFlipped([]); setLocked(false); }, 1000);
      }
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={s.info}>{trUI('Associe chaque mot à son indice')} · {moves} {trUI('coups')} · {matched.size}/{cards.length / 2}</Text>
      <RoundProgress score={matched.size} max={cards.length / 2} accent="#a8a2ff"/>
      <Text style={s.info}>{mismatch.length ? trUI("Essaie une autre paire !") : matched.size ? trUI("Bravo !")+" "+trUI("Paires trouvées :")+" "+matched.size : trUI("Retourne deux cartes.")}</Text>
      <View style={s.grid}>
        {cards.map((c) => {
          const open = flipped.includes(c.id) || matched.has(c.pairId);
          return (
            <GameMotion key={c.id} style={s.card} effect={matched.has(c.pairId) ? "success" : mismatch.includes(c.id) ? "error" : "none"}>
            <PressableScale disabled={locked || open} onPress={() => press(c)} style={[s.face, open ? (matched.has(c.pairId) ? s.matched : s.open) : s.closed]}>
              <Text style={[s.cardText, open ? { color: colors.ink } : { color: colors.goldBright, fontSize: 28 }]} numberOfLines={5}>
                {open ? c.content : '✦'}
              </Text>
              {open && <Text style={s.tag}>{c.type === 'word' ? trUI('MOT') : trUI('INDICE')}</Text>}
            </PressableScale></GameMotion>
          );
        })}
      </View>
    </ScrollView>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  info: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.goldDim },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: '31%', maxWidth: 170, flexGrow: 1, height: 110 },
  face: { flex: 1, width: "100%", borderRadius: 14, padding: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  closed: { backgroundColor: colors.inverseSurface, borderColor: colors.gold },
  open: { backgroundColor: colors.surface, borderColor: colors.gold },
  matched: { backgroundColor: colors.surface, borderColor: colors.green },
  cardText: { fontFamily: fonts.bodyBold, fontSize: 13, textAlign: 'center' },
  tag: { fontFamily: fonts.body, fontSize: 9, color: colors.goldDim, marginTop: 4 },
});
