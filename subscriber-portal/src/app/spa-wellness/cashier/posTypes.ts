import { InHouseHotelFolio, SpaBooking, SpaCashShift, SpaCategory, SpaCustomer, SpaService, SpaTherapist } from '../components/spaTypes';
import { SlotChoice, SlotNames } from '../components/SlotPicker';

export interface Product { id: string; name: string; sku: string; price: number; stock: number; unit: string }
export interface OpenBooking extends SpaBooking { customer_name?: string; customer_phone?: string; service_name?: string; therapist_name?: string | null; room_name?: string | null }
export interface Catalog {
  products: Product[];
  services: SpaService[];
  categories: SpaCategory[];
  therapists: SpaTherapist[];
  customers: SpaCustomer[];
  bookings: OpenBooking[];
  shifts: SpaCashShift[];
  folios: InHouseHotelFolio[];
  methods: string[];
}
export interface CartTreatment { key: string; service: SpaService; choice: SlotChoice; names: SlotNames; promo: string; notes: string }
export type Guest =
  | { kind: 'customer'; id: string; name: string; detail: string }
  | { kind: 'hotel'; id: string; name: string; detail: string }
  | { kind: 'new'; name: string; detail: string };

export interface Receipt {
  customer: { id: string; name: string; phone: string } | null;
  hotel_room_number: string | null;
  treatments: {
    id: string; booking_number: string; service_id: string; service_name: string; therapist_name: string | null; room_name: string | null;
    bed_number: number; scheduled_start: string; scheduled_end: string; duration_minutes: number; price: number; discount: number;
    service_charge: number; tax: number; tip: number; service_status: string; payment_status: string;
  }[];
  retail: { item_name?: string; name?: string; qty: number; unit_price?: number; line_total?: number; total?: number }[];
  retail_total: number;
  total: number;
  paid: number;
  remaining: number;
  methods: { method: string; amount: number }[];
  payments: { id: string; payment_number: string; invoice_number: string | null; total_paid: number }[];
  journal_pending: string | null;
}

export const METHOD_LABELS: Record<string, string> = {
  CASH: 'Tunai', QRIS: 'QRIS', TRANSFER: 'Transfer', BANK_TRANSFER: 'Transfer bank', DEBIT: 'Kartu debit', DEBIT_CARD: 'Kartu debit',
  CREDIT: 'Kartu kredit', CREDIT_CARD: 'Kartu kredit', CARD: 'Kartu', EWALLET: 'E-wallet', ROOM_FOLIO: 'Tagih ke kamar',
};
export const methodLabel = (m: string) => METHOD_LABELS[m] || m;
export const money = (n: number) => Math.round(n * 100) / 100;
export const balance = (b: SpaBooking) =>
  money(b.snapshot_total_payable - b.net_service_paid - b.retail_paid - b.tax_sc_paid - b.tip_paid);
