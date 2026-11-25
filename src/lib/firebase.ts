import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { RoadmapState } from '../types/qpi';
import { validateAndSanitizeRoadmap } from './storage';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

const DEFAULT_ROADMAP_DOC_ID = 'default';

function getRoadmapPath(uid: string): string {
  return `users/${uid}/roadmaps/${DEFAULT_ROADMAP_DOC_ID}`;
}

export async function loadCloudRoadmap(uid: string): Promise<RoadmapState | null> {
  const path = getRoadmapPath(uid);
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'roadmaps', DEFAULT_ROADMAP_DOC_ID));
    if (!snap.exists()) return null;
    const data = snap.data();
    const sanitized = validateAndSanitizeRoadmap({
      programCode: data.programCode,
      programName: data.programName,
      divisionCode: data.divisionCode,
      updatedAt:
        data.updatedAt && typeof data.updatedAt.toDate === 'function'
          ? data.updatedAt.toDate().toISOString()
          : new Date().toISOString(),
      semesters: data.semesters,
    });
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudRoadmap(uid: string, roadmap: RoadmapState): Promise<void> {
  const path = getRoadmapPath(uid);
  const docRef = doc(db, 'users', uid, 'roadmaps', DEFAULT_ROADMAP_DOC_ID);

  // Enforce blueprint boundaries prior to write
  const safeProgramCode = String(roadmap.programCode || 'CUSTOM').slice(0, 40);
  const safeProgramName = String(roadmap.programName || 'Custom Academic Plan').slice(0, 200);
  const safeDivisionCode = String(roadmap.divisionCode || 'CUSTOM').slice(0, 20);
  const safeSemesters = roadmap.semesters.slice(0, 30).map((sem) => ({
    id: String(sem.id).slice(0, 40),
    yearLevel: sem.yearLevel,
    termCode: sem.termCode,
    label: String(sem.label).slice(0, 80),
    collapsed: Boolean(sem.collapsed),
    courses: sem.courses.map((c) => ({
      id: String(c.id).slice(0, 40),
      code: String(c.code).slice(0, 32),
      title: String(c.title).slice(0, 140),
      units: Number(c.units) || 0,
      grade: c.grade,
      includeInQpi: Boolean(c.includeInQpi),
    })),
  }));

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        programCode: safeProgramCode,
        programName: safeProgramName,
        divisionCode: safeDivisionCode,
        semesters: safeSemesters,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ownerId: uid,
        programCode: safeProgramCode,
        programName: safeProgramName,
        divisionCode: safeDivisionCode,
        semesters: safeSemesters,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
