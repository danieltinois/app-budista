import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { BloomingLotus, Button, feel, LotusIcon, Orb, Pill, Screen, Txt, useTheme } from '@/modules/ui/api';
import { nextRate, PlayerControls } from '@/screens/audiobook/controls';
import { Transcript } from '@/screens/audiobook/transcript';
import { useAudiobook } from '@/screens/audiobook/use-audiobook';
import { useServices } from '@/services/provider';

const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'];

export default function ChapterPlayer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { content, audiobook } = useServices();
  const { colors } = useTheme();
  const snap = useAudiobook();
  const chapter = content.getChapter(id);
  const chapters = content.listChapters();
  const parts = content.listHistoryParts();
  const [sleepChoice, setSleepChoice] = useState<15 | 30 | null>(null);
  const narrated = !!chapter?.audio;
  const ended = snap.chapterId === id && snap.status === 'ended';

  useEffect(() => {
    if (ended) feel.complete();
  }, [ended]);

  useEffect(() => {
    if (!narrated || audiobook.snapshot().chapterId === id) return;
    audiobook.load(id, { resume: true }).catch(() => undefined);
  }, [audiobook, id, narrated]);

  if (!chapter) return <Screen />;
  const index = chapters.findIndex((c) => c.id === chapter.id);
  const partIndex = parts.findIndex((p) => p.id === chapter.partId);
  const neighbor = (step: number) => {
    const c = chapters[index + step];
    return c?.audio ? () => router.replace({ pathname: '/historia/[id]', params: { id: c.id } }) : null;
  };
  const mine = snap.chapterId === chapter.id;
  // When the timer fires (no deadline left), it shows as off.
  const sleep = snap.sleepEndsAt === null ? null : sleepChoice;
  const view = mine ? snap : { ...snap, status: 'paused' as const, positionMs: 0, paragraphIndex: 0, durationMs: chapter.durationMs ?? 0 };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 4 }}>
        <Pressable testID="player-close" accessibilityRole="button" accessibilityLabel="Fechar player" onPress={() => router.back()} hitSlop={12}>
          <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
            <Path d="M6 9.5l6 6 6-6" stroke={colors.muted} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>
        <Txt variant="label">{`Parte ${roman[partIndex] ?? partIndex + 1} · Capítulo ${index + 1}`}</Txt>
        <View style={{ width: 24 }} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 24, paddingTop: 14 }}>
        <Orb size={84} core={50} breathing={view.status === 'playing'}>
          <LotusIcon size={28} color={colors.onNode} />
        </Orb>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="title" style={{ fontSize: 22, lineHeight: 27 }}>
            {chapter.title}
          </Txt>
          <Txt variant="quote" color="muted" style={{ fontSize: 14, lineHeight: 18 }}>
            A história do budismo
          </Txt>
        </View>
      </View>

      {ended ? (
        <ChapterDone
          onNext={neighbor(1)}
          nextTitle={chapters[index + 1]?.title}
        />
      ) : narrated ? (
        <>
          <View style={{ flex: 1 }}>
            <Transcript chapter={chapter} current={view.paragraphIndex} onSeek={(i) => mine && audiobook.seekToParagraph(i)} />
          </View>
          <PlayerControls
            snap={view}
            sleepChoice={sleep}
            onToggle={() => (view.status === 'playing' ? audiobook.pause() : audiobook.play())}
            onSkip={(ms) => audiobook.seekBy(ms)}
            onSpeed={() => audiobook.setRate(nextRate[view.rate])}
            onSleep={() => {
              const next = sleep === null ? 15 : sleep === 15 ? 30 : null;
              setSleepChoice(next);
              audiobook.setSleepTimer(next);
            }}
            onPrev={neighbor(-1)}
            onNext={neighbor(1)}
          />
        </>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 }}>
          <Txt variant="display" center>
            Em breve
          </Txt>
          <Txt variant="quote" color="muted" center style={{ fontSize: 17 }}>
            {chapter.summary}
          </Txt>
        </View>
      )}

      <Txt variant="caption" color="faint" center style={{ fontSize: 12, paddingHorizontal: 24, paddingTop: 6, paddingBottom: 8 }}>
        Narrado por voz de IA · roteiro com revisão pendente
      </Txt>
    </Screen>
  );
}

function ChapterDone({ onNext, nextTitle }: { onNext: (() => void) | null; nextTitle?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 24, paddingTop: 40, gap: 10 }} testID="chapter-done">
      <Orb size={150} core={80} breathing>
        <BloomingLotus size={44} color={colors.onNode} />
      </Orb>
      <Txt variant="display" center style={{ marginTop: 12 }}>
        Capítulo ouvido
      </Txt>
      <Txt variant="quote" color="muted" center style={{ fontSize: 17 }}>
        Conta como dia de prática.
      </Txt>
      <View style={{ alignSelf: 'stretch', marginTop: 24, gap: 8 }}>
        {onNext ? (
          <>
            <Button label="Próximo capítulo" onPress={onNext} testID="chapter-done-next" />
            {nextTitle ? (
              <Txt variant="quote" color="muted" center style={{ fontSize: 15 }}>
                {nextTitle}
              </Txt>
            ) : null}
          </>
        ) : (
          <>
            <Pill style={{ alignSelf: 'center' }}>
              <Txt variant="caption" color="honeyText">
                Os próximos capítulos chegam em breve.
              </Txt>
            </Pill>
            <Button label="Voltar à história" onPress={() => router.back()} testID="chapter-done-back" />
          </>
        )}
      </View>
    </View>
  );
}
