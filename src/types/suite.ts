export type DayCode = 'M' | 'T' | 'W' | 'Th' | 'F' | 'S';

export interface ScheduleItem {
  id: string;
  courseCode: string;
  courseTitle: string;
  professor?: string;
  section: string;
  room: string;
  days: DayCode[];
  startMinutes: number;
  endMinutes: number;
  colorIndex: number;
}

export type MeetingPattern = 'MWF' | 'TTH' | 'WEEKLY' | 'CUSTOM';

export interface AttendanceCourse {
  id: string;
  courseCode: string;
  courseTitle: string;
  pattern: MeetingPattern;
  totalMeetings: number;
  absences: number;
  lates: number;
  notes: string;
}

export type DeliverablePeriod =
  | 'Prelims'
  | 'Midterms'
  | 'Pre-finals'
  | 'Finals'
  | 'Formation';

export type BacklogPriority = 'High' | 'Normal' | 'Low';

export interface DeliverableItem {
  id: string;
  courseCode: string;
  title: string;
  priority?: BacklogPriority;
  notes?: string;
  period: DeliverablePeriod;
  dueDate: string;
  weightPercent: number;
  completed: boolean;
  formationHours: number;
}

export interface PrerequisiteOverride {
  courseCode: string;
  prerequisites: string[];
}

export interface SuiteState {
  updatedAt: string;
  scheduleItems: ScheduleItem[];
  attendanceCourses: AttendanceCourse[];
  deliverables: DeliverableItem[];
  formationGoalHours: number;
  prerequisiteOverrides: PrerequisiteOverride[];
}
