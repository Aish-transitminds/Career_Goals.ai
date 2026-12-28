import assert from 'node:assert/strict';
import seed from '../../src/data/universities.json';
import { University, UserProfile } from '../../src/types';
import { getAnnualTuitionEur, hasTakenAnyExam, matchUniversity } from '../../src/utils/matchEngine';
import { checkBudgetFit } from '../../src/utils/financialUtils';

const manchester = (seed as unknown as University[]).find((u) => u.id === 'manchester_acs')!;

// £41,400 is about €49,680, so a €45,000 budget does not cover it
assert.equal(getAnnualTuitionEur('£41,400 / year'), 49680);
assert.equal(getAnnualTuitionEur('€6,000 / semester'), 12000);
assert.equal(getAnnualTuitionEur('€0 (Tuition-free)'), 0);
assert.equal(getAnnualTuitionEur(''), null, 'unknown tuition must not look free');
assert.equal(checkBudgetFit(manchester, 45000).fits, false);
assert.equal(checkBudgetFit(manchester, 50000).fits, true);

const profile = {
  uid: 'u', name: 'Test', examsTaken: true, targetCountries: [], createdAt: '',
  exams: { ielts: 6.5, toefl: null, gre: null, gmat: null },
} as unknown as UserProfile;
const score = (budget: number) =>
  matchUniversity({ ...profile, budget }, { ...manchester, requirements: { ...manchester.requirements, min_ielts: 7 } }).fitScore;
assert.ok(score(50000) > score(45000), 'only a budget that covers the EUR cost earns the bonus');

assert.equal(hasTakenAnyExam({ ...profile, exams: {} } as unknown as UserProfile), false);

console.log('All budget currency tests passed.');
