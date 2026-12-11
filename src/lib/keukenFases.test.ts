import { describe, it, expect } from 'vitest';
import { toegestaneTakenFases, veiligeKeukenFase, automatischeKeukenFase } from './keukenFases';
describe('Foodbar keuken exact drie fases', () => {
  it('biedt alleen Openen/Tussen/Sluiten', () => expect(toegestaneTakenFases('Midsland', 'keuken')).toEqual(['open','tussen','sluit']));
  it('laat Borrel en Periodiek nooit actief', () => {
    expect(veiligeKeukenFase('borrel','Midsland','keuken')).toBe('open');
    expect(veiligeKeukenFase('periodiek','Midsland','keuken')).toBe('open');
  });
  it('negeert openstaande Borrel bij automatische selectie', () => expect(automatischeKeukenFase([{phase:'borrel',completed:false},{phase:'sluit',completed:false}], 'tussen')).toBe('sluit'));
  it('houdt Midsland bediening exact gelijk', () => expect(toegestaneTakenFases('Midsland','bediening')).toEqual(['open','tussen','borrel','sluit']));
  it('houdt West exact gelijk ook op keuken-iPad', () => expect(toegestaneTakenFases('West','keuken')).toEqual(['open','sluit']));
});
