import assert from 'node:assert/strict';
import { getNextDeadline } from '../../src/utils/deadlineUtils';

const now = new Date('2026-12-28T10:00:00Z');
const next = (text: string | null, at = now) => getNextDeadline(text, at)?.toISOString().slice(0, 10) ?? null;

assert.equal(next('July 1 (Rolling admissions)'), '2027-07-01');
assert.equal(next('May 31 (Winter) / November 30 (Summer)'), '2027-05-31');
assert.equal(next('May 31 (Winter) / November 30 (Summer)', new Date('2026-08-01T00:00:00Z')), '2026-11-30');
assert.equal(next('December 28', now), '2026-12-28', 'a deadline today is still open');
assert.equal(next('2027-03-15'), '2027-03-15');
assert.equal(next('15 rolling places'), null);
assert.equal(next(null), null);

console.log('All deadline tests passed.');
