import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, View } from 'react-native';

import type { HistoryChapter } from '@/modules/content/api';
import { fonts, Txt, useTheme } from '@/modules/ui/api';
import { QuoteCard } from '@/screens/lesson/parts';

/** After the listener scrolls, the script stops following the narration for this long. */
const BROWSE_MS = 6000;

type Browsing = { dragging: boolean; until: number };

/** Event handlers only: the listener stopped scrolling (or tapped), follow again after `ms`. */
function browseFor(state: { current: Browsing }, ms: number) {
  state.current = { dragging: false, until: Date.now() + ms };
}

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
  // While the listener scrolls (and a moment after), they are browsing: don't snap back.
  const browsing = useRef<Browsing>({ dragging: false, until: 0 });

  useEffect(() => {
    const y = tops[current];
    const b = browsing.current;
    if (y === undefined || b.dragging || Date.now() < b.until) return;
    scroll.current?.scrollTo({ y: Math.max(0, y - 24), animated: true });
  }, [current, tops]);

  return (
    <ScrollView
      ref={scroll}
      testID="transcript"
      onScrollBeginDrag={() => {
        browsing.current = { dragging: true, until: 0 };
      }}
      onScrollEndDrag={() => browseFor(browsing, BROWSE_MS)}
      onMomentumScrollEnd={() => browseFor(browsing, BROWSE_MS)}
      contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 16, paddingBottom: 40, gap: 12 }}>
      {chapter.paragraphs.map((p, i) => {
        const on = i === current;
        return (
          <View key={i} testID={`paragraph-wrap-${i}`} onLayout={(e) => {
            const y = e.nativeEvent.layout.y;
            setTops((prev) => (prev[i] === y ? prev : { ...prev, [i]: y }));
          }}>
            <Pressable
              testID={`paragraph-${i}`}
              accessibilityRole="button"
              accessibilityLabel={p.text}
              accessibilityState={{ selected: on }}
              onPress={() => {
                // Tapping a paragraph means "read from here": follow again right away.
                browseFor(browsing, 0);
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
