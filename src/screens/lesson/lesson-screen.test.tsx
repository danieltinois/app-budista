import { fireEvent, render, screen } from '@testing-library/react-native';

import { createTestClock, createTestDatabase } from '../../../test/sqlite';
import LessonScreen from '@/app/licao/[id]';
import { ThemeProvider } from '@/modules/ui/api';
import { createServices, type Services } from '@/services';

let mockServices: Services;

jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  useLocalSearchParams: () => ({ id: 'u1-l1-dukkha' }),
}));
jest.mock('@/services/provider', () => ({
  useServices: () => ({ ...mockServices, audio: { playBell: jest.fn(), startBackground: jest.fn(), stopBackground: jest.fn(), endSession: jest.fn() } }),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View, useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) };
});
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

beforeEach(async () => {
  mockServices = await createServices(createTestDatabase(), createTestClock('2026-12-02T10:00:00'));
});

describe('lesson screen', () => {
  it('advances on every "Continuar" and reaches the first question (regression: crash v0.1.0)', async () => {
    await render(
      <ThemeProvider scheme="light">
        <LessonScreen />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('reading-title')).toHaveTextContent('Uma palavra difícil de traduzir');
    await fireEvent.press(screen.getByTestId('reading-continue'));
    expect(screen.getByTestId('reading-title')).toHaveTextContent('A primeira nobre verdade');
    await fireEvent.press(screen.getByTestId('reading-continue'));
    expect(screen.getByTestId('exercise-prompt')).toHaveTextContent('Segundo o trecho, qual destes é citado como sofrimento?');
    expect(screen.getByTestId('lesson-step')).toHaveTextContent('3 de 6');
  });

  it('shows gentle feedback after a wrong answer and moves on', async () => {
    await render(
      <ThemeProvider scheme="light">
        <LessonScreen />
      </ThemeProvider>,
    );
    await fireEvent.press(screen.getByTestId('reading-continue'));
    await fireEvent.press(screen.getByTestId('reading-continue'));
    await fireEvent.press(screen.getByLabelText('Ter amigos por perto'));
    await fireEvent.press(screen.getByTestId('check'));
    expect(screen.getByTestId('feedback-gentle')).toBeTruthy();
    expect(screen.getByTestId('feedback-answer')).toHaveTextContent('A resposta é: Não conseguir o que se deseja');
    await fireEvent.press(screen.getByTestId('feedback-continue'));
    expect(screen.getByTestId('lesson-step')).toHaveTextContent('4 de 6');
    // Every canonical quote of an AI translation says the review is pending (CLAUDE.md).
    expect(screen.getByTestId('quote-ai-note')).toHaveTextContent('Tradução para o português feita por IA, revisão pendente');
  });
});
