let isMidsland = false;
const listeners = new Set<() => void>();

export function zetSchermVestiging(vestiging: string) {
  const next = vestiging === 'Midsland';
  if (next === isMidsland) return;
  isMidsland = next;
  for (const listener of listeners) listener();
}

export const isMidslandScherm = () => isMidsland;
export function luisterNaarSchermVestiging(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
