import type { ContentService, Lesson, Unit } from '@/modules/content/api';

import { ContentError, parseLesson, parseUnit } from './validate';

export { ContentError } from './validate';

/**
 * Builds the content service from raw JSON (see `content/index.ts`).
 * Fails fast when a file is malformed or a unit points to a missing lesson.
 */
export function createContentService(rawUnits: unknown[], rawLessons: unknown[]): ContentService {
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

  return {
    listUnits: (): Unit[] => units,
    getUnit: (unitId) => units.find((u) => u.id === unitId),
    listLessons: (unitId) => lessonsByUnit.get(unitId) ?? [],
    getLesson: (lessonId) => lessons.get(lessonId),
    listAllLessons: () => units.flatMap((u) => lessonsByUnit.get(u.id) ?? []),
  };
}
