// Small UI copy helpers (Portuguese, gentle tone).

export function greeting(now: Date): string {
  const h = now.getHours();
  if (h < 5) return 'Boa noite';
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function practiceDaysLabel(days: number): string {
  if (days === 0) return 'Seu primeiro dia';
  return days === 1 ? '1 dia de prática' : `${days} dias de prática`;
}

const weekdayLetters = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

/** "2026-12-02" -> "Q" (local calendar day). */
export function weekdayLetter(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return weekdayLetters[new Date(y, m - 1, d).getDay()];
}

/** 252 -> "4:12" */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Deterministic shuffle so a given exercise always shows the same order. */
export function shuffled<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.length > 1 && out.every((v, i) => v === items[i])) out.push(out.shift() as T);
  return out;
}
