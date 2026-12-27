export const overviewPath = '/hcm/talent/overview';
export const capitalPath = '/hcm/talent/capital-index';

export type Policy = {
  performance_weight: number;
  competency_weight: number;
  revision: number;
  can_configure: boolean;
};

export type Employee = { id: string; name: string; emp_number: string | null; branch_name: string | null };
export type IndexRow = Employee & {
  performance: number | null;
  competency: number | null;
  capital_index: number | null;
  skill_total: number;
  skill_scored: number;
};

export type IndexReport = {
  period: string;
  start_date: string;
  end_date: string;
  as_of: string;
  policy: Policy;
  summary: { people: number; complete: number; with_performance: number; with_competency: number; average: number | null };
  data: IndexRow[];
  total: number;
  total_pages: number;
};

export type IndexDetail = Pick<IndexReport, 'period' | 'start_date' | 'end_date' | 'as_of' | 'policy'> &
  Pick<IndexRow, 'performance' | 'competency' | 'capital_index' | 'skill_scored'> & {
    employee: Employee;
    appraisal: { id: string; raw_score: number | null; grade: string | null; assessment_date: string } | null;
    skills: {
      assignment_id: string;
      name: string;
      code: string;
      target_level: number | null;
      assessed_level: number | null;
      assessment_date: string | null;
      points: number | null;
    }[];
  };

const pointFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' });

export function points(value: number | null) {
  return value === null ? '—' : pointFormat.format(value);
}

export function dateLabel(value: string) {
  return dateFormat.format(new Date(value));
}

export function currentSemester() {
  const now = new Date();
  return `${now.getFullYear()}-H${now.getMonth() < 6 ? 1 : 2}`;
}

export function semesterLabel(period: string) {
  const [year, half] = period.split('-H');
  return `Semester ${half} · ${year}`;
}

export function validSemester(period: string | string[] | undefined) {
  return typeof period === 'string' && /^20\d{2}-H[12]$/.test(period) ? period : currentSemester();
}
