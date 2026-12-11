import { describe, it, expect } from 'vitest';
import { FOODBAR_TEKSTEN, vertaalFoodbar, foodbarDagkop } from './takenFoodbar';

describe('Foodbar-vertalingen taken en overdracht', () => {
  it('elke tekst heeft Engels en Spaans met dezelfde invulvelden', () => {
    for (const [nl, v] of Object.entries(FOODBAR_TEKSTEN)) {
      const velden = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort().join();
      expect(v.en.trim(), nl).not.toBe('');
      expect(v.es.trim(), nl).not.toBe('');
      expect(velden(v.en), nl).toBe(velden(nl));
      expect(velden(v.es), nl).toBe(velden(nl));
    }
  });
  it('eigen afdelingsnamen', () => {
    expect(vertaalFoodbar('Overdracht keuken', 'en')).toBe('Kitchen handover');
    expect(vertaalFoodbar('Overdracht bediening', 'es')).toBe('Relevo de sala');
    expect(vertaalFoodbar('Taken keuken', 'es')).toBe('Tareas de cocina');
  });
  it('Nederlands en onbekende tekst blijven ongewijzigd', () => {
    expect(vertaalFoodbar('Overdracht keuken', 'nl')).toBe('Overdracht keuken');
    expect(vertaalFoodbar('Vrij bericht van het team', 'en')).toBe('Vrij bericht van het team');
    expect(vertaalFoodbar('{{n}} dagen overtijd', 'en', { n: 3 })).toBe('3 days overdue');
  });
  it('datums volgen de taal', () => {
    const d = new Date('2026-12-14T12:00:00');
    expect(foodbarDagkop(d, 'en')).toBe('Monday 14 Dec');
    expect(foodbarDagkop(d, 'es')).toMatch(/^Lunes 14 dic/);
    expect(foodbarDagkop(d, 'nl')).toBeNull();
  });
});
