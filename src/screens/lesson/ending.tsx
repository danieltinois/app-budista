import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import type { Practice } from '@/modules/content/api';
import { BloomingLotus, Button, Card, feel, fonts, LotusIcon, Orb, Pill, Txt, useTheme } from '@/modules/ui/api';
import { useServices } from '@/services/provider';
import { clock } from '@/screens/copy';

import { Footer, SectionLabel } from './parts';

/** Short guided practice that closes a lesson. "Terminar" ends early without guilt. */
export function PracticeStep({ practice, onFinish }: { practice: Practice; onFinish: (elapsedSeconds: number) => void }) {
  useKeepAwake();
  const { meditation, audio } = useServices();
  const { colors } = useTheme();
  const timer = useMemo(() => meditation.createTimer(practice.durationSeconds), [meditation, practice]);
  // Snapshot in state (not derived from the mutable timer) so every tick re-renders.
  const [snap, setSnap] = useState(() => timer.snapshot(Date.now()));
  const finished = useRef(false);
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  useEffect(() => {
    timer.start(Date.now());
    const id = setInterval(() => {
      const current = timer.snapshot(Date.now());
      setSnap(current);
      if (current.status === 'finished' && !finished.current) {
        finished.current = true;
        audio.playBell();
        onFinishRef.current(practice.durationSeconds);
      }
    }, 250);
    return () => {
      clearInterval(id);
      audio.endSession();
    };
  }, [timer, audio, practice]);

  const perStep = practice.durationSeconds / practice.steps.length;
  const stepIndex = Math.min(practice.steps.length - 1, Math.floor(snap.elapsedSeconds / perStep));

  function finish(elapsed: number) {
    if (finished.current) return;
    finished.current = true;
    onFinish(elapsed);
  }

  return (
    <>
      <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 24, paddingTop: 20 }}>
        <SectionLabel>Prática</SectionLabel>
        <Txt variant="title" center style={{ marginTop: 4 }}>
          {practice.title}
        </Txt>
        <View style={{ marginTop: 28 }}>
          <Orb size={260} core={140} breathing>
            <Txt variant="number" color="onNode" style={{ fontSize: 34, lineHeight: 40 }} testID="practice-clock">
              {clock(snap.remainingSeconds)}
            </Txt>
            <Txt variant="quote" color="onNode" style={{ fontSize: 16, lineHeight: 20, opacity: 0.85 }}>
              respire
            </Txt>
          </Orb>
        </View>
        <Txt variant="serif" center style={{ marginTop: 28, paddingHorizontal: 16 }} testID="practice-step">
          {practice.steps[stepIndex]}
        </Txt>
        <Txt variant="caption" color="faint" style={{ fontFamily: fonts.sansBold, marginTop: 6 }}>
          {`passo ${stepIndex + 1} de ${practice.steps.length}`}
        </Txt>
      </View>
      <Footer>
        <Button
          label="Terminar"
          kind="ghost"
          onPress={() => {
            timer.stop(Date.now());
            finish(timer.snapshot(Date.now()).elapsedSeconds);
          }}
          testID="practice-finish"
        />
        <View style={{ height: 1, backgroundColor: colors.bg }} />
      </Footer>
    </>
  );
}

export function DoneStep({ nextLessonId, onBack }: { nextLessonId: string | null; onBack: () => void }) {
  const { progress, content } = useServices();
  const { colors } = useTheme();
  const [stats, setStats] = useState<{ days: number; lessons: number } | null>(null);
  useEffect(() => {
    feel.complete();
  }, []);
  useEffect(() => {
    Promise.all([progress.getPracticeSummary(), progress.getCompletedLessonIds()]).then(([s, ids]) =>
      setStats({ days: s.totalDays, lessons: ids.length }),
    );
  }, [progress]);
  const next = nextLessonId ? content.getLesson(nextLessonId) : undefined;
  return (
    <>
      <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 28, paddingTop: 56 }} testID="lesson-done">
        <Orb size={200} core={100} breathing>
          <BloomingLotus size={54} color={colors.onNode} testID="done-lotus" />
        </Orb>
        <Txt variant="display" center style={{ marginTop: 24 }}>
          Lição concluída
        </Txt>
        <Txt variant="quote" color="muted" center style={{ fontSize: 18 }}>
          Obrigado por este tempo com você.
        </Txt>
        {stats && (
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 28, alignSelf: 'stretch' }}>
            <Card style={{ flex: 1, alignItems: 'center', paddingVertical: 16 }}>
              <Txt variant="number" testID="done-days">
                {String(stats.days)}
              </Txt>
              <Txt variant="caption" style={{ fontFamily: fonts.sansBold }}>
                {stats.days === 1 ? 'dia de prática' : 'dias de prática'}
              </Txt>
            </Card>
            <Card style={{ flex: 1, alignItems: 'center', paddingVertical: 16 }}>
              <Txt variant="number" testID="done-lessons">
                {String(stats.lessons)}
              </Txt>
              <Txt variant="caption" style={{ fontFamily: fonts.sansBold }}>
                {stats.lessons === 1 ? 'lição feita' : 'lições feitas'}
              </Txt>
            </Card>
          </View>
        )}
        <Pill style={{ alignSelf: 'stretch', marginTop: 12, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 16 }}>
          <LotusIcon size={20} color={colors.honeyText} />
          <Txt variant="caption" color="honeyText" style={{ fontFamily: fonts.sansExtraBold, fontSize: 14, flex: 1 }} testID="done-next">
            {next ? `Próxima lição liberada: ${next.title}` : 'Você concluiu a Unidade 1. Que bonito caminho.'}
          </Txt>
        </Pill>
      </View>
      <Footer>
        <Button label="Voltar à trilha" onPress={onBack} testID="done-back" />
      </Footer>
    </>
  );
}
