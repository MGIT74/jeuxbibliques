import { useTheme } from '../../src/contexts/ThemeContext';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { api } from '../../src/lib/api';
import { AdminScreen, Empty, Panel, StatCard, StatGrid, SwitchRow, useAdminStyles, errorAlert } from '../../src/admin/ui';
import { Button, Field, Notice } from '../../src/components/ui';
import { PressableScale } from '../../src/components/PressableScale';
import { Icon, IconName } from '../../src/components/Icon';
import { tap } from '../../src/lib/feedback';
import { colors, fonts } from '../../src/theme';

type Audience = 'me' | 'members' | 'all';
interface PushStats { total: number; ios: number; android: number; members: number; mine: number }
interface Campaign { id: string; title: string; body: string; audience: Audience; device_count: number; sent_count: number; created_at: string }
const AUD_LABEL: Record<Audience, string> = { me: 'Moi seulement (test)', members: 'Membres connectés', all: 'Tout le monde' };

export default function AdminPush() {
  const { colors } = useTheme();
  const a = useAdminStyles();
  const [stats, setStats] = useState<PushStats | null>(null);
  const [history, setHistory] = useState<Campaign[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<Audience>('me');
  const [alsoBell, setAlsoBell] = useState(true);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [s, h] = await Promise.all([api.get<PushStats>('/admin/push/stats'), api.get<Campaign[]>('/admin/push/history')]);
      setStats(s); setHistory(h);
    } catch (e) { errorAlert(e); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const count = !stats ? 0 : audience === 'me' ? stats.mine : audience === 'members' ? stats.members : stats.total;

  async function doSend() {
    setSending(true);
    try {
      const res = await api.post<Campaign>('/admin/push/send', { title: title.trim(), body: body.trim(), audience, also_notification: alsoBell });
      tap('success');
      setResult({ kind: 'success', text: `Envoyée à ${res.sent_count} téléphone(s) sur ${res.device_count}.` });
      if (audience !== 'me') { setTitle(''); setBody(''); }
      load();
    } catch (e) {
      setResult({ kind: 'error', text: (e as Error).message });
    }
    setSending(false);
  }

  function send() {
    setResult(null);
    if (!title.trim() || !body.trim()) { setResult({ kind: 'error', text: 'Le titre et le message sont obligatoires.' }); return; }
    if (count === 0) {
      setResult({ kind: 'error', text: audience === 'me' ? "Aucun téléphone relié à ton compte : accepte les notifications dans l'app (version installée, pas Expo Go)." : "Aucun téléphone ne peut recevoir ce message pour l'instant." });
      return;
    }
    if (audience === 'me') { doSend(); return; }
    Alert.alert('Envoyer la notification ?', `Elle sera envoyée à ${count} téléphone(s) et ne pourra pas être annulée.`, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Envoyer', onPress: doSend },
    ]);
  }

  const options: { id: Audience; title: string; desc: string; n: number; icon: IconName }[] = [
    { id: 'me', title: 'Moi seulement', desc: 'Pour tester avant d\'envoyer à tous', n: stats?.mine ?? 0, icon: 'person' },
    { id: 'members', title: 'Membres connectés', desc: 'Téléphones avec un compte connecté', n: stats?.members ?? 0, icon: 'people' },
    { id: 'all', title: 'Tout le monde', desc: 'Tous les téléphones, même sans compte', n: stats?.total ?? 0, icon: 'megaphone' },
  ];

  return (
    <AdminScreen title="Notifications push" onRefresh={load}>
      <StatGrid>
        <StatCard label="Téléphones" value={stats?.total ?? '—'} icon="phone-portrait" color={colors.lapis} />
        <StatCard label="iPhone" value={stats?.ios ?? '—'} icon="logo-apple" color={colors.ink} />
        <StatCard label="Android" value={stats?.android ?? '—'} icon="logo-android" color="#10b981" />
      </StatGrid>

      <Field label={`Titre (${title.length}/65)`} value={title} onChangeText={(v) => setTitle(v.slice(0, 65))} placeholder="Ex : Nouveau jeu disponible 🎉" />
      <Field label={`Message (${body.length}/240)`} value={body} onChangeText={(v) => setBody(v.slice(0, 240))} multiline placeholder="Ex : Découvre « Le Pectoral du Grand Prêtre » !" />

      <Text style={a.label}>Aperçu</Text>
      <View style={{ backgroundColor: colors.lapis, borderRadius: 22, padding: 12 }}>
        <View style={{ backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 16, padding: 10, flexDirection: 'row', gap: 10 }}>
          <Image source={require('../../assets/icon.png')} style={{ width: 36, height: 36, borderRadius: 8 }} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: (colors.ink + '80') }}>JEUX BIBLIQUES</Text>
              <Text style={{ fontFamily: fonts.body, fontSize: 11, color: (colors.ink + '80') }}>maintenant</Text>
            </View>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink }} numberOfLines={1}>{title || 'Titre de la notification'}</Text>
            <Text style={{ fontFamily: fonts.body, fontSize: 14, color: (colors.ink + 'cc') }} numberOfLines={3}>{body || 'Ton message apparaîtra ici.'}</Text>
          </View>
        </View>
      </View>

      <Text style={a.label}>Destinataires</Text>
      {options.map((o) => (
        <PressableScale key={o.id} onPress={() => setAudience(o.id)} scaleTo={0.98}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: 2, borderColor: audience === o.id ? colors.gold : colors.border, backgroundColor: audience === o.id ? colors.border : '#fff' }}>
          <Icon name={o.icon} size={20} color={audience === o.id ? colors.goldDim : (colors.ink + '73')} />
          <View style={{ flex: 1 }}>
            <Text style={a.bold}>{o.title}</Text>
            <Text style={a.small}>{o.desc}</Text>
          </View>
          <Text style={a.bold}>{o.n} 📱</Text>
        </PressableScale>
      ))}
      {audience !== 'me' && <SwitchRow label="Ajouter aussi dans la cloche" hint="Pour ceux qui ont raté la notification" value={alsoBell} onChange={setAlsoBell} />}

      {result && <Notice kind={result.kind} text={result.text} />}
      <Button title={audience === 'me' ? 'Envoyer un test sur mon téléphone' : `Envoyer à ${count} téléphone(s)`} onPress={send} loading={sending} />

      <Text style={[a.h2, { marginTop: 8 }]}>Historique</Text>
      {history.length === 0 ? <Empty text="Aucun envoi pour le moment." /> : history.map((h) => (
        <Panel key={h.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[a.bold, { flex: 1 }]}>{h.title}</Text>
            <Text style={a.bold}>{h.sent_count}/{h.device_count}</Text>
          </View>
          <Text style={a.text} numberOfLines={2}>{h.body}</Text>
          <Text style={a.small}>{AUD_LABEL[h.audience] ?? h.audience} · {new Date(h.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</Text>
        </Panel>
      ))}
    </AdminScreen>
  );
}
