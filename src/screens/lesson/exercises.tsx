import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, type ScrollViewInstance, TextInput, View } from 'react-native';

import type {
  MatchExercise,
  MultipleChoiceExercise,
  OrderExercise,
  ReadingExercise,
  ReflectionExercise,
} from '@/modules/content/api';
import type { Answer, Feedback } from '@/modules/lesson-engine/api';
import { AnimatedView, Button, Chip, type ChipState, EnterSoftly, feel, fonts, SmallLockIcon, Txt, useSoftPress, useTheme } from '@/modules/ui/api';
import { shuffled } from '@/screens/copy';

import { FeedbackSheet, Footer, QuoteCard, SectionLabel } from './parts';

type Gradable<E> = {
  exercise: E;
  feedback: Feedback | null;
  onAnswer: (answer: Answer) => void;
  onNext: () => void;
  reviewPending?: boolean;
};

function Body({ children, followKey }: { children: React.ReactNode; followKey?: number }) {
  const ref = useRef<ScrollViewInstance>(null);
  // When content grows at the bottom (e.g. ordering), keep the newest part in view.
  useEffect(() => {
    if (followKey) ref.current?.scrollToEnd({ animated: true });
  }, [followKey]);
  return (
    <ScrollView ref={ref} contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 26, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      <EnterSoftly style={{ gap: 16 }}>{children}</EnterSoftly>
    </ScrollView>
  );
}

export function ReadingStep({ exercise, onNext, reviewPending }: { exercise: ReadingExercise; onNext: () => void; reviewPending?: boolean }) {
  return (
    <>
      <Body>
        <Txt variant="title" testID="reading-title">
          {exercise.title}
        </Txt>
        <Txt variant="body">{exercise.body}</Txt>
        {exercise.quote && <QuoteCard quote={exercise.quote} size="small" reviewPending={reviewPending} />}
      </Body>
      <Footer>
        <Button label="Continuar" onPress={onNext} testID="reading-continue" />
      </Footer>
    </>
  );
}

function OptionRow({ label, state, onPress, disabled }: { label: string; state: 'default' | 'selected' | 'correct' | 'wrong'; onPress: () => void; disabled: boolean }) {
  const { colors } = useTheme();
  const soft = useSoftPress();
  const look = {
    default: { bg: colors.surface, border: colors.line, shadow: colors.lockedDeep, radio: colors.faint, text: colors.ink, w: 1.5 },
    selected: { bg: colors.glow1, border: colors.accent, shadow: colors.accentDeep, radio: colors.accent, text: colors.accentDeep, w: 2 },
    correct: { bg: colors.glow1, border: colors.accent, shadow: colors.accentDeep, radio: colors.accent, text: colors.accentDeep, w: 2 },
    wrong: { bg: colors.honeyTint, border: colors.honey, shadow: colors.honey, radio: colors.honey, text: colors.ink, w: 2 },
  }[state];
  const filled = state !== 'default';
  return (
    <AnimatedView style={soft.style}>
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={label}
        accessibilityState={{ selected: state === 'selected', disabled }}
        disabled={disabled}
        onPressIn={soft.onPressIn}
        onPressOut={soft.onPressOut}
        onPress={() => {
          feel.tap();
          onPress();
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingVertical: 15,
          paddingHorizontal: 16,
          borderRadius: 18,
          backgroundColor: look.bg,
          borderColor: look.border,
          borderWidth: look.w,
          shadowColor: look.shadow,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 1,
          shadowRadius: 0,
        }}
      >
        <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: filled ? 6 : 1.5, borderColor: look.radio }} />
        <Txt variant="bodyStrong" style={{ flex: 1, color: look.text, fontFamily: filled ? fonts.sansExtraBold : fonts.sansBold }}>
          {label}
        </Txt>
      </Pressable>
    </AnimatedView>
  );
}

export function ChoiceStep({ exercise, feedback, onAnswer, onNext, reviewPending }: Gradable<MultipleChoiceExercise>) {
  const options = useMemo(() => shuffled(exercise.options, exercise.id), [exercise]);
  const [chosen, setChosen] = useState<string | null>(null);
  const right = exercise.options[exercise.answerIndex];
  return (
    <>
      <Body>
        {exercise.quote && (
          <>
            <SectionLabel>Leia com calma</SectionLabel>
            <QuoteCard quote={exercise.quote} reviewPending={reviewPending} />
          </>
        )}
        <Txt variant="heading" style={{ fontSize: 19, lineHeight: 25, marginTop: 6 }} testID="exercise-prompt">
          {exercise.prompt}
        </Txt>
        <View style={{ gap: 10 }}>
          {options.map((o) => {
            let state: 'default' | 'selected' | 'correct' | 'wrong' = chosen === o ? 'selected' : 'default';
            if (feedback) state = o === right ? 'correct' : o === chosen ? 'wrong' : 'default';
            return <OptionRow key={o} label={o} state={state} disabled={!!feedback} onPress={() => setChosen(o)} />;
          })}
        </View>
      </Body>
      {feedback ? (
        <FeedbackSheet feedback={feedback} onContinue={onNext} />
      ) : (
        <Footer>
          <Button label="Verificar" quiet disabled={!chosen} onPress={() => chosen && onAnswer({ type: 'multiple-choice', option: chosen })} testID="check" />
        </Footer>
      )}
    </>
  );
}

export function MatchStep({ exercise, feedback, onAnswer, onNext }: Gradable<MatchExercise>) {
  const terms = useMemo(() => shuffled(exercise.pairs.map((p) => p.term), `${exercise.id}:t`), [exercise]);
  const meanings = useMemo(() => shuffled(exercise.pairs.map((p) => p.meaning), `${exercise.id}:m`), [exercise]);
  const [selected, setSelected] = useState<string | null>(null);
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const paired = new Set(Object.values(pairs));
  const rightMeaning = Object.fromEntries(exercise.pairs.map((p) => [p.term, p.meaning]));

  function tapTerm(term: string) {
    if (feedback) return;
    if (pairs[term]) {
      const next = { ...pairs };
      delete next[term];
      setPairs(next);
      setSelected(term);
      return;
    }
    setSelected(selected === term ? null : term);
  }
  function tapMeaning(meaning: string) {
    if (feedback) return;
    const owner = Object.keys(pairs).find((t) => pairs[t] === meaning);
    if (!selected) {
      if (owner) {
        const next = { ...pairs };
        delete next[owner];
        setPairs(next);
      }
      return;
    }
    const next = { ...pairs };
    if (owner) delete next[owner];
    next[selected] = meaning;
    setPairs(next);
    setSelected(null);
  }
  const termState = (t: string): ChipState => {
    if (feedback) return pairs[t] === rightMeaning[t] ? 'correct' : 'wrong';
    if (selected === t) return 'selected';
    return pairs[t] ? 'paired' : 'default';
  };
  const meaningState = (m: string): ChipState => {
    const owner = Object.keys(pairs).find((t) => pairs[t] === m);
    if (feedback) return owner && rightMeaning[owner] === m ? 'correct' : 'wrong';
    return paired.has(m) ? 'paired' : 'default';
  };
  // Each pair gets a number shown on both pieces, so it is clear what goes with what.
  const pairNumber: Record<string, number> = {};
  terms.filter((t) => pairs[t]).forEach((t, i) => {
    pairNumber[t] = i + 1;
    pairNumber[pairs[t]] = i + 1;
  });
  const complete = Object.keys(pairs).length === exercise.pairs.length;
  return (
    <>
      <Body>
        <SectionLabel>Associe</SectionLabel>
        <Txt variant="heading" testID="exercise-prompt">
          {exercise.prompt}
        </Txt>
        <Txt variant="caption">Toque num termo e depois no significado.</Txt>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1, gap: 10 }}>
            {terms.map((t) => (
              <Chip key={t} label={t} pali badge={pairNumber[t]} state={termState(t)} onPress={() => tapTerm(t)} testID={`term-${t}`} />
            ))}
          </View>
          <View style={{ flex: 1, gap: 10 }}>
            {meanings.map((m) => (
              <Chip key={m} label={m} badge={pairNumber[m]} state={meaningState(m)} onPress={() => tapMeaning(m)} testID={`meaning-${m}`} />
            ))}
          </View>
        </View>
      </Body>
      {feedback ? (
        <FeedbackSheet feedback={feedback} onContinue={onNext} />
      ) : (
        <Footer>
          <Button label="Verificar" quiet disabled={!complete} onPress={() => onAnswer({ type: 'match', pairs })} testID="check" />
        </Footer>
      )}
    </>
  );
}

export function OrderStep({ exercise, feedback, onAnswer, onNext }: Gradable<OrderExercise>) {
  const { colors } = useTheme();
  const pool = useMemo(() => shuffled(exercise.items, exercise.id), [exercise]);
  const [chosen, setChosen] = useState<string[]>([]);
  const remaining = pool.filter((i) => !chosen.includes(i));
  return (
    <>
      <Body followKey={chosen.length}>
        <SectionLabel>Ordene</SectionLabel>
        <Txt variant="heading" testID="exercise-prompt">
          {exercise.prompt}
        </Txt>
        <View style={{ backgroundColor: colors.quoteBg, borderRadius: 22, padding: 14, gap: 8 }} testID="order-chosen">
          {chosen.map((item, i) => {
            const ok = feedback ? exercise.items[i] === item : null;
            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityLabel={`${i + 1}. ${item}`}
                disabled={!!feedback}
                onPress={() => {
                  feel.tap();
                  setChosen(chosen.filter((c) => c !== item));
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: ok === false ? colors.honeyTint : colors.surface,
                  borderRadius: 14,
                  paddingVertical: 10,
                  paddingLeft: 10,
                  paddingRight: 12,
                }}
              >
                <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: ok === false ? colors.honey : colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                  <Txt variant="caption" color="onAccent" style={{ fontFamily: fonts.sansBlack, fontSize: 14 }}>
                    {String(i + 1)}
                  </Txt>
                </View>
                <Txt variant="bodyStrong" style={{ fontSize: 15 }}>
                  {item}
                </Txt>
              </Pressable>
            );
          })}
          {remaining.length > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.trail, paddingVertical: 10, paddingHorizontal: 10 }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: colors.locked, alignItems: 'center', justifyContent: 'center' }}>
                <Txt variant="caption" style={{ fontFamily: fonts.sansBlack, fontSize: 14 }}>
                  {String(chosen.length + 1)}
                </Txt>
              </View>
              <Txt variant="body" color="faint" style={{ fontSize: 15 }}>
                próximo…
              </Txt>
            </View>
          )}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {remaining.map((item) => (
            <Chip key={item} label={item} round onPress={() => !feedback && setChosen([...chosen, item])} testID={`order-item-${item}`} style={{ minHeight: 0 }} />
          ))}
        </View>
      </Body>
      {feedback ? (
        <FeedbackSheet feedback={feedback} onContinue={onNext} />
      ) : (
        <Footer>
          <Button label="Verificar" quiet disabled={remaining.length > 0} onPress={() => onAnswer({ type: 'order', items: chosen })} testID="check" />
        </Footer>
      )}
    </>
  );
}

export function ReflectionStep({ exercise, onSave }: { exercise: ReflectionExercise; onSave: (text: string) => void }) {
  const { colors } = useTheme();
  const [text, setText] = useState('');
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <Body>
        <SectionLabel>Reflexão</SectionLabel>
        <Txt variant="title" style={{ fontSize: 23, lineHeight: 30 }} testID="exercise-prompt">
          {exercise.prompt}
        </Txt>
        <TextInput
          testID="reflection-input"
          accessibilityLabel="Sua reflexão"
          multiline
          value={text}
          onChangeText={setText}
          placeholder="Escreva com calma, do seu jeito…"
          placeholderTextColor={colors.faint}
          style={{
            minHeight: 170,
            backgroundColor: colors.surface,
            borderRadius: 20,
            borderWidth: 1.5,
            borderColor: colors.line,
            padding: 16,
            fontFamily: fonts.sans,
            fontSize: 16,
            lineHeight: 24,
            color: colors.ink,
            textAlignVertical: 'top',
          }}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <SmallLockIcon color={colors.faint} />
          <Txt variant="caption" style={{ flex: 1 }}>
            {exercise.hint ?? 'Fica só no seu diário, neste aparelho.'}
          </Txt>
        </View>
      </Body>
      <Footer>
        <Button label="Salvar no diário" disabled={text.trim() === ''} onPress={() => onSave(text)} testID="reflection-save" />
        <Button label="Pular por agora" kind="ghost" onPress={() => onSave('')} testID="reflection-skip" />
      </Footer>
    </KeyboardAvoidingView>
  );
}
