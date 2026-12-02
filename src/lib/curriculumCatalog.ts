import bundledPrograms from '../data/adduCurricula.json';
import { getClusterName } from '../data/clusters';
import type { ProgramTemplate } from '../types/qpi';

export const PROGRAM_CATEGORY_TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'COLLEGIATE', label: 'Undergraduate' },
  { id: 'GRADUATE', label: 'Graduate' },
  { id: 'LAW', label: 'Law' },
] as const;

export function filterPrograms(
  catalog: ProgramTemplate[],
  search: string,
  category: string,
): ProgramTemplate[] {
  const query = search.trim().toLowerCase();
  return catalog.filter((program) => {
    if (category !== 'ALL') {
      if (category === 'GRADUATE') {
        if (program.category !== 'GRADUATE' && program.category !== 'POST-GRADUATE') {
          return false;
        }
      } else if (program.category !== category) {
        return false;
      }
    }

    if (!query) return true;
    const clusterName = getClusterName(program.divisionCode).toLowerCase();
    return (
      program.code.toLowerCase().includes(query) ||
      program.description.toLowerCase().includes(query) ||
      clusterName.includes(query)
    );
  });
}

const ADDU_CURRICULUM_API =
  'https://account-uan.addu.edu.ph/api/academic/==UV0TmE9zsLnylRLdmv4XcgunMKYVTOII==/v1/enrollment-curriculumn-display';
const ADDU_SUBJECTS_PREREQ_API =
  'https://account-uan.addu.edu.ph/fetch-subjects?course=';

interface RawAdduPrerequisite {
  code?: string;
  description?: string;
}

interface RawAdduSubject {
  SUBJNO?: string;
  DESCRIPTION?: string;
  transcriptLoad?: string;
  semester?: string;
  yearlevel?: string;
  prerequisites?: RawAdduPrerequisite[];
}

interface RawAdduProgram {
  code?: string;
  description?: string;
  division_code?: string;
  category?: string;
  subjects?: RawAdduSubject[];
}

export function getBundledCatalog(): ProgramTemplate[] {
  return (bundledPrograms as ProgramTemplate[]).filter(
    (program) => Array.isArray(program.subjects) && program.subjects.length > 0,
  );
}

export function findProgramByCode(
  catalog: ProgramTemplate[],
  code: string,
): ProgramTemplate | undefined {
  return catalog.find((p) => p.code.toLowerCase() === code.toLowerCase());
}

function dedupePrerequisiteCodes(rawPrereqs?: RawAdduPrerequisite[]): string[] {
  if (!Array.isArray(rawPrereqs)) return [];
  const seen = new Set<string>();
  const codes: string[] = [];
  for (const item of rawPrereqs) {
    const code = String(item?.code ?? '').trim();
    const norm = code.toUpperCase();
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      codes.push(code);
    }
  }
  return codes;
}

export async function fetchProgramPrerequisites(
  programCode: string,
): Promise<Record<string, string[]>> {
  const response = await fetch(
    `${ADDU_SUBJECTS_PREREQ_API}${encodeURIComponent(programCode)}`,
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
    },
  );
  if (!response.ok) {
    throw new Error(`AdDU prerequisite endpoint returned ${response.status}`);
  }
  const payload = (await response.json()) as RawAdduProgram[];
  const subjects =
    Array.isArray(payload) && payload[0] && Array.isArray(payload[0].subjects)
      ? payload[0].subjects
      : [];

  const map: Record<string, string[]> = {};
  for (const s of subjects) {
    const key = String(s.SUBJNO ?? '').trim().toUpperCase();
    if (!key || map[key]) continue;
    const prereqs = dedupePrerequisiteCodes(s.prerequisites);
    if (prereqs.length > 0) {
      map[key] = prereqs;
    }
  }
  return map;
}

export async function fetchLiveAdduCatalog(): Promise<ProgramTemplate[]> {
  const response = await fetch(ADDU_CURRICULUM_API, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`AdDU curriculum feed responded with status ${response.status}`);
  }

  const rawList = (await response.json()) as RawAdduProgram[];
  if (!Array.isArray(rawList)) {
    throw new Error('Unexpected response format from AdDU curriculum catalog');
  }

  // Preserve bundled prerequisite mappings and any curated higher-year terms (e.g. BS-ASE-IT Years 3-4)
  // when the live AdDU endpoint lags behind official curriculum sheets.
  const bundledByProgram = new Map<string, ProgramTemplate>();
  const bundledPrereqsByProgram = new Map<string, Map<string, string[]>>();
  for (const prog of getBundledCatalog()) {
    const progKey = prog.code.trim().toUpperCase();
    bundledByProgram.set(progKey, prog);
    const subjMap = new Map<string, string[]>();
    for (const s of prog.subjects) {
      if (s.prerequisites && s.prerequisites.length > 0) {
        subjMap.set(s.subjNo.trim().toUpperCase(), s.prerequisites);
      }
    }
    bundledPrereqsByProgram.set(progKey, subjMap);
  }

  return rawList
    .map((p) => {
      const code = String(p.code ?? '').trim();
      const progKey = code.toUpperCase();
      const subjPrereqs = bundledPrereqsByProgram.get(progKey);
      const bundledProg = bundledByProgram.get(progKey);

      const liveSubjects = (Array.isArray(p.subjects) ? p.subjects : []).map((s) => {
        const subjNo = String(s.SUBJNO ?? '').trim();
        const livePrereqs = dedupePrerequisiteCodes(s.prerequisites);
        const fallbackPrereqs = subjPrereqs?.get(subjNo.toUpperCase());
        const prerequisites =
          livePrereqs.length > 0 ? livePrereqs : fallbackPrereqs;
        return {
          subjNo,
          description: String(s.DESCRIPTION ?? '').trim(),
          units: Number.parseFloat(s.transcriptLoad ?? '0') || 0,
          semester: String(s.semester ?? '1').trim(),
          yearLevel: String(s.yearlevel ?? '1').trim(),
          ...(prerequisites && prerequisites.length > 0 ? { prerequisites } : {}),
        };
      });

      let mergedSubjects = liveSubjects;
      if (bundledProg && liveSubjects.length > 0) {
        const maxLiveYear = liveSubjects.reduce(
          (max, s) => Math.max(max, Number.parseInt(s.yearLevel, 10) || 1),
          0,
        );
        const existingCodes = new Set(
          liveSubjects.map((s) => s.subjNo.trim().toUpperCase()),
        );
        const extraBundledSubjects = bundledProg.subjects.filter((s) => {
          const y = Number.parseInt(s.yearLevel, 10) || 1;
          return y > maxLiveYear && !existingCodes.has(s.subjNo.trim().toUpperCase());
        });
        if (extraBundledSubjects.length > 0) {
          mergedSubjects = [...liveSubjects, ...extraBundledSubjects];
        }
      }

      return {
        code,
        description: String(p.description ?? '').trim(),
        divisionCode: String(p.division_code ?? '').trim(),
        category: String(p.category ?? '').trim(),
        subjects: mergedSubjects,
      };
    })
    .filter((program) => program.code.length > 0 && program.subjects.length > 0);
}
