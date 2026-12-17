import { expect, it } from 'vitest';
import { isGemisteSluitTaak } from './afvalGemist';

const VANDAAG = '2026-12-20';

function pickup(over: Partial<{ pickup_date: string; acknowledged_at: string | null; sluit_completed: boolean | undefined }>) {
  return {
    pickup_date: '2026-12-17',
    acknowledged_at: null as string | null,
    sluit_completed: undefined as boolean | undefined,
    ...over,
  };
}

it('geen sluittaak (winterstop of geen sluitlink): geen gemist-claim', () => {
  expect(isGemisteSluitTaak(pickup({ sluit_completed: undefined }), VANDAAG)).toBe(false);
});

it('sluittaak niet gevonden, status onbekend: geen gemist-claim', () => {
  expect(isGemisteSluitTaak(pickup({ sluit_completed: undefined }), VANDAAG)).toBe(false);
});

it('sluittaak afgehandeld: geen gemist-claim', () => {
  expect(isGemisteSluitTaak(pickup({ sluit_completed: true }), VANDAAG)).toBe(false);
});

it('sluittaak open en ophaaldatum verstreken: gemist', () => {
  expect(isGemisteSluitTaak(pickup({ sluit_completed: false }), VANDAAG)).toBe(true);
});

it('sluittaak open maar ophaaldatum vandaag: nog niet gemist', () => {
  expect(isGemisteSluitTaak(pickup({ pickup_date: VANDAAG, sluit_completed: false }), VANDAAG)).toBe(false);
});

it('sluittaak open maar ophaaldatum in de toekomst: niet gemist', () => {
  expect(isGemisteSluitTaak(pickup({ pickup_date: '2026-12-28', sluit_completed: false }), VANDAAG)).toBe(false);
});

it('sluittaak open en verstreken maar afgehandeld met reden: geen gemist-claim', () => {
  expect(isGemisteSluitTaak(pickup({ sluit_completed: false, acknowledged_at: '2026-12-18T08:00:00Z' }), VANDAAG)).toBe(false);
});

it('jaarprikkel: verstreken ophaaldatum in een vorig jaar telt als gemist', () => {
  expect(isGemisteSluitTaak(pickup({ pickup_date: '2025-12-31', sluit_completed: false }), VANDAAG)).toBe(true);
});
