import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { LessonStatus, PracticeSummary } from '@/modules/progress/api';
import {
  Button,
  Card,
  CheckIcon,
  DrawOnPath,
  feel,
  FlameIcon,
  FocusIn,
  fonts,
  GlowIn,
  LockIcon,
  LotusIcon,
  Orb,
  Pill,
  Screen,
  Txt,
  useTheme,
} from '@/modules/ui/api';
import { useServices } from '@/services/provider';
import { greeting, practiceDaysLabel } from '@/screens/copy';
import { layoutTrail, type TrailRow as Row } from '@/screens/trail-layout';

const NODE = 58;
const ORB = 176;

export default function PathScreen() {
  const { content, progress } = useServices();
  const { colors } = useTheme();
  const { width, height: windowHeight } = useWindowDimensions();
  const focused = useIsFocused();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [trailTop, setTrailTop] = useState<number | null>(null);
  const unit = content.listUnits()[0];
  const lessons = content.listLessons(unit.id);
  const [statuses, setStatuses] = useState<Record<string, LessonStatus> | null>(null);
  const [summary, setSummary] = useState<PracticeSummary | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([progress.getLessonStatuses(lessons.map((l) => l.id)), progress.getPracticeSummary()]).then(([s, p]) => {
        if (!active) return;
        setStatuses(s);
        setSummary(p);
      });
      return () => {
        active = false;
      };
    }, [progress, lessons]),
  );

  // Bring the current lesson into view (it can sit below the fold after a few lessons).
  const currentY = statuses ? layoutTrail(lessons, statuses, width).rows.find((r) => r.current)?.y : undefined;
  useEffect(() => {
    if (!focused || trailTop === null || currentY === undefined) return;
    const y = Math.max(0, trailTop + currentY - windowHeight * 0.38);
    const id = setTimeout(() => scrollRef.current?.scrollTo({ y, animated: true }), 450);
    return () => clearTimeout(id);
  }, [focused, trailTop, currentY, windowHeight]);

  if (!statuses || !summary) return <Screen edges={['top']} />;

  const { rows, height: trailHeight, path: d, length, currentId } = layoutTrail(lessons, statuses, width);
  const done = lessons.filter((l) => statuses[l.id] === 'completed').length;

  return (
    <Screen edges={['top']}>
      <ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: 120 }} testID="path-screen">
        <FocusIn focused={focused}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingTop: 8 }}>
            <Txt variant="title" style={{ fontSize: 26 }}>
              {greeting(new Date())}
            </Txt>
            <Pill>
              <FlameIcon color={colors.honey} />
              <Txt variant="caption" color="honeyText" style={{ fontFamily: fonts.sansExtraBold, fontSize: 14 }} testID="practice-days-chip">
                {practiceDaysLabel(summary.totalDays)}
              </Txt>
            </Pill>
          </View>
          <View style={{ paddingHorizontal: 24, paddingTop: 22, gap: 4 }}>
            <Txt variant="caption" style={{ fontFamily: fonts.sansBold, fontSize: 14 }} testID="unit-progress">
              {`Unidade ${unit.order} · ${done} de ${lessons.length} lições`}
            </Txt>
            <Txt variant="title">{unit.title}</Txt>
          </View>
        </FocusIn>

        {!currentId && (
          <Card tone="honey" style={{ marginHorizontal: 24, marginTop: 18 }}>
            <Txt variant="bodyStrong" color="honeyText">
              Unidade concluída. Você pode refazer qualquer lição quando quiser.
            </Txt>
          </Card>
        )}

        <View style={{ height: trailHeight, marginTop: 12 }} onLayout={(e) => setTrailTop(e.nativeEvent.layout.y)}>
          <Svg width={width} height={trailHeight} style={{ position: 'absolute' }}>
            <Path d={d} stroke={colors.trail} strokeWidth={3} strokeLinecap="round" strokeDasharray="1 9" fill="none" />
            <DrawOnPath d={d} length={length} cover={colors.bg} focused={focused} />
          </Svg>
          {rows.map((r, i) => (
            <FocusIn key={r.lesson.id} focused={focused} delay={150 + i * 110} lift={8} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
              <LessonNode row={r} width={width} />
            </FocusIn>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

function LessonNode({ row, width }: { row: Row; width: number }) {
  const { colors } = useTheme();
  const { lesson, status, current, x, y } = row;
  const onLeft = x < width / 2;
  const open = () => router.push({ pathname: '/licao/[id]', params: { id: lesson.id } });
  const locked = status === 'locked';

  if (current) {
    return (
      <>
        <GlowIn key={`orb-${lesson.id}`} style={{ position: 'absolute', left: x - ORB / 2, top: y - ORB / 2 }}>
          <Pressable
            testID={`lesson-node-${lesson.id}`}
            accessibilityRole="button"
            accessibilityLabel={`${lesson.title}, lição atual`}
            onPress={() => {
              feel.tap();
              open();
            }}
          >
            <Orb size={ORB} core={92} breathing>
              <LotusIcon size={50} color={colors.onNode} />
            </Orb>
          </Pressable>
        </GlowIn>
        <View
          style={{
            position: 'absolute',
            top: y - 52,
            gap: 12,
            alignItems: onLeft ? 'flex-start' : 'flex-end',
            ...(onLeft ? { left: x + ORB / 2 - 10, right: 16 } : { right: width - x + ORB / 2 - 10, left: 16 }),
          }}
        >
          <View style={{ alignItems: onLeft ? 'flex-start' : 'flex-end' }}>
            <Txt variant="title" style={{ fontSize: 26 }}>
              {lesson.title}
            </Txt>
            <Txt variant="quote" color="accentDeep" style={{ fontSize: 15, lineHeight: 20 }}>
              {`${lesson.keyword} · ${lesson.estimatedMinutes} min`}
            </Txt>
          </View>
          <Button label="Começar" onPress={open} testID="path-start" style={{ minHeight: 44, paddingHorizontal: 20, borderRadius: 999 }} />
        </View>
      </>
    );
  }

  const fill = locked ? colors.locked : colors.accent;
  const shadow = locked ? colors.lockedDeep : colors.accentDeep;
  return (
    <>
      <Pressable
        testID={`lesson-node-${lesson.id}`}
        accessibilityRole="button"
        accessibilityLabel={`${lesson.title}, ${locked ? 'bloqueada' : 'concluída'}`}
        accessibilityState={{ disabled: locked }}
        disabled={locked}
        onPress={() => {
          feel.tap();
          open();
        }}
        style={{
          position: 'absolute',
          left: x - NODE / 2,
          top: y - NODE / 2,
          width: NODE,
          height: NODE,
          borderRadius: NODE / 2,
          backgroundColor: fill,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: shadow,
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 1,
          shadowRadius: 0,
        }}
      >
        {locked ? <LockIcon color={colors.faint} /> : <CheckIcon color={colors.onNode} />}
      </Pressable>
      <View
        style={{
          position: 'absolute',
          top: y - 22,
          alignItems: onLeft ? 'flex-start' : 'flex-end',
          ...(onLeft ? { left: x + NODE / 2 + 12 } : { right: width - x + NODE / 2 + 12 }),
        }}
      >
        <Txt variant="serif" color={locked ? 'faint' : 'ink'} style={{ fontFamily: fonts.serifMedium, fontSize: 18, lineHeight: 22 }}>
          {lesson.title}
        </Txt>
        <Txt variant="quote" color={locked ? 'faint' : 'muted'} style={{ fontSize: 14, lineHeight: 18 }}>
          {lesson.keyword}
        </Txt>
      </View>
    </>
  );
}
