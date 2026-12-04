import { useEffect, useRef, useState } from 'react';
import { type NativeScrollEvent, type NativeSyntheticEvent, Pressable, ScrollView, type ScrollViewInstance, View } from 'react-native';

import type { HistoryChapter } from '@/modules/content/api';
import { fonts, Txt, useTheme } from '@/modules/ui/api';
import { QuoteCard } from '@/screens/lesson/parts';

/** `flicked`: the listener's drag ended with momentum, so its momentum end is theirs too. */
type Follow = { following: boolean; dragging: boolean; flicked: boolean };

/** The chapter script; follows the narration and seeks when a paragraph is tapped. */
export function Transcript({
  chapter,
  current,
  onSeek,
}: {
  chapter: HistoryChapter;
  current: number;
  onSeek: (index: number) => void;
}) {
  const { colors } = useTheme();
  const scroll = useRef<ScrollViewInstance>(null);
  const [tops, setTops] = useState<Record<number, number>>({});
  const viewport = useRef(0);
  const heights = useRef<Record<number, number>>({});
  // Once the listener scrolls away to read, the script stops following the
  // narration until they tap a paragraph or scroll back to the one being read.
  const follow = useRef<Follow>({ following: true, dragging: false, flicked: false });

  useEffect(() => {
    const y = tops[current];
    const f = follow.current;
    if (y === undefined || f.dragging || !f.following) return;
    scroll.current?.scrollTo({ y: Math.max(0, y - 24), animated: true });
  }, [current, tops]);

  /** Where scrolling settled: following again only if the paragraph being read is in view. */
  const settled = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offset = e.nativeEvent.contentOffset.y;
    const top = tops[current];
    const bottom = top === undefined ? undefined : top + (heights.current[current] ?? 0);
    // In view: more than a sliver of it shows, even with its top under the header.
    follow.current.following =
      top !== undefined && bottom !== undefined && top < offset + viewport.current - 40 && bottom > offset + 40;
  };

  return (
    <ScrollView
      ref={scroll}
      testID="transcript"
      onLayout={(e) => {
        viewport.current = e.nativeEvent.layout.height;
      }}
      onScrollBeginDrag={() => {
        follow.current = { following: false, dragging: true, flicked: false };
      }}
      onScrollEndDrag={(e) => {
        follow.current.dragging = false;
        follow.current.flicked = Math.abs(e.nativeEvent.velocity?.y ?? 0) > 0;
        settled(e);
      }}
      // iOS also reports the end of the app's own animated scroll here: only a flick counts.
      onMomentumScrollEnd={(e) => {
        if (!follow.current.flicked) return;
        follow.current.flicked = false;
        settled(e);
      }}
      contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40, gap: 12 }}>
      {chapter.paragraphs.map((p, i) => {
        const on = i === current;
        return (
          <View key={i} testID={`paragraph-wrap-${i}`} onLayout={(e) => {
            const { y, height } = e.nativeEvent.layout;
            heights.current[i] = height;
            setTops((prev) => (prev[i] === y ? prev : { ...prev, [i]: y }));
          }}>
            <Pressable
              testID={`paragraph-${i}`}
              accessibilityRole="button"
              accessibilityLabel={p.text}
              accessibilityState={{ selected: on }}
              onPress={() => {
                // Tapping a paragraph means "read from here": follow again.
                follow.current = { following: true, dragging: false, flicked: false };
                onSeek(i);
              }}
              style={{ borderRadius: 16, padding: on ? 14 : 0, backgroundColor: on ? colors.honeyTint : 'transparent', gap: 12 }}
            >
              <Txt variant="serif" color={on ? 'ink' : i < current ? 'faint' : 'muted'} style={{ fontSize: on ? 18 : 17, lineHeight: on ? 26 : 25 }}>
                {p.text}
              </Txt>
              {p.quote && <QuoteCard quote={p.quote} size="small" reviewPending={chapter.review === 'pending'} />}
            </Pressable>
          </View>
        );
      })}
      <View style={{ gap: 4, paddingTop: 12 }}>
        <Txt variant="label">Fontes</Txt>
        {chapter.sources.map((s) => (
          <Txt key={s} variant="caption" style={{ fontFamily: fonts.sans }}>
            {s}
          </Txt>
        ))}
      </View>
    </ScrollView>
  );
}
