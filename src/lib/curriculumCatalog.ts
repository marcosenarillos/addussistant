import bundledPrograms from '../data/adduCurricula.json';
import type { ProgramTemplate } from '../types/qpi';

const ADDU_CURRICULUM_API =
  'https://account-uan.addu.edu.ph/api/academic/==UV0TmE9zsLnylRLdmv4XcgunMKYVTOII==/v1/enrollment-curriculumn-display';

interface RawAdduSubject {
  SUBJNO?: string;
  DESCRIPTION?: string;
  transcriptLoad?: string;
  semester?: string;
  yearlevel?: string;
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

  return rawList
    .map((p) => ({
      code: String(p.code ?? '').trim(),
      description: String(p.description ?? '').trim(),
      divisionCode: String(p.division_code ?? '').trim(),
      category: String(p.category ?? '').trim(),
      subjects: (Array.isArray(p.subjects) ? p.subjects : []).map((s) => ({
        subjNo: String(s.SUBJNO ?? '').trim(),
        description: String(s.DESCRIPTION ?? '').trim(),
        units: Number.parseFloat(s.transcriptLoad ?? '0') || 0,
        semester: String(s.semester ?? '1').trim(),
        yearLevel: String(s.yearlevel ?? '1').trim(),
      })),
    }))
    .filter((program) => program.code.length > 0 && program.subjects.length > 0);
}
