import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';

import { fonts, MeditateIcon, SproutIcon, TrailIcon, Txt, useTheme } from '@/modules/ui/api';

const icons = { index: TrailIcon, meditar: MeditateIcon, progresso: SproutIcon } as const;
const labels = { index: 'Trilha', meditar: 'Meditar', progresso: 'Progresso' } as const;

/** Floating pill tab bar from the approved design. */
export function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { colors } = useTheme();
  return (
    <View style={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 12), paddingTop: 8, backgroundColor: colors.bg }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          backgroundColor: colors.surface,
          borderRadius: 28,
          paddingVertical: 10,
          paddingHorizontal: 18,
          shadowColor: colors.lockedDeep,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.6,
          shadowRadius: 16,
        }}
      >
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
              onPress={() => navigateToTab(route.key)}
              style={{
                alignItems: 'center',
                gap: 3,
                paddingVertical: 6,
                paddingHorizontal: 14,
                borderRadius: 18,
                backgroundColor: on ? colors.honeyTint : 'transparent',
              }}
            >
              <Icon size={24} color={color} />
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
