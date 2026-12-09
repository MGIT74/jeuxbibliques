import { useTheme } from '../../src/contexts/ThemeContext';
import type { Palette } from '../../src/theme';
import { StyleSheet, Text, View } from 'react-native';
import { PressableScale } from '../../src/components/PressableScale';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { QuestionGame, QUESTION_GAME_SLUGS } from '../../src/games/QuestionGame';
import { GameShell } from '../../src/components/GameShell';
import { MemoryGame } from '../../src/games/MemoryGame';
import { CharacterMatchGame } from '../../src/games/CharacterMatchGame';
import { CompleteVerseGame } from '../../src/games/CompleteVerseGame';
import { VerseOrderGame } from '../../src/games/VerseOrderGame';
import { GuessWordGame } from '../../src/games/GuessWordGame';
import { WordSearchGame } from '../../src/games/WordSearchGame';
import { BreastplateGame } from '../../src/games/BreastplateGame';
import { Button } from '../../src/components/ui';
import { Icon } from '../../src/components/Icon';
import { colors, fonts } from '../../src/theme';

const TITLES: Record<string, string> = {
  quiz: 'Quiz Biblique',
  'true-false': 'Vrai ou Faux',
  'who-said': 'Qui a dit ça ?',
  memory: 'Mémoire Biblique',
  'character-match': 'Associe le personnage',
  'complete-verse': 'Complète le verset',
  'verse-order': 'Remets le verset en ordre',
  'guess-word': 'Devine le mot',
  'word-search': 'Mots mêlés',
  pectoral: 'Le Pectoral du Grand Prêtre',
};

export default function GameScreen() {
  const { colors } = useTheme();
  const s = make_s(colors);
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const exit = () => router.back();

  function content() {
    if (QUESTION_GAME_SLUGS.includes(slug)) return <QuestionGame slug={slug} onExit={exit} />;
    switch (slug) {
      case 'memory':
        return <GameShell slug={slug} onExit={exit} render={(p) => <MemoryGame {...p} onExit={exit} />} />;
      case 'character-match':
        return <GameShell slug={slug} onExit={exit} render={(p) => <CharacterMatchGame {...p} onExit={exit} />} />;
      case 'complete-verse':
        return <GameShell slug={slug} onExit={exit} render={(p) => <CompleteVerseGame {...p} onExit={exit} />} />;
      case 'verse-order':
        return <GameShell slug={slug} onExit={exit} render={(p) => <VerseOrderGame {...p} onExit={exit} />} />;
      case 'guess-word':
        return <GameShell slug={slug} onExit={exit} render={(p) => <GuessWordGame {...p} onExit={exit} />} />;
      case 'word-search':
        return <GameShell slug={slug} onExit={exit} render={(p) => <WordSearchGame {...p} onExit={exit} />} />;
      case 'pectoral':
        return <GameShell slug={slug} onExit={exit} render={(p) => <BreastplateGame {...p} />} />;
      default:
        return (
          <View style={s.soon}>
            <Icon name="alert-circle-outline" size={52} color={colors.goldDim} />
            <Text style={s.soonTitle}>Jeu introuvable</Text>
            <Button title="Retour aux jeux" onPress={exit} />
          </View>
        );
    }
  }

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <View style={s.bar}>
        <PressableScale onPress={exit} hitSlop={12} style={s.backBtn}><Icon name="chevron-back" size={22} color={colors.goldDim} /><Text style={s.back}>Retour</Text></PressableScale>
        <Text style={s.title} numberOfLines={1}>{TITLES[slug] ?? 'Jeu'}</Text>
        <View style={{ width: 80 }} />
      </View>
      {content()}
    </View>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
  backBtn: { flexDirection: 'row', alignItems: 'center', width: 80 },
  back: { fontFamily: fonts.bodyBold, color: colors.goldDim, fontSize: 16 },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink, flex: 1, textAlign: 'center' },
  soon: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 },
  soonTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink, textAlign: 'center' },
});
