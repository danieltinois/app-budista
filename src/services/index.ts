// Composition root: the only place that wires implementations together.
import { rawChapters, rawHistoryParts, rawLessons, rawUnits } from '../../content';

import type { Clock } from '@/lib/clock';
import type { ListeningProgress } from '@/modules/audiobook/api';
import { createListeningProgress, listeningSchema } from '@/modules/audiobook/impl';
import type { SqlDatabase } from '@/lib/db';
import type { ContentService } from '@/modules/content/api';
import { createContentService } from '@/modules/content/impl';
import type { JournalService } from '@/modules/journal/api';
import { createJournalService, journalSchema } from '@/modules/journal/impl';
import type { LessonEngine } from '@/modules/lesson-engine/api';
import { createLessonEngine } from '@/modules/lesson-engine/impl';
import type { MeditationService } from '@/modules/meditation/api';
import { createMeditationService, meditationSchema } from '@/modules/meditation/impl';
import type { ProgressService } from '@/modules/progress/api';
import { createProgressService, progressSchema } from '@/modules/progress/impl';

export type Services = {
  content: ContentService;
  progress: ProgressService;
  journal: JournalService;
  lessons: LessonEngine;
  meditation: MeditationService;
  listening: ListeningProgress;
};

export const appSchema = ['PRAGMA journal_mode = WAL;', progressSchema, journalSchema, meditationSchema, listeningSchema].join('\n');

export async function createServices(db: SqlDatabase, clock: Clock): Promise<Services> {
  await db.execAsync(appSchema);
  const content = createContentService(rawUnits, rawLessons, rawHistoryParts, rawChapters);
  const progress = createProgressService(db, clock);
  const journal = createJournalService(db, clock);
  return {
    content,
    progress,
    journal,
    lessons: createLessonEngine({ content, progress, journal }),
    meditation: createMeditationService(db, progress),
    listening: createListeningProgress(db, clock, progress),
  };
}
