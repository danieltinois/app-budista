import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { createTestClock, createTestDatabase } from '../../../test/sqlite';
import ChapterPlayer from '@/app/historia/[id]';
import type { AudiobookPlayer, PlayerSnapshot, Rate } from '@/modules/audiobook/api';
import type { ContentService, HistoryChapter } from '@/modules/content/api';
import { ThemeProvider } from '@/modules/ui/api';
import { createServices, type Services } from '@/services';

let mockServices: Services & { audiobook: AudiobookPlayer };
let mockChapterId = '01-india-antiga';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: mockChapterId }),
}));
jest.mock('@/services/provider', () => ({ useServices: () => mockServices }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});

/** Records calls and lets the test drive the snapshot, like the real player does. */
function fakePlayer() {
  let snap: PlayerSnapshot = {
    chapterId: null,
    status: 'idle',
    positionMs: 0,
    durationMs: 540_000,
    paragraphIndex: 0,
    rate: 1,
    sleepEndsAt: null,
    sleepMinutes: null,
  };
  const listeners = new Set<(s: PlayerSnapshot) => void>();
  const set = (change: Partial<PlayerSnapshot>) => {
    snap = { ...snap, ...change };
    listeners.forEach((l) => l(snap));
  };
  const player = {
    load: jest.fn(async (id: string) => set({ chapterId: id, status: 'paused' })),
    play: jest.fn(() => set({ status: 'playing' })),
    pause: jest.fn(() => set({ status: 'paused' })),
    seekBy: jest.fn(),
    seekToParagraph: jest.fn(),
    setRate: jest.fn((r: Rate) => set({ rate: r })),
    setSleepTimer: jest.fn((m: 15 | 30 | null) => set({ sleepEndsAt: m === null ? null : 1, sleepMinutes: m })),
    close: jest.fn(async () => undefined),
    onAppBackground: jest.fn(async () => undefined),
    snapshot: () => snap,
    subscribe: (l: (s: PlayerSnapshot) => void) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
  return { player, set };
}

function narrated(real: ContentService): ContentService {
  const narrate = (c: HistoryChapter): HistoryChapter =>
    c.id === '01-india-antiga'
      ? { ...c, audio: 'history-01', durationMs: 540_000, paragraphs: c.paragraphs.map((p, i) => ({ ...p, startMs: i * 60_000 })) }
      : c;
  return { ...real, listChapters: () => real.listChapters().map(narrate), getChapter: (id) => {
    const c = real.getChapter(id);
    return c && narrate(c);
  } };
}

let fake: ReturnType<typeof fakePlayer>;

beforeEach(async () => {
  mockChapterId = '01-india-antiga';
  const services = await createServices(createTestDatabase(), createTestClock('2026-12-03T10:00:00Z'));
  fake = fakePlayer();
  mockServices = { ...services, content: narrated(services.content), audiobook: fake.player as unknown as AudiobookPlayer };
});

async function renderPlayer() {
  await render(
    <ThemeProvider scheme="light">
      <ChapterPlayer />
    </ThemeProvider>,
  );
}

describe('chapter player', () => {
  it('loads the chapter resuming where it stopped', async () => {
    await renderPlayer();
    expect(fake.player.load).toHaveBeenCalledWith('01-india-antiga', { resume: true });
    expect(screen.getByText('A Índia do século V a.C.')).toBeTruthy();
  });

  it('highlights the paragraph being read and seeks when one is tapped', async () => {
    await renderPlayer();
    await act(async () => fake.set({ paragraphIndex: 1 }));
    expect(screen.getByTestId('paragraph-1').props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId('paragraph-0').props.accessibilityState).toMatchObject({ selected: false });
    await fireEvent.press(screen.getByTestId('paragraph-2'));
    expect(fake.player.seekToParagraph).toHaveBeenCalledWith(2);
  });

  it('plays and pauses', async () => {
    await renderPlayer();
    await fireEvent.press(screen.getByTestId('player-toggle'));
    expect(fake.player.play).toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('player-toggle'));
    expect(fake.player.pause).toHaveBeenCalled();
  });

  it('skips 15 s back and forward', async () => {
    await renderPlayer();
    await fireEvent.press(screen.getByTestId('player-back-15'));
    await fireEvent.press(screen.getByTestId('player-forward-15'));
    expect(fake.player.seekBy.mock.calls).toEqual([[-15_000], [15_000]]);
  });

  it('cycles the speed 1 → 1,25 → 1,5 → 0,8 → 1', async () => {
    await renderPlayer();
    for (let i = 0; i < 4; i++) await fireEvent.press(screen.getByTestId('player-speed'));
    expect(fake.player.setRate.mock.calls.map(([r]) => r)).toEqual([1.25, 1.5, 0.8, 1]);
  });

  it('cycles the sleep timer off → 15 → 30 → off', async () => {
    await renderPlayer();
    for (let i = 0; i < 3; i++) await fireEvent.press(screen.getByTestId('player-sleep'));
    expect(fake.player.setSleepTimer.mock.calls.map(([m]) => m)).toEqual([15, 30, null]);
  });

  it('shows a timer armed before the player was reopened, and moves on from it', async () => {
    await renderPlayer();
    await act(async () => fake.set({ sleepEndsAt: 1, sleepMinutes: 15 }));
    expect(screen.getByText('☾ 15 min')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('player-sleep'));
    expect(fake.player.setSleepTimer).toHaveBeenLastCalledWith(30);
  });

  it('shows the AI notice and the sources', async () => {
    await renderPlayer();
    expect(screen.getByText('Narrado por voz de IA · roteiro com revisão pendente')).toBeTruthy();
    expect(screen.getByText(/Gethin, Rupert/)).toBeTruthy();
  });

  it('shows the end of the chapter, counted as practice', async () => {
    await renderPlayer();
    await act(async () => fake.set({ status: 'ended', positionMs: 540_000 }));
    expect(screen.getByText('Capítulo ouvido')).toBeTruthy();
    expect(screen.getByText('Conta como dia de prática.')).toBeTruthy();
    // Chapter 2 is not narrated yet, so the way out is back to the list.
    expect(screen.getByTestId('chapter-done-back')).toBeTruthy();
    expect(screen.queryByTestId('chapter-done-next')).toBeNull();
  });

  it('starts a heard chapter over when it is opened again', async () => {
    fake.set({ chapterId: '01-india-antiga', status: 'ended', positionMs: 540_000 });
    await renderPlayer();
    expect(fake.player.load).toHaveBeenCalledWith('01-india-antiga', { resume: true });
    expect(screen.queryByText('Capítulo ouvido')).toBeNull();
  });

  it('shows "Em breve" without controls for a chapter not narrated yet', async () => {
    mockChapterId = '02-nascimento-juventude';
    await renderPlayer();
    expect(screen.getByText('Em breve')).toBeTruthy();
    expect(screen.queryByTestId('player-toggle')).toBeNull();
    expect(fake.player.load).not.toHaveBeenCalled();
  });
});
