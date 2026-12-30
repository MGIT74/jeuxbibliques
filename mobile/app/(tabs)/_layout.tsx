import { trUI, useLocale } from '../../src/lib/i18n';
import { useTheme } from '../../src/contexts/ThemeContext';
import { useEffect, useRef } from 'react';
import { Animated, ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { Icon, IconName } from '../../src/components/Icon';
import { tap } from '../../src/lib/feedback';
import { colors, fonts } from '../../src/theme';

// Icône du menu qui rebondit et grossit quand l'onglet devient actif
function TabIcon({ focused, color, name, outline }: { focused: boolean; color: ColorValue; name: IconName; outline: IconName }) {
  const scale = useRef(new Animated.Value(focused ? 1.15 : 1)).current;
  const lift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (focused) {
      Animated.parallel([
        Animated.sequence([
          Animated.spring(scale, { toValue: 1.35, useNativeDriver: true, speed: 30, bounciness: 0 }),
          Animated.spring(scale, { toValue: 1.15, useNativeDriver: true, speed: 14, bounciness: 14 }),
        ]),
        Animated.sequence([
          Animated.timing(lift, { toValue: -6, duration: 120, useNativeDriver: true }),
          Animated.spring(lift, { toValue: 0, useNativeDriver: true, speed: 12, bounciness: 12 }),
        ]),
      ]).start();
    } else {
      Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
    }
  }, [focused, scale, lift]);

  return (
    <Animated.View style={{ transform: [{ scale }, { translateY: lift }] }}>
      <Icon name={focused ? name : outline} size={24} color={String(color)} />
    </Animated.View>
  );
}

const icon = (name: IconName, outline: IconName) => ({ focused, color }: { focused: boolean; color: ColorValue }) => (
  <TabIcon focused={focused} color={color} name={name} outline={outline} />
);

export default function TabsLayout() {
  useLocale();
  const { colors } = useTheme();
  return (
    <Tabs
      screenListeners={{ tabPress: () => tap('light') }}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.parchment },
        animation: 'shift',
        tabBarActiveTintColor: colors.goldDim,
        tabBarInactiveTintColor: (colors.ink + '8c'),
        tabBarLabelStyle: { fontFamily: fonts.bodyBold, fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.parchment, borderTopColor: (colors.goldDim + '4d') },
      }}
    >
      <Tabs.Screen name="index" options={{ title: trUI('Jeux'), tabBarIcon: icon('game-controller', 'game-controller-outline') }} />
      <Tabs.Screen name="cards" options={{ title: trUI('Cartes'), tabBarIcon: icon('albums', 'albums-outline') }} />
      <Tabs.Screen name="profile" options={{ title: trUI('Profil'), tabBarIcon: icon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
