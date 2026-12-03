import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import type { Answer } from '@/modules/lesson-engine/api';
import { feel, Screen } from '@/modules/ui/api';
import { DoneStep, PracticeStep } from '@/screens/lesson/ending';
import { ChoiceStep, MatchStep, OrderStep, ReadingStep, ReflectionStep } from '@/screens/lesson/exercises';
import { LessonHeader } from '@/screens/lesson/parts';
import { useServices } from '@/services/provider';

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lessons } = useServices();
  const [run] = useState(() => lessons.start(id));
  // The run is a mutable engine object: keep its current step in React state so
  // every transition re-renders (the React Compiler would otherwise cache run.step()).
  const [step, setStep] = useState(() => run.step());
  const sync = () => setStep(run.step());
  const close = () => router.back();

  const answer = (a: Answer) => {
    const feedback = run.answer(a);
    if (feedback.correct) feel.correct();
    else feel.gentle();
    sync();
  };
  const next = () => {
    run.next();
    sync();
  };

  if (step.kind === 'done') {
    return (
      <Screen edges={['top']}>
        <DoneStep nextLessonId={step.nextLessonId} onBack={close} />
      </Screen>
    );
  }

  if (step.kind === 'practice') {
    return (
      <Screen edges={['top']}>
        <LessonHeader progress={1} label="Prática" onClose={close} />
        <PracticeStep
          practice={step.practice}
          onFinish={async (elapsed) => {
            await run.finishPractice(elapsed);
            sync();
          }}
        />
      </Screen>
    );
  }

  const { exercise, index, total, feedback } = step;
  const reviewPending = run.lesson.review === 'pending';
  const common = { feedback, onAnswer: answer, onNext: next, reviewPending };
  return (
    <Screen edges={['top']}>
      <LessonHeader progress={(index + (feedback ? 1 : 0)) / (total + 1)} label={`${index + 1} de ${total}`} onClose={close} />
      {exercise.type === 'reading' && (
        <ReadingStep key={exercise.id} exercise={exercise} onNext={next} reviewPending={reviewPending} />
      )}
      {exercise.type === 'multiple-choice' && <ChoiceStep key={exercise.id} exercise={exercise} {...common} />}
      {exercise.type === 'match' && <MatchStep key={exercise.id} exercise={exercise} {...common} />}
      {exercise.type === 'order' && <OrderStep key={exercise.id} exercise={exercise} {...common} />}
      {exercise.type === 'reflection' && (
        <ReflectionStep
          key={exercise.id}
          exercise={exercise}
          onSave={async (text) => {
            await run.saveReflection(text);
            next();
          }}
        />
      )}
    </Screen>
  );
}
