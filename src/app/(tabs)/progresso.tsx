import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';

import type { JournalEntry } from '@/modules/journal/api';
import type { PracticeSummary } from '@/modules/progress/api';
import { Card, FlameIcon, FocusIn, fonts, Screen, Txt, useCountUp, useTheme } from '@/modules/ui/api';
import { weekdayLetter } from '@/screens/copy';
import { useServices } from '@/services/provider';

function relativeDay(iso: string, now: Date): string {
  const d = new Date(iso);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(now) - start(d)) / 86_400_000);
  if (days === 0) return 'hoje';
  if (days === 1) return 'ontem';
  return `${d.getDate()}/${d.getMonth() + 1}`;
}

export default function ProgressScreen() {
  const { progress, journal, content, listening } = useServices();
  const { colors } = useTheme();
  const focused = useIsFocused();
  const [summary, setSummary] = useState<PracticeSummary | null>(null);
  const [lessons, setLessons] = useState(0);
  const [chaptersHeard, setChaptersHeard] = useState(0);
  const [entries, setEntries] = useState<JournalEntry[]>([]);

  useFocusEffect(
    useCallback(() => {
      Promise.all([progress.getPracticeSummary(), progress.getCompletedLessonIds(), journal.listEntries(), listening.listProgress()]).then(
        ([s, ids, e, heard]) => {
          setSummary(s);
          setLessons(ids.length);
          setEntries(e);
          setChaptersHeard(heard.filter((p) => p.heardAt).length);
        },
      );
    }, [progress, journal, listening]),
  );

  if (!summary) return <Screen edges={['top']} />;
  const today = summary.week[summary.week.length - 1]?.date;
  const stats: [number, string, string][] = [
    [summary.totalDays, summary.totalDays === 1 ? 'dia de prática' : 'dias de prática', 'stat-days'],
    [summary.totalMinutes, 'minutos', 'stat-minutes'],
    [lessons, lessons === 1 ? 'lição' : 'lições', 'stat-lessons'],
    [chaptersHeard, chaptersHeard === 1 ? 'capítulo' : 'capítulos', 'stat-chapters'],
  ];

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24, gap: 22 }} testID="progress-screen">
        <FocusIn focused={focused}>
          <Txt variant="display" style={{ fontSize: 30 }}>
            Seu caminho
          </Txt>
          <Txt variant="quote" color="muted" style={{ fontSize: 16, lineHeight: 22 }}>
            Cada dia de prática conta. Pausas também fazem parte.
          </Txt>
        </FocusIn>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {stats.map(([n, label, id]) => (
            <StatCard key={id} value={n} label={label} testID={id} focused={focused} />
          ))}
        </View>
        <View style={{ gap: 10 }}>
          <Txt variant="label">Esta semana</Txt>
          <Card style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 14 }}>
            {summary.week.map((d, i) => {
              const isToday = d.date === today;
              return (
                <View key={d.date} style={{ alignItems: 'center', gap: 6 }} testID={`week-${d.date}${d.practiced ? '-practiced' : ''}`}>
                  <Txt variant="caption" style={{ fontFamily: fonts.sansBold }}>
                    {weekdayLetter(d.date)}
                  </Txt>
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: d.practiced ? colors.honeyTint : 'transparent',
                      borderWidth: d.practiced ? 0 : isToday ? 2 : 1.5,
                      borderColor: isToday ? colors.accent : colors.line,
                    }}
                  >
                    {d.practiced && (
                      <FocusIn focused={focused} delay={300 + i * 90} lift={0} fromScale={0.4}>
                        <FlameIcon color={colors.honey} />
                      </FocusIn>
                    )}
                  </View>
                </View>
              );
            })}
          </Card>
        </View>
        <View style={{ gap: 10 }}>
          <Txt variant="label">Diário</Txt>
          {entries.length === 0 ? (
            <Txt variant="caption">Suas reflexões das lições aparecem aqui, só neste aparelho.</Txt>
          ) : (
            entries.map((e) => (
              <Card key={e.id} tone="quote" style={{ gap: 6, padding: 16 }}>
                <Txt variant="caption" color="faint" style={{ fontFamily: fonts.sansBold, fontSize: 12 }}>
                  {`${relativeDay(e.createdAt, new Date())}${e.lessonId ? ` · ${content.getLesson(e.lessonId)?.title ?? ''}` : ''}`}
                </Txt>
                <Txt variant="quote" style={{ fontSize: 16, lineHeight: 22 }}>
                  {e.text}
                </Txt>
              </Card>
            ))
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

/** A stat that counts up from zero when the tab gains focus. */
function StatCard({ value, label, testID, focused }: { value: number; label: string; testID: string; focused: boolean }) {
  const shown = useCountUp(value, focused);
  return (
    <Card style={{ flexBasis: '47%', flexGrow: 1, alignItems: 'center', paddingVertical: 16, paddingHorizontal: 8 }}>
      <Txt variant="number" testID={testID}>
        {String(shown)}
      </Txt>
      <Txt variant="caption" style={{ fontFamily: fonts.sansBold, fontSize: 12 }}>
        {label}
      </Txt>
    </Card>
  );
}
