import Svg, { Circle, Path, Rect } from 'react-native-svg';

type IconProps = { size?: number; color: string };

// SVGs taken from the approved Figma screens (D · Cozy).

export function LotusIcon({ size = 44, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 44 44" fill="none">
      <Path d="M22 9c3.6 3.6 5.4 7.8 5.4 12.4S25.6 30 22 33c-3.6-3-5.4-7-5.4-11.6S18.4 12.6 22 9z" fill={color} />
      <Path
        d="M9 17c4.6.4 8.4 2.6 10.8 6.2 1.6 2.4 2.2 5.4 2.2 9.8-5.2-.2-9-2-11.2-5.4C9.2 25 8.6 21.6 9 17z"
        fill={color}
        fillOpacity={0.75}
      />
      <Path
        d="M35 17c-4.6.4-8.4 2.6-10.8 6.2-1.6 2.4-2.2 5.4-2.2 9.8 5.2-.2 9-2 11.2-5.4 1.6-2.6 2.2-6 1.8-10.6z"
        fill={color}
        fillOpacity={0.75}
      />
      <Path d="M10 35h24" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}

export function CheckIcon({ size = 24, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M6 12.5l4 4L18 8" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function LockIcon({ size = 18, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Rect x={5} y={9} width={10} height={7.5} rx={2} fill={color} />
      <Path d="M7.5 9V7a2.5 2.5 0 015 0v2" stroke={color} strokeWidth={1.8} />
    </Svg>
  );
}

export function CloseIcon({ size = 22, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22" fill="none">
      <Path d="M6 6l10 10M16 6L6 16" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function FlameIcon({ size = 16, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Path d="M8 1.8c1.6 1.9 3.2 3.9 3.2 6.1A3.2 3.2 0 014.8 7.9C4.8 5.7 6.4 3.7 8 1.8z" fill={color} />
      <Rect x={6.6} y={10.2} width={2.8} height={4.2} rx={1} fill={color} />
    </Svg>
  );
}

export function TrailIcon({ size = 24, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 26 26" fill="none">
      <Path d="M5 21c4-1 3-6 8-8s4-7 8-8" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
      <Circle cx={5} cy={21} r={2.5} fill={color} />
      <Circle cx={21} cy={5} r={2.5} fill={color} />
    </Svg>
  );
}

export function MeditateIcon({ size = 24, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 26 26" fill="none">
      <Circle cx={13} cy={13} r={8.5} stroke={color} strokeWidth={2.2} />
      <Circle cx={13} cy={13} r={3} fill={color} />
    </Svg>
  );
}

export function SproutIcon({ size = 24, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 26 26" fill="none">
      <Path d="M13 22V11" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      <Path
        d="M13 12c0-4-3-6.5-7.5-6.5 0 4 3 6.5 7.5 6.5zM13 10c0-3.5 2.5-6 7-6 0 3.5-2.5 6-7 6z"
        fill={color}
      />
    </Svg>
  );
}

export function SmallLockIcon({ size = 16, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Rect x={3.5} y={7} width={9} height={6.5} rx={1.8} fill={color} />
      <Path d="M5.5 7V5.2a2.5 2.5 0 015 0V7" stroke={color} strokeWidth={1.6} />
    </Svg>
  );
}

export function BookIcon({ size = 24, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 26 26" fill="none">
      <Path
        d="M13 7.5C11 5.8 8.2 5.1 4.5 5.3v13.4c3.7-.2 6.5.5 8.5 2.2 2-1.7 4.8-2.4 8.5-2.2V5.3c-3.7-.2-6.5.5-8.5 2.2z"
        stroke={color}
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <Path d="M13 7.5v13.4" stroke={color} strokeWidth={2.2} />
    </Svg>
  );
}

export function PlayIcon({ size = 20, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Path d="M6 4.2v11.6c0 .8.9 1.3 1.6.8l8.6-5.8c.6-.4.6-1.2 0-1.6L7.6 3.4C6.9 2.9 6 3.4 6 4.2z" fill={color} />
    </Svg>
  );
}

export function PauseIcon({ size = 20, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <Rect x={5} y={4} width={3.6} height={12} rx={1.4} fill={color} />
      <Rect x={11.4} y={4} width={3.6} height={12} rx={1.4} fill={color} />
    </Svg>
  );
}
