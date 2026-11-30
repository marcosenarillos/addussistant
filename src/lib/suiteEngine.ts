import { JACINTO_BUILDINGS, type JacintoBuildingInfo } from '../data/jacintoDirectory';
import { createClientId } from './qpiEngine';
import type { AdduGrade, ProgramTemplate, RoadmapState } from '../types/qpi';
import type {
  AttendanceCourse,
  DayCode,
  DeliverableItem,
  MeetingPattern,
  PrerequisiteOverride,
  ScheduleItem,
  SuiteState,
} from '../types/suite';

export const DAY_ORDER: DayCode[] = ['M', 'T', 'W', 'Th', 'F', 'S'];

export const DAY_LABELS: Record<DayCode, string> = {
  M: 'Monday',
  T: 'Tuesday',
  W: 'Wednesday',
  Th: 'Thursday',
  F: 'Friday',
  S: 'Saturday',
};

export const PRESCRIBED_MEETINGS_BY_PATTERN: Record<
  MeetingPattern,
  { label: string; defaultTotal: number; hint: string }
> = {
  MWF: {
    label: 'MWF (3x/week)',
    defaultTotal: 54,
    hint: '18 weeks × 3 meetings = 54 sessions (10 max cuts)',
  },
  TTH: {
    label: 'TTh / MW (2x/week)',
    defaultTotal: 36,
    hint: '18 weeks × 2 meetings = 36 sessions (7 max cuts)',
  },
  WEEKLY: {
    label: 'Weekly Lab / NSTP (1x/week)',
    defaultTotal: 18,
    hint: '18 weeks × 1 meeting = 18 sessions (3 max cuts)',
  },
  CUSTOM: {
    label: 'Custom Session Count',
    defaultTotal: 45,
    hint: 'Enter exact meetings from your syllabus',
  },
};

export function createInitialSuiteState(): SuiteState {
  return {
    updatedAt: new Date().toISOString(),
    scheduleItems: [],
    attendanceCourses: [],
    deliverables: [],
    formationGoalHours: 40,
    prerequisiteOverrides: [],
  };
}

export function formatMinutesToTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)));
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatMinutesTo24h(minutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parse24hToMinutes(timeStr: string, fallback = 450): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return fallback;
  const h = Number.parseInt(match[1], 10);
  const m = Number.parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return fallback;
  return h * 60 + m;
}

export interface ScheduleConflict {
  id: string;
  itemA: ScheduleItem;
  itemB: ScheduleItem;
  sharedDays: DayCode[];
  overlapStart: number;
  overlapEnd: number;
}

export function detectScheduleConflicts(items: ScheduleItem[]): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      const sharedDays = a.days.filter((d) => b.days.includes(d));
      if (sharedDays.length === 0) continue;
      const overlapStart = Math.max(a.startMinutes, b.startMinutes);
      const overlapEnd = Math.min(a.endMinutes, b.endMinutes);
      if (overlapStart < overlapEnd) {
        conflicts.push({
          id: `${a.id}__${b.id}`,
          itemA: a,
          itemB: b,
          sharedDays,
          overlapStart,
          overlapEnd,
        });
      }
    }
  }
  return conflicts;
}

const ICS_BYDAY: Record<DayCode, string> = {
  M: 'MO',
  T: 'TU',
  W: 'WE',
  Th: 'TH',
  F: 'FR',
  S: 'SA',
};

const JS_DAY_OFFSET: Record<DayCode, number> = {
  M: 1,
  T: 2,
  W: 3,
  Th: 4,
  F: 5,
  S: 6,
};

function formatIcsLocalDateTime(date: Date, minutesFromMidnight: number): string {
  const y = date.getFullYear();
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const h = String(Math.floor(minutesFromMidnight / 60)).padStart(2, '0');
  const m = String(minutesFromMidnight % 60).padStart(2, '0');
  return `${y}${mo}${d}T${h}${m}00`;
}

function escapeIcsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
}

export function generateScheduleIcs(
  items: ScheduleItem[],
  programCode: string,
): string {
  const now = new Date();
  const monday = new Date(now);
  const currentDay = monday.getDay(); // 0=Sun..6=Sat
  const diffToMonday = currentDay === 0 ? 1 : 1 - currentDay;
  monday.setDate(monday.getDate() + diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AdDUssistant//Jacinto Class Schedule//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeIcsText(`AdDU ${programCode} Class Schedule`)}`,
  ];

  const dtStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');

  for (const item of items) {
    if (item.days.length === 0) continue;
    const sortedDays = [...item.days].sort(
      (a, b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b),
    );
    const firstDay = sortedDays[0];
    const startDate = new Date(monday);
    startDate.setDate(monday.getDate() + (JS_DAY_OFFSET[firstDay] - 1));

    const byDay = sortedDays.map((d) => ICS_BYDAY[d]).join(',');
    const summary = item.section
      ? `${item.courseCode} (${item.section})`
      : item.courseCode;
    const location = item.room
      ? `AdDU Jacinto Campus - ${item.room}`
      : 'Ateneo de Davao University (Jacinto Campus)';

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${item.id}@addussistant.local`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART:${formatIcsLocalDateTime(startDate, item.startMinutes)}`);
    lines.push(`DTEND:${formatIcsLocalDateTime(startDate, item.endMinutes)}`);
    lines.push(`RRULE:FREQ=WEEKLY;COUNT=${sortedDays.length * 18};BYDAY=${byDay}`);
    lines.push(`SUMMARY:${escapeIcsText(summary)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(item.courseTitle || summary)}`);
    lines.push(`LOCATION:${escapeIcsText(location)}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export interface AttendanceStatusSummary {
  maxAllowedCuts: number;
  remainingCuts: number;
  usedPercent: number;
  status: 'Safe' | 'Caution' | 'FD Risk';
}

export function calculateAttendanceStatus(
  course: AttendanceCourse,
): AttendanceStatusSummary {
  const total = Math.max(1, course.totalMeetings);
  const maxAllowedCuts = Math.floor(total * 0.2);
  const remainingCuts = Math.max(0, maxAllowedCuts - course.absences);
  const usedPercent = Math.min(150, Math.round((course.absences / Math.max(1, maxAllowedCuts)) * 100));

  let status: AttendanceStatusSummary['status'] = 'Safe';
  if (course.absences > maxAllowedCuts) {
    status = 'FD Risk';
  } else if (maxAllowedCuts === 0 ? course.absences > 0 : remainingCuts <= 1 || course.absences / maxAllowedCuts >= 0.75) {
    status = 'Caution';
  }

  return {
    maxAllowedCuts,
    remainingCuts,
    usedPercent,
    status,
  };
}

export interface ParsedRoomResult {
  raw: string;
  normalized: string;
  building: JacintoBuildingInfo | null;
  floorNumber: number | null;
  floorLabel: string;
  roomNumber: string | null;
  recognized: boolean;
  hint: string;
}

export function parseJacintoRoomCode(rawInput: string): ParsedRoomResult {
  const raw = rawInput.trim();
  const normalized = raw.toUpperCase().replace(/[\s-]+/g, '');
  if (!normalized) {
    return {
      raw,
      normalized: '',
      building: null,
      floorNumber: null,
      floorLabel: '—',
      roomNumber: null,
      recognized: false,
      hint: 'Enter a Jacinto room code like F213, J301, C207, or D500.',
    };
  }

  const match = /^([A-Z]{1,2})(\d)(\d{1,3}[A-Z]?)$/.exec(normalized);
  const prefixMatch = /^([A-Z]{1,2})/.exec(normalized);
  const prefix = match ? match[1] : prefixMatch ? prefixMatch[1] : '';
  const building =
    JACINTO_BUILDINGS.find((b) => b.prefix === prefix) ?? null;

  if (!match) {
    if (building) {
      return {
        raw,
        normalized,
        building,
        floorNumber: null,
        floorLabel: building.typicalFloors,
        roomNumber: null,
        recognized: true,
        hint: `Matched building prefix "${building.prefix}" (${building.name}). Add floor and room digits (e.g. ${building.examples[0] ?? `${building.prefix}201`}) for exact floor lookup.`,
      };
    }
    return {
      raw,
      normalized,
      building: null,
      floorNumber: null,
      floorLabel: 'Unknown',
      roomNumber: null,
      recognized: false,
      hint: 'Jacinto room codes typically start with a building letter (F, J, C, D, B, M, T, W, R) followed by floor and room digits (e.g., F213).',
    };
  }

  const floorNumber = Number.parseInt(match[2], 10);
  const ordinal =
    floorNumber === 1
      ? '1st Floor (Ground)'
      : floorNumber === 2
        ? '2nd Floor'
        : floorNumber === 3
          ? '3rd Floor'
          : `${floorNumber}th Floor`;
  const roomNumber = `${match[2]}${match[3]}`;

  return {
    raw,
    normalized,
    building,
    floorNumber,
    floorLabel: ordinal,
    roomNumber,
    recognized: Boolean(building),
    hint: building
      ? `${building.name}, ${ordinal}, Room ${roomNumber} (Jacinto Campus)`
      : `Floor ${ordinal}, Room ${roomNumber} — building prefix "${prefix}" is not in the standard Jacinto hall index.`,
  };
}

export function normalizeCourseCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, ' ');
}

const PASSING_GRADES = new Set<AdduGrade>(['A', 'B+', 'B', 'C+', 'C', 'D']);

export interface FlowchartNode {
  id: string;
  code: string;
  normalizedCode: string;
  title: string;
  units: number;
  semesterId: string;
  semesterLabel: string;
  yearLevel: number;
  termCode: '1' | '2' | '3';
  grade: AdduGrade | null;
  officialPrerequisites: string[];
  prerequisites: string[];
  hasCustomOverride: boolean;
  status: 'completed' | 'unlocked' | 'blocked';
  missingPrerequisites: string[];
  failedPrerequisites: string[];
  dependentCodes: string[];
}

export interface FlowchartColumn {
  semesterId: string;
  label: string;
  yearLevel: number;
  termCode: '1' | '2' | '3';
  nodes: FlowchartNode[];
}

export interface FlowchartGraph {
  columns: FlowchartColumn[];
  nodesByCode: Record<string, FlowchartNode>;
  edges: { id: string; fromCode: string; toCode: string; satisfied: boolean }[];
  totalOfficialLinks: number;
}

export function buildFlowchartGraph(
  roadmap: RoadmapState,
  programTemplate: ProgramTemplate | undefined,
  overrides: PrerequisiteOverride[],
): FlowchartGraph {
  // Index official prerequisites from the AdDU program curriculum API/bundle
  const officialPrereqMap = new Map<string, string[]>();
  if (programTemplate) {
    for (const subj of programTemplate.subjects) {
      const key = normalizeCourseCode(subj.subjNo);
      if (key && Array.isArray(subj.prerequisites) && subj.prerequisites.length > 0) {
        officialPrereqMap.set(key, subj.prerequisites.map(normalizeCourseCode));
      }
    }
  }

  // Index user custom prerequisite overrides
  const overrideMap = new Map<string, string[]>();
  for (const ov of overrides) {
    overrideMap.set(
      normalizeCourseCode(ov.courseCode),
      ov.prerequisites.map(normalizeCourseCode).filter(Boolean),
    );
  }

  // First pass: collect grade status per normalized course code
  const gradeByCode = new Map<string, AdduGrade | null>();
  for (const sem of roadmap.semesters) {
    for (const course of sem.courses) {
      const norm = normalizeCourseCode(course.code);
      if (!norm) continue;
      const existingGrade = gradeByCode.get(norm);
      if (!existingGrade || (course.grade && PASSING_GRADES.has(course.grade))) {
        gradeByCode.set(norm, course.grade);
      }
    }
  }

  const nodesByCode: Record<string, FlowchartNode> = {};
  const columns: FlowchartColumn[] = [];
  const dependentsMap = new Map<string, Set<string>>();
  let totalOfficialLinks = 0;

  for (const sem of roadmap.semesters) {
    const colNodes: FlowchartNode[] = [];
    for (const course of sem.courses) {
      const norm = normalizeCourseCode(course.code);
      if (!norm) continue;

      const officialPrerequisites = officialPrereqMap.get(norm) ?? [];
      totalOfficialLinks += officialPrerequisites.length;
      const hasCustomOverride = overrideMap.has(norm);
      const prerequisites = hasCustomOverride
        ? overrideMap.get(norm)!
        : officialPrerequisites;

      for (const pre of prerequisites) {
        if (!dependentsMap.has(pre)) dependentsMap.set(pre, new Set());
        dependentsMap.get(pre)!.add(norm);
      }

      const missingPrerequisites: string[] = [];
      const failedPrerequisites: string[] = [];

      for (const pre of prerequisites) {
        const preGrade = gradeByCode.get(pre) ?? null;
        if (!preGrade || preGrade === 'WP') {
          missingPrerequisites.push(pre);
        } else if (preGrade === 'F' || preGrade === 'FD') {
          failedPrerequisites.push(pre);
        }
      }

      let status: FlowchartNode['status'] = 'unlocked';
      if (course.grade && PASSING_GRADES.has(course.grade)) {
        status = 'completed';
      } else if (missingPrerequisites.length > 0 || failedPrerequisites.length > 0) {
        status = 'blocked';
      }

      const node: FlowchartNode = {
        id: course.id,
        code: course.code,
        normalizedCode: norm,
        title: course.title,
        units: course.units,
        semesterId: sem.id,
        semesterLabel: sem.label,
        yearLevel: sem.yearLevel,
        termCode: sem.termCode,
        grade: course.grade,
        officialPrerequisites,
        prerequisites,
        hasCustomOverride,
        status,
        missingPrerequisites,
        failedPrerequisites,
        dependentCodes: [],
      };

      colNodes.push(node);
      if (!nodesByCode[norm]) {
        nodesByCode[norm] = node;
      }
    }

    columns.push({
      semesterId: sem.id,
      label: sem.label,
      yearLevel: sem.yearLevel,
      termCode: sem.termCode,
      nodes: colNodes,
    });
  }

  // Attach downstream dependent lists and build edge list
  const edges: FlowchartGraph['edges'] = [];
  for (const col of columns) {
    for (const node of col.nodes) {
      const deps = dependentsMap.get(node.normalizedCode);
      if (deps) {
        node.dependentCodes = Array.from(deps);
      }
      for (const pre of node.prerequisites) {
        const preGrade = gradeByCode.get(pre) ?? null;
        const satisfied = Boolean(preGrade && PASSING_GRADES.has(preGrade));
        edges.push({
          id: `${pre}__${node.normalizedCode}`,
          fromCode: pre,
          toCode: node.normalizedCode,
          satisfied,
        });
      }
    }
  }

  return {
    columns,
    nodesByCode,
    edges,
    totalOfficialLinks,
  };
}

export function createSampleDeliverablesFromRoadmap(
  roadmap: RoadmapState,
): DeliverableItem[] {
  const firstActive =
    roadmap.semesters.find((s) => s.courses.some((c) => !c.grade)) ??
    roadmap.semesters[0];
  if (!firstActive) return [];

  const sample: DeliverableItem[] = [];
  for (const course of firstActive.courses.slice(0, 3)) {
    const code = course.code.trim();
    if (!code) continue;
    const isFormation =
      code.toUpperCase().startsWith('NSTP') || code.toUpperCase().startsWith('ASF');
    sample.push({
      id: createClientId('deliv'),
      courseCode: code,
      title: isFormation
        ? `${code} Community Formation Log`
        : `${code} Midterm Exam`,
      period: isFormation ? 'Formation' : 'Midterms',
      dueDate: '',
      weightPercent: isFormation ? 0 : 25,
      completed: false,
      formationHours: isFormation ? 4 : 0,
    });
  }
  return sample;
}
