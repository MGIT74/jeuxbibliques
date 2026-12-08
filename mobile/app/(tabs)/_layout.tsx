import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { Icon, IconName } from '../../src/components/Icon';
import { colors, fonts } from '../../src/theme';

const icon = (name: IconName, outline: IconName) => ({ focused, color }: { focused: boolean; color: ColorValue }) => (
  <Icon name={focused ? name : outline} size={24} color={String(color)} />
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
      <Tabs.Screen name="index" options={{ title: 'Jeux', tabBarIcon: icon('game-controller', 'game-controller-outline') }} />
      <Tabs.Screen name="cards" options={{ title: 'Cartes', tabBarIcon: icon('albums', 'albums-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil', tabBarIcon: icon('person-circle', 'person-circle-outline') }} />
    </Tabs>
  );
}
