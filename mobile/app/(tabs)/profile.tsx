import { ThemeToggle } from '../../src/components/ThemeToggle';
import { useTheme } from '../../src/contexts/ThemeContext';
import type { Palette } from '../../src/theme';
import { useCallback, useState } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter, Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/contexts/AuthContext';
import { api } from '../../src/lib/api';
import { useUnreadNotifications } from '../../src/lib/notifications';
import { Button, Card, Notice } from '../../src/components/ui';
import { Icon, IconName } from '../../src/components/Icon';
import { PressableScale } from '../../src/components/PressableScale';
import { colors, fonts } from '../../src/theme';

const WEB_URL = 'https://app.jeuxbibliques.org';
// Apple refuse les dons via l'app pour une organisation non agréée : on masque ce lien sur iPhone
const SHOW_DONATION = Platform.OS !== 'ios';

function Row({ icon, label, detail, onPress, badge, danger }: { icon: IconName; label: string; detail?: string; onPress: () => void; badge?: number; danger?: boolean }) {
  const { colors } = useTheme();
  const s = make_s(colors);
  return (
    <PressableScale onPress={onPress} style={s.row} scaleTo={0.97}>
      <View style={[s.rowIcon, danger && { backgroundColor: 'rgba(200,80,61,0.12)' }]}>
        <Icon name={icon} size={20} color={danger ? colors.red : colors.goldDim} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.rowLabel, danger && { color: colors.red }]}>{label}</Text>
        {detail ? <Text style={s.rowDetail} numberOfLines={1}>{detail}</Text> : null}
      </View>
      {badge ? <View style={s.badge}><Text style={s.badgeText}>{badge > 9 ? '9+' : badge}</Text></View> : null}
      {!danger && <Icon name="chevron-forward" size={18} color={colors.ink + '59'} />}
    </PressableScale>
  );
}

export default function ProfileScreen() {
  const { colors } = useTheme();
  const s = make_s(colors);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, signOut, refreshProfile } = useAuth();
  const unread = useUnreadNotifications(!!user);
  const [verifyMsg, setVerifyMsg] = useState<{ text: string; kind: 'success' | 'error' } | null>(null);
  const [sending, setSending] = useState(false);

  useFocusEffect(useCallback(() => { if (user) refreshProfile(); }, [])); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (href: Href) => router.push(href);

  async function resendVerification() {
    setSending(true);
    try {
      const res = await api.post<{ message?: string }>('/resend-verification');
      setVerifyMsg({ text: res?.message ?? 'Email de vérification envoyé.', kind: 'success' });
    } catch (e) {
      setVerifyMsg({ text: (e as Error).message, kind: 'error' });
    }
    setSending(false);
  }

  if (!user) {
    return (
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 32, gap: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><Text style={s.title}>Profil</Text><ThemeToggle /></View>
        <Card>
          <Text style={s.name}>Bienvenue</Text>
          <Text style={s.email}>Crée ton compte pour jouer gratuitement à vie, sauvegarder ta progression et débloquer des cartes.</Text>
          <Button title="Se connecter / S'inscrire" onPress={() => go('/auth')} style={{ marginTop: 16 }} />
        </Card>
        <View style={s.group}>
          {SHOW_DONATION && <Row icon="heart-outline" label="Faire un don" onPress={() => Linking.openURL(`${WEB_URL}/don`)} />}
          <Row icon="document-text-outline" label="Politique de confidentialité" onPress={() => Linking.openURL(`${WEB_URL}/confidentialite`)} />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 40, gap: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><Text style={s.title}>Profil</Text><ThemeToggle /></View>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={s.avatar}><Text style={s.avatarText}>{(user.username ?? '?').slice(0, 1).toUpperCase()}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{user.username}</Text>
            <Text style={s.email}>{user.email}</Text>
          </View>
        </View>
        <View style={s.stats}>
          <View style={s.stat}><Icon name="trophy" size={22} color={colors.goldDim} /><Text style={s.statValue}>{user.total_points}</Text><Text style={s.statLabel}>Points</Text></View>
          <View style={s.stat}><Icon name="heart" size={22} color={colors.coral} /><Text style={s.statValue}>{user.hearts}</Text><Text style={s.statLabel}>Cœurs</Text></View>
        </View>
      </Card>

      {!user.email_verified && (
        <View style={{ gap: 8 }}>
          <Notice kind="info" text="Ton adresse email n'est pas encore vérifiée." />
          <Button title="Renvoyer l'email de vérification" variant="ghost" onPress={resendVerification} loading={sending} />
          {verifyMsg && <Notice kind={verifyMsg.kind} text={verifyMsg.text} />}
        </View>
      )}

      <Text style={s.section}>Mon compte</Text>
      <View style={s.group}>
        <Row icon="person-outline" label="Modifier mon profil" detail="Nom, tranche d'âge, pays, préférences" onPress={() => go('/profile/edit')} />
        <Row icon="mail-outline" label="Adresse email" detail={user.email ?? ''} onPress={() => go('/profile/email')} />
        <Row icon="lock-closed-outline" label="Mot de passe" detail="Changer mon mot de passe" onPress={() => go('/profile/password')} />
      </View>

      <Text style={s.section}>Application</Text>
      <View style={s.group}>
        <Row icon="notifications-outline" label="Notifications" onPress={() => go('/notifications')} badge={unread} />
        <Row icon="albums-outline" label="Ma collection" onPress={() => go('/cards')} />
        <Row icon="bug-outline" label="Signaler un bug" onPress={() => go('/report-bug')} />
        {SHOW_DONATION && <Row icon="heart-outline" label="Faire un don" onPress={() => Linking.openURL(`${WEB_URL}/don`)} />}
        <Row icon="document-text-outline" label="Politique de confidentialité" onPress={() => Linking.openURL(`${WEB_URL}/confidentialite`)} />
        {!!user.is_admin && <Row icon="shield-checkmark-outline" label="Administration" detail="Gérer l'app : utilisateurs, jeux, bannières, push…" onPress={() => go('/admin')} />}
      </View>

      <View style={s.group}>
        <Row icon="trash-outline" label="Supprimer mon compte" danger onPress={() => go('/profile/delete')} />
        <Row icon="log-out-outline" label="Se déconnecter" danger onPress={() => Alert.alert('Déconnexion', 'Veux-tu vraiment te déconnecter ?', [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Se déconnecter', style: 'destructive', onPress: () => signOut() },
        ])} />
      </View>
    </ScrollView>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  title: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink },
  name: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink },
  email: { fontFamily: fonts.body, fontSize: 14, color: (colors.ink + 'a6'), marginTop: 2, lineHeight: 20 },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.inverseSurface, borderWidth: 2, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.displayBold, fontSize: 24, color: colors.goldBright },
  stats: { flexDirection: 'row', gap: 12, marginTop: 16 },
  stat: { flex: 1, backgroundColor: colors.parchmentDim, borderRadius: 14, padding: 12, alignItems: 'center', gap: 2 },
  statValue: { fontFamily: fonts.bodyBold, fontSize: 18, color: colors.ink },
  statLabel: { fontFamily: fonts.body, fontSize: 12, color: (colors.ink + '99') },
  section: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.goldDim, textTransform: 'uppercase', letterSpacing: 1, marginTop: 4, marginBottom: -6 },
  group: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: (colors.ink + '14') },
  rowIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink },
  rowDetail: { fontFamily: fonts.body, fontSize: 13, color: (colors.ink + '8c'), marginTop: 1 },
  badge: { minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 12 },
});
