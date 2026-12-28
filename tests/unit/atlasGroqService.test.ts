import assert from 'node:assert/strict';
import { generateWithGroq } from '../../src/services/groqService';

async function testGroqNoKey() {
  try {
    await generateWithGroq('system', 'user');
    assert.fail('Expected error when no key provided');
  } catch (err: any) {
    assert.match(err.message, /Groq proxy is not configured/);
  }
}

async function testRequestNeverCarriesAKey() {
  const realFetch = globalThis.fetch;
  const calls: Array<{ url: string; init: RequestInit }> = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const content = 'Here you go: {"directAnswer":"ok","blocks":[],"followUps":[]}';
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }));
  }) as typeof fetch;
  try {
    const answer = await generateWithGroq('system', 'user', true);
    assert.equal(answer.directAnswer, 'ok');
    assert.equal(calls[0].url, '/api/groq');
    assert.equal(new Headers(calls[0].init.headers).has('authorization'), false);
  } finally {
    globalThis.fetch = realFetch;
  }
}

async function run() {
  await testRequestNeverCarriesAKey();
  await testGroqNoKey();
  console.log('All Atlas Groq service tests passed.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

