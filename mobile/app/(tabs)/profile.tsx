import { useEffect } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/contexts/AuthContext';
import { Button, Card } from '../../src/components/ui';
import { Icon } from '../../src/components/Icon';
import { colors, fonts } from '../../src/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, signOut, refreshProfile } = useAuth();

  useEffect(() => { if (user) refreshProfile(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 32, gap: 16 }}>
      <Text style={s.title}>Profil</Text>
      {user ? (
        <>
          <Card>
            <Text style={s.name}>{user.username}</Text>
            <Text style={s.email}>{user.email}</Text>
            <View style={s.row}>
              <View style={s.stat}><Icon name="trophy" size={22} color={colors.goldDim} /><Text style={s.statValue}>{user.total_points}</Text><Text style={s.statLabel}>Points</Text></View>
              <View style={s.stat}><Icon name="heart" size={22} color={colors.coral} /><Text style={s.statValue}>{user.hearts}</Text><Text style={s.statLabel}>Cœurs</Text></View>
            </View>
          </Card>
          <Button
            title="Se déconnecter"
            variant="ghost"
            onPress={() => Alert.alert('Déconnexion', 'Veux-tu vraiment te déconnecter ?', [
              { text: 'Annuler', style: 'cancel' },
              { text: 'Se déconnecter', style: 'destructive', onPress: () => signOut() },
            ])}
          />
        </>
      ) : (
        <Card>
          <Text style={s.name}>Bienvenue</Text>
          <Text style={s.email}>Crée ton compte pour jouer gratuitement à vie, sauvegarder ta progression et débloquer des cartes.</Text>
          <Button title="Se connecter / S'inscrire" onPress={() => router.push('/auth')} style={{ marginTop: 16 }} />
        </Card>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  title: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink },
  name: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink },
  email: { fontFamily: fonts.body, fontSize: 14, color: 'rgba(26,35,51,0.65)', marginTop: 4, lineHeight: 20 },
  row: { flexDirection: 'row', gap: 12, marginTop: 16 },
  stat: { flex: 1, backgroundColor: colors.parchmentDim, borderRadius: 14, padding: 12, alignItems: 'center' },
  statValue: { fontFamily: fonts.bodyBold, fontSize: 18, color: colors.ink },
  statLabel: { fontFamily: fonts.body, fontSize: 12, color: 'rgba(26,35,51,0.6)', marginTop: 2 },
});
