import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { tr } from '@/constants/i18n';
import { police, useTheme } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

type Nom = ComponentProps<typeof Ionicons>['name'];

const icone = (plein: Nom, vide: Nom) =>
  ({ color, focused }: { color: string; focused: boolean }) => <Ionicons name={focused ? plein : vide} size={23} color={color} />;

export default function TabLayout() {
  const { activeProfile } = useApp();
  const { c } = useTheme();
  const femme = activeProfile?.gender === 'female';
  const sansProfil = !activeProfile;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.pale,
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.ligne,
          height: 64,
          paddingTop: 6,
          display: sansProfil ? 'none' : 'flex',
        },
        tabBarLabelStyle: { fontFamily: police.moyen, fontSize: 11.5 },
        sceneStyle: { backgroundColor: c.fond },
      }}
    >
      <Tabs.Screen name="index" options={{ title: tr("Aujourd'hui", 'Today'), tabBarIcon: icone('today', 'today-outline') }} />
      <Tabs.Screen name="journal" options={{ title: tr('Journal', 'Log'), tabBarIcon: icone('list', 'list-outline') }} />
      <Tabs.Screen
        name="cycle"
        options={{ title: tr('Cycle', 'Cycle'), tabBarIcon: icone('flower', 'flower-outline'), href: femme ? '/cycle' : null }}
      />
      <Tabs.Screen name="progress" options={{ title: tr('Progrès', 'Progress'), tabBarIcon: icone('stats-chart', 'stats-chart-outline') }} />
      <Tabs.Screen name="settings" options={{ title: tr('Réglages', 'Settings'), tabBarIcon: icone('settings', 'settings-outline') }} />
    </Tabs>
  );
}
