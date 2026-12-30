import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Modal, Pressable, Text, View, Easing, StyleSheet } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { locales, languageNames, setLocale, trUI, useLocale, type Locale } from '../lib/i18n';
import { Icon } from './Icon';
const flags: Record<Locale,string>={fr:'🇫🇷',en:'🇬🇧',es:'🇪🇸',pt:'🇧🇷',de:'🇩🇪'};
export function LanguagePicker(){
  const {colors}=useTheme();const locale=useLocale();const [visible,setVisible]=useState(false);
  const reduce=useRef(false);const motion=useRef(new Animated.Value(0)).current;
  const rows=useRef(locales.map(()=>new Animated.Value(0))).current;
  useEffect(()=>{void AccessibilityInfo.isReduceMotionEnabled().then(v=>{reduce.current=v;});const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',v=>{reduce.current=v;});return()=>sub.remove();},[]);
  const open=()=>{motion.setValue(0);rows.forEach(row=>row.setValue(0));setVisible(true);};
  const animateIn=()=>{if(reduce.current){motion.setValue(1);rows.forEach(r=>r.setValue(1));return;}Animated.parallel([Animated.timing(motion,{toValue:1,duration:230,easing:Easing.out(Easing.cubic),useNativeDriver:true}),Animated.stagger(35,rows.map(row=>Animated.spring(row,{toValue:1,damping:13,stiffness:180,mass:.75,useNativeDriver:true}))) ]).start();};
  const close=()=>{if(reduce.current){setVisible(false);return;}Animated.timing(motion,{toValue:0,duration:150,easing:Easing.in(Easing.quad),useNativeDriver:true}).start(({finished})=>{if(finished)setVisible(false);});};
  return <View style={{paddingHorizontal:16,paddingVertical:6,alignItems:'flex-end'}}>
    <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={trUI('Langue')+' : '+languageNames[locale]} accessibilityState={{expanded:visible}} style={({pressed})=>[styles.trigger,{backgroundColor:colors.surface,borderColor:colors.border,opacity:pressed?.72:1}]}>
      <Text style={{fontSize:18}}>{flags[locale]}</Text><Text style={{color:colors.ink,fontSize:13,fontWeight:'700'}}>{languageNames[locale]}</Text><Icon name="chevron-down" size={16} color={colors.muted}/>
    </Pressable>
    <Modal visible={visible} transparent animationType="none" onShow={animateIn} onRequestClose={close}>
      <View style={styles.overlay}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'#0009',opacity:motion}]}/>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false}/>
        <Animated.View accessibilityViewIsModal style={[styles.panel,{backgroundColor:colors.surface,borderColor:colors.border,opacity:motion,transform:[{translateY:motion.interpolate({inputRange:[0,1],outputRange:[18,0]})},{scale:motion.interpolate({inputRange:[0,1],outputRange:[.95,1]})}]}]}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:5,paddingBottom:10}}>
            <Text style={{color:colors.ink,fontSize:17,fontWeight:'800'}}>{trUI('Langue')}</Text><Pressable accessibilityRole="button" accessibilityLabel={trUI('Fermer')} onPress={close} hitSlop={10}><Icon name="close" size={23} color={colors.muted}/></Pressable>
          </View>
          {locales.map((lang,i)=><Animated.View key={lang} style={{opacity:rows[i],transform:[{translateY:rows[i].interpolate({inputRange:[0,1],outputRange:[8,0]})}]}}>
            <Pressable accessibilityRole="button" accessibilityState={{selected:locale===lang}} onPress={()=>{setLocale(lang);close();}} style={({pressed})=>[styles.row,{borderColor:locale===lang?colors.goldDim:colors.border,backgroundColor:locale===lang?colors.gold+'22':colors.surface,opacity:pressed?.72:1}]}>
              <Animated.Text style={{fontSize:24,transform:[{scale:rows[i].interpolate({inputRange:[0,1],outputRange:[.7,1]})},{rotate:rows[i].interpolate({inputRange:[0,1],outputRange:['-12deg','0deg']})}]}}>{flags[lang]}</Animated.Text><Text style={{flex:1,color:colors.ink,fontWeight:locale===lang?'800':'600',fontSize:15}}>{languageNames[lang]}</Text>{locale===lang&&<Icon name="checkmark" size={20} color={colors.goldDim}/>}
            </Pressable>
          </Animated.View>)}
        </Animated.View>
      </View>
    </Modal>
  </View>;
}
const styles=StyleSheet.create({trigger:{flexDirection:'row',gap:8,alignItems:'center',borderWidth:1,borderRadius:24,paddingHorizontal:13,paddingVertical:8},overlay:{flex:1,justifyContent:'center',alignItems:'center',padding:24},panel:{width:'100%',maxWidth:340,padding:16,borderWidth:1,borderRadius:24,gap:6,shadowColor:'#000',shadowOpacity:.28,shadowRadius:24,elevation:12},row:{flexDirection:'row',alignItems:'center',gap:12,paddingHorizontal:12,paddingVertical:11,borderWidth:1,borderRadius:13,minHeight:50}});
