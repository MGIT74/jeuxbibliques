import { useTheme } from '../../src/contexts/ThemeContext';
import { Stack } from 'expo-router';
import { Text, View } from 'react-native';
import { useAuth } from '../../src/contexts/AuthContext';
import { Icon } from '../../src/components/Icon';
import { ScreenHeader } from '../../src/components/ui';
import { colors, fonts } from '../../src/theme';

// Toute la section /admin est réservée aux administrateurs
// (le serveur vérifie aussi les droits à chaque requête).
export default function AdminLayout() {
  const { colors } = useTheme();
  const { user } = useAuth();
  if (!user?.is_admin) {
    return (
      <View style={{ flex: 1 }}>
        <ScreenHeader title="Administration" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 }}>
          <Icon name="shield-outline" size={56} color={colors.goldDim} />
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink }}>Accès réservé aux administrateurs</Text>
        </View>
      </View>
    );
  }
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.parchment }, animation: 'slide_from_right' }} />;
}
