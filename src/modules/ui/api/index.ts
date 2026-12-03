// UI module API: design system (tokens and components from the approved
// Figma direction "D · Cozy"). Declared exception: it re-exports its impl.

export type { ColorName, Palette } from '@/modules/ui/impl/tokens';
export { fonts, palettes, radius } from '@/modules/ui/impl/tokens';
export { ThemeProvider, useTheme, type Scheme } from '@/modules/ui/impl/theme';
export {
  Button,
  Card,
  Chip,
  type ChipState,
  Orb,
  Pill,
  ProgressBar,
  Screen,
  SourceLine,
  Txt,
} from '@/modules/ui/impl/components';
export { feel } from '@/modules/ui/impl/feel';
export {
  AnimatedView,
  BloomingLotus,
  Breathe,
  DrawOnPath,
  EnterSoftly,
  FocusIn,
  GlowIn,
  SheetIn,
  SlidingPill,
  useCountUp,
  useSoftPress,
} from '@/modules/ui/impl/motion';
export {
  BookIcon,
  CheckIcon,
  CloseIcon,
  FlameIcon,
  LockIcon,
  LotusIcon,
  MeditateIcon,
  PauseIcon,
  PlayIcon,
  SmallLockIcon,
  SproutIcon,
  TrailIcon,
} from '@/modules/ui/impl/icons';
