import { useCallback, useEffect, useState } from 'react';
import { Text } from 'react-native';
import { api } from '../../src/lib/api';
import { AdminScreen, Spinner, SwitchRow, useAdminStyles, errorAlert } from '../../src/admin/ui';
import { Button, Field, Notice } from '../../src/components/ui';
import { tap } from '../../src/lib/feedback';

export default function AdminIntegration() {
  const a = useAdminStyles();
  const [loading, setLoading] = useState(true);
  const [iframe, setIframe] = useState('');
  const [active, setActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const d = await api.get<{ iframe_code: string | null; is_active: boolean | number } | null>('/admin/donation-settings');
      if (d) { setIframe(d.iframe_code || ''); setActive(!!d.is_active); }
    } catch (e) { errorAlert(e); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function save() {
    setSaving(true); setMsg(null);
    try {
      await api.put('/admin/donation-settings', { iframe_code: iframe, is_active: active });
      tap('success');
      setMsg({ kind: 'success', text: 'Paramètres sauvegardés.' });
    } catch (e) { setMsg({ kind: 'error', text: (e as Error).message }); }
    setSaving(false);
  }

  if (loading) return <AdminScreen title="Intégration"><Spinner /></AdminScreen>;
  return (
    <AdminScreen title="Intégration (dons)" onRefresh={load}>
      <Text style={a.small}>Code d'intégration (iframe) du formulaire de don affiché sur la page « Faire un don » du site (HelloAsso, etc.).</Text>
      <Field label="Code iframe" value={iframe} onChangeText={setIframe} multiline autoCapitalize="none" autoCorrect={false} placeholder='<iframe src="https://…"></iframe>' style={{ fontSize: 13, minHeight: 160 }} />
      <SwitchRow label="Page de don active" value={active} onChange={setActive} />
      {msg && <Notice kind={msg.kind} text={msg.text} />}
      <Button title="Enregistrer" onPress={save} loading={saving} />
    </AdminScreen>
  );
}
