import { type ReactNode, useEffect, useState } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  SlideInDown,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

// Calm motion: slow, eased, never bouncy enough to feel "gamer".
// Every Reanimated usage lives in this file (tests swap it for static views).

/** View that accepts animated styles. */
export const AnimatedView = Animated.View;

const softSpring = { damping: 16, stiffness: 220, mass: 0.6 };
const calm = Easing.out(Easing.cubic);

/** Shrinks a little while pressed and settles back with a soft spring. */
export function useSoftPress() {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return {
    style,
    onPressIn: () => {
      scale.set(withSpring(0.96, softSpring));
    },
    onPressOut: () => {
      scale.set(withSpring(1, softSpring));
    },
  };
}

/** Content that rises gently into place when it mounts (new exercise, new screen). */
export function EnterSoftly({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={FadeInDown.duration(480).delay(delay).easing(calm)} style={style}>
      {children}
    </Animated.View>
  );
}

/** Bottom sheet entrance (feedback). */
export function SheetIn({ children }: { children: ReactNode }) {
  return <Animated.View entering={SlideInDown.duration(460).easing(calm)}>{children}</Animated.View>;
}

/** Something new appearing with a slow glow (e.g. the next lesson on the path). */
export function GlowIn({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={ZoomIn.duration(700).easing(calm)} style={style}>
      {children}
    </Animated.View>
  );
}

/** Progress that slides to its new value instead of jumping. */
export function useSlidingProgress(value: number) {
  const progress = useSharedValue(value);
  useEffect(() => {
    progress.set(withTiming(value, { duration: 600, easing: calm }));
  }, [progress, value]);
  return useAnimatedStyle(() => ({ width: `${Math.round(Math.max(0, Math.min(1, progress.value)) * 1000) / 10}%` }));
}

const petals = {
  center: 'M22 9c3.6 3.6 5.4 7.8 5.4 12.4S25.6 30 22 33c-3.6-3-5.4-7-5.4-11.6S18.4 12.6 22 9z',
  left: 'M9 17c4.6.4 8.4 2.6 10.8 6.2 1.6 2.4 2.2 5.4 2.2 9.8-5.2-.2-9-2-11.2-5.4C9.2 25 8.6 21.6 9 17z',
  right: 'M35 17c-4.6.4-8.4 2.6-10.8 6.2-1.6 2.4-2.2 5.4-2.2 9.8 5.2-.2 9-2 11.2-5.4 1.6-2.6 2.2-6 1.8-10.6z',
};

function Petal({ d, size, color, opacity, from, delay }: { d: string; size: number; color: string; opacity: number; from: number; delay: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(delay, withTiming(1, { duration: 1100, easing: calm })));
  }, [t, delay]);
  // Petals open around the base of the flower (bottom center of the 44 grid ≈ 75% height).
  const style = useAnimatedStyle(() => ({
    opacity: t.value,
    transform: [
      { translateY: size * 0.25 },
      { rotate: `${(1 - t.value) * from}deg` },
      { scale: 0.6 + 0.4 * t.value },
      { translateY: -size * 0.25 },
    ],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 44 44" fill="none">
        <Path d={d} fill={color} fillOpacity={opacity} />
      </Svg>
    </Animated.View>
  );
}

/** The lotus opening petal by petal (end of lesson). */
export function BloomingLotus({ size = 50, color, testID }: { size?: number; color: string; testID?: string }) {
  const base = useSharedValue(0);
  useEffect(() => {
    base.set(withDelay(900, withTiming(1, { duration: 600, easing: calm })));
  }, [base]);
  const baseStyle = useAnimatedStyle(() => ({ opacity: base.value, transform: [{ scaleX: base.value }] }));
  return (
    <View testID={testID} style={{ width: size, height: size }}>
      <Petal d={petals.left} size={size} color={color} opacity={0.75} from={38} delay={300} />
      <Petal d={petals.right} size={size} color={color} opacity={0.75} from={-38} delay={300} />
      <Petal d={petals.center} size={size} color={color} opacity={1} from={0} delay={0} />
      <Animated.View style={[{ position: 'absolute', width: size, height: size }, baseStyle]}>
        <Svg width={size} height={size} viewBox="0 0 44 44" fill="none">
          <Path d="M10 35h24" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Fades and lifts its content every time the screen gains focus (tab switches). */
export function FocusIn({
  focused,
  delay = 0,
  lift = 10,
  fromScale = 1,
  pointerEvents,
  children,
  style,
}: {
  focused: boolean;
  delay?: number;
  lift?: number;
  fromScale?: number;
  pointerEvents?: 'box-none' | 'auto';
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!focused) return;
    t.set(0);
    t.set(withDelay(delay, withTiming(1, { duration: 420, easing: calm })));
  }, [focused, delay, t]);
  const animated = useAnimatedStyle(() => ({
    opacity: t.value,
    transform: [{ translateY: (1 - t.value) * lift }, { scale: fromScale + (1 - fromScale) * t.value }],
  }));
  return (
    <Animated.View pointerEvents={pointerEvents} style={[style, animated]}>
      {children}
    </Animated.View>
  );
}

/** The honey pill behind the active tab: slides to the new tab instead of jumping. */
export function SlidingPill({ x, width, color }: { x: number; width: number; color: string }) {
  const left = useSharedValue(x);
  const w = useSharedValue(width);
  useEffect(() => {
    left.set(withTiming(x, { duration: 380, easing: calm }));
    w.set(withTiming(width, { duration: 380, easing: calm }));
  }, [x, width, left, w]);
  const style = useAnimatedStyle(() => ({ left: left.value, width: w.value }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', top: 10, bottom: 10, borderRadius: 18, backgroundColor: color }, style]}
    />
  );
}

/** A small breath (grow and settle) whenever `active` turns on. */
export function Breathe({ active, children }: { active: boolean; children: ReactNode }) {
  const s = useSharedValue(1);
  useEffect(() => {
    if (active) s.set(withSequence(withTiming(1.14, { duration: 200, easing: calm }), withSpring(1, softSpring)));
  }, [active, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * Reveals a dashed trail as if it were being drawn: a background-colored
 * cover stroke slides off the path from start to end.
 */
export function DrawOnPath({
  d,
  length,
  cover,
  focused,
  duration = 1200,
}: {
  d: string;
  length: number;
  cover: string;
  focused: boolean;
  duration?: number;
}) {
  const offset = useSharedValue(0);
  useEffect(() => {
    if (!focused) return;
    offset.set(0);
    offset.set(withTiming(-length, { duration, easing: Easing.inOut(Easing.cubic) }));
  }, [focused, length, duration, offset]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: offset.value }));
  return (
    <AnimatedPath
      d={d}
      stroke={cover}
      strokeWidth={7}
      strokeLinecap="round"
      fill="none"
      strokeDasharray={[length, length]}
      animatedProps={props}
    />
  );
}

/** Counts from 0 to `value` each time the screen gains focus. */
export function useCountUp(value: number, focused: boolean, duration = 900): number {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (!focused) return;
    let frame = 0;
    const start = Date.now();
    const step = () => {
      const p = Math.min(1, (Date.now() - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(value * eased));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, focused, duration]);
  return shown;
}
