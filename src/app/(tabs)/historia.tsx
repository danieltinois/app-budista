import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import type { ChapterProgress } from '@/modules/audiobook/api';
import { feel, FocusIn, fonts, PlayIcon, Screen, Txt, useTheme } from '@/modules/ui/api';
import { ChapterRow, minutes } from '@/screens/audiobook/chapter-row';
import { useServices } from '@/services/provider';

const roman = ['I', 'II', 'III', 'IV', 'V', 'VI'];

export default function HistoryScreen() {
  const { content, listening } = useServices();
  const { colors } = useTheme();
  const focused = useIsFocused();
  const parts = content.listHistoryParts();
  const chapters = content.listChapters();
  const [progress, setProgress] = useState<Record<string, ChapterProgress>>({});
  const [continueId, setContinueId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([listening.listProgress(), listening.lastInProgress()]).then(([all, last]) => {
        if (!active) return;
        setProgress(Object.fromEntries(all.map((p) => [p.chapterId, p])));
        setContinueId(last?.chapterId ?? null);
      });
      return () => {
        active = false;
      };
    }, [listening]),
  );

  const heard = Object.values(progress).filter((p) => p.heardAt).length;
  const open = (id: string) => router.push({ pathname: '/historia/[id]', params: { id } });
  const current = continueId ? content.getChapter(continueId) : undefined;
  const currentNumber = current ? chapters.findIndex((c) => c.id === current.id) + 1 : 0;
  const left = current?.durationMs ? current.durationMs - (progress[current.id]?.positionMs ?? 0) : 0;

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} testID="history-screen">
        <FocusIn focused={focused} style={{ paddingHorizontal: 24, paddingTop: 8, gap: 2 }}>
          <Txt variant="display" style={{ fontSize: 30 }}>
            A história do budismo
          </Txt>
          <Txt variant="quote" color="muted" style={{ fontSize: 15, lineHeight: 20 }}>
            {`${heard} de ${chapters.length} capítulos ouvidos · narrado por voz de IA`}
          </Txt>
        </FocusIn>

        {current && (
          <FocusIn focused={focused} delay={80} style={{ paddingHorizontal: 24, paddingTop: 16 }}>
            <Pressable
              testID="continue-listening"
              accessibilityRole="button"
              accessibilityLabel={`Continuar ouvindo ${current.title}`}
              onPress={() => {
                feel.tap();
                open(current.id);
              }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 22, backgroundColor: colors.honeyTint }}
            >
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: colors.accent,
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: colors.accentDeep,
                  shadowOffset: { width: 0, height: 3 },
                  shadowOpacity: 1,
                  shadowRadius: 0,
                }}
              >
                <PlayIcon color={colors.onAccent} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="label" color="honeyText">
                  Continuar ouvindo
                </Txt>
                <Txt variant="serif" style={{ fontFamily: fonts.serifMedium, fontSize: 17, lineHeight: 22 }}>
                  {`${currentNumber}. ${current.title}`}
                </Txt>
                <Txt variant="caption">{`faltam ${minutes(left)}`}</Txt>
              </View>
            </Pressable>
          </FocusIn>
        )}

        {parts.map((part, pi) => (
          <FocusIn key={part.id} focused={focused} delay={140 + pi * 60} style={{ paddingHorizontal: 24, paddingTop: 18, gap: 6 }}>
            <Txt variant="label">{`Parte ${roman[pi] ?? pi + 1} · ${part.title}`}</Txt>
            {part.chapterIds.map((id) => {
              const chapter = content.getChapter(id);
              if (!chapter) return null;
              const number = chapters.findIndex((c) => c.id === id) + 1;
              return <ChapterRow key={id} number={number} chapter={chapter} progress={progress[id]} onOpen={() => open(id)} />;
            })}
          </FocusIn>
        ))}
      </ScrollView>
    </Screen>
  );
}
