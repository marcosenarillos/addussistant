import { initializeApp } from 'firebase/app';
import {
  deleteUser,
  getAuth,
  GoogleAuthProvider,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { RoadmapState } from '../types/qpi';
import type { SuiteState } from '../types/suite';
import { EPOCH_ISO } from './qpiEngine';
import { validateAndSanitizeRoadmap } from './storage';
import { validateAndSanitizeSuite } from './suiteStorage';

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

export async function deleteCloudUserAndData(): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) return;

  const uid = currentUser.uid;
  const roadmapPath = getRoadmapPath(uid);
  const suitePath = getSuitePath(uid);

  // Delete Firestore documents while authenticated so owner-only security rules allow deletion.
  try {
    await deleteDoc(doc(db, 'users', uid, 'roadmaps', DEFAULT_ROADMAP_DOC_ID));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, roadmapPath);
  }

  try {
    await deleteDoc(doc(db, 'users', uid, 'suite', DEFAULT_SUITE_DOC_ID));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, suitePath);
  }

  try {
    await deleteUser(currentUser);
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === 'auth/requires-recent-login') {
      await reauthenticateWithPopup(currentUser, googleProvider);
      await deleteUser(currentUser);
      return;
    }
    throw error;
  }
}

const DEFAULT_ROADMAP_DOC_ID = 'default';
const DEFAULT_SUITE_DOC_ID = 'default';

function getRoadmapPath(uid: string): string {
  return `users/${uid}/roadmaps/${DEFAULT_ROADMAP_DOC_ID}`;
}

function getSuitePath(uid: string): string {
  return `users/${uid}/suite/${DEFAULT_SUITE_DOC_ID}`;
}

function extractIsoTimestamp(raw: unknown): string {
  if (raw && typeof (raw as { toDate?: unknown }).toDate === 'function') {
    return (raw as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof raw === 'string' && raw) {
    return raw;
  }
  return EPOCH_ISO;
}

function parseRoadmapSnapshotData(data: DocumentData): RoadmapState | null {
  return validateAndSanitizeRoadmap({
    programCode: data.programCode,
    programName: data.programName,
    divisionCode: data.divisionCode,
    updatedAt: extractIsoTimestamp(data.updatedAt),
    semesters: data.semesters,
  });
}

function parseSuiteSnapshotData(data: DocumentData): SuiteState | null {
  return validateAndSanitizeSuite({
    updatedAt: extractIsoTimestamp(data.updatedAt),
    scheduleItems: data.scheduleItems,
    attendanceCourses: data.attendanceCourses,
    deliverables: data.deliverables,
    formationGoalHours: data.formationGoalHours,
    prerequisiteOverrides: data.prerequisiteOverrides,
  });
}

export async function loadCloudRoadmap(uid: string): Promise<RoadmapState | null> {
  const path = getRoadmapPath(uid);
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'roadmaps', DEFAULT_ROADMAP_DOC_ID));
    if (!snap.exists()) return null;
    return parseRoadmapSnapshotData(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeCloudRoadmap(
  uid: string,
  onData: (roadmap: RoadmapState | null) => void,
): () => void {
  const path = getRoadmapPath(uid);
  const docRef = doc(db, 'users', uid, 'roadmaps', DEFAULT_ROADMAP_DOC_ID);
  return onSnapshot(
    docRef,
    (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(parseRoadmapSnapshotData(snap.data()));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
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

export async function loadCloudSuite(uid: string): Promise<SuiteState | null> {
  const path = getSuitePath(uid);
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'suite', DEFAULT_SUITE_DOC_ID));
    if (!snap.exists()) return null;
    return parseSuiteSnapshotData(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeCloudSuite(
  uid: string,
  onData: (suite: SuiteState | null) => void,
): () => void {
  const path = getSuitePath(uid);
  const docRef = doc(db, 'users', uid, 'suite', DEFAULT_SUITE_DOC_ID);
  return onSnapshot(
    docRef,
    (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(parseSuiteSnapshotData(snap.data()));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
}

export async function saveCloudSuite(uid: string, suite: SuiteState): Promise<void> {
  const path = getSuitePath(uid);
  const docRef = doc(db, 'users', uid, 'suite', DEFAULT_SUITE_DOC_ID);

  // Defensive clamping matching firebase-blueprint.json
  const sanitized = validateAndSanitizeSuite(suite);
  const safeScheduleItems = (sanitized?.scheduleItems ?? []).slice(0, 40).map((item) => ({
    id: String(item.id).slice(0, 40),
    courseCode: String(item.courseCode).slice(0, 32),
    courseTitle: String(item.courseTitle).slice(0, 140),
    professor: String(item.professor ?? '').slice(0, 120),
    section: String(item.section).slice(0, 24),
    room: String(item.room).slice(0, 24),
    days: item.days.slice(0, 6),
    startMinutes: item.startMinutes,
    endMinutes: item.endMinutes,
    colorIndex: item.colorIndex,
  }));
  const safeAttendanceCourses = (sanitized?.attendanceCourses ?? []).slice(0, 30).map((item) => ({
    id: String(item.id).slice(0, 40),
    courseCode: String(item.courseCode).slice(0, 32),
    courseTitle: String(item.courseTitle).slice(0, 140),
    pattern: item.pattern,
    totalMeetings: item.totalMeetings,
    absences: item.absences,
    lates: item.lates,
    notes: String(item.notes).slice(0, 160),
  }));
  const safeDeliverables = (sanitized?.deliverables ?? []).slice(0, 120).map((item) => ({
    id: String(item.id).slice(0, 40),
    courseCode: String(item.courseCode).slice(0, 32),
    title: String(item.title).slice(0, 140),
    priority: item.priority ?? 'Normal',
    notes: String(item.notes ?? '').slice(0, 200),
    period: item.period,
    dueDate: String(item.dueDate).slice(0, 20),
    weightPercent: item.weightPercent,
    completed: Boolean(item.completed),
    formationHours: item.formationHours,
  }));
  const safeOverrides = (sanitized?.prerequisiteOverrides ?? []).slice(0, 80).map((ov) => ({
    courseCode: String(ov.courseCode).slice(0, 32),
    prerequisites: ov.prerequisites.slice(0, 12).map((p) => String(p).slice(0, 32)),
  }));
  const safeGoal = Math.max(0, Math.min(500, Number(sanitized?.formationGoalHours ?? 40) || 0));

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        scheduleItems: safeScheduleItems,
        attendanceCourses: safeAttendanceCourses,
        deliverables: safeDeliverables,
        formationGoalHours: safeGoal,
        prerequisiteOverrides: safeOverrides,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ownerId: uid,
        scheduleItems: safeScheduleItems,
        attendanceCourses: safeAttendanceCourses,
        deliverables: safeDeliverables,
        formationGoalHours: safeGoal,
        prerequisiteOverrides: safeOverrides,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
