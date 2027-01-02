// Nep-klok en gemockte fetch. Geen netwerk, geen echte wachttijd.
import { assertEquals } from 'jsr:@std/assert@1';

const serve = Deno.serve;
Object.defineProperty(Deno, 'serve', { value: () => ({}), configurable: true });

const ENV = {
  SUPABASE_URL: 'http://127.0.0.1:54321',
  SUPABASE_SERVICE_ROLE_KEY: 'test-service',
  SUPABASE_ANON_KEY: 'test-anon',
  EITJE_SYNC_TOKEN: 'test-sync',
  EITJE_API_USERNAME: 'api-gebruiker',
  EITJE_API_PASSWORD: 'super-geheim-wachtwoord',
  EITJE_BASE_URL: 'http://eitje.test/open_api',
} as const;
for (const [k, v] of Object.entries(ENV)) Deno.env.set(k, v);
Deno.env.delete('EITJE_PARTNER_USERNAME');
Deno.env.delete('EITJE_PARTNER_PASSWORD');

const { eitjeGet, resetEitjeHttpForTests, beginEitje429Budget, leaseSecondsFor } = await import('./index.ts');
Object.defineProperty(Deno, 'serve', { value: serve, configurable: true });

type Antwoord = { status: number; body?: string; retryAfter?: string | null; extra?: Record<string, string> };

async function scenario(
  antwoorden: Antwoord[],
  run: (ctx: { wachttijden: number[]; momenten: number[]; logs: string[] }) => Promise<void>,
) {
  let t = 0;
  const wachttijden: number[] = [];
  const momenten: number[] = [];
  const logs: string[] = [];
  resetEitjeHttpForTests({
    now: () => t,
    sleep: (ms) => {
      wachttijden.push(ms);
      t += ms;
      return Promise.resolve();
    },
  });
  const vorigeFetch = globalThis.fetch;
  const vorigeWarn = console.warn;
  let i = 0;
  console.warn = (...args: unknown[]) => { logs.push(args.map(String).join(' ')); };
  globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    if ((init?.method ?? 'GET') !== 'GET') throw new Error('alleen GET');
    const url = String(input);
    if (url.includes(ENV.EITJE_API_PASSWORD) || url.includes('Api-Password')) throw new Error('geheim in url');
    const h = init?.headers as Record<string, string> | undefined;
    if (h?.['Api-Username'] !== ENV.EITJE_API_USERNAME || h?.['Api-Password'] !== ENV.EITJE_API_PASSWORD) {
      throw new Error('auth-header klopt niet');
    }
    if (h && ('Partner-Username' in h || 'Partner-Password' in h)) throw new Error('partner-header');
    if (i >= antwoorden.length) throw new Error(`te veel verzoeken: ${i + 1}`);
    momenten.push(t);
    const a = antwoorden[i++];
    const headers = new Headers(a.extra);
    if (a.retryAfter != null) headers.set('Retry-After', a.retryAfter);
    return Promise.resolve(new Response(a.body ?? '', { status: a.status, headers }));
  }) as typeof fetch;
  try {
    await run({ wachttijden, momenten, logs });
  } finally {
    globalThis.fetch = vorigeFetch;
    console.warn = vorigeWarn;
  }
}

const limitHeaders = { 'X-RateLimit-Limit': '100', 'X-RateLimit-Remaining': '0' };

Deno.test('429 met Retry-After wordt opnieuw geprobeerd na seconden plus 1s', async () => {
  await scenario([
    { status: 429, body: 'wacht', retryAfter: '5', extra: limitHeaders },
    { status: 200, body: '{"ok":true}' },
  ], async ({ wachttijden, momenten, logs }) => {
    const r = await eitjeGet('/teams');
    assertEquals(r.status, 200);
    assertEquals(r.body, { ok: true });
    assertEquals(wachttijden, [6000]);
    assertEquals(momenten, [0, 6000]);
    assertEquals(logs, ['[eitje-sync] 429 /teams poging 1 wacht 6000ms']);
    const tekst = logs.join('\n');
    assertEquals(tekst.includes(ENV.EITJE_API_PASSWORD), false);
    assertEquals(tekst.includes(ENV.EITJE_API_USERNAME), false);
    assertEquals(tekst.includes('Retry-After'), false);
    assertEquals(tekst.includes('X-RateLimit'), false);
  });
});

Deno.test('na vier nieuwe pogingen komt de 429 terug', async () => {
  const antwoorden = [0, 1, 2, 3, 4].map((n) => ({
    status: 429,
    body: `poging-${n}`,
    retryAfter: '3',
    extra: limitHeaders,
  }));
  await scenario(antwoorden, async ({ wachttijden, momenten, logs }) => {
    const r = await eitjeGet('/salaries');
    assertEquals(r.status, 429);
    assertEquals(r.raw, 'poging-4');
    assertEquals(r.body, null);
    assertEquals(wachttijden, [4000, 4000, 4000, 4000]);
    assertEquals(momenten, [0, 4000, 8000, 12000, 16000]);
    assertEquals(logs, [
      '[eitje-sync] 429 /salaries poging 1 wacht 4000ms',
      '[eitje-sync] 429 /salaries poging 2 wacht 4000ms',
      '[eitje-sync] 429 /salaries poging 3 wacht 4000ms',
      '[eitje-sync] 429 /salaries poging 4 wacht 4000ms',
    ]);
    assertEquals(logs.join('\n').includes(ENV.EITJE_API_PASSWORD), false);
  });
});

Deno.test('ontbrekende of ongeldige Retry-After wacht 60s', async () => {
  for (const retryAfter of [null, '', '   ', 'nope', '-1', '5s']) {
    await scenario([
      { status: 429, body: 'bezet', retryAfter },
      { status: 200, body: '[]' },
    ], async ({ wachttijden, logs }) => {
      const r = await eitjeGet('/users');
      assertEquals(r.status, 200);
      assertEquals(wachttijden, [60000]);
      assertEquals(logs, ['[eitje-sync] 429 /users poging 1 wacht 60000ms']);
    });
  }
});

Deno.test('parallelle aanroepen reserveren elk een eigen slot van 667ms', async () => {
  await scenario([
    { status: 200, body: '{"n":1}' },
    { status: 200, body: '{"n":2}' },
  ], async ({ wachttijden, momenten }) => {
    const [a, b] = await Promise.all([eitjeGet('/teams'), eitjeGet('/users')]);
    assertEquals(a.body, { n: 1 });
    assertEquals(b.body, { n: 2 });
    assertEquals(wachttijden, [667]);
    assertEquals(momenten, [0, 667]);
  });
});

Deno.test('een gewone fout wordt niet opnieuw geprobeerd', async () => {
  await scenario([
    { status: 500, body: 'kapot' },
  ], async ({ wachttijden, logs }) => {
    const r = await eitjeGet('/revenue_days');
    assertEquals(r.status, 500);
    assertEquals(r.raw, 'kapot');
    assertEquals(wachttijden, []);
    assertEquals(logs, []);
  });
});

Deno.test('Retry-After boven 60s wacht 61s', async () => {
  await scenario([
    { status: 429, body: 'lang', retryAfter: '86400', extra: limitHeaders },
    { status: 200, body: '{"ok":true}' },
  ], async ({ wachttijden, logs }) => {
    const r = await eitjeGet('/teams');
    assertEquals(r.status, 200);
    assertEquals(wachttijden, [61000]);
    assertEquals(logs, ['[eitje-sync] 429 /teams poging 1 wacht 61000ms']);
  });
});

Deno.test('aanhoudende 429 bij auto stopt binnen het budget van 100s', async () => {
  const antwoorden = Array.from({ length: 6 }, (_, n) => ({
    status: 429,
    body: `bezet-${n}`,
    retryAfter: '30',
    extra: limitHeaders,
  }));
  await scenario(antwoorden, async ({ wachttijden, logs }) => {
    beginEitje429Budget('auto');
    const r = await eitjeGet('/time_registration_shifts');
    assertEquals(r.status, 429);
    assertEquals(r.raw, 'bezet-3');
    assertEquals(wachttijden, [31000, 31000, 31000]);
    assertEquals(logs.length, 3);
    const som = wachttijden.reduce((s, n) => s + n, 0);
    assertEquals(som <= 100_000, true);
    assertEquals(som + 31000 > 100_000, true);
  });
});

Deno.test('lease: handmatig en backfill 20 minuten, auto/hot/t-1 blijft 5', () => {
  assertEquals(leaseSecondsFor('handmatig'), 20 * 60);
  assertEquals(leaseSecondsFor('backfill'), 20 * 60);
  assertEquals(leaseSecondsFor('auto'), 300);
  assertEquals(leaseSecondsFor('dagelijks'), 300);
  assertEquals(leaseSecondsFor('verkennen'), 300);
});
