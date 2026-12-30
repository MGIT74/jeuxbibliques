import { trUI, useLocale } from '../src/lib/i18n';
import { LanguagePicker } from '../src/components/LanguagePicker';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useAuth } from '../src/contexts/AuthContext';
import { useTheme } from '../src/contexts/ThemeContext';
import { api } from '../src/lib/api';
import { Button, Notice } from '../src/components/ui';
import { PressableScale } from '../src/components/PressableScale';
import { ThemeToggle } from '../src/components/ThemeToggle';
import { BannerSlider } from '../src/components/BannerSlider';
import { Icon } from '../src/components/Icon';
import { fonts, type Palette } from '../src/theme';

export default function AuthScreen() {
  useLocale();
  const { signIn, signUp } = useAuth();
  const { colors } = useTheme();
  const s = styles(colors);
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [info, setInfo] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const changeMode = (next: typeof mode) => { setMode(next); setError(null); setInfo(null); setPassword(''); setShowPassword(false); };
  async function submit() {
    setError(null); setInfo(null);
    if (!email.trim() || (mode !== 'forgot' && !password) || (mode === 'register' && !username.trim())) {
      setError('Merci de remplir tous les champs.'); return;
    }
    setLoading(true);
    try {
      if (mode === 'forgot') {
        const res = await api.post<{ message: string }>('/forgot-password', { email: email.trim() });
        setInfo(res.message);
      } else {
        const err = mode === 'login' ? await signIn(email.trim(), password) : await signUp(email.trim(), password, username.trim());
        if (err) setError(err);
        // Stack.Protected opens the authenticated catalogue automatically.
      }
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        <View style={s.header}>
          <Image source={require('../assets/icon.png')} style={{ width: 40, height: 40, borderRadius: 10 }} />
          <Text style={s.brand}>jeuxbibliques.</Text><ThemeToggle />
        </View>
        <LanguagePicker />
        <BannerSlider />
        <View style={s.content}>
          <View style={s.panel}>
            <View style={s.badge}><Icon name={mode === 'forgot' ? 'lock-closed-outline' : 'person-outline'} size={25} color={colors.ink} /></View>
            <Text style={s.title}>{mode === 'login' ? trUI("Connexion") : mode === 'register' ? trUI("Crée ton compte") : trUI("Mot de passe oublié")}</Text>
            <Text style={s.sub}>{mode === 'login' ? trUI("Retrouve tes jeux, tes points et ta progression.") : mode === 'register' ? trUI("Prêt pour une nouvelle aventure biblique ?") : trUI("Entre ton email pour recevoir un lien de réinitialisation.")}</Text>
            {mode === 'register' && <><Text style={s.label}>{trUI("Nom d'utilisateur")}</Text><TextInput accessibilityLabel={trUI("Nom d'utilisateur")} style={s.input} placeholder={trUI("Ton pseudo")} placeholderTextColor={colors.muted} value={username} onChangeText={setUsername} autoCapitalize="none" /></>}
            <Text style={s.label}>{trUI("Email")}</Text>
            <TextInput accessibilityLabel={trUI("Email")} style={s.input} placeholder="ton@email.com" placeholderTextColor={colors.muted} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
            {mode !== 'forgot' && <>
              <Text style={s.label}>{trUI("Mot de passe")}</Text>
              <View style={s.password}>
                <TextInput accessibilityLabel={trUI("Mot de passe")} style={[s.input, { flex: 1, borderWidth: 0, backgroundColor: 'transparent' }]} placeholder="••••••••" placeholderTextColor={colors.muted} value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoCapitalize="none" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
                <PressableScale accessibilityRole="button" accessibilityLabel={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onPress={() => setShowPassword(!showPassword)} style={{ padding: 13 }}><Icon name={showPassword ? 'eye-off-outline' : 'eye-outline'} color={colors.muted} size={22} /></PressableScale>
              </View>
            </>}
            {mode === 'login' && <PressableScale disabled={loading} onPress={() => changeMode('forgot')} style={{ alignSelf: 'flex-end' }}><Text style={s.link}>{trUI("Mot de passe oublié ?")}</Text></PressableScale>}
            {mode === 'register' && <Text style={s.legal}>En créant un compte, tu acceptes notre <Text style={s.link} onPress={() => Linking.openURL('https://app.jeuxbibliques.org/confidentialite')}>politique de confidentialité</Text>.</Text>}
            {error && <Notice kind="error" text={error} />}
            {info && <Notice kind="success" text={info} />}
            <Button title={mode === 'login' ? trUI("Se connecter") : mode === 'register' ? trUI("S'inscrire") : trUI("Envoyer le lien")} onPress={submit} loading={loading} style={{ marginTop: 6 }} />
            <PressableScale disabled={loading} onPress={() => changeMode(mode === 'login' ? 'register' : 'login')} style={{ paddingVertical: 8 }}><Text style={s.switch}>{mode === 'login' ? trUI("Pas encore de compte ? S'inscrire") : mode === 'register' ? trUI("Déjà un compte ? Se connecter") : trUI("Retour à la connexion")}</Text></PressableScale>
          </View>
          <Text style={[s.legal,{textAlign:'center',marginTop:16}]} onPress={() => Linking.openURL('https://app.jeuxbibliques.org/confidentialite')}>{trUI("Politique de confidentialité")}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
const styles = (c: Palette) => StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 18, gap: 10 },
  brand: { flex: 1, color: c.ink, fontFamily: fonts.displayBold, fontSize: 20, letterSpacing: -1 },
  content: { flex: 1, justifyContent: 'center', paddingHorizontal: 20, width: '100%', maxWidth: 500, alignSelf: 'center' },
  panel: { padding: 22, gap: 10, borderRadius: 26, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface },
  badge: { width: 52, height: 52, alignSelf: 'center', borderRadius: 26, backgroundColor: c.parchmentDim, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.displayBold, fontSize: 30, color: c.ink, textAlign: 'center', letterSpacing: -1.3 },
  sub: { fontFamily: fonts.body, fontSize: 14, color: c.muted, textAlign: 'center', marginBottom: 12 },
  label: { fontFamily: fonts.bodyBold, color: c.ink, fontSize: 13 },
  input: { minHeight: 50, color: c.ink, backgroundColor: c.parchmentDim, borderColor: c.border, borderWidth: 1, borderRadius: 24, paddingHorizontal: 16, fontFamily: fonts.body, fontSize: 15 },
  password: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.parchmentDim, borderColor: c.border, borderWidth: 1, borderRadius: 24 },
  link: { fontFamily: fonts.bodyBold, fontSize: 13, color: c.lapis },
  legal: { fontFamily: fonts.body, fontSize: 12, color: c.muted, lineHeight: 19 },
  switch: { textAlign: 'center', color: c.lapis, fontFamily: fonts.bodyBold, fontSize: 13 },
});
