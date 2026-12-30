import { loadLocale } from '../src/lib/i18n';
import { useEffect, useState } from 'react';
import { Stack, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { registerForPush } from '../src/lib/push';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Manrope_500Medium, Manrope_700Bold } from '@expo-google-fonts/manrope';
import { AuthProvider, useAuth } from '../src/contexts/AuthContext';
import { ThemeProvider, useTheme } from '../src/contexts/ThemeContext';
import { LaunchIntro } from '../src/components/LaunchIntro';
import { Loading } from '../src/components/ui';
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
      if (user && data?.screen === 'notifications') router.push('/notifications');
    };
    // App fermée puis ouverte via la notification
    Notifications.getLastNotificationResponseAsync()
      .then((r) => r && open(r.notification.request.content.data))
      .catch(() => {});
    // App ouverte ou en arrière-plan
    const sub = Notifications.addNotificationResponseReceivedListener((r) => open(r.notification.request.content.data));
    return () => sub.remove();
  }, [router, user?.id]);

  return null;
}

export default function RootLayout() {
  useEffect(()=>{void loadLocale();},[]);
  const [loaded, error] = useFonts({ Manrope_500Medium, Manrope_700Bold });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <AppNavigator />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function AppNavigator() {
  const { colors, mode } = useTheme();
  const { user, loading } = useAuth();
  const [intro, setIntro] = useState(true);
  return (
    <View style={{ flex: 1, backgroundColor: colors.parchment }}>
      <StatusBar style={intro || mode === 'dark' ? 'light' : 'dark'} />
      <View style={{ flex: 1 }} importantForAccessibility={intro ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={intro}>
        {loading ? <Loading /> : (
          <>
            <Stack
              screenOptions={{ headerShown: false, orientation: 'portrait_up', contentStyle: { backgroundColor: colors.parchment }, animation: 'slide_from_right' }}
              screenLayout={({ children, route }) => (
                <View style={{ flex: 1, backgroundColor: colors.parchment, alignItems: 'center' }}>
                  <View style={{ flex: 1, width: '100%', maxWidth: route.name === 'game/[slug]' && (route.params as { slug?: string } | undefined)?.slug === 'david' ? undefined : route.name === '(tabs)' ? GRID_MAX : CONTENT_MAX }}>{children}</View>
                </View>
              )}
            >
              <Stack.Protected guard={!!user}>
                <Stack.Screen name="(tabs)" />
                {/* Les gestes horizontaux appartiennent aux jeux, pas à la navigation. */}
                <Stack.Screen name="game/[slug]" options={({ route }) => ({ gestureEnabled: false, fullScreenGestureEnabled: false, orientation: (route.params as { slug?: string } | undefined)?.slug === 'david' ? 'landscape' : 'portrait_up' })} />
                <Stack.Screen name="notifications" />
                <Stack.Screen name="profile/edit" />
                <Stack.Screen name="profile/email" />
                <Stack.Screen name="profile/password" />
                <Stack.Screen name="profile/delete" />
                <Stack.Screen name="report-bug" />
                <Stack.Screen name="admin" />
              </Stack.Protected>
              <Stack.Protected guard={!user}>
                <Stack.Screen name="auth" options={{ animation: 'fade', gestureEnabled: false }} />
              </Stack.Protected>
            </Stack>
            {!intro && <PushManager />}
          </>
        )}
      </View>
      {intro && <LaunchIntro onFinish={() => setIntro(false)} />}
    </View>
  );
}
