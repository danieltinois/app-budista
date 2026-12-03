import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/screens/tab-bar';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Trilha' }} />
      <Tabs.Screen name="historia" options={{ title: 'História' }} />
      <Tabs.Screen name="meditar" options={{ title: 'Meditar' }} />
      <Tabs.Screen name="progresso" options={{ title: 'Progresso' }} />
    </Tabs>
  );
}
