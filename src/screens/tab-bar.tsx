import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { MiniPlayer } from '@/screens/audiobook/mini-player';
import { BookIcon, Breathe, feel, fonts, MeditateIcon, SlidingPill, SproutIcon, TrailIcon, Txt, useTheme } from '@/modules/ui/api';

const icons = { index: TrailIcon, historia: BookIcon, meditar: MeditateIcon, progresso: SproutIcon } as const;
const labels = { index: 'Trilha', historia: 'História', meditar: 'Meditar', progresso: 'Progresso' } as const;

type Slot = { x: number; width: number };

/** Floating pill tab bar from the approved design; the honey pill slides between tabs. */
export function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { colors } = useTheme();
  const [slots, setSlots] = useState<Record<number, Slot>>({});
  const active = slots[state.index];
  return (
    <View style={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 12), paddingTop: 8, backgroundColor: colors.bg }}>
      <MiniPlayer />
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          backgroundColor: colors.surface,
          borderRadius: 28,
          paddingVertical: 10,
          paddingHorizontal: 12,
          shadowColor: colors.lockedDeep,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.6,
          shadowRadius: 16,
        }}
      >
        {active && <SlidingPill x={active.x} width={active.width} color={colors.honeyTint} />}
        {state.routes.map((route, i) => {
          const name = route.name as keyof typeof icons;
          const Icon = icons[name] ?? TrailIcon;
          const on = state.index === i;
          const color = on ? colors.accentDeep : colors.faint;
          return (
            <Pressable
              key={route.key}
              testID={`tab-${name}`}
              accessibilityRole="tab"
              accessibilityLabel={labels[name]}
              accessibilityState={{ selected: on }}
              onLayout={(e) => {
                const { x, width } = e.nativeEvent.layout;
                setSlots((prev) => (prev[i]?.x === x && prev[i]?.width === width ? prev : { ...prev, [i]: { x, width } }));
              }}
              onPress={() => {
                if (!on) feel.tap();
                navigateToTab(route.key);
              }}
              style={{ alignItems: 'center', gap: 3, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 18 }}
            >
              <Breathe active={on}>
                <Icon size={24} color={color} />
              </Breathe>
              <Txt variant="caption" style={{ fontSize: 12, color, fontFamily: on ? fonts.sansExtraBold : fonts.sansBold }}>
                {labels[name] ?? route.name}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
