export interface SpaOutlet {
  id: string;
  code: string;
  name: string;
  address?: string | null;
  phone?: string | null;
  timezone: string;
  qris_merchant_id?: string | null;
  is_default: boolean;
}

export interface SpaRoom {
  id: string;
  outlet_id: string;
  code: string;
  name: string;
  room_type: string;
  bed_count: number;
  status: string;
}

export interface SpaCategory {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  sort_order: number;
}

export interface SpaSkill {
  id: string;
  code: string;
  name: string;
  description?: string | null;
}

export interface SpaTherapistLevel {
  id: string;
  code: string;
  name: string;
  rank_order: number;
}

export interface SpaService {
  id: string;
  category_id: string;
  code: string;
  name: string;
  duration_minutes: number;
  buffer_minutes: number;
  base_price: number;
  required_room_type: string;
  is_pair_service: boolean;
  is_couple_service: boolean;
  requires_size_factor: boolean;
  deposit_required: boolean;
  deposit_amount: number;
  noshow_forfeit_percent: number;
  recipe_version: number;
  description?: string | null;
  extension_price_30min?: number | null;
  repeat_interval_days?: number | null;
  required_skill_ids?: string[];
  is_active?: boolean;
}

export interface SpaTherapist {
  id: string;
  outlet_id: string;
  employee_code: string;
  full_name: string;
  phone?: string | null;
  avatar_url?: string | null;
  hrm_employee_id?: string | null;
  is_hrm_synced?: boolean;
  employment_status: 'karyawan' | 'mitra' | string;
  level_id: string;
  status: string;
}

export interface HrmEmployeeOption {
  id: string;
  emp_number: string;
  name: string;
  foto?: string | null;
  mobile?: string | null;
  email?: string | null;
  work: string;
  active: boolean;
}

export interface SpaCustomer {
  id: string;
  outlet_id?: string | null;
  customer_code: string;
  full_name: string;
  phone: string;
  email?: string | null;
  allergies?: string | null;
  tier: string;
  loyalty_points: number;
  wallet_balance: number;
  photo_consent: boolean;
  marketing_consent: boolean;
}

export interface SpaBooking {
  bed_number: number;
  companion_therapist_id?: string | null;
  id: string;
  outlet_id: string;
  booking_number: string;
  customer_id: string;
  service_id: string;
  therapist_id?: string | null;
  room_id?: string | null;
  service_status: string;
  payment_status: string;
  session_type: string;
  is_pair: boolean;
  is_couple: boolean;
  size_code?: string | null;
  needs_replan: boolean;
  scheduled_start?: string | null;
  scheduled_end?: string | null;
  snapshot_total_payable: number;
  snapshot_net_service_amount: number;
  net_service_paid: number;
  retail_paid: number;
  tax_sc_paid: number;
  tip_paid: number;
  hotel_reservation_id?: string | null;
  hotel_folio_id?: string | null;
  hotel_room_number?: string | null;
  folio_transaction_id?: string | null;
  posted_to_folio_at?: string | null;
}

export interface InHouseHotelFolio {
  folio_id: string;
  folio_no: string;
  reservation_id: string;
  reservation_no?: string | null;
  room_number?: string | null;
  guest_name: string;
  guest_phone?: string | null;
  current_balance: number;
}

export interface SpaSession {
  booking_number?: string | null;
  customer_name?: string | null;
  service_name?: string | null;
  id: string;
  outlet_id: string;
  booking_id: string;
  therapist_id: string;
  role: string;
  session_type: string;
  status: string;
  start_at?: string | null;
  end_at?: string | null;
  standard_duration_minutes: number;
  actual_duration_minutes?: number | null;
  time_source?: string | null;
  size_code?: string | null;
  abort_fault?: string | null;
  abort_billed_amount?: number | null;
  usage_approval_status: string;
}

export interface SpaCashShift {
  id: string;
  outlet_id: string;
  cashier_user_id: string;
  is_mine?: boolean;
  opened_at?: string | null;
  closed_at?: string | null;
  opening_cash: number;
  system_cash_total: number;
  system_qris_total: number;
  actual_cash_counted?: number | null;
  cash_variance: number;
  status: string;
}

/** Perkiraan sebelum pajak dan promo; harus sama dengan treatment_price di booking_service.py. Yang ditagih selalu hitungan server. */
export function treatmentPrice(service: Pick<SpaService, 'base_price' | 'duration_minutes' | 'extension_price_30min'>, minutes: number): number {
  const extra = Math.max(0, minutes - service.duration_minutes);
  const added = service.extension_price_30min != null
    ? service.extension_price_30min * extra / 30
    : service.base_price * extra / service.duration_minutes;
  return service.base_price + Math.round(added);
}

export function formatIdr(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (Number.isNaN(num)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function shortId(id?: string | null): string {
  if (!id) return '-';
  return id.slice(0, 8);
}

export function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  return 'Terjadi kesalahan saat memproses permintaan.';
}
