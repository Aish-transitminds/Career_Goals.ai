/**
 * Groq LLM Service for Atlas AI (local development only)
 * File: src/services/groqService.ts
 *
 * Requests go to the Vite dev server's /api/groq proxy, which attaches GROQ_API_KEY.
 * The browser never sees the key. Production builds have no proxy, so Atlas uses
 * Firebase AI Logic there. To use Groq in production, serve /api/groq from a backend.
 */

import { GROQ_MODEL, GROQ_FALLBACK_MODEL, GROQ_API_URL } from '../config/modelConfig';
import { AtlasStructuredResponse } from '../types/atlas';

declare const __GROQ_PROXY_ENABLED__: boolean | undefined;

export function isGroqAvailable(): boolean {
  return typeof __GROQ_PROXY_ENABLED__ !== 'undefined' && __GROQ_PROXY_ENABLED__ === true;
}

export async function generateWithGroq(
  systemPrompt: string,
  userPrompt: string,
  enabled: boolean = isGroqAvailable()
): Promise<AtlasStructuredResponse> {
  if (!enabled) {
    throw new Error('Groq proxy is not configured');
  }

  const callGroq = async (model: string) => {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.1,
        max_tokens: 600,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      throw new Error(`Groq API error (${response.status})`);
    }

    const data = await response.json();
    const content: string | undefined = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('Groq returned empty content');
    }
    return JSON.parse(content.match(/\{[\s\S]*\}/)?.[0] ?? content) as AtlasStructuredResponse;
  };

  try {
    return await callGroq(GROQ_MODEL);
  } catch (err) {
    console.warn(`[Groq] Primary model ${GROQ_MODEL} failed, trying fallback ${GROQ_FALLBACK_MODEL}:`, err);
    return await callGroq(GROQ_FALLBACK_MODEL);
  }
}
