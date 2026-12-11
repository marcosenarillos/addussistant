import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import type { AdduGrade, RoadmapState, SemesterBlock, TermCode } from '../types/qpi';
import { ADDU_GRADE_POINTS, createClientId, EPOCH_ISO, formatSemesterTitle } from './qpiEngine';

const LOCAL_STORAGE_KEY = 'addussistant_roadmap_v1';
const ONBOARDING_SEEN_KEY = 'addussistant_onboarding_seen_v1';
const SYNC_META_STORAGE_KEY = 'addussistant_sync_meta_v1';
const VALID_GRADES = new Set<string>(Object.keys(ADDU_GRADE_POINTS));

export interface SyncMeta {
  uid: string;
  roadmapHash: string;
  suiteHash: string;
}

export function loadSyncMeta(uid: string): SyncMeta | null {
  try {
    const raw = localStorage.getItem(SYNC_META_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    const obj = parsed as Record<string, unknown>;
    if (obj.uid !== uid) return null;
    return {
      uid,
      roadmapHash: typeof obj.roadmapHash === 'string' ? obj.roadmapHash : '',
      suiteHash: typeof obj.suiteHash === 'string' ? obj.suiteHash : '',
    };
  } catch {
    return null;
  }
}

export function saveSyncMeta(meta: SyncMeta): void {
  try {
    localStorage.setItem(SYNC_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function clearSyncMeta(): void {
  try {
    localStorage.removeItem(SYNC_META_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function hasSeenOnboarding(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_SEEN_KEY) === '1';
  } catch {
    return true;
  }
}

export function markOnboardingSeen(): void {
  try {
    localStorage.setItem(ONBOARDING_SEEN_KEY, '1');
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
}

export function loadLocalRoadmap(): RoadmapState | null {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return validateAndSanitizeRoadmap(parsed);
  } catch {
    return null;
  }
}

export function saveLocalRoadmap(roadmap: RoadmapState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(roadmap));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function clearLocalRoadmap(): void {
  try {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function validateAndSanitizeRoadmap(input: unknown): RoadmapState | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;
  if (!Array.isArray(obj.semesters)) return null;

  const semesters: SemesterBlock[] = [];
  for (const rawSem of obj.semesters.slice(0, 30)) {
    if (!rawSem || typeof rawSem !== 'object') continue;
    const s = rawSem as Record<string, unknown>;
    const yearLevel = Math.max(1, Math.min(6, Number(s.yearLevel) || 1));
    const termRaw = String(s.termCode ?? '1');
    const termCode: TermCode = termRaw === '2' ? '2' : termRaw === '3' ? '3' : '1';
    const rawCourses = Array.isArray(s.courses) ? s.courses : [];

    const courses = rawCourses
      .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
      .map((c) => {
        const gradeStr = typeof c.grade === 'string' ? c.grade : null;
        const grade: AdduGrade | null =
          gradeStr && VALID_GRADES.has(gradeStr) ? (gradeStr as AdduGrade) : null;
        const units = Number(c.units);
        return {
          id: typeof c.id === 'string' && c.id ? c.id : createClientId('crs'),
          code: String(c.code ?? '').slice(0, 32),
          title: String(c.title ?? '').slice(0, 140),
          units: Number.isFinite(units) && units >= 0 && units <= 24 ? units : 0,
          grade,
          includeInQpi: typeof c.includeInQpi === 'boolean' ? c.includeInQpi : true,
        };
      });

    semesters.push({
      id: typeof s.id === 'string' && s.id ? s.id : createClientId('sem'),
      yearLevel,
      termCode,
      label:
        typeof s.label === 'string' && s.label.trim()
          ? s.label.trim().slice(0, 80)
          : formatSemesterTitle(yearLevel, termCode),
      collapsed: Boolean(s.collapsed),
      courses,
    });
  }

  return {
    programCode: String(obj.programCode ?? 'CUSTOM').slice(0, 40),
    programName: String(obj.programName ?? 'Custom Academic Plan').slice(0, 200),
    divisionCode: String(obj.divisionCode ?? 'CUSTOM').slice(0, 20),
    updatedAt:
      typeof obj.updatedAt === 'string' && obj.updatedAt
        ? obj.updatedAt
        : EPOCH_ISO,
    semesters,
  };
}

export function encodeSnapshotUrl(roadmap: RoadmapState): string {
  const payload = compressToEncodedURIComponent(JSON.stringify(roadmap));
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#snapshot=${payload}`;
}

export function decodeSnapshotFromHash(hash: string): RoadmapState | null {
  try {
    if (!hash.startsWith('#snapshot=')) return null;
    const encoded = hash.slice('#snapshot='.length);
    if (!encoded) return null;
    const json = decompressFromEncodedURIComponent(encoded);
    if (!json) return null;
    return validateAndSanitizeRoadmap(JSON.parse(json));
  } catch {
    return null;
  }
}
