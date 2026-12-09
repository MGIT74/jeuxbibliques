import { useTheme } from '../../src/contexts/ThemeContext';
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { api } from '../../src/lib/api';
import {
  AdminScreen, Badge, DateTimeField, Empty, FormModal, IconButton, ImageField, Panel, Segmented, Spinner, SwitchRow,
  useAdminStyles, confirmDestructive, errorAlert,
} from '../../src/admin/ui';
import { Button, Field } from '../../src/components/ui';
import type { Palette } from '../../src/theme';

interface AdminBanner {
  id: string; title: string; image_url: string; link_url: string | null; is_active: boolean | number;
  display_order: number; duration_seconds: number; start_date: string | null; end_date: string | null; click_count?: number;
}
interface BannerStats { period: string; start: string; end: string; total: number; banners: { id: string; title: string; clicks: number }[] }
type Period = 'day' | 'week' | 'month';

function rangeLabel(p: Period, startIso: string, endIso: string) {
  const s = new Date(startIso);
  const e = new Date(new Date(endIso).getTime() - 1);
  if (p === 'day') return s.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  if (p === 'month') return s.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return `${s.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} – ${e.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

function status(b: AdminBanner, colors: Palette): { text: string; color: string } {

  if (!b.is_active) return { text: 'Désactivée', color: colors.red };
  const now = Date.now();
  if (b.start_date && new Date(b.start_date).getTime() > now) return { text: 'Programmée', color: colors.lapis };
  if (b.end_date && new Date(b.end_date).getTime() < now) return { text: 'Terminée', color: (colors.ink + '80') };
  return { text: 'En ligne', color: colors.green };
}

export default function AdminBanners() {
  const { colors } = useTheme();
  const a = useAdminStyles();
  const [banners, setBanners] = useState<AdminBanner[] | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AdminBanner | null>(null);
  const [form, setForm] = useState({ title: '', image_url: '', link_url: '', is_active: true, display_order: '0', duration_seconds: '5', start: null as Date | null, end: null as Date | null });
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>('week');
  const [offset, setOffset] = useState(0);
  const [stats, setStats] = useState<BannerStats | null>(null);

  const load = useCallback(async () => {
    try { setBanners(await api.get<AdminBanner[]>('/admin/banners')); } catch (e) { errorAlert(e); setBanners([]); }
  }, []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const d = new Date();
    if (period === 'day') d.setDate(d.getDate() + offset);
    if (period === 'week') d.setDate(d.getDate() + offset * 7);
    if (period === 'month') d.setMonth(d.getMonth() + offset);
    api.get<BannerStats>(`/admin/banners/stats?period=${period}&date=${d.toISOString().slice(0, 10)}`).then(setStats).catch(() => setStats(null));
  }, [period, offset, banners]);

  function startNew() {
    setEditing(null);
    setForm({ title: '', image_url: '', link_url: '', is_active: true, display_order: String(banners?.length ?? 0), duration_seconds: '5', start: null, end: null });
    setOpen(true);
  }
  function edit(b: AdminBanner) {
    setEditing(b);
    setForm({ title: b.title, image_url: b.image_url, link_url: b.link_url || '', is_active: !!b.is_active, display_order: String(b.display_order ?? 0), duration_seconds: String(b.duration_seconds || 5), start: b.start_date ? new Date(b.start_date) : null, end: b.end_date ? new Date(b.end_date) : null });
    setOpen(true);
  }

  async function save() {
    if (!form.title.trim() || !form.image_url) { errorAlert(new Error('Le titre et l\'image sont obligatoires.')); return; }
    if (form.start && form.end && form.end <= form.start) { errorAlert(new Error('La date de fin doit être après la date de début.')); return; }
    const duration = Math.min(60, Math.max(1, parseInt(form.duration_seconds, 10) || 5));
    const payload = {
      title: form.title.trim(), image_url: form.image_url, link_url: form.link_url.trim() || null, is_active: form.is_active,
      display_order: parseInt(form.display_order, 10) || 0, duration_seconds: duration,
      start_date: form.start ? form.start.toISOString() : null, end_date: form.end ? form.end.toISOString() : null,
    };
    setSaving(true);
    try {
      if (editing) {
        const saved = await api.put<AdminBanner>(`/admin/banners/${editing.id}`, payload);
        setBanners((l) => l?.map((x) => (x.id === saved.id ? saved : x)) ?? l);
      } else {
        const saved = await api.post<AdminBanner>('/admin/banners', payload);
        setBanners((l) => [...(l ?? []), saved].sort((x, y) => x.display_order - y.display_order));
      }
      setOpen(false);
    } catch (e) { errorAlert(e); }
    setSaving(false);
  }

  async function toggle(b: AdminBanner) {
    setBusy(b.id);
    try { await api.post(`/admin/banners/${b.id}/toggle`); setBanners((l) => l?.map((x) => (x.id === b.id ? { ...x, is_active: !x.is_active } : x)) ?? l); } catch (e) { errorAlert(e); }
    setBusy(null);
  }

  const clicksFor = (id: string) => stats?.banners.find((x) => x.id === id)?.clicks ?? 0;
  const maxClicks = Math.max(1, ...(stats?.banners ?? []).map((x) => x.clicks));

  return (
    <AdminScreen title="Bannières" onRefresh={load}>
      <Button title="+ Nouvelle bannière" onPress={startNew} />

      <Panel>
        <Text style={a.bold}>Clics par bannière</Text>
        <Segmented value={period} onChange={(p) => { setPeriod(p); setOffset(0); }} options={[{ key: 'day', label: 'Jour' }, { key: 'week', label: 'Semaine' }, { key: 'month', label: 'Mois' }]} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconButton icon="chevron-back" onPress={() => setOffset((o) => o - 1)} label="Période précédente" />
          <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={a.bold}>{stats ? rangeLabel(period, stats.start, stats.end) : '…'}</Text>
            <Text style={a.small}>{stats?.total ?? 0} clic(s) au total</Text>
          </View>
          <IconButton icon="chevron-forward" onPress={() => setOffset((o) => Math.min(0, o + 1))} label="Période suivante" />
        </View>
        {(stats?.banners ?? []).map((s) => (
          <View key={s.id} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={[a.small, { flex: 1 }]} numberOfLines={1}>{s.title}</Text>
              <Text style={[a.small, { fontWeight: '700' }]}>{s.clicks}</Text>
            </View>
            <View style={{ height: 6, backgroundColor: colors.parchmentDim, borderRadius: 3, overflow: 'hidden' }}>
              <View style={{ width: `${(s.clicks / maxClicks) * 100}%`, height: '100%', backgroundColor: colors.gold }} />
            </View>
          </View>
        ))}
      </Panel>

      {banners === null ? <Spinner /> : banners.length === 0 ? <Empty text="Aucune bannière." /> : banners.map((b) => {
        const st = status(b, colors);
        return (
          <Panel key={b.id}>
            <Image source={{ uri: b.image_url }} style={{ width: '100%', aspectRatio: 3, borderRadius: 10 }} contentFit="cover" />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={a.bold} numberOfLines={1}>{b.title}</Text>
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <Badge text={st.text} color={st.color} />
                  <Text style={a.small}>👆 {b.click_count ?? 0} clic(s) au total · {clicksFor(b.id)} sur la période</Text>
                </View>
                {(b.start_date || b.end_date) && (
                  <Text style={a.small}>
                    {b.start_date ? `Du ${new Date(b.start_date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })} ` : ''}
                    {b.end_date ? `au ${new Date(b.end_date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}` : ''}
                  </Text>
                )}
              </View>
              <IconButton icon={b.is_active ? 'eye' : 'eye-off'} color={b.is_active ? colors.green : colors.red} loading={busy === b.id} onPress={() => toggle(b)} />
              <IconButton icon="create" onPress={() => edit(b)} />
              <IconButton icon="trash" color={colors.red} onPress={() => confirmDestructive('Supprimer cette bannière ?', b.title, async () => {
                try { await api.delete(`/admin/banners/${b.id}`); setBanners((l) => l?.filter((x) => x.id !== b.id) ?? l); } catch (e) { errorAlert(e); }
              })} />
            </View>
          </Panel>
        );
      })}

      <FormModal visible={open} title={editing ? 'Modifier la bannière' : 'Nouvelle bannière'} onClose={() => setOpen(false)} onSave={save} saving={saving}>
        <Field label="Titre" value={form.title} onChangeText={(v) => setForm({ ...form, title: v })} />
        <ImageField label="Image (format large, ex. 1200×400)" value={form.image_url} onChange={(v) => setForm({ ...form, image_url: v })} maxWidth={1600} aspectRatio={3} />
        <Field label="Lien au clic (facultatif)" value={form.link_url} onChangeText={(v) => setForm({ ...form, link_url: v })} autoCapitalize="none" keyboardType="url" placeholder="https://…" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Field label="Ordre" value={form.display_order} onChangeText={(v) => setForm({ ...form, display_order: v.replace(/\D/g, '') })} keyboardType="number-pad" /></View>
          <View style={{ flex: 1 }}><Field label="Durée (1-60 s)" value={form.duration_seconds} onChangeText={(v) => setForm({ ...form, duration_seconds: v.replace(/\D/g, '') })} keyboardType="number-pad" /></View>
        </View>
        <Text style={a.label}>Plage de diffusion (facultatif)</Text>
        <DateTimeField label="Date de début" value={form.start} onChange={(d) => setForm({ ...form, start: d })} />
        <DateTimeField label="Date de fin" value={form.end} onChange={(d) => setForm({ ...form, end: d })} />
        <SwitchRow label="Bannière active" value={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} />
      </FormModal>
    </AdminScreen>
  );
}
