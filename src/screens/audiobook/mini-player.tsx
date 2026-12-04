import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { LotusIcon, PauseIcon, PlayIcon, Txt, useTheme } from '@/modules/ui/api';
import { useServices } from '@/services/provider';

import { useAudiobook } from './use-audiobook';

/** Strip above the tab bar while a chapter is playing or paused midway. */
export function MiniPlayer() {
  const { audiobook, content } = useServices();
  const { colors } = useTheme();
  const snap = useAudiobook();
  const chapter = snap.chapterId ? content.getChapter(snap.chapterId) : undefined;
  const visible = chapter && (snap.status === 'playing' || snap.status === 'paused' || snap.status === 'loading');
  if (!visible || !chapter) return null;
  const number = content.listChapters().findIndex((c) => c.id === chapter.id) + 1;
  const playing = snap.status === 'playing';
  const fraction = snap.durationMs > 0 ? snap.positionMs / snap.durationMs : 0;
  return (
    <Pressable
      testID="mini-player"
      accessibilityRole="button"
      accessibilityLabel={`Abrir player: ${chapter.title}`}
      onPress={() => router.push({ pathname: '/historia/[id]', params: { id: chapter.id } })}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
        paddingHorizontal: 12,
        marginBottom: 8,
        borderRadius: 20,
        backgroundColor: colors.surface,
        borderWidth: 1.5,
        borderColor: colors.line,
        shadowColor: colors.lockedDeep,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.6,
        shadowRadius: 14,
      }}
    >
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        <LotusIcon size={20} color={colors.onNode} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Txt variant="bodyStrong" numberOfLines={1} style={{ fontSize: 14 }}>
          {`${number}. ${chapter.title}`}
        </Txt>
        <View style={{ height: 3, borderRadius: 2, backgroundColor: colors.locked }}>
          <View style={{ width: `${Math.round(fraction * 100)}%`, height: 3, borderRadius: 2, backgroundColor: colors.accent }} />
        </View>
      </View>
      <Pressable
        testID="mini-player-toggle"
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Pausar' : 'Ouvir'}
        hitSlop={10}
        onPress={() => (playing ? audiobook.pause() : audiobook.play())}
      >
        {playing ? <PauseIcon color={colors.accentDeep} /> : <PlayIcon color={colors.accentDeep} />}
      </Pressable>
    </Pressable>
  );
}
