import { useTheme } from '../../src/contexts/ThemeContext';
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api } from '../../src/lib/api';
import { AdminScreen, Badge, Empty, Panel, Segmented, Spinner, useAdminStyles, errorAlert } from '../../src/admin/ui';
import { colors } from '../../src/theme';

interface RecentScore { id: string; username: string; game_name: string; score: number; max_score: number; difficulty: string; created_at: string }
interface GameStat { game: { id: string; name: string; is_active: boolean }; total_plays: number; avg_score: number }

const DIFF: Record<string, { label: string; color: string }> = {
  easy: { label: 'Facile', color: colors.green }, medium: { label: 'Moyen', color: '#d98a1f' }, hard: { label: 'Difficile', color: colors.red },
};

export default function AdminScores() {
  const { colors } = useTheme();
  const a = useAdminStyles();
  const [tab, setTab] = useState<'recent' | 'games'>('recent');
  const [scores, setScores] = useState<RecentScore[] | null>(null);
  const [games, setGames] = useState<GameStat[] | null>(null);

  const load = useCallback(async () => {
    try {
      const [s, g] = await Promise.all([
        api.get<RecentScore[]>('/admin/stats/recent-scores'),
        api.get<GameStat[]>('/admin/stats/by-game'),
      ]);
      setScores(s); setGames(g);
    } catch (e) { errorAlert(e); setScores([]); setGames([]); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const maxPlays = Math.max(1, ...(games ?? []).map((g) => g.total_plays));

  return (
    <AdminScreen title="Scores" onRefresh={load}>
      <Segmented value={tab} onChange={setTab} options={[{ key: 'recent', label: 'Parties récentes' }, { key: 'games', label: 'Par jeu' }]} />
      {scores === null ? <Spinner /> : tab === 'recent' ? (
        scores.length === 0 ? <Empty text="Aucune partie jouée." /> : scores.map((s) => {
          const pct = s.max_score ? s.score / s.max_score : 0;
          const d = DIFF[s.difficulty] ?? DIFF.easy;
          return (
            <Panel key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={a.bold}>{s.username}</Text>
                <Text style={a.small}>{s.game_name} · {new Date(s.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</Text>
                <Badge text={d.label} color={d.color} />
              </View>
              <Text style={[a.h2, { color: pct >= 0.8 ? colors.green : pct >= 0.5 ? '#d98a1f' : colors.red }]}>{s.score}/{s.max_score}</Text>
            </Panel>
          );
        })
      ) : (
        (games ?? []).map((g) => (
          <Panel key={g.game.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={[a.bold, { flex: 1 }]}>{g.game.name}</Text>
              {!g.game.is_active && <Badge text="Masqué" color={colors.red} />}
            </View>
            <View style={{ height: 8, backgroundColor: colors.parchmentDim, borderRadius: 4, overflow: 'hidden' }}>
              <View style={{ width: `${(g.total_plays / maxPlays) * 100}%`, height: '100%', backgroundColor: colors.gold }} />
            </View>
            <Text style={a.small}>{g.total_plays} partie(s) · score moyen {g.avg_score}%</Text>
          </Panel>
        ))
      )}
    </AdminScreen>
  );
}
