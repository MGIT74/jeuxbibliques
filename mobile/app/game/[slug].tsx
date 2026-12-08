import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { QuestionGame, QUESTION_GAME_SLUGS } from '../../src/games/QuestionGame';
import { Button } from '../../src/components/ui';
import { colors, fonts } from '../../src/theme';

const TITLES: Record<string, string> = {
  quiz: 'Quiz Biblique',
  'true-false': 'Vrai ou Faux',
  'who-said': 'Qui a dit ça ?',
};

export default function GameScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const exit = () => router.back();
  const supported = QUESTION_GAME_SLUGS.includes(slug);

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <View style={s.bar}>
        <Pressable onPress={exit} hitSlop={12}><Text style={s.back}>‹ Retour</Text></Pressable>
        <Text style={s.title} numberOfLines={1}>{TITLES[slug] ?? 'Jeu'}</Text>
        <View style={{ width: 70 }} />
      </View>
      {supported ? (
        <QuestionGame slug={slug} onExit={exit} />
      ) : (
        <View style={s.soon}>
          <Text style={{ fontSize: 48 }}>🚧</Text>
          <Text style={s.soonTitle}>Bientôt disponible sur mobile</Text>
          <Text style={s.soonText}>Ce jeu arrive dans une prochaine version de l'application. En attendant, tu peux y jouer sur app.jeuxbibliques.org.</Text>
          <Button title="Retour aux jeux" onPress={exit} />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  back: { fontFamily: fonts.bodyBold, color: colors.goldDim, fontSize: 16, width: 70 },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink, flex: 1, textAlign: 'center' },
  soon: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 },
  soonTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink, textAlign: 'center' },
  soonText: { fontFamily: fonts.body, fontSize: 15, color: 'rgba(26,35,51,0.7)', textAlign: 'center', lineHeight: 22 },
});
