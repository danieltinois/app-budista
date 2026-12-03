// Registry of the bundled content. Metro needs static requires, so every
// new unit, lesson or history chapter file is listed here once.

import unit1 from './unit-1/unit.json';
import u1l1 from './unit-1/u1-l1-dukkha.json';
import u1l2 from './unit-1/u1-l2-samudaya.json';
import u1l3 from './unit-1/u1-l3-nirodha.json';
import u1l4 from './unit-1/u1-l4-magga.json';
import u1l5 from './unit-1/u1-l5-revisao.json';

// History of Buddhism (audiobook): parts and one file per chapter.
import historyParts from './history/parts.json';
import ch01 from './history/01-india-antiga.json';
import ch02 from './history/02-nascimento-juventude.json';
import ch03 from './history/03-renuncia-ascese.json';
import ch04 from './history/04-despertar.json';
import ch05 from './history/05-primeiro-sermao.json';
import ch06 from './history/06-sangha-monjas.json';
import ch07 from './history/07-ensino-parinibbana.json';
import ch08 from './history/08-concilios-canone.json';
import ch09 from './history/09-escolas-abhidharma.json';
import ch10 from './history/10-ashoka.json';
import ch11 from './history/11-theravada.json';
import ch12 from './history/12-mahayana.json';
import ch13 from './history/13-nagarjuna-nalanda.json';
import ch14 from './history/14-vajrayana.json';
import ch15 from './history/15-rota-da-seda-china.json';
import ch16 from './history/16-escolas-chinesas.json';
import ch17 from './history/17-coreia-vietna.json';
import ch18 from './history/18-japao.json';
import ch19 from './history/19-tibete.json';
import ch20 from './history/20-declinio-india.json';
import ch21 from './history/21-reformas-renascimento.json';
import ch22 from './history/22-ocidente.json';
import ch23 from './history/23-brasil.json';
import ch24 from './history/24-budismo-hoje.json';

export const rawUnits: unknown[] = [unit1];
export const rawLessons: unknown[] = [u1l1, u1l2, u1l3, u1l4, u1l5];
export const rawHistoryParts: unknown[] = historyParts;
export const rawChapters: unknown[] = [ch01, ch02, ch03, ch04, ch05, ch06, ch07, ch08, ch09, ch10, ch11, ch12, ch13, ch14, ch15, ch16, ch17, ch18, ch19, ch20, ch21, ch22, ch23, ch24];
