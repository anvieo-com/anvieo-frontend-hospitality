/** Tipe, label, dan cetak struk yang dipakai bersama layar kasir, dapur, dan daftar order restoran. */

export type OrderType =
  | 'dine_in' | 'takeaway' | 'pickup' | 'delivery' | 'drive_thru' | 'pre_order' | 'catering' | 'room_service';

export interface JournalPosting {
  label: string;
  status: 'posted' | 'pending';
  error: string | null;
}

export interface RestaurantOrderItem {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  modifiers_price: number;
  total: number;
  status: string;
  special_notes: string | null;
  modifiers: string[];
}

export interface RestaurantOrder {
  id: string;
  order_number: string;
  order_type: OrderType;
  order_status: string;
  payment_status: 'unpaid' | 'partially_paid' | 'paid';
  kitchen_status: 'hold' | 'pending' | 'preparing' | 'ready' | 'served' | null;
  table_id: string | null;
  table_number: string | null;
  pax: number;
  customer_name: string | null;
  customer_phone: string | null;
  cashier_name: string | null;
  subtotal_amount: number;
  discount_amount: number;
  service_charge_amount: number;
  tax_amount: number;
  rounding_amount: number | null;
  total_amount: number;
  paid_amount: number;
  change_amount: number;
  notes: string | null;
  metadata_json: { scheduled_at?: string; car_plate?: string; car_description?: string; discount_reason?: string } | null;
  created_at: string;
  payment_methods: string[];
  postings: JournalPosting[];
  items: RestaurantOrderItem[];
}

export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  dine_in: 'Dine-In', takeaway: 'Takeaway', pickup: 'Pick-up', delivery: 'Delivery',
  drive_thru: 'Drive-Thru', pre_order: 'Pre-Order', catering: 'Catering', room_service: 'Room Service',
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Tunai', debit_card: 'Kartu Debit', credit_card: 'Kartu Kredit', qris: 'QRIS',
  transfer: 'Transfer Bank', room_charge: 'Tagih ke Kamar', voucher: 'Voucher', loyalty_points: 'Poin',
};

export const KITCHEN_LABELS: Record<string, string> = {
  hold: 'Ditahan', pending: 'Antre dapur', preparing: 'Dimasak', ready: 'Siap saji', served: 'Disajikan',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  unpaid: 'Belum dibayar', partially_paid: 'Dibayar sebagian', paid: 'Lunas',
};

export const formatRupiah = (value?: number | null): string =>
  value === undefined || value === null || isNaN(value) ? '-' : `Rp ${Math.round(value).toLocaleString('id-ID')}`;

/** Server menyimpan waktu UTC tanpa zona. */
export const serverTime = (value: string): Date => new Date(/Z|[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`);

export const formatServerTime = (value?: string | null): string =>
  value ? serverTime(value).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';

export const itemsSummary = (order: RestaurantOrder): string =>
  order.items.map(item => `${item.quantity}x ${item.product_name}`).join(', ');

export const pendingJournals = (postings?: JournalPosting[]): JournalPosting[] =>
  (postings || []).filter(posting => posting.status === 'pending');

/** Pratinjau total di layar; angka yang ditagih tetap hitungan server (`order_engine.py`), jadi ubah keduanya bersama. */
export const SERVICE_PERCENT = 5;
export const PB1_PERCENT = 10;
export function previewTotals(subtotal: number, discountPercent: number) {
  const cents = (value: number) => Math.round(value * 100 + 1e-6) / 100;
  const discount = cents((subtotal * discountPercent) / 100);
  const net = subtotal - discount;
  const service = cents((net * SERVICE_PERCENT) / 100);
  const tax = cents(((net + service) * PB1_PERCENT) / 100);
  return { subtotal, discount, service, tax, total: Math.round(net + service + tax + 1e-6) };
}

export const escapeHtml = (value: string) =>
  value.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));

/** Cetak tagihan (belum lunas) atau struk (lunas) lewat dialog cetak browser. */
export function printOrder(order: RestaurantOrder, outlet: { name: string; branch?: string }, invoiceNumber?: string) {
  const row = (label: string, value: string, bold = false) =>
    `<tr${bold ? ' class="b"' : ''}><td>${escapeHtml(label)}</td><td class="r">${escapeHtml(value)}</td></tr>`;
  const paid = order.payment_status === 'paid';
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(order.order_number)}</title><style>
    @page{size:80mm auto;margin:4mm}body{font:12px/1.4 monospace;margin:0;width:72mm}
    h1{font-size:14px;margin:0;text-align:center}p{margin:2px 0;text-align:center}
    table{width:100%;border-collapse:collapse}td{padding:1px 0;vertical-align:top}.r{text-align:right;white-space:nowrap}
    .b td{font-weight:700;font-size:14px}hr{border:0;border-top:1px dashed #000}small{display:block}</style></head><body>
    <h1>${escapeHtml(outlet.name)}</h1>${outlet.branch ? `<p>${escapeHtml(outlet.branch)}</p>` : ''}
    <p>${paid ? 'STRUK PEMBAYARAN' : 'TAGIHAN (BELUM LUNAS)'}</p><hr>
    <table>${row('Order', order.order_number)}${invoiceNumber ? row('Faktur', invoiceNumber) : ''}
    ${row('Waktu', formatServerTime(order.created_at))}${row('Tipe', ORDER_TYPE_LABELS[order.order_type] + (order.table_number ? ` ${order.table_number}` : ''))}
    ${row('Pelanggan', order.customer_name || '-')}${row('Kasir', order.cashier_name || '-')}</table><hr>
    <table>${order.items.map(item => `<tr><td>${item.quantity}x ${escapeHtml(item.product_name)}${
      item.modifiers.length ? `<small>${escapeHtml(item.modifiers.join(', '))}</small>` : ''}</td><td class="r">${formatRupiah(item.total)}</td></tr>`).join('')}</table><hr>
    <table>${row('Subtotal', formatRupiah(order.subtotal_amount))}
    ${order.discount_amount ? row('Diskon', `-${formatRupiah(order.discount_amount)}`) : ''}
    ${row(`Service ${SERVICE_PERCENT}%`, formatRupiah(order.service_charge_amount))}${row(`PB1 ${PB1_PERCENT}%`, formatRupiah(order.tax_amount))}
    ${row('TOTAL', formatRupiah(order.total_amount), true)}
    ${order.payment_methods.length ? row('Dibayar', order.payment_methods.map(m => PAYMENT_METHOD_LABELS[m] || m).join(' + ')) : ''}
    ${order.change_amount ? row('Kembalian', formatRupiah(order.change_amount)) : ''}</table></body></html>`;
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
  frame.srcdoc = html;
  frame.onload = () => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    setTimeout(() => frame.remove(), 60000);
  };
  document.body.appendChild(frame);
}
