/** Stabiele sleutel op id + naam: verandert bij elke hernoeming (ook even lang) of verwisseld recept, niet bij een andere volgorde. */
export function receptTitelVersie(recepten: { id: string; name: string }[]): string {
  if (!recepten.length) return '';
  let h1 = 0x811c9dc5;
  let h2 = 5381;
  for (const regel of recepten.map((r) => `${r.id}\u0000${r.name}`).sort()) {
    for (let i = 0; i <= regel.length; i++) {
      const c = i < regel.length ? regel.charCodeAt(i) : 0x1f;
      h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
      h2 = (Math.imul(h2, 33) ^ c) >>> 0;
    }
  }
  return `${recepten.length}:${h1.toString(36)}${h2.toString(36)}`;
}
