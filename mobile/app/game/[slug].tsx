import { trUI, getLocale } from '../../src/lib/i18n';
import { useTheme } from '../../src/contexts/ThemeContext';
import type { Palette } from '../../src/theme';
import { useCallback, useRef } from 'react';
import { Alert, BackHandler, StyleSheet, Text, View } from 'react-native';
import { DavidAdventure } from '../../src/games/david/DavidAdventure';
import { GameHeader } from '../../src/components/GameHeader';
import { RoundScoreProvider } from '../../src/contexts/RoundScoreContext';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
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
  david: 'David — L’aventure du berger',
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
  const davidLandscape=slug==='david';
  const exit = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [router]);
  const confirming = useRef(false);
  const confirmExit = useCallback(() => {
    if (confirming.current) return;
    confirming.current = true;
    const dismiss = () => { confirming.current = false; };
    Alert.alert(trUI('Quitter le jeu ?'), trUI('Une partie en cours risque d’être perdue.'), [
      { text: trUI('Continuer'), style: 'cancel', onPress: dismiss },
      { text: trUI('Quitter'), style: 'destructive', onPress: () => { dismiss(); exit(); } },
    ], { cancelable: true, onDismiss: dismiss });
  }, [exit]);

  // Android : intercepte aussi le bouton et le geste système de retour.
  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      confirmExit();
      return true;
    });
    return () => subscription.remove();
  }, [confirmExit]));

  function content() {
    if (slug === 'david') return <DavidAdventure onExit={exit} onRequestExit={confirmExit} />;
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
            <Text style={s.soonTitle}>{trUI("Jeu introuvable")}</Text>
            <Button title={trUI("Retour aux jeux")} onPress={exit} />
          </View>
        );
    }
  }

  return (
    <View style={{ flex: 1, paddingTop: slug === 'david' ? 0 : insets.top }}>
      <RoundScoreProvider key={slug}>
        {!davidLandscape&&<GameHeader title={trUI(TITLES[slug] ?? 'Jeu')} onExit={confirmExit} />}
        {!davidLandscape && getLocale()!=='fr' && <Text style={{color:colors.muted,fontSize:11,paddingHorizontal:12,paddingVertical:4,textAlign:'center'}}>{trUI('Les versets traduits sont des adaptations pédagogiques. Certains contenus personnalisés peuvent rester en français.')}</Text>}
        {content()}
      </RoundScoreProvider>
    </View>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  soon: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 },
  soonTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink, textAlign: 'center' },
});
