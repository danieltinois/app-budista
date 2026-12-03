import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ScrollView } from 'react-native';

import type { HistoryChapter } from '@/modules/content/api';
import { ThemeProvider } from '@/modules/ui/api';
import { Transcript } from '@/screens/audiobook/transcript';

const chapter: HistoryChapter = {
  id: 'c',
  partId: 'p',
  order: 1,
  title: 'T',
  summary: 's',
  review: 'pending',
  sources: ['Fonte'],
  durationMs: 300_000,
  audio: 'a',
  paragraphs: [0, 1, 2, 3].map((i) => ({ text: `Parágrafo ${i}`, startMs: i * 60_000 })),
};

let scrollTo: jest.SpyInstance;
let now = 0;

beforeEach(() => {
  now = 1_000_000;
  jest.spyOn(Date, 'now').mockImplementation(() => now);
  scrollTo = jest.spyOn(ScrollView.prototype as unknown as { scrollTo: () => void }, 'scrollTo').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

async function show(current: number) {
  return render(
    <ThemeProvider scheme="light">
      <Transcript chapter={chapter} current={current} onSeek={() => undefined} />
    </ThemeProvider>,
  );
}

async function layOut() {
  for (let i = 0; i < 4; i++) {
    await fireEvent(screen.getByTestId(`paragraph-wrap-${i}`), 'layout', { nativeEvent: { layout: { x: 0, y: i * 200, width: 300, height: 180 } } });
  }
}

const rerenderAt = (r: Awaited<ReturnType<typeof show>>, current: number) =>
  act(async () =>
    r.rerender(
      <ThemeProvider scheme="light">
        <Transcript chapter={chapter} current={current} onSeek={() => undefined} />
      </ThemeProvider>,
    ),
  );

describe('transcript follow', () => {
  it('follows the paragraph being read', async () => {
    const r = await show(0);
    await layOut();
    scrollTo.mockClear();
    await rerenderAt(r, 1);
    expect(scrollTo).toHaveBeenCalledWith({ y: 176, animated: true });
  });

  it('lets the listener browse: no snapping back while they scroll', async () => {
    const r = await show(0);
    await layOut();
    await fireEvent(screen.getByTestId('transcript'), 'scrollBeginDrag');
    scrollTo.mockClear();
    await rerenderAt(r, 1);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('follows again a few seconds after the listener stops scrolling', async () => {
    const r = await show(0);
    await layOut();
    await fireEvent(screen.getByTestId('transcript'), 'scrollBeginDrag');
    await fireEvent(screen.getByTestId('transcript'), 'scrollEndDrag');
    now += 8_000;
    scrollTo.mockClear();
    await rerenderAt(r, 2);
    expect(scrollTo).toHaveBeenCalledWith({ y: 376, animated: true });
  });
});
