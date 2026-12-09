import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api } from '../../src/lib/api';
import { AdminScreen, Spinner, SwitchRow, useAdminStyles, errorAlert } from '../../src/admin/ui';
import { Button, Field, Notice } from '../../src/components/ui';
import { tap } from '../../src/lib/feedback';

interface Smtp { host: string | null; port: number | null; secure: boolean | number; username: string | null; from_email: string | null; from_name: string | null; is_active: boolean | number; require_email_verification: boolean | number; has_password: boolean }

export default function AdminEmail() {
  const a = useAdminStyles();
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ host: '', port: '587', secure: false, username: '', password: '', from_email: '', from_name: 'Jeux Bibliques', is_active: false, require_email_verification: false });
  const [hasPassword, setHasPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const d = await api.get<Smtp | null>('/admin/smtp-settings');
      if (d) {
        setForm({ host: d.host || '', port: String(d.port || 587), secure: !!d.secure, username: d.username || '', password: '', from_email: d.from_email || '', from_name: d.from_name || 'Jeux Bibliques', is_active: !!d.is_active, require_email_verification: !!d.require_email_verification });
        setHasPassword(!!d.has_password);
      }
    } catch (e) { errorAlert(e); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function save() {
    setSaving(true); setMsg(null);
    try {
      await api.put('/admin/smtp-settings', { ...form, port: parseInt(form.port, 10) || 587 });
      tap('success');
      setMsg({ kind: 'success', text: 'Réglages enregistrés.' });
      await load();
    } catch (e) { setMsg({ kind: 'error', text: (e as Error).message }); }
    setSaving(false);
  }

  async function test() {
    setTesting(true); setMsg(null);
    try {
      const r = await api.post<{ message: string }>('/admin/smtp-settings/test', {});
      setMsg({ kind: 'success', text: r.message });
    } catch (e) { setMsg({ kind: 'error', text: (e as Error).message }); }
    setTesting(false);
  }

  if (loading) return <AdminScreen title="Email (SMTP)"><Spinner /></AdminScreen>;

  return (
    <AdminScreen title="Email (SMTP)" onRefresh={load}>
      <Text style={a.small}>Serveur utilisé pour les emails d'inscription, de vérification et de mot de passe oublié (ex. Infomaniak : mail.infomaniak.com, port 587).</Text>
      <Field label="Serveur SMTP" value={form.host} onChangeText={(v) => setForm({ ...form, host: v })} autoCapitalize="none" placeholder="mail.infomaniak.com" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Field label="Port" value={form.port} onChangeText={(v) => setForm({ ...form, port: v.replace(/\D/g, '') })} keyboardType="number-pad" /></View>
      </View>
      <SwitchRow label="Connexion SSL directe" hint="À activer seulement pour le port 465" value={form.secure} onChange={(v) => setForm({ ...form, secure: v })} />
      <Field label="Identifiant" value={form.username} onChangeText={(v) => setForm({ ...form, username: v })} autoCapitalize="none" keyboardType="email-address" />
      <Field label={hasPassword ? 'Mot de passe (laisser vide pour garder l\'actuel)' : 'Mot de passe'} value={form.password} onChangeText={(v) => setForm({ ...form, password: v })} secureTextEntry autoCapitalize="none" />
      <Field label="Email d'expédition" value={form.from_email} onChangeText={(v) => setForm({ ...form, from_email: v })} autoCapitalize="none" keyboardType="email-address" />
      <Field label="Nom d'expéditeur" value={form.from_name} onChangeText={(v) => setForm({ ...form, from_name: v })} />
      <SwitchRow label="Envoi d'emails activé" value={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} />
      <SwitchRow label="Vérification d'email obligatoire" hint="Les nouveaux inscrits doivent confirmer leur email" value={form.require_email_verification} onChange={(v) => setForm({ ...form, require_email_verification: v })} />
      {msg && <Notice kind={msg.kind} text={msg.text} />}
      <Button title="Enregistrer" onPress={save} loading={saving} />
      <Button title="Envoyer un email de test" variant="ghost" onPress={test} loading={testing} />
    </AdminScreen>
  );
}
