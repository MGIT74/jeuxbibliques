import { useTheme } from '../../src/contexts/ThemeContext';
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { api } from '../../src/lib/api';
import type { Game } from '../../src/lib/types';
import { AdminScreen, Badge, FormModal, IconButton, ImageField, Panel, Spinner, useAdminStyles, errorAlert } from '../../src/admin/ui';
import { Field } from '../../src/components/ui';
import { Icon, GAME_ICONS, GAME_COLORS } from '../../src/components/Icon';
import { getGameArtwork } from '../../src/lib/gameArtwork';
import { colors } from '../../src/theme';

type AdminGame = Game & { is_active: boolean };
interface GameStat { game: AdminGame; total_plays: number; avg_score: number }

export default function AdminGames() {
  const { colors } = useTheme();
  const a = useAdminStyles();
  const [games, setGames] = useState<GameStat[] | null>(null);
  const [editing, setEditing] = useState<AdminGame | null>(null);
  const [form, setForm] = useState({ name: '', description: '', cover_image_url: '' });
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setGames(await api.get<GameStat[]>('/admin/stats/by-game')); } catch (e) { errorAlert(e); setGames([]); }
  }, []);
  useEffect(() => { load(); }, [load]);

  function edit(g: AdminGame) {
    setForm({ name: g.name, description: g.description || '', cover_image_url: g.cover_image_url || '' });
    setEditing(g);
  }

  async function save() {
    if (!editing) return;
    if (!form.name.trim()) { errorAlert(new Error('Le nom est obligatoire.')); return; }
    setSaving(true);
    try {
      const updated = await api.put<AdminGame>(`/admin/games/${editing.id}`, { ...form, name: form.name.trim() });
      setGames((l) => l?.map((x) => (x.game.id === updated.id ? { ...x, game: { ...x.game, ...updated, is_active: !!updated.is_active } } : x)) ?? l);
      setEditing(null);
    } catch (e) { errorAlert(e); }
    setSaving(false);
  }

  async function toggle(g: AdminGame) {
    setBusy(g.id);
    try {
      const updated = await api.post<AdminGame>(`/admin/games/${g.id}/toggle`);
      setGames((l) => l?.map((x) => (x.game.id === g.id ? { ...x, game: { ...x.game, is_active: !!updated.is_active } } : x)) ?? l);
    } catch (e) { errorAlert(e); }
    setBusy(null);
  }

  return (
    <AdminScreen title="Jeux" onRefresh={load}>
      <Text style={a.small}>Masque un jeu pour tous les joueurs pendant une mise à jour ou des tests. Les admins le voient toujours.</Text>
      {games === null ? <Spinner /> : games.map(({ game: g, total_plays, avg_score }) => (
        <Panel key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: g.is_active ? 1 : 0.65 }}>
          {getGameArtwork(g) ? (
            <Image source={getGameArtwork(g)} style={{ width: 56, height: 56, borderRadius: 12 }} contentFit="cover" />
          ) : (
            <View style={{ width: 56, height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: GAME_COLORS[g.color ?? ''] ?? colors.lapis }}>
              <Icon name={GAME_ICONS[g.icon ?? ''] ?? 'book'} size={26} color="#fff" />
            </View>
          )}
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={a.bold} numberOfLines={1}>{g.name}</Text>
            <Text style={a.small}>{total_plays} parties · {avg_score}% moyen</Text>
            {!g.is_active && <Badge text="Masqué" color={colors.red} />}
          </View>
          <IconButton icon={g.is_active ? 'eye' : 'eye-off'} color={g.is_active ? colors.green : colors.red} loading={busy === g.id} onPress={() => toggle(g)} label="Visibilité" />
          <IconButton icon="create" onPress={() => edit(g)} label="Modifier" />
        </Panel>
      ))}

      <FormModal visible={!!editing} title="Modifier le jeu" onClose={() => setEditing(null)} onSave={save} saving={saving}>
        <Field label="Nom du jeu" value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} />
        <Field label="Description" value={form.description} onChangeText={(v) => setForm({ ...form, description: v })} multiline />
        <ImageField label="Image de couverture (carrée)" value={form.cover_image_url} onChange={(v) => setForm({ ...form, cover_image_url: v })} maxWidth={900} aspectRatio={1} />
        <Text style={a.small}>Les jeux officiels utilisent leur illustration Jeux Bibliques. Cette image sert de couverture de secours.</Text>
      </FormModal>
    </AdminScreen>
  );
}
