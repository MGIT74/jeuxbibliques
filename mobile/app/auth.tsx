import { useState } from 'react';
import { PressableScale } from '../src/components/PressableScale';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Linking } from 'react-native';
import { useAuth } from '../src/contexts/AuthContext';
import { api } from '../src/lib/api';
import { Button } from '../src/components/ui';
import { colors, fonts } from '../src/theme';

export default function AuthScreen() {
  const router = useRouter();
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [info, setInfo] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError(null);
    setInfo(null);
    if (mode === 'forgot') {
      if (!email.trim()) { setError('Entre ton adresse email.'); return; }
      setLoading(true);
      try {
        const res = await api.post<{ message: string }>('/forgot-password', { email: email.trim() });
        setInfo(res.message);
      } catch (e) {
        setError((e as Error).message);
      }
      setLoading(false);
      return;
    }
    if (!email.trim() || !password || (mode === 'register' && !username.trim())) {
      setError('Merci de remplir tous les champs.');
      return;
    }
    setLoading(true);
    const err = mode === 'login'
      ? await signIn(email.trim(), password)
      : await signUp(email.trim(), password, username.trim());
    setLoading(false);
    if (err) setError(err);
    else router.back();
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
        <Text style={s.title}>{mode === 'login' ? 'Content de te revoir' : mode === 'register' ? 'Crée ton compte' : 'Mot de passe oublié'}</Text>
        <Text style={s.sub}>
          {mode === 'login' ? 'Connecte-toi pour retrouver ta progression.' : mode === 'register' ? 'Gratuit à vie, accès aux 10 jeux.' : 'Entre ton email : tu recevras un lien pour choisir un nouveau mot de passe.'}
        </Text>

        {mode === 'register' && (
          <TextInput style={s.input} placeholder="Nom d'utilisateur" placeholderTextColor="#8a8f9a"
            value={username} onChangeText={setUsername} autoCapitalize="none" />
        )}
        <TextInput style={s.input} placeholder="Email" placeholderTextColor="#8a8f9a"
          value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        {mode !== 'forgot' && (
          <TextInput style={s.input} placeholder="Mot de passe" placeholderTextColor="#8a8f9a"
            value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
        )}
        {mode === 'login' && (
          <PressableScale onPress={() => { setMode('forgot'); setError(null); setInfo(null); }} style={{ alignSelf: 'flex-end' }} scaleTo={0.97}>
            <Text style={s.forgot}>Mot de passe oublié ?</Text>
          </PressableScale>
        )}

        {mode === 'register' && (
          <Text style={s.legal}>
            En créant un compte, tu acceptes notre{' '}
            <Text style={s.legalLink} onPress={() => Linking.openURL('https://app.jeuxbibliques.org/confidentialite')}>politique de confidentialité</Text>.
          </Text>
        )}
        {error && <Text style={s.error}>{error}</Text>}
        {info && <Text style={s.info}>{info}</Text>}

        <Button title={mode === 'login' ? 'Se connecter' : mode === 'register' ? "S'inscrire" : 'Envoyer le lien'} onPress={submit} loading={loading} style={{ marginTop: 8 }} />

        <PressableScale onPress={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(null); setInfo(null); }} style={{ marginTop: 20 }}>
          <Text style={s.switch}>
            {mode === 'login' ? "Pas encore de compte ? S'inscrire" : mode === 'register' ? 'Déjà un compte ? Se connecter' : 'Retour à la connexion'}
          </Text>
        </PressableScale>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { padding: 24, gap: 12, flexGrow: 1, justifyContent: 'center' },
  title: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink },
  sub: { fontFamily: fonts.body, fontSize: 15, color: 'rgba(26,35,51,0.65)', marginBottom: 8 },
  input: {
    backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(212,165,55,0.4)',
    paddingHorizontal: 16, paddingVertical: 14, fontFamily: fonts.body, fontSize: 16, color: colors.ink,
  },
  error: { color: colors.red, fontFamily: fonts.bodyBold, fontSize: 14 },
  info: { color: colors.green, fontFamily: fonts.bodyBold, fontSize: 14 },
  legal: { fontFamily: fonts.body, fontSize: 13, color: 'rgba(26,35,51,0.6)', lineHeight: 19 },
  legalLink: { fontFamily: fonts.bodyBold, color: colors.lapis, textDecorationLine: 'underline' },
  forgot: { color: colors.goldDim, fontFamily: fonts.bodyBold, fontSize: 14 },
  switch: { textAlign: 'center', color: colors.goldDim, fontFamily: fonts.bodyBold, fontSize: 15 },
});
