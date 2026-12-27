export type Area = 'pool' | 'nine-box' | 'succession' | 'career-path' | 'development-plan';
export type Choice = { value: string; label: string };
export type Field = {
  name: string;
  label: string;
  kind: 'employee' | 'position' | 'text' | 'textarea' | 'number' | 'date' | 'select' | 'checkbox' | 'appraisal';
  required?: boolean;
  choices?: Choice[];
  min?: number;
  max?: number;
  pattern?: string;
  hint?: string;
};
export type Activity = {
  title: string;
  method: 'training' | 'mentoring' | 'assignment' | 'self_study';
  due_date: string;
  success_metric: string;
  status: 'pending' | 'in_progress' | 'completed';
  result: string;
};
export type TalentRow = {
  id: string;
  revision: number;
  status: string;
  employee_name?: string;
  position_name?: string;
  from_position_name?: string;
  target_position_name?: string;
  title?: string;
  readiness?: string;
  performance?: number;
  potential?: number;
  period?: string;
  priority?: number;
  emergency_backup?: boolean;
  progress?: number;
  activities?: Activity[];
} & Record<string, unknown>;
export type Form = Record<string, string | boolean>;
type Section = {
  title: string;
  description: string;
  singular: string;
  empty: string;
  fields: Field[];
  defaults?: Record<string, string | boolean>;
  statuses: Choice[];
  columns: { key: string; label: string }[];
};
const options = (pairs: [string, string][]): Choice[] => pairs.map(([value, label]) => ({ value, label }));
export const readiness = options([
  ['ready_now', 'Siap sekarang'], ['one_two_years', 'Siap dalam 1–2 tahun'], ['three_plus_years', 'Pengembangan jangka panjang'],
]);
export const states = options([['active', 'Aktif'], ['archived', 'Diarsipkan']]);
export const reviewStates = options([['draft', 'Draft'], ['final', 'Final']]);
export const planStates = options([
  ['draft', 'Draft'], ['active', 'Berjalan'], ['completed', 'Selesai'], ['cancelled', 'Dibatalkan'],
]);
export const activityStates = options([['pending', 'Belum mulai'], ['in_progress', 'Berjalan'], ['completed', 'Selesai']]);
export const methods = options([['training', 'Pelatihan'], ['mentoring', 'Mentoring'], ['assignment', 'Penugasan'], ['self_study', 'Belajar mandiri']]);
const movement = options([['promotion', 'Promosi'], ['lateral', 'Rotasi setara']]);
const levels = options([['1', '1 · Rendah'], ['2', '2 · Sedang'], ['3', '3 · Tinggi']]);
export const labels: Record<string, string> = Object.fromEntries(
  [...readiness, ...states, ...reviewStates, ...planStates, ...movement].map(item => [item.value, item.label]),
);
const employee: Field = { name: 'employee_id', label: 'Karyawan', kind: 'employee', required: true };
const target: Field = { name: 'target_position_id', label: 'Jabatan tujuan', kind: 'position' };
const ready: Field = { name: 'readiness', label: 'Kesiapan', kind: 'select', required: true, choices: readiness };
const status: Field = { name: 'status', label: 'Status', kind: 'select', required: true, choices: states };
const notes: Field = { name: 'notes', label: 'Catatan', kind: 'textarea', max: 3000 };
export const areas: Record<Area, Section> = {
  pool: {
    title: 'Talent Pool',
    description: 'Catat kandidat internal, kesiapan, dan jabatan yang dituju.',
    singular: 'talenta',
    empty: 'Belum ada karyawan dalam Talent Pool ini.',
    fields: [employee, target, ready, status, notes],
    defaults: { readiness: 'one_two_years', status: 'active' },
    statuses: states,
    columns: [{ key: 'employee_name', label: 'Karyawan' }, { key: 'target_position_name', label: 'Jabatan tujuan' }, { key: 'readiness', label: 'Kesiapan' }],
  },
  'nine-box': {
    title: 'Matriks 9-Box',
    description: 'Kalibrasi kinerja dan potensi per semester. Tautkan appraisal final sebagai bukti pendukung bila tersedia.',
    singular: 'review',
    empty: 'Belum ada review pada semester dan filter yang dipilih.',
    fields: [
      employee,
      { name: 'period', label: 'Semester review', kind: 'text', required: true, pattern: '20[0-9]{2}-H[12]', hint: 'Format YYYY-H1 atau YYYY-H2.' },
      { name: 'performance', label: 'Kinerja', kind: 'select', required: true, choices: levels },
      { name: 'potential', label: 'Potensi', kind: 'select', required: true, choices: levels },
      { name: 'appraisal_id', label: 'Penilaian final terkait', kind: 'appraisal' },
      { ...notes, label: 'Dasar penilaian kinerja dan potensi', required: true },
    ],
    statuses: reviewStates,
    columns: [],
  },
  succession: {
    title: 'Perencanaan Suksesi',
    description: 'Siapkan beberapa kandidat untuk jabatan kritis dan tentukan urutan kesiapan.',
    singular: 'kandidat suksesi',
    empty: 'Belum ada kandidat suksesi yang memenuhi filter.',
    fields: [
      { name: 'position_id', label: 'Jabatan yang disiapkan', kind: 'position', required: true }, employee,
      ready, { name: 'priority', label: 'Prioritas', kind: 'number', required: true, min: 1, max: 100 },
      { name: 'emergency_backup', label: 'Pengganti darurat', kind: 'checkbox' },
      { name: 'review_date', label: 'Tanggal evaluasi berikutnya', kind: 'date' }, status, notes,
    ],
    defaults: { readiness: 'one_two_years', status: 'active', priority: '1' },
    statuses: states,
    columns: [{ key: 'position_name', label: 'Jabatan' }, { key: 'employee_name', label: 'Kandidat' }, { key: 'priority', label: 'Prioritas' }, { key: 'readiness', label: 'Kesiapan' }, { key: 'review_date', label: 'Evaluasi berikutnya' }],
  },
  'career-path': {
    title: 'Jalur Karier',
    description: 'Tetapkan jalur promosi atau rotasi antarjabatan beserta syarat dan masa pengalaman minimum.',
    singular: 'jalur karier',
    empty: 'Belum ada jalur karier yang memenuhi filter.',
    fields: [
      { name: 'from_position_id', label: 'Jabatan awal', kind: 'position', required: true },
      { ...target, required: true },
      { name: 'movement', label: 'Jenis perpindahan', kind: 'select', choices: movement, required: true },
      { name: 'minimum_months', label: 'Pengalaman minimum (bulan)', kind: 'number', min: 0, max: 600, required: true },
      { name: 'criteria', label: 'Syarat kompetensi dan pengalaman', kind: 'textarea', required: true, max: 3000 },
      status,
    ],
    defaults: { movement: 'promotion', minimum_months: '0', status: 'active' },
    statuses: states,
    columns: [{ key: 'from_position_name', label: 'Jabatan awal' }, { key: 'target_position_name', label: 'Jabatan tujuan' }, { key: 'movement', label: 'Perpindahan' }, { key: 'minimum_months', label: 'Min. bulan' }],
  },
  'development-plan': {
    title: 'Rencana Pengembangan Individual',
    description: 'Tetapkan sasaran, aktivitas, tenggat, dan bukti hasil pengembangan per karyawan.',
    singular: 'rencana pengembangan',
    empty: 'Belum ada rencana pengembangan yang memenuhi filter.',
    fields: [
      employee, target,
      { name: 'title', label: 'Judul rencana', kind: 'text', required: true, max: 160 },
      { name: 'objective', label: 'Sasaran pengembangan', kind: 'textarea', required: true, max: 3000 },
      { name: 'start_date', label: 'Tanggal mulai', kind: 'date', required: true },
      { name: 'target_date', label: 'Tanggal target', kind: 'date', required: true },
      { ...status, choices: planStates },
    ],
    defaults: { status: 'draft' },
    statuses: planStates,
    columns: [{ key: 'employee_name', label: 'Karyawan' }, { key: 'title', label: 'Rencana' }, { key: 'target_date', label: 'Target' }, { key: 'progress', label: 'Kemajuan' }],
  },
};
