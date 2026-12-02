export interface JacintoBuildingInfo {
  prefix: string;
  name: string;
  category: string;
  typicalFloors: string;
  notes: string;
  examples: string[];
}

export interface AdduPortalLink {
  id: string;
  name: string;
  url: string;
  category: 'Academics & Enrollment' | 'Library & Research' | 'Curriculum & Advising';
  description: string;
}

/**
 * Strictly scoped to Ateneo de Davao University Jacinto (College) Campus.
 */
export const JACINTO_BUILDINGS: JacintoBuildingInfo[] = [
  {
    prefix: 'F',
    name: 'Finster Hall',
    category: 'Primary Academic & Admin High-Rise',
    typicalFloors: '1st – 7th Floor (plus Auditorium)',
    notes:
      'Houses major undergraduate classrooms, Science & CS laboratories, and key administrative/faculty offices along Jacinto St.',
    examples: ['F213', 'F305', 'F502', 'F610'],
  },
  {
    prefix: 'J',
    name: 'Jubilee Hall',
    category: 'Academic & Student Services Wing',
    typicalFloors: '1st – 5th Floor',
    notes:
      'Houses Admissions/Registrar windows, lecture rooms, and student support units on the Jacinto College campus.',
    examples: ['J204', 'J301', 'J408'],
  },
  {
    prefix: 'C',
    name: 'Canisius Hall',
    category: 'Heritage Academic Wing',
    typicalFloors: '1st – 3rd Floor',
    notes:
      'Classic heritage wing along the main quad used for humanities, general education, and theology/philosophy classes.',
    examples: ['C104', 'C207', 'C307'],
  },
  {
    prefix: 'D',
    name: 'Dotterweich Hall',
    category: 'Graduate, Business & Law Wing',
    typicalFloors: '1st – 5th Floor',
    notes:
      'Home to School of Business & Governance graduate classrooms, College of Law rooms, and upper-floor study spaces.',
    examples: ['D200', 'D304', 'D500'],
  },
  {
    prefix: 'B',
    name: 'Bellarmine Hall',
    category: 'Academic Wing & Annex',
    typicalFloors: '1st – 3rd Floor',
    notes:
      'One of Jacinto campus’s historic academic halls adjacent to the central quadrangle.',
    examples: ['B102', 'B204', 'B301'],
  },
  {
    prefix: 'M',
    name: 'Martin Hall',
    category: 'Student Activity & Commons Landmark',
    typicalFloors: 'Ground & Multi-Purpose Levels',
    notes:
      'Central Jacinto student commons, org events venue, and covered assembly landmark.',
    examples: ['M101', 'M201'],
  },
  {
    prefix: 'T',
    name: 'Thibault Hall',
    category: 'Academic & Connecting Wing',
    typicalFloors: '1st – 4th Floor',
    notes:
      'Named after Bishop Clovis Thibault, PME; connects into the Jacinto academic hall network.',
    examples: ['T201', 'T304'],
  },
  {
    prefix: 'W',
    name: 'Wieman Hall',
    category: 'Academic Wing',
    typicalFloors: '1st – 3rd Floor',
    notes:
      'Jacinto College campus academic wing connected alongside Del Rosario and Thibault halls.',
    examples: ['W201', 'W302'],
  },
  {
    prefix: 'R',
    name: 'Del Rosario Hall',
    category: 'Academic Wing',
    typicalFloors: '1st – 3rd Floor',
    notes:
      'Jacinto campus academic block serving undergraduate courses and seminar rooms.',
    examples: ['R105', 'R203'],
  },
];

export const ADDU_PORTAL_LINKS: AdduPortalLink[] = [
  {
    id: 'sis',
    name: 'Student Information System (SIS)',
    url: 'https://sis.addu.edu.ph',
    category: 'Academics & Enrollment',
    description:
      'Official portal for checking final grades, class schedules, room assignments, student accounts, and enrollment clearances.',
  },
  {
    id: 'ais',
    name: 'Academic Information System (AIS)',
    url: 'https://ais.addu.edu.ph',
    category: 'Academics & Enrollment',
    description:
      'Ateneo de Davao academic records and faculty/departmental information gateway.',
  },
  {
    id: 'calendar',
    name: 'AdDU Calendar of Activities AY 26-27',
    url: 'https://docs.google.com/document/d/166yGM_HOS-nWgoT4UWPaC0F5rComXqNAhZQVCD5_4sM/edit?tab=t.0',
    category: 'Academics & Enrollment',
    description:
      'Official university calendar covering enrollment schedules, exam periods, holidays, and major AdDU activities for AY 2026–2027.',
  },
  {
    id: 'curriculum',
    name: 'Current Curriculum Prospectus',
    url: 'https://account-uan.addu.edu.ph/current-curriculum',
    category: 'Curriculum & Advising',
    description:
      'Official AdDU curriculum portal displaying subject codes, unit loads, and prerequisite sequences per degree.',
  },
  {
    id: 'library',
    name: 'University Libraries Portal',
    url: 'https://library.addu.edu.ph',
    category: 'Library & Research',
    description:
      'Central portal for Jacinto campus library hours, Fr. Mateo Gisbert SJ Library, and Miguel Pro Learning Commons.',
  },
  {
    id: 'opac',
    name: 'Library Book Catalog (OPAC)',
    url: 'https://opaclibrary.addu.edu.ph/',
    category: 'Library & Research',
    description:
      'Search print holdings, theses, and reserve textbooks across Jacinto campus libraries.',
  },
  {
    id: 'hub',
    name: 'Library Collaboration Hub',
    url: 'https://library.addu.edu.ph/booking/',
    category: 'Library & Research',
    description:
      'Reserve study pods and group discussion rooms using your @addu.edu.ph account.',
  },
];
