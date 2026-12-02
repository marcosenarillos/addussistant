export type AdduGrade = 'A' | 'B+' | 'B' | 'C+' | 'C' | 'D' | 'F' | 'FD' | 'WP';

export interface CourseEntry {
  id: string;
  code: string;
  title: string;
  units: number;
  grade: AdduGrade | null;
  includeInQpi: boolean;
}

export type TermCode = '1' | '2' | '3';

export interface SemesterBlock {
  id: string;
  yearLevel: number;
  termCode: TermCode;
  label: string;
  collapsed: boolean;
  courses: CourseEntry[];
}

export interface RoadmapState {
  programCode: string;
  programName: string;
  divisionCode: string;
  updatedAt: string;
  semesters: SemesterBlock[];
}

export interface ProgramSubjectTemplate {
  subjNo: string;
  description: string;
  units: number;
  semester: string;
  yearLevel: string;
  prerequisites?: string[];
}

export type ProgramCategory = 'COLLEGIATE' | 'GRADUATE' | 'POST-GRADUATE' | 'LAW';

export interface ProgramTemplate {
  code: string;
  description: string;
  divisionCode: string;
  category: ProgramCategory | string;
  subjects: ProgramSubjectTemplate[];
}

export type SemesterHonorStanding =
  | "President's List"
  | "Dean's List"
  | 'Below 15 Units'
  | 'Ineligible (F/FD)'
  | 'Regular Standing'
  | 'Pending';

export type LatinHonorStanding =
  | 'Summa Cum Laude'
  | 'Magna Cum Laude'
  | 'Cum Laude'
  | 'Ineligible (F/FD History)'
  | 'Below Honors Threshold'
  | 'No Grades Yet';

export interface SemesterSummary {
  semesterId: string;
  label: string;
  yearLevel: number;
  termCode: TermCode;
  totalUnits: number;
  gradedUnits: number;
  ungradedQpiUnits: number;
  qualityPoints: number;
  qpi: number | null;
  hasFailure: boolean;
  honorStanding: SemesterHonorStanding;
  courseCount: number;
  gradedCourseCount: number;
}

export interface RoadmapSummary {
  cumulativeQpi: number | null;
  totalQualityPoints: number;
  totalGradedUnits: number;
  totalCurriculumUnits: number;
  remainingQpiUnits: number;
  hasFailureHistory: boolean;
  latinHonorStanding: LatinHonorStanding;
  presidentsListCount: number;
  deansListCount: number;
  semesterSummaries: Record<string, SemesterSummary>;
  orderedSemesterSummaries: SemesterSummary[];
}

export type WorkspaceView =
  | 'planner'
  | 'honors'
  | 'flowchart'
  | 'curricula'
  | 'guide'
  | 'schedule'
  | 'attendance'
  | 'deliverables'
  | 'campus'
  | 'privacy';

export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'error';
