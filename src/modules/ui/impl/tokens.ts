// Design tokens from the Figma file "Conceitos de budismo", collection "D · Cozy".
// Keep names in sync with the Figma variables (light / dark modes).

export type ColorName =
  | 'bg'
  | 'surface'
  | 'ink'
  | 'muted'
  | 'faint'
  | 'line'
  | 'accent'
  | 'accentDeep'
  | 'onAccent'
  | 'honey'
  | 'honeyTint'
  | 'honeyText'
  | 'glow1'
  | 'glow2'
  | 'locked'
  | 'lockedDeep'
  | 'quoteBg'
  | 'trail'
  | 'onNode';

export type Palette = Record<ColorName, string>;

export const palettes: { light: Palette; dark: Palette } = {
  light: {
    bg: '#F4EDE3',
    surface: '#FBF7F1',
    ink: '#3A2E28',
    muted: '#7A6B60',
    faint: '#A89A8D',
    line: '#E6DCCF',
    accent: '#6F8B5B',
    accentDeep: '#56704A',
    onAccent: '#FFFFFF',
    honey: '#D6A15A',
    honeyTint: '#F3E3C7',
    honeyText: '#7A5320',
    glow1: '#F0E4D0',
    glow2: '#E6D6BB',
    locked: '#EAE1D5',
    lockedDeep: '#DDD2C4',
    quoteBg: '#EFE5D6',
    trail: '#D8CBB9',
    onNode: '#FFFFFF',
  },
  dark: {
    bg: '#1E1915',
    surface: '#2A231E',
    ink: '#F1E7DA',
    muted: '#B5A797',
    faint: '#85786B',
    line: '#3A312A',
    accent: '#A4BE8C',
    accentDeep: '#7E9A68',
    onAccent: '#1E1915',
    honey: '#E2B36C',
    honeyTint: '#3A2E20',
    honeyText: '#EBC98F',
    glow1: '#2B241D',
    glow2: '#372D22',
    locked: '#2E2620',
    lockedDeep: '#241E19',
    quoteBg: '#2A231E',
    trail: '#3E342B',
    onNode: '#1E1915',
  },
};

/** Font family keys registered with expo-font in the root layout. */
export const fonts = {
  serif: 'Newsreader_400Regular',
  serifMedium: 'Newsreader_500Medium',
  serifItalic: 'Newsreader_400Regular_Italic',
  sans: 'Nunito_600SemiBold',
  sansBold: 'Nunito_700Bold',
  sansExtraBold: 'Nunito_800ExtraBold',
  sansBlack: 'Nunito_900Black',
} as const;

export const radius = { sm: 14, md: 18, lg: 20, xl: 24, pill: 999 } as const;
