import { trUI } from '../lib/i18n';
import { GameMotion, RoundProgress } from '../components/GameMotion';
import { useReportRoundScore } from '../contexts/RoundScoreContext';
import { useTheme } from '../contexts/ThemeContext';
import type { Palette } from '../theme';
import { useEffect, useMemo, useState } from 'react';
import { PressableScale } from '../components/PressableScale';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFetch, shuffle } from '../lib/game';
import type { Difficulty } from '../lib/types';
import { Button, Loading } from '../components/ui';
import { GameMessage } from '../components/GameShell';
import { colors, fonts, radius } from '../theme';

interface Verse { id: string; reference: string; text: string }
interface W { id: number; word: string }

export function VerseOrderGame({ difficulty, onFinish, onExit }: { difficulty: Difficulty; onFinish: (s: number, m: number) => void; onExit: () => void }) {
  const { colors } = useTheme();
  const s = make_s(colors);
  const { data, loading, error } = useFetch<Verse[]>(`/verses?difficulty=${difficulty}`);
  const wordLimit = difficulty === 'easy' ? 6 : difficulty === 'medium' ? 8 : 10;
  const verses = useMemo(() => (data ? shuffle(data).slice(0, 5) : []), [data]);

  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [pool, setPool] = useState<W[]>([]);
  const [ordered, setOrdered] = useState<W[]>([]);
  const [result, setResult] = useState<null | boolean>(null);

  const verse = verses[index];
  const original = useMemo(
    () => (verse ? verse.text.replace(/[.,;:!?]/g, '').split(' ').filter(Boolean).slice(0, wordLimit) : []),
    [verse, wordLimit],
  );

  useEffect(() => {
    setPool(shuffle(original.map((word, id) => ({ id, word }))));
    setOrdered([]);
    setResult(null);
  }, [original]);

  useReportRoundScore(score, verses.length, !loading && !error);

  if (loading) return <Loading />;
  if (error || !verse) return <GameMessage text={error ?? 'Aucun verset disponible.'} onExit={onExit} />;

  function check() {
    const ok = ordered.map((w) => w.word).join(' ') === original.join(' ');
    setResult(ok);
    const newScore = ok ? score + 1 : score;
    if (ok) setScore(newScore);
    setTimeout(() => {
      if (index < verses.length - 1) setIndex((i) => i + 1);
      else onFinish(newScore, verses.length);
    }, 2200);
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Text style={s.info}>Verset {index + 1} / {verses.length} · Score {score}</Text>
      <Text style={s.help}>Remets les mots dans l'ordre : {verse.reference}</Text>
      <RoundProgress score={index+1} max={verses.length} accent="#ffac72"/>
      <GameMotion effect={result === true ? "success" : result === false ? "error" : "none"} style={[s.zone, result === true && s.ok, result === false && s.ko]}>
        {ordered.length === 0 && <Text style={s.placeholder}>{trUI("Touche les mots ci-dessous…")}</Text>}
        {ordered.map((w) => (
          <GameMotion key={w.id} effect="success"><PressableScale disabled={result !== null} onPress={() => { setOrdered((o) => o.filter((x) => x.id !== w.id)); setPool((p) => [...p, w]); }} style={s.chipOrdered}>
            <Text style={[s.chipText, { color: colors.accentText }]}>{w.word}</Text>
          </PressableScale></GameMotion>
        ))}
      </GameMotion>
      {result === false && <Text style={s.answer}>✔ {original.join(' ')}</Text>}
      <View style={s.zoneFree}>
        {pool.map((w) => (
          <PressableScale key={w.id} disabled={result !== null} onPress={() => { setPool((p) => p.filter((x) => x.id !== w.id)); setOrdered((o) => [...o, w]); }} style={s.chip}>
            <Text style={s.chipText}>{w.word}</Text>
          </PressableScale>
        ))}
      </View>
      {pool.length === 0 && result === null && <Button title={trUI("Vérifier")} onPress={check} />}
    </ScrollView>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  info: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.goldDim },
  help: { fontFamily: fonts.body, fontSize: 14, color: (colors.ink + 'bf') },
  zone: { minHeight: 90, flexDirection: 'row', flexWrap: 'wrap', gap: 8, backgroundColor: colors.inverseSurface, borderRadius: radius.tile, padding: 14, borderWidth: 2, borderColor: 'transparent' },
  ok: { borderColor: colors.green }, ko: { borderColor: colors.red },
  placeholder: { fontFamily: fonts.body, color: 'rgba(245,241,232,0.5)' },
  zoneFree: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.gold, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 },
  chipOrdered: { backgroundColor: colors.goldBright, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 },
  chipText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  answer: { fontFamily: fonts.bodyBold, color: colors.green, fontSize: 14 },
});
