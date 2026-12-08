import { useEffect, useRef } from 'react';
import { Animated, GestureResponderEvent, Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import { tap } from '../lib/feedback';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Bouton qui « s'enfonce » au toucher puis rebondit (ressort),
 * avec une légère vibration. Remplace Pressable partout dans l'app.
 */
export function PressableScale({
  style, children, scaleTo = 0.95, haptic = true, onPressIn, onPressOut, onPress, ...rest
}: Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; scaleTo?: number; haptic?: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;

  function to(value: number) {
    Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 40, bounciness: value === 1 ? 10 : 0 }).start();
  }

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e: GestureResponderEvent) => { to(scaleTo); onPressIn?.(e); }}
      onPressOut={(e: GestureResponderEvent) => { to(1); onPressOut?.(e); }}
      onPress={(e: GestureResponderEvent) => { if (haptic) tap(); onPress?.(e); }}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

/** Fait apparaître un élément en fondu + glissement, avec un délai (effet cascade). */
export function FadeIn({ delay = 0, children, style }: { delay?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 380, delay, useNativeDriver: true }).start();
  }, [v, delay]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}
