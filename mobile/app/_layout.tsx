import { useEffect } from 'react';
import { Stack, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { registerForPush } from '../src/lib/push';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Fraunces_600SemiBold, Fraunces_700Bold } from '@expo-google-fonts/fraunces';
import { Manrope_500Medium, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { AuthProvider, useAuth } from '../src/contexts/AuthContext';
import { colors } from '../src/theme';
import { CONTENT_MAX, GRID_MAX } from '../src/lib/layout';
import { View } from 'react-native';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Enregistre le téléphone pour les notifications push (et le rattache au compte
// à chaque connexion / déconnexion), et ouvre l'écran Notifications au toucher.
function PushManager() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) registerForPush();
  }, [loading, user?.id]);

  useEffect(() => {
    const open = (data: Record<string, unknown> | undefined) => {
      if (data?.screen === 'notifications') router.push('/notifications');
    };
    // App fermée puis ouverte via la notification
    Notifications.getLastNotificationResponseAsync()
      .then((r) => r && open(r.notification.request.content.data))
      .catch(() => {});
    // App ouverte ou en arrière-plan
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data));
    return () => sub.remove();
  }, [router]);

  return null;
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Fraunces_600SemiBold, Fraunces_700Bold, Manrope_500Medium, Manrope_700Bold });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <PushManager />
        <Stack
          screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.parchment }, animation: 'slide_from_right' }}
          screenLayout={({ children, route }) => (
            // iPad : contenu centré, plus large pour les onglets (grilles)
            <View style={{ flex: 1, backgroundColor: colors.parchment, alignItems: 'center' }}>
              <View style={{ flex: 1, width: '100%', maxWidth: route.name === '(tabs)' ? GRID_MAX : CONTENT_MAX }}>{children}</View>
            </View>
          )}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="auth" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="game/[slug]" />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
