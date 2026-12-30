import { trUI, getLocale } from '../lib/i18n';
import { useReportRoundScore } from '../contexts/RoundScoreContext';
import { useTheme } from '../contexts/ThemeContext';
import type { Palette } from '../theme';
import { useEffect, useMemo, useRef, useState } from 'react';
import { GestureResponderEvent, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useFetch, shuffle, stripAccents } from '../lib/game';
import type { Difficulty } from '../lib/types';
import { Loading } from '../components/ui';
import { GameMotion, RoundProgress } from '../components/GameMotion';
import { tap } from '../lib/feedback';
import { GameMessage } from '../components/GameShell';
import { colors, fonts } from '../theme';

interface Word { id: string; word: string }
type Pos = { row: number; col: number };

const DIRECTIONS = [[0, 1], [1, 0], [1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1], [-1, 1]];
const PALETTE = ['#9fd8b8', '#a9bff0', '#f2d58a', '#f2a9a0', '#9fdde6', '#f5c49a', '#a4d9cf', '#f0b5d2'];

function buildGrid(words: string[], size: number) {
  const grid: string[][] = Array.from({ length: size }, () => Array(size).fill(''));
  const placed: string[] = [];
  const ordered = [...words].sort((a, b) => b.length - a.length);
  for (const word of ordered) {
    for (let attempt = 0; attempt < 400; attempt++) {
      const [dr, dc] = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
      const r0 = Math.floor(Math.random() * size);
      const c0 = Math.floor(Math.random() * size);
      let ok = true;
      for (let i = 0; i < word.length; i++) {
        const r = r0 + dr * i, c = c0 + dc * i;
        if (r < 0 || r >= size || c < 0 || c >= size || (grid[r][c] !== '' && grid[r][c] !== word[i])) { ok = false; break; }
      }
      if (ok) {
        for (let i = 0; i < word.length; i++) grid[r0 + dr * i][c0 + dc * i] = word[i];
        placed.push(word);
        break;
      }
    }
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!grid[r][c]) grid[r][c] = alphabet[Math.floor(Math.random() * 26)];
  return { grid, placed };
}

export function WordSearchGame({ difficulty, onFinish, onExit }: { difficulty: Difficulty; onFinish: (s: number, m: number) => void; onExit: () => void }) {
  const { colors } = useTheme();
  const s = make_s(colors);
  const { data, loading, error } = useFetch<Word[]>(`/bible-words?difficulty=${difficulty}`);
  const size = difficulty === 'easy' ? 8 : difficulty === 'medium' ? 10 : 12;
  const wordCount = difficulty === 'easy' ? 4 : difficulty === 'medium' ? 6 : 8;
  const { width } = useWindowDimensions();
  const gridPx = Math.min(width - 32, 600);
  const cell = Math.floor(gridPx / size);
  const boardPx = cell * size;

  const game = useMemo(() => {
    if (!data) return null;
    // Les accents sont retirés pour la grille (lettres A-Z uniquement)
    const picked = shuffle(data).map((w) => stripAccents(w.word.toUpperCase()).replace(/[^A-Z]/g, ''))
      .filter((w) => w.length >= 3 && w.length <= size).slice(0, wordCount);
    return buildGrid(picked, size);
  }, [data, size, wordCount]);

  const [found, setFound] = useState<{ word: string; cells: Pos[] }[]>([]);
  const [sel, setSel] = useState<Pos[]>([]);
  const start = useRef<Pos | null>(null);
  const selection = useRef<Pos[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  useReportRoundScore(found.length, game?.placed.length ?? 0, !loading && !error);

  if (loading) return <Loading />;
  if (error || !game || game.placed.length === 0) return <GameMessage text={error ?? 'Aucun mot disponible.'} onExit={onExit} />;

  function cellAt(e: GestureResponderEvent): Pos | null {
    const { locationX, locationY } = e.nativeEvent;
    const col = Math.floor(locationX / cell), row = Math.floor(locationY / cell);
    if (row < 0 || row >= size || col < 0 || col >= size) return null;
    return { row, col };
  }

  // Ligne droite (horizontale, verticale ou diagonale) entre le départ et la case sous le doigt
  function lineTo(a: Pos, b: Pos): Pos[] {
    const dr = b.row - a.row, dc = b.col - a.col;
    if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return [a];
    const steps = Math.max(Math.abs(dr), Math.abs(dc));
    const sr = Math.sign(dr), sc = Math.sign(dc);
    return Array.from({ length: steps + 1 }, (_, i) => ({ row: a.row + sr * i, col: a.col + sc * i }));
  }

  function onStart(e: GestureResponderEvent) {
    const p = cellAt(e);
    if (p) { start.current = p; selection.current = [p]; setSel([p]); }
  }
  function onMove(e: GestureResponderEvent) {
    const p = cellAt(e);
    if (p && start.current) { selection.current = lineTo(start.current, p); setSel(selection.current); }
  }
  function onEnd() {
    const cells = selection.current;
    const word = cells.map((p) => game!.grid[p.row][p.col]).join('');
    const rev = [...word].reverse().join('');
    const hit = game!.placed.find((w) => !found.some((f) => f.word === w) && (w === word || w === rev));
    if (hit) {
      const next = [...found, { word: hit, cells }];
      setFound(next); tap("success");
      if (next.length === game!.placed.length) timer.current = setTimeout(() => onFinish(next.length, game!.placed.length), 600);
    }
    start.current = null; selection.current = [];
    setSel([]);
  }

  const colorOf = (r: number, c: number) => {
    const k = found.findIndex((f) => f.cells.some((p) => p.row === r && p.col === c));
    return k >= 0 ? PALETTE[k % PALETTE.length] : null;
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 14, alignItems: 'center' }} scrollEnabled={false}>
      <Text style={s.info}>{trUI('Mots trouvés :')} {found.length} / {game.placed.length}</Text>
      <RoundProgress score={found.length} max={game.placed.length} accent="#76edb7"/>
      <Text style={s.info}>{found.length ? trUI("Bravo !")+" "+found[found.length - 1].word+(getLocale()==="fr"?" trouvé":"") : trUI("Glisse sur les lettres.")}</Text>
      <View
        style={{ width: boardPx, height: boardPx, backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1.5, borderColor: colors.gold, overflow: 'hidden' }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={onStart}
        onResponderMove={onMove}
        onResponderRelease={onEnd}
        onResponderTerminate={() => { start.current = null; selection.current = []; setSel([]); }}
      >
        {game.grid.map((row, r) => (
          <View key={r} style={{ flexDirection: 'row' }} pointerEvents="none">
            {row.map((letter, c) => {
              const selected = sel.some((p) => p.row === r && p.col === c);
              const bg = selected ? "#76edb7" : colorOf(r, c);
              return (
                <View key={c} style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center', backgroundColor: bg ?? 'transparent' }}>
                  <Text style={{ fontFamily: fonts.bodyBold, fontSize: cell * 0.5, color: bg ? colors.accentText : colors.ink }}>{letter}</Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
      <View style={s.list}>
        {game.placed.map((w) => {
          const done = found.some((f) => f.word === w);
          return <GameMotion key={w} effect={done ? "success" : "none"}><Text style={[s.word, done && s.wordDone]}>{done ? '✓ ' : ''}{w}</Text></GameMotion>;
        })}
      </View>
    </ScrollView>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  info: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.goldDim },
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  word: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink, backgroundColor: colors.parchmentDim, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  wordDone: { color: colors.green, textDecorationLine: 'line-through', backgroundColor: 'rgba(63,155,110,0.15)' },
});
