import { tx } from '@/i18n/tx';
export const ALLERGEEN_CODES = [
  'gluten',
  'schaaldieren',
  'ei',
  'vis',
  'pinda',
  'soja',
  'melk',
  'noten',
  'selderij',
  'mosterd',
  'sesam',
  'sulfiet',
  'lupine',
  'weekdieren',
] as const;

export type AllergeenCode = (typeof ALLERGEEN_CODES)[number];

export const ALLERGEEN_LABEL: Record<AllergeenCode, string> = {
  get gluten() { return tx('Gluten'); },
  get schaaldieren() { return tx('Schaaldieren'); },
  get ei() { return tx('Ei'); },
  get vis() { return tx('Vis'); },
  get pinda() { return tx('Pinda'); },
  get soja() { return tx('Soja'); },
  get melk() { return tx('Melk'); },
  get noten() { return tx('Noten'); },
  get selderij() { return tx('Selderij'); },
  get mosterd() { return tx('Mosterd'); },
  get sesam() { return tx('Sesam'); },
  get sulfiet() { return tx('Sulfiet'); },
  get lupine() { return tx('Lupine'); },
  get weekdieren() { return tx('Weekdieren'); },
};

export type AllergeenStatus = 'onbekend' | 'ai_voorstel' | 'bevestigd';

export const STATUS_LABEL: Record<AllergeenStatus, string> = {
  get onbekend() { return tx('Niet gecontroleerd'); },
  get ai_voorstel() { return tx('Voorstel'); },
  get bevestigd() { return tx('Gecontroleerd'); },
};

export function isAllergeen(v: string): v is AllergeenCode {
  return (ALLERGEEN_CODES as readonly string[]).includes(v);
}

export function labelList(codes: string[]): string {
  return codes
    .filter(isAllergeen)
    .map((c) => ALLERGEEN_LABEL[c])
    .join(', ');
}
