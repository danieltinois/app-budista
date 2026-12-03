import { type ReactNode, useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { feel } from './feel';
import { AnimatedView, useSlidingProgress, useSoftPress } from './motion';
import { useTheme } from './theme';
import { type ColorName, fonts, radius } from './tokens';

type Variant =
  | 'display'
  | 'title'
  | 'serif'
  | 'quote'
  | 'label'
  | 'heading'
  | 'body'
  | 'bodyStrong'
  | 'caption'
  | 'number';

const variants: Record<Variant, TextStyle & { color: ColorName }> = {
  display: { fontFamily: fonts.serifMedium, fontSize: 32, lineHeight: 38, letterSpacing: -0.5, color: 'ink' },
  title: { fontFamily: fonts.serifMedium, fontSize: 27, lineHeight: 32, letterSpacing: -0.4, color: 'ink' },
  serif: { fontFamily: fonts.serif, fontSize: 21, lineHeight: 28, color: 'ink' },
  quote: { fontFamily: fonts.serifItalic, fontSize: 21, lineHeight: 28, color: 'ink' },
  label: { fontFamily: fonts.sansExtraBold, fontSize: 12, letterSpacing: 1.4, textTransform: 'uppercase', color: 'muted' },
  heading: { fontFamily: fonts.sansExtraBold, fontSize: 20, lineHeight: 26, color: 'ink' },
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 23, color: 'muted' },
  bodyStrong: { fontFamily: fonts.sansBold, fontSize: 16, lineHeight: 22, color: 'ink' },
  caption: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 18, color: 'muted' },
  number: { fontFamily: fonts.sansBlack, fontSize: 30, lineHeight: 36, color: 'accentDeep' },
};

export type TxtProps = {
  variant?: Variant;
  color?: ColorName;
  center?: boolean;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  testID?: string;
  numberOfLines?: number;
};

export function Txt({ variant = 'body', color, center, style, children, testID, numberOfLines }: TxtProps) {
  const { colors } = useTheme();
  const { color: base, ...rest } = variants[variant];
  return (
    <Text
      testID={testID}
      numberOfLines={numberOfLines}
      style={[rest, { color: colors[color ?? base] }, center && { textAlign: 'center' }, style]}
    >
      {children}
    </Text>
  );
}

/** Full-screen background with safe areas. */
export function Screen({ children, style, edges }: { children?: ReactNode; style?: StyleProp<ViewStyle>; edges?: ('top' | 'bottom')[] }) {
  const { colors } = useTheme();
  return (
    <SafeAreaView edges={edges ?? ['top', 'bottom']} style={[{ flex: 1, backgroundColor: colors.bg }, style]}>
      {children}
    </SafeAreaView>
  );
}

type ButtonKind = 'primary' | 'secondary' | 'ghost';

/** Layout keys that must live on the animated wrapper, not on the pressable. */
function outerLayout(style: StyleProp<ViewStyle>): ViewStyle {
  const flat = StyleSheet.flatten(style) ?? {};
  const { flex, flexGrow, flexShrink, alignSelf, width } = flat;
  return { flex, flexGrow, flexShrink, alignSelf, width };
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  quiet,
  testID,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: ButtonKind;
  disabled?: boolean;
  /** Skip the tap cue (when the action plays its own sound, e.g. "Verificar"). */
  quiet?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const soft = useSoftPress();
  const primary = kind === 'primary';
  return (
    <AnimatedView style={[outerLayout(style), soft.style]}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!disabled }}
        disabled={disabled}
        onPressIn={soft.onPressIn}
        onPressOut={soft.onPressOut}
        onPress={() => {
          if (!quiet) feel.tap();
          onPress();
        }}
        style={({ pressed }) => [
          styles.button,
          primary && {
            backgroundColor: colors.accent,
            shadowColor: colors.accentDeep,
            shadowOffset: { width: 0, height: pressed ? 1 : 3 },
            shadowOpacity: 1,
            shadowRadius: 0,
            transform: [{ translateY: pressed ? 2 : 0 }],
          },
          kind === 'secondary' && { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.line },
          disabled && { opacity: 0.45 },
          style,
        ]}
      >
        <Txt variant="bodyStrong" color={primary ? 'onAccent' : kind === 'secondary' ? 'ink' : 'muted'} style={styles.buttonLabel}>
          {label}
        </Txt>
      </Pressable>
    </AnimatedView>
  );
}

export function Card({
  children,
  tone = 'surface',
  style,
}: {
  children: ReactNode;
  tone?: 'surface' | 'quote' | 'honey';
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const bg = tone === 'surface' ? colors.surface : tone === 'quote' ? colors.quoteBg : colors.honeyTint;
  return (
    <View
      style={[
        { backgroundColor: bg, borderRadius: radius.xl, padding: 18 },
        tone === 'surface' && { borderWidth: 1.5, borderColor: colors.line },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** The "breathing" circle: two warm glow rings and a sage core. */
export function Orb({
  size = 220,
  core = 120,
  breathing = false,
  children,
  testID,
}: {
  size?: number;
  core?: number;
  breathing?: boolean;
  children?: ReactNode;
  testID?: string;
}) {
  const { colors } = useTheme();
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!breathing) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.06, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 4000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breathing, scale]);
  const mid = core + (size - core) / 2;
  return (
    <View testID={testID} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[styles.ring, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.glow1, transform: [{ scale }] }]}
      />
      <View style={[styles.ring, { width: mid, height: mid, borderRadius: mid / 2, backgroundColor: colors.glow2 }]} />
      <View
        style={{
          width: core,
          height: core,
          borderRadius: core / 2,
          backgroundColor: colors.accent,
          borderWidth: 3,
          borderColor: colors.accentDeep,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {children}
      </View>
    </View>
  );
}

export type ChipState = 'default' | 'selected' | 'paired' | 'correct' | 'wrong';

export function Chip({
  label,
  state = 'default',
  onPress,
  pali,
  round,
  badge,
  testID,
  style,
}: {
  label: string;
  state?: ChipState;
  onPress?: () => void;
  pali?: boolean;
  round?: boolean;
  /** Small number in the corner (e.g. which pair a piece belongs to). */
  badge?: number;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const soft = useSoftPress();
  const look = {
    default: { bg: colors.surface, border: colors.line, shadow: colors.lockedDeep, text: colors.ink, width: 1.5 },
    selected: { bg: colors.honeyTint, border: colors.honey, shadow: colors.honey, text: colors.ink, width: 2 },
    paired: { bg: colors.glow1, border: colors.accent, shadow: colors.accentDeep, text: colors.accentDeep, width: 2 },
    correct: { bg: colors.glow1, border: colors.accent, shadow: colors.accentDeep, text: colors.accentDeep, width: 2 },
    wrong: { bg: colors.honeyTint, border: colors.honey, shadow: colors.honey, text: colors.ink, width: 2 },
  }[state];
  return (
    <AnimatedView style={[outerLayout(style), soft.style]}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: state === 'selected' || state === 'paired' }}
        onPressIn={soft.onPressIn}
        onPressOut={soft.onPressOut}
        onPress={
          onPress &&
          (() => {
            feel.tap();
            onPress();
          })
        }
        style={[
          styles.chip,
          round && { borderRadius: radius.pill, minHeight: 0, paddingVertical: 11 },
          {
            backgroundColor: look.bg,
            borderColor: look.border,
            borderWidth: look.width,
            shadowColor: look.shadow,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 1,
            shadowRadius: 0,
          },
          style,
        ]}
      >
        <Text
          style={{
            fontFamily: pali ? fonts.serifItalic : fonts.sansBold,
            fontSize: pali ? 18 : 15,
            lineHeight: 20,
            color: look.text,
            textAlign: 'center',
          }}
        >
          {label}
        </Text>
        {badge ? (
          <View
            testID={testID ? `${testID}-badge` : undefined}
            style={{
              position: 'absolute',
              top: -8,
              left: -8,
              width: 22,
              height: 22,
              borderRadius: 11,
              backgroundColor: colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontFamily: fonts.sansBlack, fontSize: 12, color: colors.onAccent }}>{String(badge)}</Text>
          </View>
        ) : null}
      </Pressable>
    </AnimatedView>
  );
}

export function ProgressBar({ value, testID }: { value: number; testID?: string }) {
  const { colors } = useTheme();
  const fill = useSlidingProgress(value);
  return (
    <View testID={testID} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: colors.locked, overflow: 'hidden' }}>
      <AnimatedView style={[{ height: 10, borderRadius: 5, backgroundColor: colors.accent }, fill]} />
    </View>
  );
}

export function Pill({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        { backgroundColor: colors.honeyTint, borderRadius: radius.pill, paddingVertical: 6, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 7 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Source line shown under every canonical passage (e.g. "SN 56.11 · Bhikkhu Sujato · CC0"). */
export function SourceLine({ reference, detail }: { reference: string; detail: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <View style={{ width: 18, height: 2, borderRadius: 1, backgroundColor: colors.honey }} />
      <Txt variant="caption" color="accentDeep" style={{ fontFamily: fonts.sansExtraBold }}>
        {reference}
      </Txt>
      <Txt variant="caption">{detail}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { fontFamily: fonts.sansExtraBold, fontSize: 17 },
  ring: { position: 'absolute' },
  chip: {
    minHeight: 64,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
