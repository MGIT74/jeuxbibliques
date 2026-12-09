import { useTheme } from '../../src/contexts/ThemeContext';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Text, TextInput, View } from 'react-native';
import { api } from '../../src/lib/api';
import type { Profile } from '../../src/lib/types';
import { useAuth } from '../../src/contexts/AuthContext';
import { AdminScreen, Badge, Empty, IconButton, Panel, Spinner, useAdminStyles, confirmDestructive, errorAlert } from '../../src/admin/ui';
import { colors, fonts } from '../../src/theme';

type AdminUser = Profile & { is_blocked?: boolean | number; church_name?: string | null; created_at: string };

export default function AdminUsers() {
  const { colors } = useTheme();
  const search = { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: (colors.goldDim + '66'), paddingHorizontal: 14, paddingVertical: 12, fontFamily: fonts.body, fontSize: 15, color: colors.ink } as const;
  const avatar = { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.inverseSurface, alignItems: 'center', justifyContent: 'center' } as const;
  const avatarText = { fontFamily: fonts.displayBold, fontSize: 17, color: colors.goldBright } as const;
  const a = useAdminStyles();
  const { user: me } = useAuth();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setUsers(await api.get<AdminUser[]>('/admin/users')); } catch (e) { errorAlert(e); setUsers([]); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (users ?? []).filter((u) => !s || `${u.username} ${u.email} ${u.church_name ?? ''}`.toLowerCase().includes(s));
  }, [users, q]);

  async function act(id: string, fn: () => Promise<unknown>, update: (u: AdminUser[]) => AdminUser[]) {
    setBusy(id);
    try { await fn(); setUsers((prev) => (prev ? update(prev) : prev)); } catch (e) { errorAlert(e); }
    setBusy(null);
  }

  function block(u: AdminUser) {
    const doBlock = (reason?: string) =>
      act(u.id, () => api.post(`/admin/users/${u.id}/block`, { reason: reason || null }), (l) => l.map((x) => (x.id === u.id ? { ...x, is_blocked: true } : x)));
    if (Platform.OS === 'ios') {
      // iOS : on peut saisir une raison
      Alert.prompt('Bloquer cet utilisateur', `Raison (facultatif) — ${u.username} ne pourra plus jouer.`, [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Bloquer', style: 'destructive', onPress: (reason?: string) => doBlock(reason) },
      ]);
    } else {
      confirmDestructive('Bloquer cet utilisateur ?', `${u.username} ne pourra plus jouer.`, () => doBlock(), 'Bloquer');
    }
  }

  return (
    <AdminScreen title="Utilisateurs" onRefresh={load}>
      <TextInput value={q} onChangeText={setQ} placeholder="Rechercher (pseudo, email, église)…" placeholderTextColor="#8a8f9a" style={search} autoCapitalize="none" />
      {users === null ? <Spinner /> : list.length === 0 ? <Empty text="Aucun utilisateur." /> : (
        <>
          <Text style={a.small}>{list.length} utilisateur(s)</Text>
          {list.map((u) => {
            const blocked = !!u.is_blocked;
            return (
              <Panel key={u.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={avatar}><Text style={avatarText}>{(u.username || 'U')[0].toUpperCase()}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={a.bold}>{u.username || 'Sans nom'}</Text>
                    <Text style={a.small} numberOfLines={1}>{u.email}</Text>
                  </View>
                  {u.is_admin ? <Badge text="Admin" color={colors.lapis} /> : blocked ? <Badge text="Bloqué" color={colors.red} /> : <Badge text="Actif" color={colors.green} />}
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                  <Text style={a.small}>🏆 {u.total_points} pts</Text>
                  <Text style={a.small}>{u.age_group === 'child' ? 'Enfant' : u.age_group === 'teen' ? 'Ado' : 'Adulte'}</Text>
                  {u.church_name ? <Text style={a.small}>⛪ {u.church_name}</Text> : null}
                  <Text style={a.small}>Inscrit le {new Date(u.created_at).toLocaleDateString('fr-FR')}</Text>
                </View>
                {u.id !== me?.id && !u.is_admin && (
                  <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
                    {blocked ? (
                      <IconButton icon="lock-open" color={colors.green} loading={busy === u.id} label="Débloquer"
                        onPress={() => act(u.id, () => api.post(`/admin/users/${u.id}/unblock`), (l) => l.map((x) => (x.id === u.id ? { ...x, is_blocked: false } : x)))} />
                    ) : (
                      <IconButton icon="ban" color="#d98a1f" loading={busy === u.id} label="Bloquer" onPress={() => block(u)} />
                    )}
                    <IconButton icon="trash" color={colors.red} label="Supprimer" onPress={() => confirmDestructive('Supprimer cet utilisateur ?', `Toutes les données de ${u.username} seront perdues. Action irréversible.`, () =>
                      act(u.id, () => api.delete(`/admin/users/${u.id}`), (l) => l.filter((x) => x.id !== u.id)))} />
                  </View>
                )}
              </Panel>
            );
          })}
        </>
      )}
    </AdminScreen>
  );
}
