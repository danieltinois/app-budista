import type { ContentService, HistoryChapter, Lesson, Unit } from '@/modules/content/api';

import { ContentError, parseChapter, parseHistoryPart, parseLesson, parseUnit } from './validate';

export { ContentError } from './validate';

/**
 * Builds the content service from raw JSON (see `content/index.ts`).
 * Fails fast when a file is malformed or a unit points to a missing lesson.
 */
export function createContentService(
  rawUnits: unknown[],
  rawLessons: unknown[],
  rawHistoryParts: unknown[] = [],
  rawChapters: unknown[] = [],
): ContentService {
  const units = rawUnits.map(parseUnit).sort((a, b) => a.order - b.order);
  const lessons = new Map<string, Lesson>();
  for (const lesson of rawLessons.map(parseLesson)) {
    if (lessons.has(lesson.id)) throw new ContentError(`lesson ${lesson.id}`, 'duplicated id');
    lessons.set(lesson.id, lesson);
  }

  const lessonsByUnit = new Map<string, Lesson[]>();
  for (const unit of units) {
    const list = unit.lessonIds.map((id) => {
      const lesson = lessons.get(id);
      if (!lesson) throw new ContentError(`unit ${unit.id}`, `lesson "${id}" not found`);
      if (lesson.unitId !== unit.id) {
        throw new ContentError(`lesson ${id}`, `unitId "${lesson.unitId}" does not match unit "${unit.id}"`);
      }
      return lesson;
    });
    lessonsByUnit.set(unit.id, list);
  }

  const parts = rawHistoryParts.map(parseHistoryPart).sort((a, b) => a.order - b.order);
  const chapters = new Map<string, HistoryChapter>();
  for (const chapter of rawChapters.map(parseChapter)) {
    if (chapters.has(chapter.id)) throw new ContentError(`chapter ${chapter.id}`, 'duplicated id');
    chapters.set(chapter.id, chapter);
  }
  const ordered: HistoryChapter[] = parts.flatMap((part) =>
    part.chapterIds.map((id) => {
      const chapter = chapters.get(id);
      if (!chapter) throw new ContentError(`part ${part.id}`, `chapter "${id}" not found`);
      if (chapter.partId !== part.id) {
        throw new ContentError(`chapter ${id}`, `partId "${chapter.partId}" does not match part "${part.id}"`);
      }
      return chapter;
    }),
  );

  return {
    listHistoryParts: () => parts,
    listChapters: () => ordered,
    getChapter: (chapterId) => chapters.get(chapterId),
    listUnits: (): Unit[] => units,
    getUnit: (unitId) => units.find((u) => u.id === unitId),
    listLessons: (unitId) => lessonsByUnit.get(unitId) ?? [],
    getLesson: (lessonId) => lessons.get(lessonId),
    listAllLessons: () => units.flatMap((u) => lessonsByUnit.get(u.id) ?? []),
  };
}
