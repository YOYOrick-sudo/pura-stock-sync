import { describe, expect, it } from 'vitest';
import { kasGeblokkeerd, kasMenuZichtbaar } from './keukenKassa';
describe('Midsland keuken-iPad kasgrens', () => {
  it.each(['/kassatelling','/kas-controle'])('blokkeert %s alleen op Midsland-keuken', url => {
    expect(kasGeblokkeerd('Midsland','keuken')).toBe(true);
    expect(kasMenuZichtbaar(url,'Midsland','keuken')).toBe(false);
    expect(kasGeblokkeerd('Midsland','bediening')).toBe(false);
    expect(kasMenuZichtbaar(url,'Midsland','bediening')).toBe(true);
    expect(kasGeblokkeerd('West','keuken')).toBe(false);
    expect(kasMenuZichtbaar(url,'West','keuken')).toBe(true);
  });
  it('houdt andere menu-items zichtbaar', () => expect(kasMenuZichtbaar('/dashboard','Midsland','keuken')).toBe(true));
});
