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
const clean = (w: string) => w.replace(/[.,;:!?«»"]/g, '');

function buildBlanks(text: string, count: number) {
  const words = text.split(' ');
  const candidates = words.map((w, i) => ({ w: clean(w), i })).filter((x) => x.w.length >= 3);
  const picked = shuffle(candidates).slice(0, Math.min(count, candidates.length)).sort((a, b) => a.i - b.i);
  const answers = picked.map((p) => p.w);
  const distractors = shuffle(candidates.filter((c) => !answers.includes(c.w)).map((c) => c.w)).slice(0, count);
  return { words, blankIdx: picked.map((p) => p.i), answers, options: shuffle([...answers, ...distractors]) };
}

export function CompleteVerseGame({ difficulty, onFinish, onExit }: { difficulty: Difficulty; onFinish: (s: number, m: number) => void; onExit: () => void }) {
  const { colors } = useTheme();
  const s = make_s(colors);
  const { data, loading, error } = useFetch<Verse[]>(`/verses?difficulty=${difficulty}`);
  const blankCount = difficulty === 'easy' ? 2 : difficulty === 'medium' ? 3 : 4;
  const verses = useMemo(() => (data ? shuffle(data).slice(0, 5) : []), [data]);

  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [filled, setFilled] = useState<(string | null)[]>([]);
  const [checked, setChecked] = useState(false);

  const verse = verses[index];
  const round = useMemo(() => (verse ? buildBlanks(verse.text, blankCount) : null), [verse, blankCount]);

  useEffect(() => { if (round) { setFilled(round.answers.map(() => null)); setChecked(false); } }, [round]);

  useReportRoundScore(score, verses.length, !loading && !error);

  if (loading) return <Loading />;
  if (error || !verse || !round) return <GameMessage text={error ?? 'Aucun verset disponible.'} onExit={onExit} />;

  const used = filled.filter(Boolean) as string[];
  const remaining = [...round.options];
  used.forEach((u) => { const k = remaining.indexOf(u); if (k >= 0) remaining.splice(k, 1); });
  const allFilled = filled.every(Boolean);

  function pick(word: string) {
    if (checked) return;
    const k = filled.findIndex((f) => !f);
    if (k >= 0) setFilled((f) => f.map((x, i) => (i === k ? word : x)));
  }

  function check() {
    setChecked(true);
    const ok = filled.every((f, i) => f?.toLowerCase() === round!.answers[i].toLowerCase());
    const newScore = ok ? score + 1 : score;
    if (ok) setScore(newScore);
    setTimeout(() => {
      if (index < verses.length - 1) setIndex((i) => i + 1);
      else onFinish(newScore, verses.length);
    }, 2200);
  }

  let b = -1;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Text style={s.info}>Verset {index + 1} / {verses.length} · Score {score}</Text>
      <RoundProgress score={index+1} max={verses.length} accent="#d3ef83"/>
      <View style={s.verseBox}>
        <View style={s.wrap}>
          {round.words.map((w, i) => {
            if (!round.blankIdx.includes(i)) return <Text key={i} style={s.word}>{w} </Text>;
            b += 1;
            const k = b;
            const val = filled[k];
            const ok = checked ? val?.toLowerCase() === round.answers[k].toLowerCase() : null;
            return (
              <GameMotion key={i} effect={ok === true ? "success" : ok === false ? "error" : val ? "success" : "none"}><PressableScale onPress={() => { if (!checked && val) setFilled((f) => f.map((x, j) => (j === k ? null : x))); }}
                style={[s.blank, ok === true && s.ok, ok === false && s.ko]}>
                <Text style={s.blankText}>{val ?? '＿＿＿'}</Text>
                {ok === false && <Text style={s.correction}>{round.answers[k]}</Text>}
              </PressableScale></GameMotion>
            );
          })}
        </View>
        <Text style={s.ref}>{verse.reference}</Text>
      </View>
      <View style={s.options}>
        {remaining.map((o, i) => (
          <PressableScale key={`${o}-${i}`} onPress={() => pick(o)} style={s.option}><Text style={s.optionText}>{o}</Text></PressableScale>
        ))}
      </View>
      {allFilled && !checked && <Button title={trUI("Vérifier")} onPress={check} />}
    </ScrollView>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  info: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.goldDim },
  verseBox: { backgroundColor: colors.inverseSurface, borderRadius: radius.tile, padding: 18 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 8 },
  word: { fontFamily: fonts.display, fontSize: 18, color: colors.inverseText, lineHeight: 28 },
  blank: { backgroundColor: 'rgba(230,190,90,0.18)', borderBottomWidth: 2, borderColor: colors.goldBright, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, marginRight: 6 },
  blankText: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.goldBright },
  ok: { backgroundColor: 'rgba(63,155,110,0.35)', borderColor: colors.green },
  ko: { backgroundColor: 'rgba(200,80,61,0.35)', borderColor: colors.red },
  correction: { fontFamily: fonts.body, fontSize: 11, color: '#9be3bb' },
  ref: { fontFamily: fonts.body, fontSize: 13, color: colors.goldBright, marginTop: 12 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.gold, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14 },
  optionText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
});
