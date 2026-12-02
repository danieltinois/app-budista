import { clock, greeting, practiceDaysLabel, shuffled, weekdayLetter } from './copy';

describe('copy helpers', () => {
  it('greets by time of day', () => {
    expect(greeting(new Date(2026, 11, 2, 8))).toBe('Bom dia');
    expect(greeting(new Date(2026, 11, 2, 15))).toBe('Boa tarde');
    expect(greeting(new Date(2026, 11, 2, 21))).toBe('Boa noite');
  });

  it('never says zero days in a guilty way', () => {
    expect(practiceDaysLabel(0)).toBe('Seu primeiro dia');
    expect(practiceDaysLabel(1)).toBe('1 dia de prática');
    expect(practiceDaysLabel(12)).toBe('12 dias de prática');
  });

  it('formats weekdays and clocks', () => {
    expect(weekdayLetter('2026-12-02')).toBe('Q');
    expect(weekdayLetter('2026-12-06')).toBe('D');
    expect(clock(252)).toBe('4:12');
    expect(clock(60)).toBe('1:00');
  });

  it('shuffles deterministically and never keeps the original order', () => {
    const items = ['a', 'b', 'c', 'd'];
    expect(shuffled(items, 'x')).toEqual(shuffled(items, 'x'));
    expect(shuffled(items, 'x')).not.toEqual(items);
    expect([...shuffled(items, 'y')].sort()).toEqual(items);
  });
});
