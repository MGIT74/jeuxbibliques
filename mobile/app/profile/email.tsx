import { useTheme } from '../../src/contexts/ThemeContext';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { api } from '../../src/lib/api';
import type { Profile } from '../../src/lib/types';
import { useAuth } from '../../src/contexts/AuthContext';
import { Button, Field, Notice, ScreenHeader } from '../../src/components/ui';
import { tap } from '../../src/lib/feedback';
import { colors, fonts } from '../../src/theme';

export default function ChangeEmailScreen() {
  const { colors } = useTheme();
  const { user, setUser } = useAuth();
  const [newEmail, setNewEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; kind: 'success' | 'error' } | null>(null);

  async function save() {
    setMsg(null);
    if (!/^\S+@\S+\.\S+$/.test(newEmail.trim())) { setMsg({ text: 'Adresse email invalide.', kind: 'error' }); return; }
    if (!password) { setMsg({ text: 'Entre ton mot de passe actuel pour confirmer.', kind: 'error' }); return; }
    setSaving(true);
    try {
      const updated = await api.post<Profile>('/change-email', { new_email: newEmail.trim(), current_password: password });
      setUser(updated);
      tap('success');
      setMsg({ text: `C'est fait ! Un email de vérification a été envoyé à ${updated.email}.`, kind: 'success' });
      setNewEmail(''); setPassword('');
    } catch (e) {
      setMsg({ text: (e as Error).message, kind: 'error' });
    }
    setSaving(false);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Adresse email" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontFamily: fonts.body, fontSize: 15, color: (colors.ink + 'b3') }}>
          Adresse actuelle : <Text style={{ fontFamily: fonts.bodyBold, color: colors.ink }}>{user?.email}</Text>
        </Text>
        <Field label="Nouvelle adresse email" value={newEmail} onChangeText={setNewEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Field label="Mot de passe actuel" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
        {msg && <Notice kind={msg.kind} text={msg.text} />}
        <Button title="Changer mon email" onPress={save} loading={saving} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
