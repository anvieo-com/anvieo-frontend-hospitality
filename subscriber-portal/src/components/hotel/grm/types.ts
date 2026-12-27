/** Bentuk data dan label GRM, sesuai modules/hotel/guest_relations.py */
import type { Tone } from './kit';

export interface Incident {
  id: string; ticket_no: string; room_number: string; guest_name: string; guest_phone: string;
  department: string; severity: string; title: string; description: string; action_taken: string;
  compensation_offered: string; guest_response: string; status: string; sla_minutes: number;
  sla_deadline: string | null; created_at: string | null; created_by: string;
  resolved_at: string | null; resolved_by: string;
}

export interface Feedback {
  id: string; guest_name: string; room_number: string; nps_score: number; rating_reception: number;
  rating_cleanliness: number; rating_fnb: number; rating_facilities: number; comment: string; source: string;
  follow_up_needed: boolean; follow_up_resolved: boolean; created_at: string | null;
}

export interface Inquiry {
  id: string; inquiry_no: string; inquiry_date: string; guest_name: string; phone: string; email: string;
  mode: string; inquiry_type: string; requested_dates: string; estimated_pax: number | null; notes: string;
  status: string; assigned_to: string; created_by: string;
}

export const DEPARTMENTS: Record<string, string> = {
  FRONT_OFFICE: 'Front Office', HOUSEKEEPING: 'Housekeeping', FNB: 'F&B', MAINTENANCE: 'Maintenance',
};

export const SEVERITIES: Record<string, Tone> = {
  CRITICAL: ['Kritis', '#fee2e2', '#dc2626'],
  HIGH: ['Tinggi', '#ffedd5', '#c2410c'],
  MEDIUM: ['Sedang', '#fef3c7', '#d97706'],
  LOW: ['Rendah', '#e0f2fe', '#0369a1'],
};

export const INCIDENT_STATUS: Record<string, Tone> = {
  OPEN: ['Baru', '#fee2e2', '#dc2626'],
  IN_PROGRESS: ['Ditangani', '#fef3c7', '#d97706'],
  RESOLVED: ['Selesai', '#d1fae5', '#059669'],
};

export const GUEST_RESPONSES: Record<string, Tone> = {
  SATISFIED: ['Puas', '#d1fae5', '#059669'],
  DISSATISFIED: ['Belum puas', '#fee2e2', '#dc2626'],
  PENDING: ['Belum ditanya', '#f3f4f6', '#4b5563'],
};

export const INQUIRY_TYPES: Record<string, string> = {
  ROOM_STAY: 'Menginap', BANQUET_EVENT: 'Banquet / acara', WEDDING: 'Pernikahan', LONG_STAY: 'Menginap lama', GENERAL: 'Umum',
};

export const INQUIRY_MODES: Record<string, string> = {
  WHATSAPP: 'WhatsApp', PHONE: 'Telepon', EMAIL: 'Email', WALK_IN: 'Datang langsung', WEBSITE: 'Website',
};

export const INQUIRY_STATUS: Record<string, Tone> = {
  NEW: ['Baru', '#dbeafe', '#2563eb'],
  FOLLOWING_UP: ['Ditindaklanjuti', '#fef3c7', '#d97706'],
  CONVERTED: ['Jadi reservasi', '#d1fae5', '#059669'],
  CANCELLED: ['Batal', '#f3f4f6', '#4b5563'],
};

export const isOpen = (i: Incident) => i.status === 'OPEN' || i.status === 'IN_PROGRESS';

/** Sisa waktu penanganan, atau lama keterlambatannya, terhadap waktu `now` (ms) */
export const slaTone = (i: Incident, now: number): Tone | null => {
  if (!i.sla_deadline) return null;
  const end = new Date(i.sla_deadline).getTime();
  const at = isOpen(i) ? now : new Date(i.resolved_at || i.sla_deadline).getTime();
  const minutes = Math.round((end - at) / 60000);
  const text = (n: number) => (n >= 1440 ? `${Math.floor(n / 1440)} hari` : n >= 60 ? `${Math.floor(n / 60)} jam ${n % 60} mnt` : `${n} mnt`);
  if (!isOpen(i)) return minutes >= 0 ? ['Tepat waktu', '#d1fae5', '#059669'] : [`Terlambat ${text(-minutes)}`, '#fee2e2', '#dc2626'];
  return minutes >= 0 ? [`Sisa ${text(minutes)}`, '#dbeafe', '#2563eb'] : [`Lewat ${text(-minutes)}`, '#fee2e2', '#dc2626'];
};

export const entries = (map: Record<string, Tone | string>): [string, string][] =>
  Object.entries(map).map(([key, value]) => [key, typeof value === 'string' ? value : value[0]]);
