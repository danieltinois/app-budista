import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Quote } from '@/modules/content/api';
import type { Feedback } from '@/modules/lesson-engine/api';
import { Button, Card, CloseIcon, FlameIcon, fonts, ProgressBar, SheetIn, SourceLine, Txt, useTheme } from '@/modules/ui/api';

export function LessonHeader({ progress, label, onClose }: { progress: number; label: string; onClose: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 24, paddingTop: 10 }}>
      <Pressable testID="lesson-close" accessibilityRole="button" accessibilityLabel="Fechar lição" onPress={onClose} hitSlop={12}>
        <CloseIcon color={colors.faint} />
      </Pressable>
      <ProgressBar value={progress} testID="lesson-progress" />
      <View style={{ backgroundColor: colors.honeyTint, borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10 }}>
        <Txt variant="caption" color="honeyText" style={{ fontFamily: fonts.sansExtraBold }} testID="lesson-step">
          {label}
        </Txt>
      </View>
    </View>
  );
}

const aiNote = 'Tradução para o português feita por IA, revisão pendente';

/** Canonical passage with its source; AI translations awaiting review say so. */
export function QuoteCard({ quote, size = 'large', reviewPending }: { quote: Quote; size?: 'large' | 'small'; reviewPending?: boolean }) {
  // Dialogues already carry their own quotation marks.
  const text = quote.text.startsWith('“') ? quote.text : `“${quote.text}”`;
  return (
    <Card tone="quote" style={{ gap: 12, padding: 20 }}>
      <Txt variant="quote" style={size === 'large' ? { fontSize: 24, lineHeight: 31 } : { fontSize: 19, lineHeight: 26 }} testID="quote-text">
        {text}
      </Txt>
      <SourceLine reference={quote.source.ref} detail={`${quote.source.translator} · CC0`} />
      {reviewPending ? (
        <Txt variant="caption" color="faint" style={{ fontSize: 12 }} testID="quote-ai-note">
          {aiNote}
        </Txt>
      ) : null}
    </Card>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return <Txt variant="label">{children}</Txt>;
}

/** Bottom actions. The lesson screen leaves the bottom safe area to its footers. */
export function Footer({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return <View style={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: insets.bottom + 16, gap: 6 }}>{children}</View>;
}

/** Gentle feedback: a wrong answer explains and moves on. */
export function FeedbackSheet({ feedback, onContinue }: { feedback: Feedback; onContinue: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <SheetIn>
      <View
        testID={feedback.correct ? 'feedback-correct' : 'feedback-gentle'}
        style={{
          backgroundColor: colors.surface,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          paddingHorizontal: 24,
          paddingTop: 22,
          paddingBottom: insets.bottom + 16,
          gap: 12,
          shadowColor: colors.lockedDeep,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.7,
          shadowRadius: 20,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <FlameIcon size={24} color={feedback.correct ? colors.accent : colors.honey} />
          <Txt variant="title" style={{ fontSize: 21, lineHeight: 26, flex: 1 }}>
            {feedback.correct ? 'Isso mesmo.' : 'Quase. Tudo bem errar por aqui.'}
          </Txt>
        </View>
        {!feedback.correct && (
          <Txt variant="bodyStrong" color="accentDeep" testID="feedback-answer">
            {feedback.correctAnswer.includes('\n') ? `A resposta é:\n${feedback.correctAnswer}` : `A resposta é: ${feedback.correctAnswer}`}
          </Txt>
        )}
        <Txt variant="body" style={{ fontSize: 15, lineHeight: 22 }}>
          {feedback.explanation}
        </Txt>
        <Button label="Continuar" onPress={onContinue} testID="feedback-continue" />
    </View>
    </SheetIn>
  );
}
