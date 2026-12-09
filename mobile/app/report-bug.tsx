import { useTheme } from '../src/contexts/ThemeContext';
import type { Palette } from '../src/theme';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { api } from '../src/lib/api';
import { Button, Field, Notice, ScreenHeader } from '../src/components/ui';
import { PressableScale } from '../src/components/PressableScale';
import { Icon } from '../src/components/Icon';
import { tap } from '../src/lib/feedback';
import { colors, fonts } from '../src/theme';

export default function ReportBugScreen() {
  const { colors } = useTheme();
  const s = make_s(colors);
  const router = useRouter();
  const [description, setDescription] = useState('');
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState<{ text: string; kind: 'success' | 'error' } | null>(null);

  async function pickImage() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { setMsg({ text: "Autorise l'accès à tes photos pour joindre une capture.", kind: 'error' }); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5, base64: true });
    if (!res.canceled && res.assets[0]?.base64) {
      const a = res.assets[0];
      const mime = a.mimeType && /png|jpe?g|webp|gif/.test(a.mimeType) ? a.mimeType : 'image/jpeg';
      setScreenshot(`data:${mime};base64,${a.base64}`);
    }
  }

  async function send() {
    setMsg(null);
    if (!description.trim()) { setMsg({ text: 'Merci de décrire le problème rencontré.', kind: 'error' }); return; }
    if (!screenshot) { setMsg({ text: "Merci de joindre une capture d'écran.", kind: 'error' }); return; }
    setSending(true);
    try {
      await api.post('/bug-reports', { description: description.trim(), screenshot_url: screenshot, page_url: `app-mobile (${Platform.OS})` });
      tap('success');
      setMsg({ text: 'Merci ! Ton signalement a bien été envoyé.', kind: 'success' });
      setTimeout(() => router.back(), 1600);
    } catch (e) {
      setMsg({ text: (e as Error).message, kind: 'error' });
    }
    setSending(false);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Signaler un bug" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Field label="Explique le problème *" value={description} onChangeText={setDescription} multiline maxLength={3000} placeholder="Ce que tu faisais, ce qui s'est passé…" />
        <View style={{ gap: 6 }}>
          <Text style={s.label}>Capture d'écran *</Text>
          <PressableScale onPress={pickImage} style={s.pick} scaleTo={0.98}>
            {screenshot ? (
              <Image source={{ uri: screenshot }} style={{ width: '100%', height: 220, borderRadius: 12 }} contentFit="contain" />
            ) : (
              <>
                <Icon name="image-outline" size={32} color={colors.goldDim} />
                <Text style={s.pickText}>Choisir une capture dans mes photos</Text>
              </>
            )}
          </PressableScale>
          {screenshot && <Text style={s.change}>Touche l'image pour la changer</Text>}
        </View>
        {msg && <Notice kind={msg.kind} text={msg.text} />}
        <Button title="Envoyer le signalement" onPress={send} loading={sending} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  label: { fontFamily: fonts.bodyBold, fontSize: 14, color: (colors.ink + 'cc') },
  pick: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.gold, borderRadius: 14, padding: 18, alignItems: 'center', gap: 8, backgroundColor: colors.surface },
  pickText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.goldDim },
  change: { fontFamily: fonts.body, fontSize: 12, color: (colors.ink + '80'), textAlign: 'center' },
});
