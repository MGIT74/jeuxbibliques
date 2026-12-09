import { useTheme } from '../../src/contexts/ThemeContext';
import type { Palette } from '../../src/theme';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter, Href } from 'expo-router';
import { api } from '../../src/lib/api';
import { AdminScreen, Panel, StatCard, StatGrid, Spinner, useAdminStyles } from '../../src/admin/ui';
import { PressableScale, FadeIn } from '../../src/components/PressableScale';
import { Icon, IconName } from '../../src/components/Icon';
import { colors, fonts } from '../../src/theme';

interface AdminStats {
  total_users: number; new_users_week: number; new_users_month: number;
  total_games_played: number; games_played_week: number; avg_score_percentage: number;
}
interface OnlineUser { user_id: string; username: string | null; country: string | null; online_at: string }

const MENU: { section: string; items: { href: Href; label: string; desc: string; icon: IconName; color: string }[] }[] = [
  { section: 'Joueurs', items: [
    { href: '/admin/users', label: 'Utilisateurs', desc: 'Bloquer, débloquer, supprimer', icon: 'people', color: '#3b82f6' },
    { href: '/admin/scores', label: 'Scores récents', desc: 'Dernières parties et stats par jeu', icon: 'trophy', color: '#f59e0b' },
    { href: '/admin/marketing', label: 'Marketing', desc: 'Contacts et export CSV', icon: 'mail', color: '#10b981' },
    { href: '/admin/reports', label: 'Signalements', desc: 'Bugs envoyés par les joueurs', icon: 'bug', color: '#C8503D' },
  ] },
  { section: 'Contenu', items: [
    { href: '/admin/games', label: 'Jeux', desc: 'Nom, couverture, masquer un jeu', icon: 'game-controller', color: '#f97316' },
    { href: '/admin/banners', label: 'Bannières', desc: 'Publicités, dates et clics', icon: 'images', color: '#8b5cf6' },
    { href: '/admin/cards', label: 'Cartes', desc: 'Cartes à débloquer', icon: 'sparkles', color: '#D4A537' },
  ] },
  { section: 'Communication', items: [
    { href: '/admin/notifications', label: 'Notifications', desc: 'Messages de la cloche', icon: 'notifications', color: '#e11d48' },
    { href: '/admin/push', label: 'Notifications push', desc: 'Message sur l\'écran des téléphones', icon: 'phone-portrait', color: '#3B5BA5' },
  ] },
  { section: 'Réglages', items: [
    { href: '/admin/email', label: 'Email (SMTP)', desc: 'Serveur d\'envoi des emails', icon: 'paper-plane', color: '#14b8a6' },
    { href: '/admin/integration', label: 'Intégration (dons)', desc: 'Formulaire de don du site', icon: 'code-slash', color: '#0ea5e9' },
  ] },
];

function flag(code: string | null) {
  if (!code || code.length !== 2) return '🌍';
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

export default function AdminHome() {
  const { colors } = useTheme();
  const s = make_s(colors);
  const a = useAdminStyles();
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

      {MENU.map((group, gi) => (
        <View key={group.section} style={{ gap: 8 }}>
          <Text style={s.section}>{group.section}</Text>
          <View style={s.list}>
            {group.items.map((m, i) => (
              <FadeIn key={m.label} delay={(gi * 4 + i) * 30}>
                <PressableScale onPress={() => router.push(m.href)} style={[s.row, i === group.items.length - 1 && { borderBottomWidth: 0 }]} scaleTo={0.97}>
                  <View style={[s.rowIcon, { backgroundColor: m.color }]}><Icon name={m.icon} size={19} color="#fff" /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.rowLabel}>{m.label}</Text>
                    <Text style={s.rowDesc} numberOfLines={1}>{m.desc}</Text>
                  </View>
                  <Icon name="chevron-forward" size={18} color={colors.ink + '59'} />
                </PressableScale>
              </FadeIn>
            ))}
          </View>
        </View>
      ))}
    </AdminScreen>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.green },
  country: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.parchment, borderRadius: 12, padding: 10 },
  section: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.goldDim, textTransform: 'uppercase', letterSpacing: 1, marginTop: 6 },
  list: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: (colors.ink + '14') },
  rowIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink },
  rowDesc: { fontFamily: fonts.body, fontSize: 13, color: (colors.ink + '8c'), marginTop: 1 },
});
