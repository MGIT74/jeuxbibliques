import { useTheme } from '../../src/contexts/ThemeContext';
import { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { api } from '../../src/lib/api';
import { AdminScreen, Empty, IconButton, Panel, Segmented, Spinner, useAdminStyles, confirmDestructive, errorAlert } from '../../src/admin/ui';
import { PressableScale } from '../../src/components/PressableScale';
import { colors } from '../../src/theme';

type Status = 'new' | 'in_progress' | 'resolved';
interface Report { id: string; username?: string; email?: string; description: string; screenshot_url: string; page_url: string | null; status: Status; created_at: string }
const ST: Record<Status, { label: string; color: string }> = {
  new: { label: 'Nouveau', color: colors.red }, in_progress: { label: 'En cours', color: '#d98a1f' }, resolved: { label: 'Résolu', color: colors.green },
};

export default function AdminReports() {
  const { colors } = useTheme();
  const a = useAdminStyles();
  const [items, setItems] = useState<Report[] | null>(null);
  const [filter, setFilter] = useState<'all' | Status>('all');
  const [zoom, setZoom] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setItems(await api.get<Report[]>('/admin/bug-reports')); } catch (e) { errorAlert(e); setItems([]); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function setStatus(r: Report, status: Status) {
    try { await api.put(`/admin/bug-reports/${r.id}/status`, { status }); setItems((l) => l?.map((x) => (x.id === r.id ? { ...x, status } : x)) ?? l); } catch (e) { errorAlert(e); }
  }

  const list = (items ?? []).filter((r) => filter === 'all' || r.status === filter);
  const count = (s: Status) => (items ?? []).filter((r) => r.status === s).length;

  return (
    <AdminScreen title="Signalements" onRefresh={load}>
      <Segmented value={filter} onChange={setFilter} options={[
        { key: 'all', label: `Tous` }, { key: 'new', label: `Nouv. (${count('new')})` },
        { key: 'in_progress', label: `En cours` }, { key: 'resolved', label: `Résolus` },
      ]} />
      {items === null ? <Spinner /> : list.length === 0 ? <Empty text="Aucun signalement." /> : list.map((r) => (
        <Panel key={r.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={a.bold}>{r.username}</Text>
              <Text style={a.small}>{r.email ?? ''} · {new Date(r.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</Text>
            </View>
            <IconButton icon="trash" color={colors.red} onPress={() => confirmDestructive('Supprimer ce signalement ?', '', async () => {
              try { await api.delete(`/admin/bug-reports/${r.id}`); setItems((l) => l?.filter((x) => x.id !== r.id) ?? l); } catch (e) { errorAlert(e); }
            })} />
          </View>
          <Text style={a.text}>{r.description}</Text>
          {r.page_url ? <Text style={a.small} numberOfLines={1}>Page : {r.page_url}</Text> : null}
          {r.screenshot_url ? (
            <PressableScale onPress={() => setZoom(r.screenshot_url)} scaleTo={0.98}>
              <Image source={{ uri: r.screenshot_url }} style={{ width: '100%', height: 180, borderRadius: 10, backgroundColor: colors.parchmentDim }} contentFit="contain" />
            </PressableScale>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {(Object.keys(ST) as Status[]).map((s) => (
              <PressableScale key={s} onPress={() => setStatus(r, s)} scaleTo={0.96}
                style={{ flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center', borderWidth: 1.5, borderColor: ST[s].color, backgroundColor: r.status === s ? ST[s].color : 'transparent' }}>
                <Text style={[a.small, { fontWeight: '700', color: r.status === s ? '#fff' : ST[s].color }]}>{ST[s].label}</Text>
              </PressableScale>
            ))}
          </View>
        </Panel>
      ))}
      <Modal visible={!!zoom} transparent animationType="fade" onRequestClose={() => setZoom(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center' }} onPress={() => setZoom(null)}>
          {zoom && <Image source={{ uri: zoom }} style={{ width: '100%', height: '80%' }} contentFit="contain" />}
        </Pressable>
      </Modal>
    </AdminScreen>
  );
}
