/**
 * Single place to read and write tracked applications.
 * Demo sessions have no Firebase login, so they live in localStorage; real users use Firestore.
 */

import { doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { getUserApplications } from './firestoreService';
import { Application, ApplicationStatus } from '../types';

export interface ApplicationOwner {
  uid: string;
  isMock?: boolean;
}

const storageKey = (uid: string) => `abroadpath_mock_apps_${uid}`;

function readLocal(uid: string): Application[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(uid)) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function loadApplications(user: ApplicationOwner): Promise<Application[]> {
  return user.isMock ? readLocal(user.uid) : getUserApplications(user.uid);
}

/** Saves an application. Rejects if it was not stored, so callers can tell the user. */
export async function saveApplication(user: ApplicationOwner, application: Application): Promise<void> {
  if (user.isMock) {
    const others = readLocal(user.uid).filter((item) => item.id !== application.id);
    localStorage.setItem(storageKey(user.uid), JSON.stringify([...others, application]));
    return;
  }
  await setDoc(doc(db, 'users', user.uid, 'applications', application.id), application, { merge: true });
}

/** Builds the next version of an application, keeping its notes and original submission date. */
export function withStatus(
  existing: Application | undefined,
  universityId: string,
  status: ApplicationStatus,
  now: string = new Date().toISOString()
): Application {
  return {
    id: existing?.id ?? universityId,
    universityId,
    status,
    appliedAt: status === 'planned' ? null : existing?.appliedAt ?? (status === 'applied' ? now : null),
    updatedAt: now,
    notes: existing?.notes ?? null,
  };
}

/** Starts tracking a university. Never downgrades one that is already tracked to "planned". */
export async function trackApplication(
  user: ApplicationOwner,
  universityId: string,
  status: 'planned' | 'applied'
): Promise<Application> {
  const existing = (await loadApplications(user)).find((item) => item.universityId === universityId);
  if (existing && (status === 'planned' || existing.status !== 'planned')) return existing;
  const next = withStatus(existing, universityId, status);
  await saveApplication(user, next);
  return next;
}
