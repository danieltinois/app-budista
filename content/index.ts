// Registry of the bundled content. Metro needs static requires, so every
// new unit or lesson file is listed here once.

import unit1 from './unit-1/unit.json';
import u1l1 from './unit-1/u1-l1-dukkha.json';
import u1l2 from './unit-1/u1-l2-samudaya.json';
import u1l3 from './unit-1/u1-l3-nirodha.json';
import u1l4 from './unit-1/u1-l4-magga.json';
import u1l5 from './unit-1/u1-l5-revisao.json';

export const rawUnits: unknown[] = [unit1];
export const rawLessons: unknown[] = [u1l1, u1l2, u1l3, u1l4, u1l5];
