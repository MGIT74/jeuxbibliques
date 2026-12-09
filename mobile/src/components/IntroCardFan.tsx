import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, PanResponder, Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { gameArt } from '../lib/gameArtwork';
import { fonts } from '../theme';

// Keep the original five-card opening composition, then loop through every game.
const slides = [
  ['quiz', 'Quiz biblique'], ['guess-word', 'Devine le mot'], ['who-said', 'Qui a dit ?'],
  ['true-false', 'Vrai ou faux'], ['verse-order', 'Versets en ordre'],
  ['complete-verse', 'Complète le verset'], ['memory', 'Memory chrétien'],
  ['word-search', 'Mots mêlés'], ['character-match', 'Associe le personnage'], ['pectoral', 'Le pectoral'],
] as const;
const wrap = (index: number) => ((index % slides.length) + slides.length) % slides.length;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function IntroCardFan({ width, cardW }: { width: number; cardW: number }) {
  // Virtual positions are continuous, even when passing the last game in the loop.
  const position = useRef(new Animated.Value(2)).current;
  const current = useRef(2);
  const nearest = useRef(2);
  const dragStart = useRef(2);
  const reduceMotion = useRef(false);
  const step = useRef(cardW * .76);
  step.current = cardW * .76;
  const [center, setCenter] = useState(2);

  useEffect(() => {
    const id = position.addListener(({ value }) => {
      current.current = value;
      const next = Math.round(value);
      if (next !== nearest.current) { nearest.current = next; setCenter(next); }
    });
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => { if (alive) reduceMotion.current = value; }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => { reduceMotion.current = value; });
    return () => { alive = false; sub.remove(); position.stopAnimation(); position.removeListener(id); };
  }, [position]);

  const settle = (target: number) => {
    position.stopAnimation();
    if (reduceMotion.current) { position.setValue(target); return; }
    Animated.timing(position, { toValue: target, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  };
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_event, g) => Math.abs(g.dx) > 5 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderGrant: () => { position.stopAnimation(); dragStart.current = current.current; },
    onPanResponderMove: (_event, g) => {
      position.setValue(dragStart.current + clamp(-g.dx / step.current, -1.15, 1.15));
    },
    onPanResponderRelease: (_event, g) => {
      const swipe = Math.abs(g.dx) > step.current * .27 || (Math.abs(g.dx) > 8 && Math.abs(g.vx) > .35);
      const target = swipe ? Math.round(dragStart.current) + (g.dx < 0 ? 1 : -1) : Math.round(current.current);
      settle(target);
    },
    onPanResponderTerminate: () => settle(Math.round(current.current)),
  })).current;

  const move = (direction: number) => settle(Math.round(current.current) + direction);
  const active = wrap(center);
  return (
    <View style={s.wrap}>
      <View {...pan.panHandlers} testID="intro-card-fan" style={[{ width, height: cardW * 1.65, alignItems: 'center', justifyContent: 'center' }, Platform.OS === 'web' && ({ touchAction: 'none' } as ViewStyle)]}
        accessible accessibilityRole="adjustable" accessibilityLabel="Découvrir les jeux" accessibilityValue={{ text: slides[active][1] }} aria-valuetext={slides[active][1]}
        accessibilityActions={[{ name: 'increment', label: 'Jeu suivant' }, { name: 'decrement', label: 'Jeu précédent' }]}
        onAccessibilityAction={({ nativeEvent }) => { if (nativeEvent.actionName === 'increment') move(1); else if (nativeEvent.actionName === 'decrement') move(-1); }}>
        {Array.from({ length: 7 }, (_, i) => center + i - 3).map((index) => {
          const [slug] = slides[wrap(index)];
          const range = [index - 3, index - 2, index - 1, index, index + 1, index + 2, index + 3];
          const interpolate = (outputRange: number[]) => position.interpolate({ inputRange: range, outputRange, extrapolate: 'clamp' });
          return (
            <Animated.View key={index} pointerEvents="none" style={[s.card, {
              width: cardW, height: cardW * 4 / 3, zIndex: 5 - Math.abs(index - center),
              opacity: interpolate([0, 1, 1, 1, 1, 1, 0]),
              transform: [
                { translateX: interpolate([3, 2, 1, 0, -1, -2, -3].map((n) => n * cardW * .54)) },
                { translateY: interpolate([30, 20, 10, 0, 10, 20, 30]) },
                { rotate: position.interpolate({ inputRange: range, outputRange: ['30deg', '20deg', '10deg', '0deg', '-10deg', '-20deg', '-30deg'], extrapolate: 'clamp' }) },
              ],
            }]}>
              <Image source={gameArt[slug].source} style={{ flex: 1 }} contentFit="cover" />
            </Animated.View>
          );
        })}
      </View>
      <View style={s.controls}>
        <Pressable onPress={() => move(-1)} accessibilityRole="button" accessibilityLabel="Jeu précédent" style={s.arrow}><Text style={s.arrowText}>‹</Text></Pressable>
        <Text style={s.hint}>Glisse pour découvrir les jeux</Text>
        <Pressable onPress={() => move(1)} accessibilityRole="button" accessibilityLabel="Jeu suivant" style={s.arrow}><Text style={s.arrowText}>›</Text></Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { alignItems: 'center' },
  card: { position: 'absolute', borderRadius: 13, overflow: 'hidden', borderWidth: 1, borderColor: '#ffffff40' },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  arrow: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  arrowText: { color: '#d5f8a4', fontSize: 24, lineHeight: 26, fontFamily: fonts.bodyBold },
  hint: { color: '#b4b4bf', fontSize: 11, fontFamily: fonts.body },
});
