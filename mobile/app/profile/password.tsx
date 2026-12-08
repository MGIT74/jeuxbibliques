import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { api } from '../../src/lib/api';
import { Button, Field, Notice, ScreenHeader } from '../../src/components/ui';
import { tap } from '../../src/lib/feedback';

export default function ChangePasswordScreen() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; kind: 'success' | 'error' } | null>(null);

  async function save() {
    setMsg(null);
    if (!current || !next) { setMsg({ text: 'Merci de remplir tous les champs.', kind: 'error' }); return; }
    if (next.length < 8) { setMsg({ text: 'Le nouveau mot de passe doit contenir au moins 8 caractères.', kind: 'error' }); return; }
    if (next !== confirm) { setMsg({ text: 'Les deux mots de passe ne correspondent pas.', kind: 'error' }); return; }
    setSaving(true);
    try {
      await api.post('/change-password', { current_password: current, new_password: next });
      tap('success');
      setMsg({ text: 'Mot de passe modifié avec succès.', kind: 'success' });
      setCurrent(''); setNext(''); setConfirm('');
    } catch (e) {
      setMsg({ text: (e as Error).message, kind: 'error' });
    }
    setSaving(false);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Mot de passe" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Field label="Mot de passe actuel" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" />
        <Field label="Nouveau mot de passe (8 caractères min.)" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" />
        <Field label="Confirme le nouveau mot de passe" value={confirm} onChangeText={setConfirm} secureTextEntry autoCapitalize="none" />
        {msg && <Notice kind={msg.kind} text={msg.text} />}
        <Button title="Changer mon mot de passe" onPress={save} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
