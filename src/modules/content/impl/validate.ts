import type {
  Exercise,
  HistoryChapter,
  HistoryParagraph,
  HistoryPart,
  Lesson,
  Quote,
  Unit,
} from '@/modules/content/api';

/** Thrown when a content file does not follow the lesson format. */
export class ContentError extends Error {
  constructor(where: string, message: string) {
    super(`${where}: ${message}`);
    this.name = 'ContentError';
  }
}

type Obj = Record<string, unknown>;

function isObj(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function str(obj: Obj, field: string, where: string): string {
  const value = obj[field];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ContentError(where, `"${field}" must be a non-empty string`);
  }
  return value;
}

function num(obj: Obj, field: string, where: string): number {
  const value = obj[field];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ContentError(where, `"${field}" must be a number`);
  }
  return value;
}

function strList(obj: Obj, field: string, where: string, min: number): string[] {
  const value = obj[field];
  if (!Array.isArray(value) || value.length < min || value.some((v) => typeof v !== 'string' || v === '')) {
    throw new ContentError(where, `"${field}" must be a list with at least ${min} non-empty strings`);
  }
  return value as string[];
}

function quote(raw: unknown, where: string): Quote {
  if (!isObj(raw)) throw new ContentError(where, '"quote" must be an object');
  const source = raw.source;
  if (!isObj(source)) throw new ContentError(where, 'every quote needs a "source"');
  if (source.license !== 'CC0-1.0') {
    throw new ContentError(where, `license "${String(source.license)}" is not approved (only CC0-1.0)`);
  }
  return {
    text: str(raw, 'text', where),
    source: {
      ref: str(source, 'ref', `${where}.source`),
      segments: str(source, 'segments', `${where}.source`),
      translator: str(source, 'translator', `${where}.source`),
      license: 'CC0-1.0',
      url: str(source, 'url', `${where}.source`),
    },
  };
}

function optionalQuote(obj: Obj, where: string): Quote | undefined {
  return obj.quote === undefined ? undefined : quote(obj.quote, `${where}.quote`);
}

function exercise(raw: unknown, where: string): Exercise {
  if (!isObj(raw)) throw new ContentError(where, 'exercise must be an object');
  const id = str(raw, 'id', where);
  const at = `${where}(${id})`;
  switch (raw.type) {
    case 'reading':
      return {
        id,
        type: 'reading',
        title: str(raw, 'title', at),
        body: str(raw, 'body', at),
        quote: optionalQuote(raw, at),
      };
    case 'multiple-choice': {
      const options = strList(raw, 'options', at, 2);
      const answerIndex = num(raw, 'answerIndex', at);
      if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= options.length) {
        throw new ContentError(at, '"answerIndex" must point to one of the options');
      }
      if (new Set(options).size !== options.length) {
        throw new ContentError(at, 'options must be unique');
      }
      return {
        id,
        type: 'multiple-choice',
        prompt: str(raw, 'prompt', at),
        quote: optionalQuote(raw, at),
        options,
        answerIndex,
        explanation: str(raw, 'explanation', at),
      };
    }
    case 'match': {
      const pairs = raw.pairs;
      if (!Array.isArray(pairs) || pairs.length < 2) {
        throw new ContentError(at, '"pairs" must have at least 2 items');
      }
      const parsed = pairs.map((pair, i) => {
        if (!isObj(pair)) throw new ContentError(`${at}.pairs[${i}]`, 'pair must be an object');
        return { term: str(pair, 'term', `${at}.pairs[${i}]`), meaning: str(pair, 'meaning', `${at}.pairs[${i}]`) };
      });
      if (new Set(parsed.map((p) => p.term)).size !== parsed.length || new Set(parsed.map((p) => p.meaning)).size !== parsed.length) {
        throw new ContentError(at, 'terms and meanings must be unique');
      }
      return { id, type: 'match', prompt: str(raw, 'prompt', at), pairs: parsed, explanation: str(raw, 'explanation', at) };
    }
    case 'order': {
      const items = strList(raw, 'items', at, 2);
      if (new Set(items).size !== items.length) throw new ContentError(at, 'items must be unique');
      return {
        id,
        type: 'order',
        prompt: str(raw, 'prompt', at),
        items,
        quote: optionalQuote(raw, at),
        explanation: str(raw, 'explanation', at),
      };
    }
    case 'reflection':
      return {
        id,
        type: 'reflection',
        prompt: str(raw, 'prompt', at),
        hint: typeof raw.hint === 'string' ? raw.hint : undefined,
      };
    default:
      throw new ContentError(at, `unknown exercise type "${String(raw.type)}"`);
  }
}

export function parseLesson(raw: unknown): Lesson {
  if (!isObj(raw)) throw new ContentError('lesson', 'must be an object');
  const id = str(raw, 'id', 'lesson');
  const where = `lesson ${id}`;
  if (raw.review !== 'pending' && raw.review !== 'approved') {
    throw new ContentError(where, '"review" must be "pending" or "approved"');
  }
  const exercises = raw.exercises;
  if (!Array.isArray(exercises) || exercises.length === 0) {
    throw new ContentError(where, '"exercises" must not be empty');
  }
  const parsed = exercises.map((e, i) => exercise(e, `${where}.exercises[${i}]`));
  if (new Set(parsed.map((e) => e.id)).size !== parsed.length) {
    throw new ContentError(where, 'exercise ids must be unique');
  }
  const practice = raw.practice;
  if (!isObj(practice)) throw new ContentError(where, 'every lesson ends with a "practice"');
  const kind = practice.kind;
  if (kind !== 'breathing' && kind !== 'reflection' && kind !== 'meditation') {
    throw new ContentError(`${where}.practice`, `unknown kind "${String(kind)}"`);
  }
  const durationSeconds = num(practice, 'durationSeconds', `${where}.practice`);
  if (durationSeconds < 30 || durationSeconds > 600) {
    throw new ContentError(`${where}.practice`, 'duration must be between 30 s and 10 min');
  }
  return {
    id,
    unitId: str(raw, 'unitId', where),
    order: num(raw, 'order', where),
    title: str(raw, 'title', where),
    keyword: str(raw, 'keyword', where),
    summary: str(raw, 'summary', where),
    estimatedMinutes: num(raw, 'estimatedMinutes', where),
    review: raw.review,
    translationNote: typeof raw.translationNote === 'string' ? raw.translationNote : undefined,
    exercises: parsed,
    practice: {
      kind,
      title: str(practice, 'title', `${where}.practice`),
      steps: strList(practice, 'steps', `${where}.practice`, 1),
      durationSeconds,
    },
  };
}

export function parseChapter(raw: unknown): HistoryChapter {
  if (!isObj(raw)) throw new ContentError('chapter', 'must be an object');
  const id = str(raw, 'id', 'chapter');
  const where = `chapter ${id}`;
  if (raw.review !== 'pending' && raw.review !== 'approved') {
    throw new ContentError(where, '"review" must be "pending" or "approved"');
  }
  const rawParagraphs = raw.paragraphs;
  if (!Array.isArray(rawParagraphs)) throw new ContentError(where, '"paragraphs" must be a list');
  const paragraphs: HistoryParagraph[] = rawParagraphs.map((p, i) => {
    const at = `${where}.paragraphs[${i}]`;
    if (!isObj(p)) throw new ContentError(at, 'paragraph must be an object');
    return {
      text: str(p, 'text', at),
      quote: optionalQuote(p, at),
      startMs: p.startMs === undefined ? undefined : num(p, 'startMs', at),
    };
  });
  const audio = typeof raw.audio === 'string' ? raw.audio : undefined;
  const durationMs = raw.durationMs === undefined ? undefined : num(raw, 'durationMs', where);
  const timed = paragraphs.some((p) => p.startMs !== undefined);
  if (audio || timed) {
    if (paragraphs.length === 0) throw new ContentError(where, 'a narrated chapter needs paragraphs');
    if (paragraphs.some((p) => p.startMs === undefined)) throw new ContentError(where, 'every paragraph needs startMs');
    const starts = paragraphs.map((p) => p.startMs as number);
    if (starts[0] !== 0) throw new ContentError(where, 'the first paragraph startMs must be 0');
    if (starts.some((s, i) => i > 0 && s <= starts[i - 1])) throw new ContentError(where, 'startMs must increase');
    if (durationMs === undefined || durationMs <= starts[starts.length - 1]) {
      throw new ContentError(where, '"durationMs" must be after the last paragraph');
    }
  }
  return {
    id,
    partId: str(raw, 'partId', where),
    order: num(raw, 'order', where),
    title: str(raw, 'title', where),
    summary: str(raw, 'summary', where),
    review: raw.review,
    sources: strList(raw, 'sources', where, 1),
    paragraphs,
    durationMs,
    audio,
  };
}

export function parseHistoryPart(raw: unknown): HistoryPart {
  if (!isObj(raw)) throw new ContentError('part', 'must be an object');
  const id = str(raw, 'id', 'part');
  const where = `part ${id}`;
  return {
    id,
    order: num(raw, 'order', where),
    title: str(raw, 'title', where),
    chapterIds: strList(raw, 'chapterIds', where, 1),
  };
}

export function parseUnit(raw: unknown): Unit {
  if (!isObj(raw)) throw new ContentError('unit', 'must be an object');
  const id = str(raw, 'id', 'unit');
  const where = `unit ${id}`;
  return {
    id,
    order: num(raw, 'order', where),
    title: str(raw, 'title', where),
    description: str(raw, 'description', where),
    lessonIds: strList(raw, 'lessonIds', where, 1),
  };
}
