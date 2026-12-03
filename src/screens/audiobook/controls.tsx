import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { PlayerSnapshot, Rate } from '@/modules/audiobook/api';
import { AnimatedView, fonts, PauseIcon, PlayIcon, Txt, useSoftPress, useTheme } from '@/modules/ui/api';
import { clock } from '@/screens/copy';

export const nextRate: Record<Rate, Rate> = { 1: 1.25, 1.25: 1.5, 1.5: 0.8, 0.8: 1 };
export const nextSleep = { off: 15, 15: 30, 30: null } as const;

const rateLabel = (r: Rate) => `${String(r).replace('.', ',')}x`;

function Skip({ forward, onPress, testID }: { forward?: boolean; onPress: () => void; testID: string }) {
  const { colors } = useTheme();
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={forward ? 'Avançar 15 segundos' : 'Voltar 15 segundos'} onPress={onPress} hitSlop={10} style={{ alignItems: 'center' }}>
      <Svg width={30} height={30} viewBox="0 0 30 30" fill="none" style={forward ? { transform: [{ scaleX: -1 }] } : undefined}>
        <Path d="M8.5 9.5A9 9 0 1 1 6 15" stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round" />
        <Path d="M8.6 4.8v4.9h4.9" stroke={colors.ink} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
      <Txt variant="caption" style={{ fontFamily: fonts.sansBlack, fontSize: 10, lineHeight: 12 }}>
        15
      </Txt>
    </Pressable>
  );
}

function Chevron({ forward, onPress, disabled, testID }: { forward?: boolean; onPress: () => void; disabled: boolean; testID: string }) {
  const { colors } = useTheme();
  const c = disabled ? colors.line : colors.muted;
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={forward ? 'Próximo capítulo' : 'Capítulo anterior'} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} hitSlop={10}>
      <Svg width={22} height={22} viewBox="0 0 22 22" fill="none" style={forward ? { transform: [{ scaleX: -1 }] } : undefined}>
        <Path d="M6 5v12" stroke={c} strokeWidth={2.2} strokeLinecap="round" />
        <Path d="M17 5.8v10.4c0 .7-.8 1.1-1.3.7L9 12c-.5-.4-.5-1.2 0-1.6l6.7-5.3c.5-.4 1.3 0 1.3.7z" fill={c} />
      </Svg>
    </Pressable>
  );
}

export function PlayerControls({
  snap,
  sleepChoice,
  onToggle,
  onSkip,
  onSpeed,
  onSleep,
  onPrev,
  onNext,
}: {
  snap: PlayerSnapshot;
  sleepChoice: 15 | 30 | null;
  onToggle: () => void;
  onSkip: (ms: number) => void;
  onSpeed: () => void;
  onSleep: () => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
}) {
  const { colors } = useTheme();
  const soft = useSoftPress();
  const playing = snap.status === 'playing';
  const fraction = snap.durationMs > 0 ? snap.positionMs / snap.durationMs : 0;
  return (
    <View style={{ paddingHorizontal: 24, gap: 14, paddingBottom: 8 }}>
      <View style={{ gap: 6 }}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.locked }}>
          <View style={{ width: `${Math.round(fraction * 1000) / 10}%`, height: 6, borderRadius: 3, backgroundColor: colors.accent }} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt variant="caption" style={{ fontFamily: fonts.sansBold, fontSize: 12 }} testID="player-position">
            {clock(snap.positionMs / 1000)}
          </Txt>
          <Txt variant="caption" style={{ fontFamily: fonts.sansBold, fontSize: 12 }}>
            {clock(snap.durationMs / 1000)}
          </Txt>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 34 }}>
        <Skip testID="player-back-15" onPress={() => onSkip(-15_000)} />
        <AnimatedView style={soft.style}>
          <Pressable
            testID="player-toggle"
            accessibilityRole="button"
            accessibilityLabel={playing ? 'Pausar' : 'Ouvir'}
            onPressIn={soft.onPressIn}
            onPressOut={soft.onPressOut}
            onPress={onToggle}
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              backgroundColor: colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: colors.accentDeep,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 1,
              shadowRadius: 0,
            }}
          >
            {playing ? <PauseIcon size={28} color={colors.onAccent} /> : <PlayIcon size={28} color={colors.onAccent} />}
          </Pressable>
        </AnimatedView>
        <Skip forward testID="player-forward-15" onPress={() => onSkip(15_000)} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Chevron testID="player-prev" disabled={!onPrev} onPress={() => onPrev?.()} />
        <Pressable
          testID="player-speed"
          accessibilityRole="button"
          accessibilityLabel={`Velocidade ${rateLabel(snap.rate)}`}
          onPress={onSpeed}
          style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line }}
        >
          <Txt variant="bodyStrong" style={{ fontFamily: fonts.sansExtraBold, fontSize: 14 }}>
            {rateLabel(snap.rate)}
          </Txt>
        </Pressable>
        <Pressable
          testID="player-sleep"
          accessibilityRole="button"
          accessibilityLabel={sleepChoice ? `Timer de sono ${sleepChoice} minutos` : 'Timer de sono desligado'}
          onPress={onSleep}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 14,
            borderRadius: 999,
            backgroundColor: sleepChoice ? colors.honeyTint : colors.surface,
            borderWidth: sleepChoice ? 0 : 1.5,
            borderColor: colors.line,
          }}
        >
          <Txt variant="bodyStrong" color={sleepChoice ? 'honeyText' : 'ink'} style={{ fontFamily: fonts.sansExtraBold, fontSize: 14 }}>
            {sleepChoice ? `☾ ${sleepChoice} min` : '☾ Timer'}
          </Txt>
        </Pressable>
        <Chevron forward testID="player-next" disabled={!onNext} onPress={() => onNext?.()} />
      </View>
    </View>
  );
}
