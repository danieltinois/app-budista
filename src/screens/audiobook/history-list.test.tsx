import { render, screen } from '@testing-library/react-native';

import { createTestClock, createTestDatabase } from '../../../test/sqlite';
import HistoryScreen from '@/app/(tabs)/historia';
import type { ContentService, HistoryChapter } from '@/modules/content/api';
import { ThemeProvider } from '@/modules/ui/api';
import { createServices, type Services } from '@/services';

let mockServices: Services;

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

/** The real content, with chapter 1 as if narrated (3 paragraphs, 9 minutes). */
function narratedContent(real: ContentService): ContentService {
  const narrate = (c: HistoryChapter): HistoryChapter =>
    c.id === '01-india-antiga'
      ? { ...c, audio: 'history-01', durationMs: 540_000, paragraphs: c.paragraphs.map((p, i) => ({ ...p, startMs: i * 60_000 })) }
      : c;
  return {
    ...real,
    listChapters: () => real.listChapters().map(narrate),
    getChapter: (id) => {
      const c = real.getChapter(id);
      return c && narrate(c);
    },
  };
}

beforeEach(async () => {
  const services = await createServices(createTestDatabase(), createTestClock('2026-12-03T10:00:00Z'));
  mockServices = { ...services, content: narratedContent(services.content) };
});

async function renderList() {
  await render(
    <ThemeProvider scheme="light">
      <HistoryScreen />
    </ThemeProvider>,
  );
}

describe('history list', () => {
  it('shows the five parts and the heard count', async () => {
    await renderList();
    expect(await screen.findByText('0 de 24 capítulos ouvidos · narrado por voz de IA')).toBeTruthy();
    for (const title of ['Origens', 'O budismo antigo na Índia', 'Os grandes caminhos', 'A viagem pela Ásia', 'O mundo moderno']) {
      expect(screen.getByText(new RegExp(title))).toBeTruthy();
    }
  });

  it('shows a narrated chapter with its duration, not heard yet', async () => {
    await renderList();
    const row = await screen.findByTestId('chapter-01-india-antiga');
    expect(row.props.accessibilityLabel).toBe('1. A Índia do século V a.C., 9 min, não ouvido');
    expect(screen.queryByText('Continuar ouvindo')).toBeNull();
  });

  it('shows chapters without narration as "Em breve" and disabled', async () => {
    await renderList();
    const row = await screen.findByTestId('chapter-02-nascimento-juventude');
    expect(row.props.accessibilityState).toMatchObject({ disabled: true });
    expect(row.props.accessibilityLabel).toContain('em breve');
  });

  it('offers to continue the chapter in progress', async () => {
    await mockServices.listening.savePosition('01-india-antiga', 60_000);
    await renderList();
    expect(await screen.findByText('Continuar ouvindo')).toBeTruthy();
    const row = screen.getByTestId('chapter-01-india-antiga');
    expect(row.props.accessibilityLabel).toContain('em andamento');
  });
});
