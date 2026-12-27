export interface AmenityItem {
  id: string; name: string; unit: string; kind: 'CONSUMABLE' | 'LINEN'; group_name: string | null; code: string | null;
  is_active: boolean; sort_order: number; units_per_stock: number; product_id: string | null; product_name: string | null;
  product_uom: string | null; stock: number | null; unit_cost: number; stock_cost: number;
}
export interface AmenityLine {
  item_id: string; item: string; unit: string; kind: AmenityItem['kind']; qty: number; cost: number; problem: string | null;
}
export interface SheetRoom {
  id: string; room_number: string; room_type_name: string | null; guest_name: string | null; arrival_date: string | null;
  departure_date: string | null; pax: number; guest_request: string | null; extra_bed: string | null; status_before: string | null;
  status_after: string | null; time_in: string | null; time_out: string | null; remarks: string | null;
  amenities: AmenityLine[]; cost: number; cost_final: boolean;
}
export interface Sheet {
  id: string; sheet_number: string; sheet_date: string; maid_id: string; maid_name: string; shift: Shift; floor_section: string | null;
  key_number: string | null; supervisor_name: string | null; task_of_day: string | null; lost_found: string | null; status: 'DRAFT' | 'POSTED';
  notes: string | null; created_by_name: string | null; posted_by_name: string | null; posted_at: string | null; rooms: SheetRoom[];
  cost: number; cost_final: boolean; problems: number;
}
export interface RoomOption {
  room_number: string; room_type_name: string | null; floor_number: number | null; status: string; guest_name: string | null;
  arrival_date: string | null; departure_date: string | null; guest_request: string | null; pax: number; standard: { item_id: string; qty: number }[];
}
export interface FormOptions { items: AmenityItem[]; rooms: RoomOption[]; assigned: string[]; connected: boolean }
export interface RecapItem extends AmenityItem { qty: number; standard_qty: number; cost: number; suggested: number }
export interface RecapRoom {
  date: string; room_number: string; room_type_name: string | null; maid_name: string | null; source: string; cost: number; cost_final: boolean; items: string;
}
export interface Recap { items: RecapItem[]; rooms: RecapRoom[]; drafts: number; total_cost: number; connected: boolean }
export interface Maid { id: string; name: string; shift: Shift; assigned_floor: string | null; is_active: boolean }

export type Shift = 'MORNING' | 'EVENING' | 'NIGHT';
export const SHIFTS: Record<Shift, string> = { MORNING: 'Pagi', EVENING: 'Sore', NIGHT: 'Malam' };

/** Kode di kaki formulir. */
export const STATUS_CODES: [string, string][] = [
  ['VC', 'Vacant Clean'], ['VD', 'Vacant Dirty'], ['OC', 'Occupied Clean'], ['OD', 'Occupied Dirty'], ['DND', 'Do Not Disturb'],
  ['DL', 'Double Lock'], ['S/O', 'Sleep Out'], ['SR', 'Service Refused'], ['N/L', 'No Luggage'], ['VIP', 'Very Important Person'],
  ['OOO', 'Out of Order'], ['OOS', 'Out of Service'],
];

export const rupiah = (n: number) => `Rp ${Math.round(n || 0).toLocaleString('id-ID')}`;
export const qtyText = (n: number) => (n || 0).toLocaleString('id-ID', { maximumFractionDigits: 2 });
export const dayText = (iso: string | null) => (iso ? iso.split('-').reverse().join('/') : '');
export const shortDay = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '');
