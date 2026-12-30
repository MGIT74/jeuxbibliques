import { trUI } from '../lib/i18n';
import { GameMotion, RoundProgress } from '../components/GameMotion';
import { useReportRoundScore } from '../contexts/RoundScoreContext';
import { useTheme } from '../contexts/ThemeContext';
import type { Palette } from '../theme';
import { useEffect, useMemo, useState } from 'react';
import { PressableScale } from '../components/PressableScale';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFetch, shuffle, stripAccents } from '../lib/game';
import type { Difficulty } from '../lib/types';
import { useAuth } from '../contexts/AuthContext';
import { Button, Loading } from '../components/ui';
import { Icon } from '../components/Icon';
import { GameMessage } from '../components/GameShell';
import { colors, fonts, radius } from '../theme';

interface Word { id: string; word: string; hint: string | null }
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const FREE = new Set([' ', '-', "'", '’']);

export function GuessWordGame({ difficulty, onFinish, onExit }: { difficulty: Difficulty; onFinish: (s: number, m: number) => void; onExit: () => void }) {
  const { colors } = useTheme();
  const s = make_s(colors);
  const { user, spendHeart } = useAuth();
  const { data, loading, error } = useFetch<Word[]>(`/bible-words?difficulty=${difficulty}`);
  const maxWrong = difficulty === 'easy' ? 8 : difficulty === 'medium' ? 6 : 4;
  const words = useMemo(() => (data ? shuffle(data).slice(0, 5) : []), [data]);

  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [guessed, setGuessed] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [over, setOver] = useState<null | 'won' | 'lost'>(null);
  const [usingHeart, setUsingHeart] = useState(false);

  const current = words[index];
  const target = current ? stripAccents(current.word.toUpperCase()) : '';

  useEffect(() => {
    if (!current || over) return;
    const done = [...target].every((l) => FREE.has(l) || guessed.has(l));
    if (done) setOver('won');
    else if (wrong >= maxWrong) setOver('lost');
  }, [guessed, wrong, current, target, maxWrong, over]);

  useEffect(() => {
    if (!over) return;
    const newScore = over === 'won' ? score + 1 : score;
    const t = setTimeout(() => {
      if (over === 'won') setScore(newScore);
      if (index < words.length - 1) {
        setIndex((i) => i + 1); setGuessed(new Set()); setWrong(0); setShowHint(false); setOver(null);
      } else {
        onFinish(newScore, words.length);
      }
    }, 1800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  useReportRoundScore(score + (over === "won" ? 1 : 0), words.length, !loading && !error);

  if (loading) return <Loading />;
  if (error || !current) return <GameMessage text={error ?? 'Aucun mot disponible.'} onExit={onExit} />;

  function guess(l: string) {
    if (over || usingHeart || guessed.has(l)) return;
    setGuessed((g) => new Set(g).add(l));
    if (!target.includes(l)) setWrong((w) => w + 1);
  }

  async function useHeart() {
    if (over || usingHeart || !user || user.hearts <= 0) return;
    const remaining = [...new Set([...target])].filter((l) => !FREE.has(l) && !guessed.has(l));
    if (remaining.length === 0) return;
    setUsingHeart(true);
    try {
      await spendHeart();
      const l = remaining[Math.floor(Math.random() * remaining.length)];
      setGuessed((g) => new Set(g).add(l));
    } catch { /* aucun cœur disponible */ }
    setUsingHeart(false);
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
      <Text style={s.info}>Mot {index + 1} / {words.length} · Score {score} · Essais restants {Math.max(0, maxWrong - wrong)}</Text>
      <RoundProgress score={index+1} max={words.length} accent="#73baff"/>
      <View style={s.wordBox}>
        <View style={s.letters}>
          {[...current.word.toUpperCase()].map((orig, i) => {
            const l = stripAccents(orig);
            if (FREE.has(l)) return <View key={i} style={{ width: 14 }} />;
            const shown = guessed.has(l) || over === 'lost';
            return (
              <GameMotion key={i} style={s.slot} effect={shown ? "success" : "none"}>
                <Text style={[s.slotText, over === 'lost' && !guessed.has(l) && { color: colors.coral }]}>{shown ? orig : ''}</Text>
              </GameMotion>
            );
          })}
        </View>
        {showHint && current.hint ? <Text style={s.hint}><Icon name="bulb" size={14} color={colors.goldBright} /> {current.hint}</Text> : null}
      </View>
      <View style={s.actions}>
        {!showHint && current.hint ? <Button title={trUI("Indice")} variant="ghost" onPress={() => setShowHint(true)} style={{ flex: 1 }} /> : null}
        {user ? <Button title={`Révéler une lettre (${user.hearts} ♥)`} variant="ghost" onPress={useHeart} disabled={user.hearts <= 0 || !!over} loading={usingHeart} style={{ flex: 1 }} /> : null}
      </View>
      {over && <GameMotion effect={over === "won" ? "success" : "error"}><Text style={[s.result, { color: over === 'won' ? colors.green : colors.red }]}>{over === 'won' ? 'Bravo !' : `Perdu… c'était « ${current.word} »`}</Text></GameMotion>}
      <View style={s.keys}>
        {ALPHABET.map((l) => {
          const used = guessed.has(l);
          const good = used && target.includes(l);
          return (
            <PressableScale key={l} onPress={() => guess(l)} disabled={used || !!over || usingHeart}
              style={[s.key, used && (good ? s.keyGood : s.keyBad)]}>
              <Text style={s.keyText}>{l}</Text>
            </PressableScale>
          );
        })}
      </View>
    </ScrollView>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  info: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.goldDim },
  wordBox: { backgroundColor: colors.inverseSurface, borderRadius: radius.tile, padding: 18, gap: 12 },
  letters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  slot: { width: 30, height: 40, borderBottomWidth: 2, borderColor: colors.goldBright, alignItems: 'center', justifyContent: 'center' },
  slotText: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.inverseText },
  hint: { fontFamily: fonts.body, fontSize: 14, color: colors.goldBright, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 10 },
  result: { fontFamily: fonts.displayBold, fontSize: 18, textAlign: 'center' },
  keys: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  key: { width: 42, height: 46, borderRadius: 10, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  keyGood: { backgroundColor: 'rgba(63,155,110,0.25)', borderColor: colors.green },
  keyBad: { backgroundColor: 'rgba(200,80,61,0.2)', borderColor: colors.red, opacity: 0.6 },
  keyText: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink },
});
