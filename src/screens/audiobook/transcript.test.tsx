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
  await fireEvent(screen.getByTestId('transcript'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 400 } } });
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

  it('stays where the listener scrolled to, however long they read there', async () => {
    const r = await show(0);
    await layOut();
    await fireEvent(screen.getByTestId('transcript'), 'scrollBeginDrag');
    await fireEvent(screen.getByTestId('transcript'), 'scrollEndDrag', { nativeEvent: { contentOffset: { x: 0, y: 600 } } });
    now += 60_000;
    scrollTo.mockClear();
    await rerenderAt(r, 1);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('follows again once the listener scrolls back to the paragraph being read', async () => {
    const r = await show(0);
    await layOut();
    await fireEvent(screen.getByTestId('transcript'), 'scrollBeginDrag');
    await fireEvent(screen.getByTestId('transcript'), 'scrollEndDrag', { nativeEvent: { contentOffset: { x: 0, y: 600 } } });
    await fireEvent(screen.getByTestId('transcript'), 'scrollBeginDrag');
    await fireEvent(screen.getByTestId('transcript'), 'scrollEndDrag', { nativeEvent: { contentOffset: { x: 0, y: 0 } } });
    scrollTo.mockClear();
    await rerenderAt(r, 1);
    expect(scrollTo).toHaveBeenCalledWith({ y: 176, animated: true });
  });

  it('follows again when the listener taps a paragraph', async () => {
    const r = await show(0);
    await layOut();
    await fireEvent(screen.getByTestId('transcript'), 'scrollBeginDrag');
    await fireEvent(screen.getByTestId('transcript'), 'scrollEndDrag', { nativeEvent: { contentOffset: { x: 0, y: 600 } } });
    await fireEvent.press(screen.getByTestId('paragraph-3'));
    scrollTo.mockClear();
    await rerenderAt(r, 3);
    expect(scrollTo).toHaveBeenCalledWith({ y: 576, animated: true });
  });

  it("does not take the app's own scrolling for the listener's", async () => {
    const r = await show(0);
    await layOut();
    await rerenderAt(r, 1);
    // iOS reports the end of a programmatic animated scroll as a momentum end.
    await fireEvent(screen.getByTestId('transcript'), 'momentumScrollEnd', { nativeEvent: { contentOffset: { x: 0, y: 176 } } });
    scrollTo.mockClear();
    await rerenderAt(r, 3);
    expect(scrollTo).toHaveBeenCalledWith({ y: 576, animated: true });
  });

  it('follows again when the paragraph being read is back in view with its top hidden', async () => {
    const r = await show(1);
    await layOut();
    await fireEvent(screen.getByTestId('transcript'), 'scrollBeginDrag');
    await fireEvent(screen.getByTestId('transcript'), 'scrollEndDrag', { nativeEvent: { contentOffset: { x: 0, y: 700 } } });
    // Paragraph 1 spans 200-380: back with its first 60 px under the header.
    await fireEvent(screen.getByTestId('transcript'), 'scrollBeginDrag');
    await fireEvent(screen.getByTestId('transcript'), 'scrollEndDrag', { nativeEvent: { contentOffset: { x: 0, y: 260 } } });
    scrollTo.mockClear();
    await rerenderAt(r, 2);
    expect(scrollTo).toHaveBeenCalledWith({ y: 376, animated: true });
  });

  it('ignores the end of its own scroll when the paragraph changed meanwhile', async () => {
    const r = await show(3);
    await layOut();
    await rerenderAt(r, 0);
    // The earlier animated scroll (to paragraph 3) ends after reading moved to paragraph 0.
    await fireEvent(screen.getByTestId('transcript'), 'momentumScrollEnd', { nativeEvent: { contentOffset: { x: 0, y: 576 } } });
    scrollTo.mockClear();
    await rerenderAt(r, 1);
    expect(scrollTo).toHaveBeenCalledWith({ y: 176, animated: true });
  });
});
