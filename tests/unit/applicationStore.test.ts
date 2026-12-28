import assert from 'node:assert/strict';
import { loadApplications, saveApplication, trackApplication, withStatus } from '../../src/services/applicationStore';

const data = new Map<string, string>();
globalThis.localStorage = {
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => void data.set(key, value),
} as unknown as Storage;

const demo = { uid: 'demo', isMock: true };

async function run() {
  await trackApplication(demo, 'tum_informatics', 'planned');
  const [planned] = await loadApplications(demo);
  await saveApplication(demo, { ...planned, notes: 'Ref 123' });

  const applied = await trackApplication(demo, 'tum_informatics', 'applied');
  assert.equal(applied.status, 'applied');
  assert.equal(applied.notes, 'Ref 123', 'notes survive a status change');
  assert.ok(applied.appliedAt);

  const again = await trackApplication(demo, 'tum_informatics', 'planned');
  assert.equal(again.status, 'applied', 'tracking again must not downgrade');

  const rejected = withStatus(applied, 'tum_informatics', 'rejected');
  assert.equal(rejected.appliedAt, applied.appliedAt, 'submission date is kept');
  assert.equal((await loadApplications(demo)).length, 1);

  console.log('All application store tests passed.');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
