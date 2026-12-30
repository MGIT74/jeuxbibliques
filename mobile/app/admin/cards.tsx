import { CardStoryButton, CardStoryDialog } from '../../src/components/CardStory';
import { useTheme } from '../../src/contexts/ThemeContext';
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { api } from '../../src/lib/api';
import { AdminScreen, Badge, Empty, FormModal, IconButton, ImageField, Panel, Spinner, SwitchRow, useAdminStyles, confirmDestructive, errorAlert } from '../../src/admin/ui';
import { Button, Field } from '../../src/components/ui';
import { colors } from '../../src/theme';

interface AdminCard { id: string; name: string; description: string | null; image_url: string | null; points_threshold: number; hearts_reward: number; is_active: boolean | number; display_order: number }
const EMPTY = { name: '', description: '', image_url: '', points_threshold: '100', hearts_reward: '1', is_active: true, display_order: '0' };

export default function AdminCards() {
  const { colors } = useTheme();
  const a = useAdminStyles();
  const [storyCard, setStoryCard] = useState<AdminCard | null>(null);
  const [cards, setCards] = useState<AdminCard[] | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCard | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setCards(await api.get<AdminCard[]>('/admin/cards')); } catch (e) { errorAlert(e); setCards([]); }
  }, []);
  useEffect(() => { load(); }, [load]);

  function startNew() { setEditing(null); setForm({ ...EMPTY, display_order: String(cards?.length ?? 0) }); setOpen(true); }
  function edit(c: AdminCard) {
    setEditing(c);
    setForm({ name: c.name, description: c.description || '', image_url: c.image_url || '', points_threshold: String(c.points_threshold), hearts_reward: String(c.hearts_reward), is_active: !!c.is_active, display_order: String(c.display_order ?? 0) });
    setOpen(true);
  }

  async function save() {
    const points = parseInt(form.points_threshold, 10);
    if (!form.name.trim() || isNaN(points)) { errorAlert(new Error('Le nom et le seuil de points sont obligatoires.')); return; }
    setSaving(true);
    const payload = { name: form.name.trim(), description: form.description, image_url: form.image_url || null, points_threshold: points, hearts_reward: parseInt(form.hearts_reward, 10) || 0, is_active: form.is_active, display_order: parseInt(form.display_order, 10) || 0 };
    try {
      if (editing) await api.put(`/admin/cards/${editing.id}`, payload);
      else await api.post('/admin/cards', payload);
      await load();
      setOpen(false);
    } catch (e) { errorAlert(e); }
    setSaving(false);
  }

  async function toggle(c: AdminCard) {
    setBusy(c.id);
    try { await api.post(`/admin/cards/${c.id}/toggle`); setCards((l) => l?.map((x) => (x.id === c.id ? { ...x, is_active: !x.is_active } : x)) ?? l); } catch (e) { errorAlert(e); }
    setBusy(null);
  }

  return (
    <AdminScreen title="Cartes" onRefresh={load}>
      <Button title="+ Nouvelle carte" onPress={startNew} />
      {cards === null ? <Spinner /> : cards.length === 0 ? <Empty text="Aucune carte." /> : cards.map((c) => (
        <Panel key={c.id} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', opacity: c.is_active ? 1 : 0.6 }}>
          {c.image_url ? <Image source={{ uri: c.image_url }} style={{ width: 54, height: 72, borderRadius: 8 }} contentFit="cover" /> : <View style={{ width: 54, height: 72, borderRadius: 8, backgroundColor: colors.parchmentDim }} />}
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={a.bold}>{c.name}</Text>
            <Text style={a.small}>{c.points_threshold} points · +{c.hearts_reward} ❤️</Text>
            {!c.is_active && <Badge text="Masquée" color={colors.red} />}
          </View>
          <View style={{ gap: 6 }}>
            <CardStoryButton overlay={false} onPress={() => setStoryCard(c)} />
            <IconButton icon={c.is_active ? 'eye' : 'eye-off'} color={c.is_active ? colors.green : colors.red} loading={busy === c.id} onPress={() => toggle(c)} />
            <IconButton icon="create" onPress={() => edit(c)} />
            <IconButton icon="trash" color={colors.red} onPress={() => confirmDestructive('Supprimer cette carte ?', 'Les joueurs qui l\'ont débloquée la perdront.', async () => {
              try { await api.delete(`/admin/cards/${c.id}`); setCards((l) => l?.filter((x) => x.id !== c.id) ?? l); } catch (e) { errorAlert(e); }
            })} />
          </View>
        </Panel>
      ))}

      <FormModal visible={open} title={editing ? 'Modifier la carte' : 'Nouvelle carte'} onClose={() => setOpen(false)} onSave={save} saving={saving}>
        <Field label="Nom" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
        <Field label="Description" value={form.description} onChangeText={(v) => setForm({ ...form, description: v })} multiline />
        <ImageField label="Image de la carte" value={form.image_url} onChange={(v) => setForm({ ...form, image_url: v })} maxWidth={800} aspectRatio={3 / 4} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Points requis" value={form.points_threshold} onChangeText={(v) => setForm({ ...form, points_threshold: v.replace(/\D/g, '') })} keyboardType="number-pad" /></View>
          <View style={{ flex: 1 }}><Field label="Cœurs offerts" value={form.hearts_reward} onChangeText={(v) => setForm({ ...form, hearts_reward: v.replace(/\D/g, '') })} keyboardType="number-pad" /></View>
        </View>
        <Field label="Ordre d'affichage" value={form.display_order} onChangeText={(v) => setForm({ ...form, display_order: v.replace(/\D/g, '') })} keyboardType="number-pad" />
        <SwitchRow label="Carte active" value={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} />
      </FormModal>
      {storyCard && <CardStoryDialog card={storyCard} showImage onClose={() => setStoryCard(null)} />}
    </AdminScreen>
  );
}
