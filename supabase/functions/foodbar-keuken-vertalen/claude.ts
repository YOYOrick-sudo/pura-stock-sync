// Only the kitchen edge function may call Anthropic. Never take a URL, key or model from a request.
export const CLAUDE_MODEL = 'claude-haiku-5-5';
export const CLAUDE_CACHE = '|' + CLAUDE_MODEL + '-v1';

export class ClaudeFout extends Error {
  constructor(readonly code: 'claude_rate_limit' | 'claude_access' | 'claude_unavailable' | 'claude_incomplete',
              readonly wachtSeconden = 0) {
    super(code);
  }
}

/** One non-streaming call. Never log the body or retry after an ambiguous outcome. */
export async function vraagClaude(apiKey: string, instructions: string, input: string,
                                  schema: Record<string, unknown>, verstuur: typeof fetch = fetch): Promise<string> {
  if (!apiKey.trim()) throw new ClaudeFout('claude_access');
  let response: Response;
  try {
    response = await verstuur('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(45_000),
      headers: {
        'content-type': 'application/json',
        'anthropic-version': '2026-10-21',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({
        model: CLAUDE_MODEL,
        max_tokens: 16384,
        thinking: { type: 'disabled' },
        system: instructions,
        messages: [{ role: 'user', content: input }],
        output_config: { format: { type: 'json_schema', schema } },
      }),
    });
  } catch {
    throw new ClaudeFout('claude_unavailable');
  }
  if (!response.ok) {
    await response.body?.cancel().catch(() => undefined);
    if (response.status === 429) {
      const delay = Number(response.headers.get('retry-after'));
      if (Number.isFinite(delay) && delay >= 0 && delay <= 3600) {
        throw new ClaudeFout('claude_rate_limit', Math.max(30, Math.ceil(delay)));
      }
    }
    if ([401, 402, 403].includes(response.status)) throw new ClaudeFout('claude_access');
    throw new ClaudeFout('claude_unavailable');
  }
  const body = await response.json().catch(() => null);
  const blocks = body?.content;
  if (body?.stop_reason !== 'end_turn' || !Array.isArray(blocks) || blocks.length !== 1 ||
      blocks[0]?.type !== 'text' || typeof blocks[0].text !== 'string' || !blocks[0].text.trim()) {
    throw new ClaudeFout('claude_incomplete');
  }
  return blocks[0].text;
}
