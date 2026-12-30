import { trUI } from '../lib/i18n';
import { GameMotion } from '../components/GameMotion';
import { useReportRoundScore } from '../contexts/RoundScoreContext';
import { useTheme } from '../contexts/ThemeContext';
import type { Palette } from '../theme';
import { useMemo, useState } from 'react';
import { PressableScale } from '../components/PressableScale';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFetch, shuffle } from '../lib/game';
import type { Difficulty } from '../lib/types';
import { Button, Loading } from '../components/ui';
import { GameMessage } from '../components/GameShell';
import { colors, fonts } from '../theme';

interface Character { id: string; name: string; story_title: string; book: string | null }

export function CharacterMatchGame({ difficulty, onFinish, onExit }: { difficulty: Difficulty; onFinish: (s: number, m: number) => void; onExit: () => void }) {
  const { colors } = useTheme();
  const s = make_s(colors);
  const { data, loading, error } = useFetch<Character[]>(`/bible-characters?difficulty=${difficulty}`);
  const count = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;

  const items = useMemo(() => (data ? shuffle(data).slice(0, count) : []), [data, count]);
  const [chosen, setChosen] = useState<Record<string, string>>({}); // characterId -> story
  const [active, setActive] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const stories = useMemo(() => shuffle(items.map((i) => i.story_title)), [items]);
  const available = stories.filter((st) => !Object.values(chosen).includes(st));

  useReportRoundScore(checked ? items.filter((i) => chosen[i.id] === i.story_title).length : 0, items.length, !loading && !error);

  if (loading) return <Loading />;
  if (error || items.length === 0) return <GameMessage text={error ?? 'Aucun personnage disponible.'} onExit={onExit} />;

  const allChosen = Object.keys(chosen).length === items.length;

  function pickStory(story: string) {
    if (checked || !active) return;
    setChosen((c) => ({ ...c, [active]: story }));
    setActive(null);
  }

  function check() {
    setChecked(true);
    const score = items.filter((i) => chosen[i.id] === i.story_title).length;
    setTimeout(() => onFinish(score, items.length), 2200);
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
      <Text style={s.info}>{trUI("Touche un personnage, puis l'histoire qui lui correspond.")}</Text>
      {items.map((i) => {
        const story = chosen[i.id];
        const correct = checked ? story === i.story_title : null;
        return (
          <GameMotion key={i.id} effect={correct === true ? "success" : correct === false ? "error" : story ? "success" : "none"}><PressableScale
            onPress={() => { if (checked) return; if (story) setChosen((c) => { const n = { ...c }; delete n[i.id]; return n; }); else setActive(i.id); }}
            style={[s.row, active === i.id && s.active, correct === true && s.ok, correct === false && s.ko]}
          >
            <Text style={s.name}>{i.name}{i.book ? ` (${i.book})` : ''}</Text>
            <Text style={s.story}>{story ?? (active === i.id ? 'Choisis une histoire…' : '—')}</Text>
            {correct === false && <Text style={s.answer}>✔ {i.story_title}</Text>}
          </PressableScale></GameMotion>
        );
      })}
      <Text style={[s.info, { marginTop: 8 }]}>{trUI("Histoires")}</Text>
      <View style={{ gap: 8 }}>
        {available.map((st) => (
          <PressableScale key={st} onPress={() => pickStory(st)} style={[s.story2, !active && { opacity: 0.6 }]}>
            <Text style={s.story2Text}>{st}</Text>
          </PressableScale>
        ))}
      </View>
      {allChosen && !checked && <Button title={trUI("Vérifier mes réponses")} onPress={check} style={{ marginTop: 8 }} />}
    </ScrollView>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  info: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.goldDim },
  row: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1.5, borderColor: (colors.goldDim + '66'), padding: 14, gap: 4 },
  active: { borderColor: colors.lapis, backgroundColor: 'rgba(59,91,165,0.08)' },
  ok: { borderColor: colors.green, backgroundColor: 'rgba(63,155,110,0.15)' },
  ko: { borderColor: colors.red, backgroundColor: 'rgba(200,80,61,0.12)' },
  name: { fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  story: { fontFamily: fonts.body, fontSize: 14, color: (colors.ink + 'b3') },
  answer: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.green },
  story2: { backgroundColor: colors.parchmentDim, borderRadius: 12, padding: 12 },
  story2Text: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
});
