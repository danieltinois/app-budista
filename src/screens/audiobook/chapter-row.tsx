import { Pressable, View } from 'react-native';

import type { ChapterProgress } from '@/modules/audiobook/api';
import type { HistoryChapter } from '@/modules/content/api';
import { CheckIcon, feel, fonts, Txt, useTheme } from '@/modules/ui/api';

export type ChapterState = 'soon' | 'new' | 'progress' | 'heard';

export function chapterState(chapter: HistoryChapter, progress: ChapterProgress | undefined): ChapterState {
  if (!chapter.audio) return 'soon';
  if (progress?.heardAt) return 'heard';
  if (progress && progress.positionMs > 0) return 'progress';
  return 'new';
}

export const minutes = (ms: number | undefined) => `${Math.max(1, Math.round((ms ?? 0) / 60_000))} min`;

const stateLabel: Record<ChapterState, string> = {
  soon: 'em breve',
  new: 'não ouvido',
  progress: 'em andamento',
  heard: 'ouvido',
};

export function ChapterRow({
  number,
  chapter,
  progress,
  onOpen,
}: {
  number: number;
  chapter: HistoryChapter;
  progress: ChapterProgress | undefined;
  onOpen: () => void;
}) {
  const { colors } = useTheme();
  const state = chapterState(chapter, progress);
  const soon = state === 'soon';
  const fraction = state === 'progress' && chapter.durationMs ? (progress?.positionMs ?? 0) / chapter.durationMs : 0;
  const label = `${number}. ${chapter.title}, ${soon ? 'em breve' : `${minutes(chapter.durationMs)}, ${stateLabel[state]}`}`;
  return (
    <Pressable
      testID={`chapter-${chapter.id}`}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: soon }}
      disabled={soon}
      onPress={() => {
        feel.tap();
        onOpen();
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
        paddingLeft: 10,
        paddingRight: 12,
        borderRadius: 16,
        backgroundColor: state === 'progress' ? colors.surface : 'transparent',
        borderWidth: state === 'progress' ? 1.5 : 0,
        borderColor: colors.line,
      }}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 17,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: state === 'heard' ? colors.accent : soon ? colors.locked : colors.glow1,
        }}
      >
        {state === 'heard' ? (
          <CheckIcon size={18} color={colors.onNode} />
        ) : (
          <Txt variant="caption" color={soon ? 'faint' : 'accentDeep'} style={{ fontFamily: fonts.sansBlack, fontSize: 14 }}>
            {String(number)}
          </Txt>
        )}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Txt variant="serif" color={soon ? 'faint' : 'ink'} style={{ fontFamily: fonts.serifMedium, fontSize: 16, lineHeight: 20 }}>
          {chapter.title}
        </Txt>
        {state === 'progress' && (
          <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.locked }}>
            <View style={{ width: `${Math.round(fraction * 100)}%`, height: 4, borderRadius: 2, backgroundColor: colors.accent }} />
          </View>
        )}
      </View>
      <Txt variant="caption" color={soon ? 'faint' : 'muted'} style={{ fontFamily: fonts.sansBold }}>
        {soon ? 'Em breve' : minutes(chapter.durationMs)}
      </Txt>
    </Pressable>
  );
}
