// Real storage adapter and Supabase/PostgREST serializer; all HTTP is injected in memory.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { createClient } from '@supabase/supabase-js'
import { supabaseOpslag } from './opslag.ts'

const mocks = vi.hoisted(() => ({ fetch: vi.fn<typeof fetch>() }))

vi.mock('npm:@supabase/supabase-js@2', async (importOriginal) => {
  const actual = await importOriginal<{ createClient: typeof createClient }>()
  return {
    ...actual,
    createClient: (url: string, key: string, options: Parameters<typeof createClient>[2]) =>
      actual.createClient(url, key, { ...options, global: { fetch: mocks.fetch } }),
  }
})

beforeEach(() => {
  mocks.fetch.mockReset()
  // These are inert fixture strings, never environment credentials or a reachable service.
  vi.stubGlobal('Deno', {
    env: { get: (name: string) => name === 'SUPABASE_URL' ? 'http://postgrest.invalid' : 'mock-only' },
  })
})

afterEach(() => { vi.unstubAllGlobals() })

function assertRequest() {
  expect(mocks.fetch).toHaveBeenCalledTimes(1)
  const call = mocks.fetch.mock.calls[0]
  if (!call) throw new Error('Expected the real PostgREST client to issue a request')
  const [input, init] = call
  const url = new URL(input instanceof Request ? input.url : String(input))
  expect(url.origin).toBe('http://postgrest.invalid')
  expect(url.pathname).toBe('/rest/v1/midsland_print_jobs')
  expect(Object.fromEntries(url.searchParams)).toEqual({
    select: 'id', vestiging: 'eq.Midsland', status: 'eq.pending', limit: '1',
  })
  expect(init?.method ?? (input instanceof Request ? input.method : 'GET')).toBe('GET')
}

describe('supabaseOpslag().keuken.heeftWerk: isolated PostgREST integration', () => {
  test('a pending Midsland row returns true with the exact bounded SELECT', async () => {
    mocks.fetch.mockResolvedValue(new Response(JSON.stringify([{ id: 'mock-job' }]), {
      status: 200, headers: { 'Content-Type': 'application/json' },
    }))
    await expect(supabaseOpslag().keuken.heeftWerk()).resolves.toBe(true)
    assertRequest()
  })

  test('an empty response returns false with the same location and status predicates', async () => {
    mocks.fetch.mockResolvedValue(new Response('[]', {
      status: 200, headers: { 'Content-Type': 'application/json' },
    }))
    await expect(supabaseOpslag().keuken.heeftWerk()).resolves.toBe(false)
    assertRequest()
  })

  test('a PostgREST error rejects instead of reporting an empty queue', async () => {
    mocks.fetch.mockResolvedValue(new Response(JSON.stringify({ message: 'mock unavailable', code: 'mock' }), {
      status: 503, headers: { 'Content-Type': 'application/json' },
    }))
    await expect(supabaseOpslag().keuken.heeftWerk()).rejects.toThrow('midsland_wachtrij_onbereikbaar')
    assertRequest()
  })

  test('a fetch failure rejects without falling through to any real network', async () => {
    mocks.fetch.mockRejectedValue(new Error('mock transport failure'))
    await expect(supabaseOpslag().keuken.heeftWerk()).rejects.toThrow('midsland_wachtrij_onbereikbaar')
    assertRequest()
  })
})