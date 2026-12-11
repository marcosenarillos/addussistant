import { createClientId } from './qpiEngine';
import { createInitialSuiteState } from './suiteEngine';
import type {
  AttendanceCourse,
  BacklogPriority,
  DayCode,
  DeliverableItem,
  DeliverablePeriod,
  MeetingPattern,
  PrerequisiteOverride,
  ScheduleItem,
  SuiteState,
} from '../types/suite';

const SUITE_STORAGE_KEY = 'addussistant_suite_v1';
const VALID_DAYS = new Set<DayCode>(['M', 'T', 'W', 'Th', 'F', 'S']);
const VALID_PATTERNS = new Set<MeetingPattern>(['MWF', 'TTH', 'WEEKLY', 'CUSTOM']);
const VALID_PERIODS = new Set<DeliverablePeriod>([
  'Prelims',
  'Midterms',
  'Pre-finals',
  'Finals',
  'Formation',
]);
const VALID_PRIORITIES = new Set<BacklogPriority>(['High', 'Normal', 'Low']);

export function loadLocalSuite(): SuiteState {
  try {
    const raw = localStorage.getItem(SUITE_STORAGE_KEY);
    if (!raw) return createInitialSuiteState();
    const parsed = JSON.parse(raw) as unknown;
    return validateAndSanitizeSuite(parsed) ?? createInitialSuiteState();
  } catch {
    return createInitialSuiteState();
  }
}

export function saveLocalSuite(suite: SuiteState): void {
  try {
    localStorage.setItem(SUITE_STORAGE_KEY, JSON.stringify(suite));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLocalSuite(): void {
  try {
    localStorage.removeItem(SUITE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function validateAndSanitizeSuite(input: unknown): SuiteState | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;

  const rawSchedule = Array.isArray(obj.scheduleItems) ? obj.scheduleItems : [];
  const scheduleItems: ScheduleItem[] = rawSchedule
    .slice(0, 40)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const daysRaw = Array.isArray(item.days) ? item.days : [];
      const days = daysRaw
        .map((d) => String(d))
        .filter((d): d is DayCode => VALID_DAYS.has(d as DayCode));
      const start = Math.max(360, Math.min(1320, Number(item.startMinutes) || 450));
      const end = Math.max(start + 30, Math.min(1380, Number(item.endMinutes) || start + 90));
      return {
        id: typeof item.id === 'string' && item.id ? item.id.slice(0, 40) : createClientId('sch'),
        courseCode: String(item.courseCode ?? '').slice(0, 32),
        courseTitle: String(item.courseTitle ?? '').slice(0, 140),
        professor: String(item.professor ?? '').slice(0, 120),
        section: String(item.section ?? '').slice(0, 24),
        room: String(item.room ?? '').slice(0, 24),
        days: days.length > 0 ? days : ['M', 'W', 'F'],
        startMinutes: start,
        endMinutes: end,
        colorIndex: Math.abs(Number(item.colorIndex) || idx) % 6,
      };
    });

  const rawAttendance = Array.isArray(obj.attendanceCourses) ? obj.attendanceCourses : [];
  const attendanceCourses: AttendanceCourse[] = rawAttendance
    .slice(0, 30)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const patternStr = String(item.pattern ?? 'MWF');
      const pattern: MeetingPattern = VALID_PATTERNS.has(patternStr as MeetingPattern)
        ? (patternStr as MeetingPattern)
        : 'CUSTOM';
      const rawTotal = Math.max(1, Math.min(120, Number(item.totalMeetings) || 36));
      const totalMeetings =
        pattern === 'MWF' || pattern === 'TTH'
          ? 36
          : pattern === 'WEEKLY'
            ? 18
            : rawTotal;
      const absences = Math.max(0, Math.min(120, Number(item.absences) || 0));
      const lates = Math.max(0, Math.min(360, Number(item.lates) || 0));
      return {
        id: typeof item.id === 'string' && item.id ? item.id.slice(0, 40) : createClientId('att'),
        courseCode: String(item.courseCode ?? '').slice(0, 32),
        courseTitle: String(item.courseTitle ?? '').slice(0, 140),
        pattern,
        totalMeetings,
        absences,
        lates,
        notes: String(item.notes ?? '').slice(0, 160),
      };
    });

  const rawDeliverables = Array.isArray(obj.deliverables) ? obj.deliverables : [];
  const deliverables: DeliverableItem[] = rawDeliverables
    .slice(0, 120)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const periodStr = String(item.period ?? 'Midterms');
      const period: DeliverablePeriod = VALID_PERIODS.has(periodStr as DeliverablePeriod)
        ? (periodStr as DeliverablePeriod)
        : 'Midterms';
      const priorityStr = String(item.priority ?? 'Normal');
      const priority: BacklogPriority = VALID_PRIORITIES.has(priorityStr as BacklogPriority)
        ? (priorityStr as BacklogPriority)
        : 'Normal';
      const rawCode = String(item.courseCode ?? '').trim().toUpperCase().slice(0, 32);
      const courseCode = !rawCode || rawCode === 'GENERAL' ? 'MISC' : rawCode;
      const weight = Math.max(0, Math.min(100, Number(item.weightPercent) || 0));
      const hours = Math.max(0, Math.min(200, Number(item.formationHours) || 0));
      return {
        id: typeof item.id === 'string' && item.id ? item.id.slice(0, 40) : createClientId('deliv'),
        courseCode,
        title: String(item.title ?? '').slice(0, 140),
        priority,
        notes: String(item.notes ?? '').slice(0, 200),
        period,
        dueDate: String(item.dueDate ?? '').slice(0, 20),
        weightPercent: weight,
        completed: Boolean(item.completed),
        formationHours: hours,
      };
    });

  const rawOverrides = Array.isArray(obj.prerequisiteOverrides)
    ? obj.prerequisiteOverrides
    : [];
  const prerequisiteOverrides: PrerequisiteOverride[] = rawOverrides
    .slice(0, 80)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      courseCode: String(item.courseCode ?? '').trim().toUpperCase().slice(0, 32),
      prerequisites: Array.isArray(item.prerequisites)
        ? item.prerequisites
            .slice(0, 12)
            .map((p) => String(p).trim().toUpperCase().slice(0, 32))
            .filter(Boolean)
        : [],
    }))
    .filter((item) => item.courseCode.length > 0);

  const goalNum = Number(obj.formationGoalHours);
  const formationGoalHours =
    Number.isFinite(goalNum) && goalNum >= 0 && goalNum <= 500 ? goalNum : 40;

  return {
    updatedAt:
      typeof obj.updatedAt === 'string' && obj.updatedAt
        ? obj.updatedAt
        : new Date().toISOString(),
    scheduleItems,
    attendanceCourses,
    deliverables,
    formationGoalHours,
    prerequisiteOverrides,
  };
}
