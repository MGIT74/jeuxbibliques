import { useTheme } from '../../src/contexts/ThemeContext';
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api } from '../../src/lib/api';
import { AdminScreen, Badge, Empty, FormModal, IconButton, Panel, Segmented, Spinner, SwitchRow, useAdminStyles, confirmDestructive, errorAlert } from '../../src/admin/ui';
import { Button, Field } from '../../src/components/ui';
import { Icon, IconName } from '../../src/components/Icon';
import { colors } from '../../src/theme';

type NType = 'info' | 'success' | 'warning' | 'urgent';
interface AdminNotif { id: string; title: string; message: string; type: NType; is_active: boolean | number; created_at: string }
const TYPES: Record<NType, { label: string; icon: IconName; color: string }> = {
  info: { label: 'Info', icon: 'information-circle', color: colors.lapis },
  success: { label: 'Succès', icon: 'checkmark-circle', color: colors.green },
  warning: { label: 'Attention', icon: 'warning', color: '#d98a1f' },
  urgent: { label: 'Urgent', icon: 'alert-circle', color: colors.red },
};

export default function AdminNotifications() {
  const { colors } = useTheme();
  const a = useAdminStyles();
  const [items, setItems] = useState<AdminNotif[] | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminNotif | null>(null);
  const [form, setForm] = useState({ title: '', message: '', type: 'info' as NType, is_active: true });
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setItems(await api.get<AdminNotif[]>('/admin/notifications')); } catch (e) { errorAlert(e); setItems([]); }
  }, []);
  useEffect(() => { load(); }, [load]);

  function startNew() { setEditing(null); setForm({ title: '', message: '', type: 'info', is_active: true }); setOpen(true); }
  function edit(n: AdminNotif) { setEditing(n); setForm({ title: n.title, message: n.message, type: n.type, is_active: !!n.is_active }); setOpen(true); }

  async function save() {
    if (!form.title.trim() || !form.message.trim()) { errorAlert(new Error('Le titre et le message sont obligatoires.')); return; }
    setSaving(true);
    try {
      if (editing) await api.put(`/admin/notifications/${editing.id}`, form);
      else await api.post('/admin/notifications', form);
      await load();
      setOpen(false);
    } catch (e) { errorAlert(e); }
    setSaving(false);
  }

  async function toggle(n: AdminNotif) {
    setBusy(n.id);
    try { await api.post(`/admin/notifications/${n.id}/toggle`); setItems((l) => l?.map((x) => (x.id === n.id ? { ...x, is_active: !x.is_active } : x)) ?? l); } catch (e) { errorAlert(e); }
    setBusy(null);
  }

  return (
    <AdminScreen title="Notifications" onRefresh={load}>
      <Text style={a.small}>Annonces affichées dans la cloche de l'app et du site. Pour une notification sur l'écran des téléphones, utilise « Notifications push ».</Text>
      <Button title="+ Nouvelle notification" onPress={startNew} />
      {items === null ? <Spinner /> : items.length === 0 ? <Empty text="Aucune notification." /> : items.map((n) => {
        const t = TYPES[n.type] ?? TYPES.info;
        return (
          <Panel key={n.id} style={{ flexDirection: 'row', gap: 12, opacity: n.is_active ? 1 : 0.6 }}>
            <Icon name={t.icon} size={24} color={t.color} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={a.bold}>{n.title}</Text>
              <Text style={a.text} numberOfLines={3}>{n.message}</Text>
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                <Badge text={t.label} color={t.color} />
                {!n.is_active && <Badge text="Inactive" color={colors.red} />}
                <Text style={a.small}>{new Date(n.created_at).toLocaleDateString('fr-FR')}</Text>
              </View>
            </View>
            <View style={{ gap: 6 }}>
              <IconButton icon={n.is_active ? 'eye' : 'eye-off'} color={n.is_active ? colors.green : colors.red} loading={busy === n.id} onPress={() => toggle(n)} />
              <IconButton icon="create" onPress={() => edit(n)} />
              <IconButton icon="trash" color={colors.red} onPress={() => confirmDestructive('Supprimer cette notification ?', n.title, async () => {
                try { await api.delete(`/admin/notifications/${n.id}`); setItems((l) => l?.filter((x) => x.id !== n.id) ?? l); } catch (e) { errorAlert(e); }
              })} />
            </View>
          </Panel>
        );
      })}

      <FormModal visible={open} title={editing ? 'Modifier la notification' : 'Nouvelle notification'} onClose={() => setOpen(false)} onSave={save} saving={saving}>
        <Field label="Titre" value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} placeholder="Ex : Nouvelle mise à jour disponible" />
        <Field label="Message" value={form.message} onChangeText={(v) => setForm({ ...form, message: v })} multiline />
        <Text style={a.label}>Type</Text>
        <Segmented value={form.type} onChange={(v) => setForm({ ...form, type: v })} options={(Object.keys(TYPES) as NType[]).map((k) => ({ key: k, label: TYPES[k].label }))} />
        <SwitchRow label="Active" hint="Visible immédiatement dans la cloche" value={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} />
      </FormModal>
    </AdminScreen>
  );
}
