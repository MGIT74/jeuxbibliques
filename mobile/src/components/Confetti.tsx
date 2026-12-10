import { useReducedMotion } from './GameMotion';
import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';

const COLORS = ['#D4A537', '#E6BE5A', '#3B5BA5', '#E8735C', '#3F9B6E', '#F5F1E8', '#8b5cf6'];

/** Pluie de confettis (animation native, aucune bibliothèque externe). */
export function Confetti({ count = 32 }: { count?: number }) {
  const reduced = useReducedMotion();
  return reduced ? null : <ConfettiPieces count={count}/>;
}
function ConfettiPieces({ count }: { count: number }) {
  const { width, height } = useWindowDimensions();
  const pieces = useMemo(
    () => Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      size: 6 + Math.random() * 7,
      color: COLORS[i % COLORS.length],
      delay: Math.random() * 500,
      duration: 2200 + Math.random() * 1600,
      sway: (Math.random() - 0.5) * 120,
      spin: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540),
      round: Math.random() > 0.7,
    })),
    [count, width],
  );
  const progress = useRef(Array.from({length: count}, () => new Animated.Value(0))).current;

  useEffect(() => {
    const animation = Animated.parallel(
      progress.map((v, i) =>
        Animated.timing(v, {
          toValue: 1,
          duration: pieces[i].duration,
          delay: pieces[i].delay,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ),
    );
    animation.start();
    return () => animation.stop();
  }, [progress, pieces]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => {
        const v = progress[i];
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: p.x,
              top: -30,
              width: p.size,
              height: p.round ? p.size : p.size * 1.7,
              borderRadius: p.round ? p.size / 2 : 2,
              backgroundColor: p.color,
              opacity: v.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, height + 60] }) },
                { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, p.sway, p.sway * 0.4] }) },
                { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
              ],
            }}
          />
        );
      })}
    </View>
  );
}
