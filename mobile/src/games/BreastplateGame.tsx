import { trUI } from '../lib/i18n';
import { useReportRoundScore } from '../contexts/RoundScoreContext';
import { useTheme } from '../contexts/ThemeContext';
import type { Palette } from '../theme';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PressableScale } from '../components/PressableScale';
import { Animated, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { shuffle } from '../lib/game';
import type { Difficulty } from '../lib/types';
import { Button } from '../components/ui';
import { Icon } from '../components/Icon';
import { RoundProgress, useReducedMotion } from '../components/GameMotion';
import { Confetti } from '../components/Confetti';
import { tap } from '../lib/feedback';
import { colors, fonts, radius } from '../theme';

interface Stone { id: string; name: string; tribe: string; description: string; from: string; to: string }

// Les 12 pierres du pectoral (Exode 28:17-20), dans l'ordre traditionnel (4 rangées de 3)
const STONES: Stone[] = [
  { id: 'sardoine', name: 'Sardoine', tribe: 'Ruben', from: '#c85a3e', to: '#7a1f18', description: 'Pierre rouge-orangée. Ruben était le fils aîné de Jacob et Léa.' },
  { id: 'topaze', name: 'Topaze', tribe: 'Siméon', from: '#ffe38a', to: '#d9a520', description: 'Pierre jaune dorée. Siméon était le deuxième fils de Jacob et Léa.' },
  { id: 'emeraude', name: 'Émeraude', tribe: 'Lévi', from: '#4fc27f', to: '#1f6b3f', description: "Pierre verte éclatante. Lévi est l'ancêtre de la tribu sacerdotale, celle des prêtres." },
  { id: 'escarboucle', name: 'Escarboucle', tribe: 'Juda', from: '#a3243f', to: '#4a0714', description: "Pierre rouge foncé (grenat). Juda est l'ancêtre du roi David et, selon la promesse biblique, du Messie." },
  { id: 'saphir', name: 'Saphir', tribe: 'Dan', from: '#3f72d6', to: '#0d2f7a', description: 'Pierre bleue profonde. Dan était fils de Jacob et de Bilha, servante de Rachel.' },
  { id: 'diamant', name: 'Diamant', tribe: 'Nephtali', from: '#ffffff', to: '#bcd8f2', description: 'Pierre blanche et brillante. Nephtali était lui aussi fils de Bilha.' },
  { id: 'opale', name: 'Opale', tribe: 'Gad', from: '#f6f1e8', to: '#d9c9e8', description: 'Pierre blanche irisée, aux reflets changeants. Gad était fils de Jacob et de Zilpa, servante de Léa.' },
  { id: 'agate', name: 'Agate', tribe: 'Aser', from: '#d8d2c6', to: '#8a8478', description: 'Pierre grise et blanche veinée. Aser était le deuxième fils de Zilpa.' },
  { id: 'amethyste', name: 'Améthyste', tribe: 'Issacar', from: '#b581e0', to: '#5b2d82', description: 'Pierre violette. Issacar était fils de Jacob et Léa.' },
  { id: 'chrysolithe', name: 'Chrysolithe', tribe: 'Zabulon', from: '#dbe36a', to: '#8a9a1f', description: 'Pierre vert doré. Zabulon était le dernier fils de Léa.' },
  { id: 'onyx', name: 'Onyx', tribe: 'Joseph', from: '#4a4a4a', to: '#0a0a0a', description: "Pierre noire. Joseph, fils de Jacob et Rachel, fut vendu par ses frères puis devint gouverneur d'Égypte." },
  { id: 'jaspe', name: 'Jaspe', tribe: 'Benjamin', from: '#b06a44', to: '#5a2c18', description: 'Pierre brun-rouge. Benjamin, le plus jeune fils de Jacob et Rachel, est né en dernier.' },
];
const SOLVED = STONES.map((st) => st.id);
const byId = (id: string) => STONES.find((st) => st.id === id)!;

function newBoard(): string[] {
  let b = shuffle(SOLVED);
  while (b.every((id, i) => id === SOLVED[i])) b = shuffle(SOLVED);
  return b;
}

const fmt = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

export function BreastplateGame({ difficulty, onFinish }: { difficulty: Difficulty; onFinish: (s: number, m: number) => void }) {
  const { colors } = useTheme();
  const s = make_s(colors);
  const [board, setBoard] = useState<string[]>(newBoard);
  const [selected, setSelected] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [won, setWon] = useState(false);
  const [discovery, setDiscovery] = useState(false);
  const [info, setInfo] = useState<Stone | null>(null);
  const startedAt = useRef(Date.now());
  const reduced = useReducedMotion();
  const [boardWidth, setBoardWidth] = useState(0);
  const [motion, setMotion] = useState<Record<string, {x:number;y:number;fresh:boolean}>>({});
  const [feedback, setFeedback] = useState('');
  const lock = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  useEffect(() => {
    if (won) return;
    const t = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [won]);

  const correct = useMemo(() => board.filter((id, i) => id === SOLVED[i]).length, [board]);

  useReportRoundScore(correct, 12);

  function press(i: number) {
    if (won || lock.current) return;
    if (discovery) { setInfo(byId(board[i])); return; }
    if (board[i] === SOLVED[i]) return; // pierre bien placée : verrouillée
    if (selected === null) { setSelected(i); return; }
    if (selected === i) { setSelected(null); return; }
    const next = [...board];
    [next[selected], next[i]] = [next[i], next[selected]];
    const from = selected;
    const step = (boardWidth - 24 - 4 - 20) / 3 + 10;
    const dx = (from % 3 - i % 3) * Math.max(0,step);
    const dy = (Math.floor(from / 3) - Math.floor(i / 3)) * Math.max(0,step);
    const placed = next.filter((id,k) => id === SOLVED[k] && board[k] !== id);
    setMotion({[next[i]]:{x:dx,y:dy,fresh:placed.includes(next[i])},[next[from]]:{x:-dx,y:-dy,fresh:placed.includes(next[from])}});
    setFeedback(placed.length === 2 ? 'Double réussite ! +2 pierres' : placed.length ? 'Magnifique ! +1 pierre' : 'Continue, tu y es presque !');
    if (placed.length) tap('success');
    lock.current = true;
    setBoard(next);
    setSelected(null);
    setMoves((m) => m + 1);
    timer.current = setTimeout(() => {
      lock.current = false; setMotion({});
      if (next.every((id, k) => id === SOLVED[k])) {
        setWon(true);
        timer.current = setTimeout(() => onFinish(12, 12), reduced ? 0 : 1600);
      }
    }, reduced ? 0 : 680);
  }

  const rows = [0, 1, 2, 3];
  return (
    <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
      <View style={s.intro}>
        <Text style={s.introText}>
          <Text style={{ fontFamily: fonts.bodyBold }}>Exode 28:17-20</Text> {trUI("— Reconstitue le pectoral du grand prêtre en replaçant les 12 pierres précieuses, chacune représentant l'une des douze tribus d'Israël.")}
        </Text>
      </View>
      <View style={s.stats}>
        <View style={s.statRow}><Icon name="time-outline" size={15} color={colors.goldDim} /><Text style={s.stat}>{fmt(seconds)}</Text></View>
        <View style={s.statRow}><Icon name="swap-horizontal" size={15} color={colors.goldDim} /><Text style={s.stat}>{moves} déplacements</Text></View>
        <View style={s.statRow}><Icon name="sparkles" size={15} color={colors.goldDim} /><Text style={s.stat}>{correct}/12</Text></View>
      </View>
      <Button title={discovery ? 'Quitter le mode découverte' : 'Mode découverte (fiches des pierres)'} variant="ghost" onPress={() => { setDiscovery((d) => !d); setSelected(null); }} />
      <RoundProgress score={correct} max={12} accent="#c79bff"/>
      <Text style={{textAlign:'center',color:colors.ink,fontFamily:fonts.bodyBold}} accessibilityLiveRegion="polite">{feedback || 'Place les 12 pierres dans le bon ordre.'}</Text>
      <View style={s.board} onLayout={e => setBoardWidth(e.nativeEvent.layout.width)}>
        {rows.map((r) => (
          <View key={r} style={s.row}>
            {[0, 1, 2].map((c) => {
              const i = r * 3 + c;
              const st = byId(board[i]);
              const ok = board[i] === SOLVED[i];
              return (
                <GemMotion key={st.id} motion={motion[st.id]} reduced={reduced}>
                <PressableScale accessibilityLabel={st.name + (ok ? ' — bien placée' : '')} onPress={() => press(i)} disabled={!!motion[st.id] || won} style={[s.cell, selected === i && s.cellSel, ok && s.cellOk]}>
                  <LinearGradient colors={[st.from, st.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.stone}>
                    <View style={s.facet} pointerEvents="none"/><View style={s.facetBottom} pointerEvents="none"/>
                    <View style={s.shine} />
                    {(difficulty === 'easy' || discovery) && <Text style={s.tribe}>{st.tribe}</Text>}
                    {ok && <View style={s.spark}><Icon name="sparkles" size={14} color="#fff" /></View>}
                  </LinearGradient>
                </PressableScale></GemMotion>
              );
            })}
          </View>
        ))}
      </View>
      {won && <Text style={s.win}>Pectoral reconstitué en {moves} déplacements, {fmt(seconds)} !</Text>}
      {!discovery && !won && (
        <Button title={trUI("Recommencer")} variant="ghost" onPress={() => { if (timer.current) clearTimeout(timer.current); lock.current = false; setMotion({}); setFeedback(""); setBoard(newBoard()); setSelected(null); setMoves(0); setSeconds(0); startedAt.current = Date.now(); }} />
      )}
      <Modal visible={!!info} transparent animationType="fade" onRequestClose={() => setInfo(null)}>
        <PressableScale style={s.modalBg} onPress={() => setInfo(null)} scaleTo={1} haptic={false}>
          {info && (
            <View style={s.modal}>
              <Text style={s.modalTitle}>{info.name} — {info.tribe}</Text>
              <Text style={s.modalText}>{info.description}</Text>
              <Button title={trUI("Fermer")} onPress={() => setInfo(null)} style={{ marginTop: 14 }} />
            </View>
          )}
        </PressableScale>
      </Modal>
    </ScrollView>
    {won && <Confetti />}
    </View>
  );
}

function GemMotion({children,motion,reduced}:{children:React.ReactNode;motion?:{x:number;y:number;fresh:boolean};reduced:boolean}) {
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    x.setValue(0); y.setValue(0); pop.setValue(0);
    if (!motion || reduced) return;
    x.setValue(motion.x); y.setValue(motion.y);
    const swap = Animated.parallel([Animated.timing(x,{toValue:0,duration:350,useNativeDriver:true}),Animated.timing(y,{toValue:0,duration:350,useNativeDriver:true})]);
    const a=Animated.sequence([swap,Animated.timing(pop,{toValue:1,duration:310,useNativeDriver:true})]);
    a.start();return()=>a.stop();
  },[motion,reduced,x,y,pop]);
  return <Animated.View style={{flex:1,aspectRatio:1,zIndex:motion?4:0,transform:[{translateX:x},{translateY:y},{scale:motion?.fresh?pop.interpolate({inputRange:[0,.5,1],outputRange:[1,1.1,1]}):1}]}}>
    {children}
    {motion?.fresh && !reduced && Array.from({length:8},(_,i)=><Animated.Text key={i} pointerEvents="none" style={{position:"absolute",left:"45%",top:"40%",color:"#fff3b1",fontSize:18,opacity:pop.interpolate({inputRange:[0,.15,.65,1],outputRange:[0,1,1,0]}),transform:[{translateX:pop.interpolate({inputRange:[0,1],outputRange:[0,Math.cos(i*Math.PI/4)*48]})},{translateY:pop.interpolate({inputRange:[0,1],outputRange:[0,Math.sin(i*Math.PI/4)*48]})}]}}>✦</Animated.Text>)}
  </Animated.View>;
}
const make_s = (colors: Palette) => StyleSheet.create({
  intro: { backgroundColor: colors.surface, borderRadius: radius.tile, padding: 14, borderWidth: 1, borderColor: colors.border },
  introText: { fontFamily: fonts.body, fontSize: 14, color: (colors.ink + 'bf'), lineHeight: 20 },
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.goldDim },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  board: { width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: "#29232e", borderRadius: radius.tile, padding: 12, gap: 10, borderWidth: 2, borderColor: "#96704d" },
  row: { flexDirection: 'row', gap: 10 },
  cell: { flex: 1, width:"100%", aspectRatio: 1, borderRadius: 16, padding: 2, borderWidth: 3, borderColor: 'transparent' },
  cellSel: { borderColor: colors.goldBright, transform: [{ scale: 0.94 }] },
  cellOk: { borderColor: colors.gold },
  stone: { flex: 1, borderRadius: 13, alignItems: 'center', justifyContent: 'flex-end', padding: 4 },
  facet: {position:'absolute',top:0,left:0,right:0,height:'45%',borderTopLeftRadius:13,borderTopRightRadius:13,backgroundColor:'#ffffff25',transform:[{skewY:'-12deg'}]},
  facetBottom: {position:'absolute',bottom:0,left:0,right:0,height:'36%',borderBottomLeftRadius:13,borderBottomRightRadius:13,backgroundColor:'#00000028'},
  shine: { position: 'absolute', top: 6, left: 6, width: '35%', height: '22%', borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.45)' },
  tribe: { fontFamily: fonts.bodyBold, fontSize: 11, color: '#fff', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 3 },
  spark: { position: 'absolute', top: 4, right: 6 },
  win: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.green, textAlign: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(16,23,37,0.7)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modal: { backgroundColor: colors.parchment, borderRadius: radius.tile, padding: 20, width: '100%' },
  modalTitle: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.ink },
  modalText: { fontFamily: fonts.body, fontSize: 15, color: (colors.ink + 'cc'), lineHeight: 22, marginTop: 8 },
});
