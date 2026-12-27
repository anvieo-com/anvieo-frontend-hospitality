import { HotelIdentity, hotelContactLine } from '@/lib/hotelIdentity';
import { formatIdr, SpaOutlet } from '../components/spaTypes';
import { localTime } from '../components/outletTime';
import { methodLabel, Receipt } from './posTypes';

const esc = (value: string) =>
  value.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
const row = (label: string, value: string, bold = false) =>
  `<tr${bold ? ' class="b"' : ''}><td>${esc(label)}</td><td class="r">${esc(value)}</td></tr>`;

/** Struk 80 mm lewat dialog cetak browser; juga untuk cetak ulang dari riwayat. */
export function printReceipt(receipt: Receipt, outlet: SpaOutlet, hotel: HotelIdentity, tendered = 0) {
  const time = (iso: string) => localTime(iso, outlet.timezone).replace('T', ' ');
  const sum = (key: 'discount' | 'service_charge' | 'tax' | 'tip') => receipt.treatments.reduce((n, t) => n + t[key], 0);
  const number = receipt.payments.map(p => p.invoice_number || p.payment_number).join(', ') || receipt.treatments.map(t => t.booking_number).join(', ');
  const cash = receipt.methods.find(m => m.method === 'CASH')?.amount || 0;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(number)}</title><style>
    @page{size:80mm auto;margin:4mm}body{font:12px/1.4 monospace;margin:0;width:72mm}
    h1{font-size:14px;margin:0;text-align:center}p{margin:2px 0;text-align:center}
    table{width:100%;border-collapse:collapse}td{padding:1px 0;vertical-align:top}.r{text-align:right;white-space:nowrap}
    .b td{font-weight:700;font-size:14px}hr{border:0;border-top:1px dashed #000}small{display:block}</style></head><body>
    <h1>${esc(outlet.name)}</h1>${hotel.name ? `<p>${esc(hotel.name)}</p>` : ''}
    ${outlet.address || hotel.address ? `<p>${esc(outlet.address || hotel.address)}</p>` : ''}<p>${esc(hotelContactLine(hotel))}</p>
    <p>${receipt.remaining > 0 ? 'BUKTI UANG MUKA' : 'STRUK PEMBAYARAN'}</p><hr>
    <table>${row('No.', number)}${row('Dicetak', time(new Date().toISOString()))}${receipt.customer ? row('Tamu', receipt.customer.name) : ''}
    ${receipt.hotel_room_number ? row('Kamar', receipt.hotel_room_number) : ''}</table><hr>
    <table>${receipt.treatments.map(t => `<tr><td>${esc(t.service_name)}<small>${esc(time(t.scheduled_start))} · ${t.duration_minutes} menit</small><small>${
      esc([t.therapist_name, t.room_name].filter(Boolean).join(' · '))}</small></td><td class="r">${formatIdr(t.price)}</td></tr>`).join('')}
    ${receipt.retail.map(r => row(`${r.qty}x ${r.name || r.item_name || 'Produk'}`, formatIdr(r.line_total ?? r.total ?? 0))).join('')}</table><hr>
    <table>${sum('discount') ? row('Diskon', '-' + formatIdr(sum('discount'))) : ''}${sum('service_charge') ? row('Service', formatIdr(sum('service_charge'))) : ''}
    ${sum('tax') ? row('Pajak', formatIdr(sum('tax'))) : ''}${sum('tip') ? row('Tip', formatIdr(sum('tip'))) : ''}
    ${row('TOTAL', formatIdr(receipt.total), true)}${receipt.methods.map(m => row(methodLabel(m.method), formatIdr(m.amount))).join('')}
    ${tendered > cash ? row('Uang diterima', formatIdr(tendered)) + row('Kembalian', formatIdr(tendered - cash)) : ''}
    ${receipt.remaining > 0 ? row('SISA TAGIHAN', formatIdr(receipt.remaining), true) : ''}</table><hr><p>Terima kasih</p></body></html>`;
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
