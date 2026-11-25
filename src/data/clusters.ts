export const ADDU_CLUSTER_NAMES: Record<string, string> = {
  CS: 'Computer Studies',
  ACC: 'Accountancy',
  BA: 'Business and Governance',
  ENGG: 'Engineering and Architecture',
  SS: 'Social Sciences',
  HUM: 'Humanities and Letters',
  NS: 'Natural Sciences and Mathematics',
  EDUC: 'Education',
  NURS: 'Nursing',
  GRAD: 'Graduate — Arts and Sciences',
  'GRAD-B': 'Graduate — Business and Governance',
  'GRAD-E': 'Graduate — Engineering',
  'GRAD-N': 'Graduate — Nursing',
  LAW: 'College of Law',
  CUSTOM: 'Custom Plan',
};

export const CATEGORY_LABELS: Record<string, string> = {
  COLLEGIATE: 'Undergraduate',
  GRADUATE: 'Graduate',
  'POST-GRADUATE': 'Post-Graduate',
  LAW: 'Law School',
};

export const CLUSTER_DISPLAY_ORDER = [
  'CS',
  'ACC',
  'BA',
  'ENGG',
  'SS',
  'HUM',
  'NS',
  'EDUC',
  'NURS',
  'GRAD',
  'GRAD-B',
  'GRAD-E',
  'GRAD-N',
  'LAW',
];

export function getClusterName(divisionCode: string): string {
  return ADDU_CLUSTER_NAMES[divisionCode] ?? (divisionCode || 'Other Cluster');
}

export function getCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}
