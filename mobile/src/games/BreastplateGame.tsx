import { useReportRoundScore } from '../contexts/RoundScoreContext';
import { useTheme } from '../contexts/ThemeContext';
import type { Palette } from '../theme';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PressableScale } from '../components/PressableScale';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { shuffle } from '../lib/game';
import type { Difficulty } from '../lib/types';
import { Button } from '../components/ui';
import { Icon } from '../components/Icon';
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

  useEffect(() => {
    if (won) return;
    const t = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [won]);

  const correct = useMemo(() => board.filter((id, i) => id === SOLVED[i]).length, [board]);

  useReportRoundScore(correct, 12);

  function press(i: number) {
    if (won) return;
    if (discovery) { setInfo(byId(board[i])); return; }
    if (board[i] === SOLVED[i]) return; // pierre bien placée : verrouillée
    if (selected === null) { setSelected(i); return; }
    if (selected === i) { setSelected(null); return; }
    const next = [...board];
    [next[selected], next[i]] = [next[i], next[selected]];
    setBoard(next);
    setSelected(null);
    setMoves((m) => m + 1);
    if (next.every((id, k) => id === SOLVED[k])) {
      setWon(true);
      tap('success');
      setTimeout(() => onFinish(12, 12), 2600);
    }
  }

  const rows = [0, 1, 2, 3];
  return (
    <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }}>
      <View style={s.intro}>
        <Text style={s.introText}>
          <Text style={{ fontFamily: fonts.bodyBold }}>Exode 28:17-20</Text> — Reconstitue le pectoral du grand prêtre en replaçant les 12 pierres précieuses, chacune représentant l'une des douze tribus d'Israël.
        </Text>
      </View>
      <View style={s.stats}>
        <View style={s.statRow}><Icon name="time-outline" size={15} color={colors.goldDim} /><Text style={s.stat}>{fmt(seconds)}</Text></View>
        <View style={s.statRow}><Icon name="swap-horizontal" size={15} color={colors.goldDim} /><Text style={s.stat}>{moves} déplacements</Text></View>
        <View style={s.statRow}><Icon name="sparkles" size={15} color={colors.goldDim} /><Text style={s.stat}>{correct}/12</Text></View>
      </View>
      <Button title={discovery ? 'Quitter le mode découverte' : 'Mode découverte (fiches des pierres)'} variant="ghost" onPress={() => { setDiscovery((d) => !d); setSelected(null); }} />
      <View style={s.board}>
        {rows.map((r) => (
          <View key={r} style={s.row}>
            {[0, 1, 2].map((c) => {
              const i = r * 3 + c;
              const st = byId(board[i]);
              const ok = board[i] === SOLVED[i];
              return (
                <PressableScale key={i} onPress={() => press(i)} style={[s.cell, selected === i && s.cellSel, ok && s.cellOk]}>
                  <LinearGradient colors={[st.from, st.to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.stone}>
                    <View style={s.shine} />
                    {(difficulty === 'easy' || discovery) && <Text style={s.tribe}>{st.tribe}</Text>}
                    {ok && <View style={s.spark}><Icon name="sparkles" size={14} color="#fff" /></View>}
                  </LinearGradient>
                </PressableScale>
              );
            })}
          </View>
        ))}
      </View>
      {won && <Text style={s.win}>Pectoral reconstitué en {moves} déplacements, {fmt(seconds)} !</Text>}
      {!discovery && !won && (
        <Button title="Recommencer" variant="ghost" onPress={() => { setBoard(newBoard()); setSelected(null); setMoves(0); setSeconds(0); startedAt.current = Date.now(); }} />
      )}
      <Modal visible={!!info} transparent animationType="fade" onRequestClose={() => setInfo(null)}>
        <PressableScale style={s.modalBg} onPress={() => setInfo(null)} scaleTo={1} haptic={false}>
          {info && (
            <View style={s.modal}>
              <Text style={s.modalTitle}>{info.name} — {info.tribe}</Text>
              <Text style={s.modalText}>{info.description}</Text>
              <Button title="Fermer" onPress={() => setInfo(null)} style={{ marginTop: 14 }} />
            </View>
          )}
        </PressableScale>
      </Modal>
    </ScrollView>
    {won && <Confetti />}
    </View>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  intro: { backgroundColor: colors.surface, borderRadius: radius.tile, padding: 14, borderWidth: 1, borderColor: colors.border },
  introText: { fontFamily: fonts.body, fontSize: 14, color: (colors.ink + 'bf'), lineHeight: 20 },
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.goldDim },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  board: { width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: colors.inverseSurface, borderRadius: radius.tile, padding: 12, gap: 10, borderWidth: 2, borderColor: colors.gold },
  row: { flexDirection: 'row', gap: 10 },
  cell: { flex: 1, aspectRatio: 1, borderRadius: 16, padding: 2, borderWidth: 3, borderColor: 'transparent' },
  cellSel: { borderColor: colors.goldBright, transform: [{ scale: 0.94 }] },
  cellOk: { borderColor: colors.gold },
  stone: { flex: 1, borderRadius: 13, alignItems: 'center', justifyContent: 'flex-end', padding: 4 },
  shine: { position: 'absolute', top: 6, left: 6, width: '35%', height: '22%', borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.45)' },
  tribe: { fontFamily: fonts.bodyBold, fontSize: 11, color: '#fff', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 3 },
  spark: { position: 'absolute', top: 4, right: 6 },
  win: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.green, textAlign: 'center' },
  modalBg: { flex: 1, backgroundColor: 'rgba(16,23,37,0.7)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  modal: { backgroundColor: colors.parchment, borderRadius: radius.tile, padding: 20, width: '100%' },
  modalTitle: { fontFamily: fonts.displayBold, fontSize: 20, color: colors.ink },
  modalText: { fontFamily: fonts.body, fontSize: 15, color: (colors.ink + 'cc'), lineHeight: 22, marginTop: 8 },
});
