// Static stand-ins for src/modules/ui/impl/motion.tsx (see test/setup.ts).
import { createElement, type ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

type Props = { children?: ReactNode; style?: StyleProp<ViewStyle>; testID?: string };

function Static({ children, style, testID }: Props) {
  return createElement(View, { style, testID }, children);
}

export const AnimatedView = View;
export const EnterSoftly = Static;
export const SheetIn = Static;
export const GlowIn = Static;
export const BloomingLotus = Static;
export const useSoftPress = () => ({ style: {}, onPressIn: () => undefined, onPressOut: () => undefined });
export const useSlidingProgress = (value: number) => ({ width: `${Math.round(value * 100)}%` });
export const FocusIn = Static;
export const Breathe = Static;
export const SlidingPill = () => null;
export const DrawOnPath = () => null;
export const useCountUp = (value: number) => value;
