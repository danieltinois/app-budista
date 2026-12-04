import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { createTestClock, createTestDatabase } from '../../../test/sqlite';
import ProgressScreen from '@/app/(tabs)/progresso';
import type { AudiobookPlayer, PlayerSnapshot } from '@/modules/audiobook/api';
import { ThemeProvider } from '@/modules/ui/api';
import { MiniPlayer } from '@/screens/audiobook/mini-player';
import { createServices, type Services } from '@/services';

let mockServices: Services & { audiobook: AudiobookPlayer };

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useIsFocused: () => true,
  useFocusEffect: (effect: () => void) => jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('@/services/provider', () => ({ useServices: () => mockServices }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});

function fakePlayer(initial: Partial<PlayerSnapshot>) {
  let snap: PlayerSnapshot = {
    chapterId: null,
    status: 'idle',
    positionMs: 0,
    durationMs: 540_000,
    paragraphIndex: 0,
    rate: 1,
    sleepEndsAt: null,
    sleepMinutes: null,
    ...initial,
  };
  const listeners = new Set<(s: PlayerSnapshot) => void>();
  const set = (c: Partial<PlayerSnapshot>) => {
    snap = { ...snap, ...c };
    listeners.forEach((l) => l(snap));
  };
  return {
    set,
    player: {
      play: jest.fn(() => set({ status: 'playing' })),
      pause: jest.fn(() => set({ status: 'paused' })),
      snapshot: () => snap,
      subscribe: (l: (s: PlayerSnapshot) => void) => {
        listeners.add(l);
        return () => listeners.delete(l);
      },
    } as unknown as AudiobookPlayer,
  };
}

async function setup(initial: Partial<PlayerSnapshot>) {
  const services = await createServices(createTestDatabase(), createTestClock('2026-12-03T10:00:00Z'));
  const fake = fakePlayer(initial);
  mockServices = { ...services, audiobook: fake.player };
  return fake;
}

const wrap = (node: React.ReactNode) => <ThemeProvider scheme="light">{node}</ThemeProvider>;

describe('mini-player', () => {
  it('is hidden when nothing is loaded or the chapter ended', async () => {
    const fake = await setup({ status: 'idle' });
    await render(wrap(<MiniPlayer />));
    expect(screen.queryByTestId('mini-player')).toBeNull();
    await act(async () => fake.set({ chapterId: '01-india-antiga', status: 'ended' }));
    expect(screen.queryByTestId('mini-player')).toBeNull();
  });

  it('shows the chapter paused midway and toggles play', async () => {
    const fake = await setup({ chapterId: '01-india-antiga', status: 'paused', positionMs: 60_000 });
    await render(wrap(<MiniPlayer />));
    expect(screen.getByText('1. A Índia do século V a.C.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('mini-player-toggle'));
    expect(fake.player.play).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('mini-player-toggle'));
    expect(fake.player.pause).toHaveBeenCalled();
  });
});

describe('progress with chapters', () => {
  it('counts heard chapters', async () => {
    await setup({});
    await mockServices.listening.markHeard('01-india-antiga', 540);
    await render(wrap(<ProgressScreen />));
    expect((await screen.findByTestId('stat-chapters')).props.children).toBe('1');
  });
});
