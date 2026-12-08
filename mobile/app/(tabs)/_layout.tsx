import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors, fonts } from '../../src/theme';

const icon = (emoji: string) => ({ focused }: { focused: boolean }) => (
  <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>
);

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.goldDim,
        tabBarInactiveTintColor: 'rgba(26,35,51,0.55)',
        tabBarLabelStyle: { fontFamily: fonts.bodyBold, fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.parchment, borderTopColor: 'rgba(212,165,55,0.3)' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Jeux', tabBarIcon: icon('🎮') }} />
      <Tabs.Screen name="cards" options={{ title: 'Cartes', tabBarIcon: icon('🃏') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: icon('👤') }} />
    </Tabs>
  );
}
