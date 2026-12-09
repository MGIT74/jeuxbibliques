import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View, useWindowDimensions, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gameArt } from '../lib/gameArtwork';
import { fonts } from '../theme';

const slides = ['quiz', 'guess-word', 'who-said', 'true-false', 'verse-order'];
const stars = [[8,19],[91,27],[15,63],[84,69],[44,12],[71,82],[26,81],[94,48]];
export function LaunchIntro({ onFinish }: { onFinish: () => void }) {
  const t = useRef(new Animated.Value(0)).current;
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const cardW = Math.min(148, width * .28, height * .18);
  useEffect(() => {
    let alive = true;
    let animation: Animated.CompositeAnimation | undefined;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((reduce) => {
      if (!alive) return;
      if (reduce) { t.setValue(1); return; }
      animation = Animated.timing(t, { toValue: 1, duration: 2300, easing: Easing.linear, useNativeDriver: true });
      animation.start();
    });
    const safety = setTimeout(() => { if (alive) { animation?.stop(); t.setValue(1); } }, 2900);
    return () => { alive = false; clearTimeout(safety); animation?.stop(); };
  }, [t]);
  const fade = t.interpolate({ inputRange: [0, .13, 1], outputRange: [0, 1, 1] });
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 1000, elevation: 1000 }]} accessibilityViewIsModal>
      <LinearGradient colors={['#11131e', '#0b0b0d', '#171d16']} style={StyleSheet.absoluteFill} />
      {stars.map(([x,y], i) => <Animated.Text key={i} style={{ position: 'absolute', left: width*x/100, top: height*y/100, color: i%2 ? '#c9e6ff' : '#d5f8a4', fontSize: i%3 ? 15 : 25, opacity: fade }}>✦</Animated.Text>)}
      <Animated.View style={[s.center, { opacity: fade, paddingTop: insets.top, paddingBottom: insets.bottom + 58 }]}>
        <Animated.View style={{ alignItems: 'center', transform: [{ scale: t.interpolate({ inputRange: [0,.16,.35,1], outputRange: [.65,1.08,1,1] }) }] }}>
          <Image source={require('../../assets/icon.png')} style={s.logo} contentFit="contain" />
          <Text style={s.brand}>jeuxbibliques.</Text>
          <Text style={s.eyebrow}>L'AVENTURE COMMENCE</Text>
        </Animated.View>
        <View style={{ width: width, height: cardW * 1.65, alignItems: 'center', justifyContent: 'center' }}>
          {slides.map((slug,i) => {
            const offset = i-2;
            return <Animated.View key={slug} style={{ position: 'absolute', width: cardW, height: cardW*4/3, borderRadius: 13, overflow: 'hidden', zIndex: 5-Math.abs(offset),
              opacity: t.interpolate({ inputRange: [0,.15+i*.035,.4,1], outputRange: [0,0,1,1] }),
              transform: [
                { translateX: t.interpolate({ inputRange: [0,.22,.48,1], outputRange: [offset*cardW*.08,offset*cardW*.12,offset*cardW*.54,offset*cardW*.54] }) },
                { translateY: t.interpolate({ inputRange: [0,.2,.48,1], outputRange: [65,40,Math.abs(offset)*10,Math.abs(offset)*10] }) },
                { rotate: `${offset*10}deg` },
              ],
              borderWidth: 1, borderColor: '#ffffff40',
            }}>
              <Image source={gameArt[slug].source} style={{ flex: 1 }} contentFit="cover" />
            </Animated.View>;
          })}
        </View>
        <Text style={s.tagline}>Joue. Découvre. Grandis.</Text>
        <View style={s.progress}><Animated.View style={{ width: 104, height: 3, borderRadius: 4, backgroundColor: '#d5f8a4', transform: [{ translateX: t.interpolate({ inputRange: [0,1], outputRange: [-104,0] }) }] }} /></View>
      </Animated.View>
      <Pressable accessibilityRole="button" accessibilityLabel="Passer l'introduction" onPress={onFinish} style={[s.next, { bottom: Math.max(insets.bottom, 14) + 18 }]}>
        <Text style={s.nextText}>Passer  →</Text>
      </Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  logo: { width: 68, height: 68, borderRadius: 17 },
  brand: { color: '#fff', fontFamily: fonts.displayBold, fontSize: 30, letterSpacing: -1.6, marginTop: 13 },
  eyebrow: { color: '#d5f8a4', fontFamily: fonts.bodyBold, fontSize: 10, letterSpacing: 3, marginTop: 10 },
  tagline: { color: '#f5f5f7', fontFamily: fonts.displayBold, fontSize: 17, textAlign: 'center' },
  next: { position: 'absolute', alignSelf: 'center', width: '76%', maxWidth: 320, minHeight: 50, backgroundColor: '#d5f8a4', borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  nextText: { color: '#19250e', fontFamily: fonts.bodyBold, fontSize: 16 },
  progress: { backgroundColor: '#34363a', width: 104, height: 3, overflow: 'hidden', borderRadius: 4 },
});
