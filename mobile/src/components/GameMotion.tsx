import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View, type ViewStyle, type StyleProp } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';

export function useReducedMotion() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(v => { if (active) setReduced(v); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { active = false; sub.remove(); };
  }, []);
  return reduced;
}

export function GameMotion({ children, effect = 'enter', style, delay = 0 }: {children: ReactNode; effect?: 'enter' | 'success' | 'error' | 'none'; style?: StyleProp<ViewStyle>; delay?: number}) {
  const v = useRef(new Animated.Value(1)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    v.stopAnimation();
    if (reduced || effect === 'none') { v.setValue(1); return; }
    v.setValue(0);
    const animation = Animated.timing(v, {toValue:1, duration: 360, delay, useNativeDriver:true});
    animation.start();
    return () => animation.stop();
  }, [v, effect, delay, reduced]);
  return <Animated.View style={[style, {opacity: effect === 'enter' ? v : 1, transform: [
    {translateY: effect === 'enter' ? v.interpolate({inputRange:[0,1],outputRange:[8,0]}) : 0},
    {translateX: effect === 'error' ? v.interpolate({inputRange:[0,.25,.5,.75,1],outputRange:[0,-4,4,-4,0]}) : 0},
    {scale: effect === 'success' ? v.interpolate({inputRange:[0,.45,1],outputRange:[1,1.055,1]}) : 1},
  ]}]}>{children}</Animated.View>;
}
export function RoundProgress({ score, max, accent }: {score:number;max:number;accent?:string}) {
  const { colors } = useTheme();
  const v = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    const target = max ? Math.min(1,Math.max(0,score/max)) : 0;
    if (reduced) { v.setValue(target); return; }
    const a=Animated.timing(v,{toValue:target,duration:300,useNativeDriver:false});a.start();return()=>a.stop();
  },[score,max,v,reduced]);
  return <View style={[styles.track,{backgroundColor:colors.border}]}><Animated.View style={{height:8,borderRadius:8,backgroundColor:accent ?? colors.goldBright,width:v.interpolate({inputRange:[0,1],outputRange:['0%','100%']})}}/></View>;
}
const styles=StyleSheet.create({track:{height:8,borderRadius:8,overflow:'hidden',alignSelf:'stretch'}});
