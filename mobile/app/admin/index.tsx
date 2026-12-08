import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter, Href } from 'expo-router';
import { api } from '../../src/lib/api';
import { AdminScreen, Panel, StatCard, StatGrid, Spinner, a } from '../../src/admin/ui';
import { PressableScale, FadeIn } from '../../src/components/PressableScale';
import { Icon, IconName } from '../../src/components/Icon';
import { colors, fonts } from '../../src/theme';

interface AdminStats {
  total_users: number; new_users_week: number; new_users_month: number;
  total_games_played: number; games_played_week: number; avg_score_percentage: number;
}
interface OnlineUser { user_id: string; username: string | null; country: string | null; online_at: string }

const MENU: { href: Href; label: string; icon: IconName; color: string }[] = [
  { href: '/admin/users', label: 'Utilisateurs', icon: 'people', color: '#3b82f6' },
  { href: '/admin/scores', label: 'Scores récents', icon: 'trophy', color: '#f59e0b' },
  { href: '/admin/games', label: 'Jeux', icon: 'game-controller', color: '#f97316' },
  { href: '/admin/marketing', label: 'Marketing', icon: 'mail', color: '#10b981' },
  { href: '/admin/banners', label: 'Bannières', icon: 'images', color: '#8b5cf6' },
  { href: '/admin/integration', label: 'Intégration (dons)', icon: 'code-slash', color: '#0ea5e9' },
  { href: '/admin/email', label: 'Email (SMTP)', icon: 'paper-plane', color: '#14b8a6' },
  { href: '/admin/notifications', label: 'Notifications', icon: 'notifications', color: '#e11d48' },
  { href: '/admin/push', label: 'Notifications push', icon: 'phone-portrait', color: '#3B5BA5' },
  { href: '/admin/cards', label: 'Cartes', icon: 'sparkles', color: '#D4A537' },
  { href: '/admin/reports', label: 'Signalements', icon: 'bug', color: '#C8503D' },
];

function flag(code: string | null) {
  if (!code || code.length !== 2) return '🌍';
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

export default function AdminHome() {
  const router = useRouter();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [online, setOnline] = useState<OnlineUser[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [s, o] = await Promise.all([
        api.get<AdminStats>('/admin/stats/overview'),
        api.get<{ count: number; users: OnlineUser[] }>('/online-users'),
      ]);
      setStats(s);
      setOnline(o.users ?? []);
    } catch { /* affiché vide */ }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(() => {
      api.get<{ users: OnlineUser[] }>('/online-users').then((o) => setOnline(o.users ?? [])).catch(() => {});
    }, 30000);
    return () => clearInterval(t);
  }, [load]);

  const byCountry = online.reduce<Record<string, OnlineUser[]>>((acc, u) => {
    const k = u.country || '??';
    (acc[k] ||= []).push(u);
    return acc;
  }, {});

  return (
    <AdminScreen title="Administration" onRefresh={load}>
      <Text style={a.h2}>Vue d'ensemble</Text>
      {loading ? <Spinner /> : stats && (
        <StatGrid>
          <StatCard label="Utilisateurs totaux" value={stats.total_users} icon="people" color="#3b82f6" />
          <StatCard label="Nouveaux (7 j)" value={stats.new_users_week} icon="trending-up" color="#10b981" />
          <StatCard label="Nouveaux (30 j)" value={stats.new_users_month} icon="calendar" color="#14b8a6" />
          <StatCard label="Parties jouées" value={stats.total_games_played} icon="game-controller" color="#f97316" />
          <StatCard label="Parties (7 j)" value={stats.games_played_week} icon="time" color="#e11d48" />
          <StatCard label="Score moyen" value={`${Math.round(stats.avg_score_percentage)}%`} icon="trophy" color="#eab308" />
        </StatGrid>
      )}

      <Panel>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={s.liveDot} />
            <Text style={a.bold}>Utilisateurs en ligne</Text>
          </View>
          <Text style={[a.bold, { color: colors.green }]}>{online.length}</Text>
        </View>
        {online.length === 0 ? <Text style={a.small}>Personne en ligne pour le moment.</Text> : Object.entries(byCountry).map(([c, users]) => (
          <View key={c} style={s.country}>
            <Text style={{ fontSize: 20 }}>{flag(c === '??' ? null : c)}</Text>
            <Text style={[a.text, { flex: 1 }]} numberOfLines={2}>{users.map((u) => u.username || 'Anonyme').join(', ')}</Text>
            <Text style={a.small}>{users.length}</Text>
          </View>
        ))}
      </Panel>

      <Text style={[a.h2, { marginTop: 6 }]}>Gestion</Text>
      <View style={s.grid}>
        {MENU.map((m, i) => (
          <FadeIn key={m.label} delay={i * 35} style={s.cell}>
            <PressableScale onPress={() => router.push(m.href)} style={s.tile} scaleTo={0.94}>
              <View style={[s.tileIcon, { backgroundColor: m.color }]}><Icon name={m.icon} size={22} color="#fff" /></View>
              <Text style={s.tileLabel} numberOfLines={2}>{m.label}</Text>
            </PressableScale>
          </FadeIn>
        ))}
      </View>
    </AdminScreen>
  );
}

const s = StyleSheet.create({
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.green },
  country: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.parchment, borderRadius: 12, padding: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '31%', flexGrow: 1 },
  tile: { backgroundColor: '#fff', borderRadius: 18, padding: 12, minHeight: 104, gap: 8, borderWidth: 1, borderColor: 'rgba(212,165,55,0.18)' },
  tileIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.ink },
});
