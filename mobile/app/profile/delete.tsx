import { useTheme } from '../../src/contexts/ThemeContext';
import type { Palette } from '../../src/theme';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from '../../src/lib/api';
import { useAuth } from '../../src/contexts/AuthContext';
import { Button, Field, Notice, ScreenHeader } from '../../src/components/ui';
import { Icon } from '../../src/components/Icon';
import { tap } from '../../src/lib/feedback';
import { colors, fonts } from '../../src/theme';

const CONFIRM_WORD = 'SUPPRIMER';

export default function DeleteAccountScreen() {
  const { colors } = useTheme();
  const s = make_s(colors);
  const router = useRouter();
  const { user, clearSession } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function ask() {
    setError(null);
    if (!password) { setError('Entre ton mot de passe pour confirmer.'); return; }
    if (confirm.trim().toUpperCase() !== CONFIRM_WORD) { setError(`Tape ${CONFIRM_WORD} pour confirmer.`); return; }
    tap('medium');
    Alert.alert(
      'Supprimer définitivement ?',
      'Ton compte et toutes tes données seront effacés. Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: remove },
      ],
    );
  }

  async function remove() {
    setDeleting(true);
    try {
      await api.delete('/me', { current_password: password });
      await clearSession();
      Alert.alert('Compte supprimé', 'Ton compte et toutes tes données ont été supprimés. Merci d\'avoir joué avec nous.');
      router.replace('/');
    } catch (e) {
      tap('error');
      setError((e as Error).message);
    }
    setDeleting(false);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Supprimer mon compte" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <View style={s.warn}>
          <Icon name="warning" size={26} color={colors.red} />
          <Text style={s.warnTitle}>Cette action est définitive</Text>
        </View>
        <Text style={s.body}>
          La suppression efface immédiatement ton compte <Text style={s.bold}>{user?.email}</Text> sur l'application et le site, ainsi que :
        </Text>
        <View style={{ gap: 6 }}>
          {['Ton profil (pseudo, email, nom, église, pays, âge, préférences)', 'Tes scores, ta progression, tes points, tes cœurs et tes cartes', 'Les signalements de bug que tu as envoyés'].map((t) => (
            <View key={t} style={s.li}><Icon name="close-circle" size={16} color={colors.red} /><Text style={s.liText}>{t}</Text></View>
          ))}
        </View>
        <Field label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
        <Field label={`Tape ${CONFIRM_WORD} pour confirmer`} value={confirm} onChangeText={setConfirm} autoCapitalize="characters" autoCorrect={false} />
        {error && <Notice kind="error" text={error} />}
        <Button title="Supprimer définitivement mon compte" onPress={ask} loading={deleting} variant="danger" />
        <Button title="Annuler" variant="ghost" onPress={() => router.back()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  warn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(200,80,61,0.1)', borderRadius: 14, padding: 14 },
  warnTitle: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.red },
  body: { fontFamily: fonts.body, fontSize: 15, color: (colors.ink + 'cc'), lineHeight: 22 },
  bold: { fontFamily: fonts.bodyBold, color: colors.ink },
  li: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  liText: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: (colors.ink + 'cc'), lineHeight: 20 },
});
