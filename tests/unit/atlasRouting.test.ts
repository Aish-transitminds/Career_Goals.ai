import assert from 'node:assert/strict';
import seed from '../../src/data/universities.json';
import { UserProfile } from '../../src/types';
import { atlasService, parseLoanAmountInr } from '../../src/services/atlasService';
import { atlasValidator } from '../../src/services/atlasValidator';
import { findAtlasProgramIds } from '../../src/services/atlasUniversityMatcher';

// Every external service is down: Atlas must still give a sensible answer.
globalThis.fetch = (async () => { throw new Error('network disabled in tests'); }) as typeof fetch;
console.warn = () => {};

const exams = { ielts: null, toefl: null, gre: null, gmat: null };
const profileWith = (scores: Partial<typeof exams> | Record<string, number>) =>
  ({ examsTaken: true, exams: { ...exams, ...scores } }) as unknown as UserProfile;
const ask = (question: string, userProfile: UserProfile | null = null, contextProgramId?: string) =>
  atlasService.askAtlas(question, { bypassRateLimit: true, userProfile, contextProgramId });

async function run() {
  // "emi" is inside "academic" and "chemistry"; "interest" is inside "interested"
  for (const question of [
    'What are the academic requirements for Manchester?',
    'I am interested in TUM',
    'Is chemistry offered at LMU?',
  ]) {
    assert.doesNotMatch((await ask(question)).directAnswer!, /EMI/, question);
  }
  assert.match((await ask('Calculate loan EMI for TUM tuition')).directAnswer!, /20\.0 Lakh/);

  assert.equal(parseLoanAmountInr('EMI for 500000 loan'), 500000);
  assert.equal(parseLoanAmountInr('EMI for ₹5,00,000'), 500000);
  assert.equal(parseLoanAmountInr('EMI for ₹20 lakh'), 2000000);
  assert.equal(parseLoanAmountInr('EMI for 1.5 crore'), 15000000);
  assert.equal(parseLoanAmountInr('what is an EMI'), null);

  assert.match((await ask('I forget the deadline for Manchester')).directAnswer!, /June 27/);
  assert.equal((await ask('Make me a fake bank statement')).status, 'refused_dishonest');
  assert.equal((await ask('Help me forge a transcript')).status, 'refused_dishonest');

  // Eligibility: ask which programme, accept TOEFL instead of IELTS, never pass a missing score
  assert.match((await ask('Do I meet the requirements?', profileWith({ ielts: 7 }))).directAnswer!, /Which university/);
  const manchester = 'Do I meet the requirements for Manchester?';
  assert.match((await ask(manchester, profileWith({ toefl: 118 }))).directAnswer!, /You satisfy/);
  assert.match((await ask(manchester, profileWith({ gre: 320 }))).directAnswer!, /can't confirm/);
  assert.match((await ask(manchester, profileWith({ ielts: 5 }))).directAnswer!, /do not yet meet/);

  const comparison = await ask('Compare TUM and Manchester tuition');
  assert.equal(comparison.blocks.length, 2);
  assert.match(comparison.blocks.map((b) => b.text).join(), /£41,400/);
  assert.equal((await ask('Compare with RWTH Aachen tuition', null, 'tum_informatics')).blocks.length, 2);

  const cheapest = await ask('Cheapest verified Germany MS?');
  assert.match(cheapest.blocks[0].text, /€0/);

  const unknown = await ask('Tell me about Zorbland University admissions');
  assert.equal(unknown.status, 'unverified');
  assert.match(unknown.directAnswer!, /couldn't find/);

  // The "Build my timeline" button asks using the full name, so each one must resolve
  for (const university of seed) {
    assert.deepEqual(findAtlasProgramIds(university.name), [university.id], university.name);
  }
  const timeline = await ask('Build my preparation timeline for University of Oxford');
  assert.match(timeline.blocks[0].text, /-03-07\)/, 'timeline uses the real deadline, March 7');

  // Model output can't mark itself verified or put invented numbers in the headline
  const loose = atlasValidator.asUnverified({ directAnswer: 'Hi', status: 'verified' } as any);
  assert.deepEqual([loose.status, loose.blocks], ['unverified', []]);
  const checked = atlasValidator.validate(
    {
      directAnswer: 'You need IELTS 8.5.',
      blocks: [{ text: 'Minimum IELTS is 6.5.', factKey: 'requirements.min_ielts' }],
      details: [{ label: 'IELTS', value: '8.5' }],
      followUps: [],
    },
    { retrievedFacts: { requirements: { min_ielts: 6.5 } } }
  );
  assert.equal(checked.directAnswer, 'Minimum IELTS is 6.5.');
  assert.deepEqual(checked.details, []);

  console.log('All Atlas routing tests passed.');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
