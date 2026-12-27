import { hotelTitle, type HotelIdentity } from '@/lib/hotelIdentity';
import { STATUS_CODES, SHIFTS, dayText, qtyText, shortDay, type AmenityItem, type Sheet } from './types';

const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const MIN_ROWS = 16;

/** Formulir "Housekeeping Attendant Daily Assignment Sheet". Barang yang punya kode menjadi kolom; sisanya ditulis di kolom Amenities. */
export function sheetHtml(sheet: Sheet, items: AmenityItem[], hotel: HotelIdentity): string {
  const used = new Set(sheet.rooms.flatMap(r => r.amenities.map(a => a.item_id)));
  const columns = items.filter(i => i.code && (i.is_active || used.has(i.id)));
  const own = new Set(columns.map(c => c.id));
  const groups: { title: string; items: AmenityItem[] }[] = [];
  columns.forEach(item => {
    const same = item.group_name ? groups.find(g => g.title === item.group_name) : undefined;
    if (same) same.items.push(item);
    else groups.push({ title: item.group_name || item.code || item.name, items: [item] });
  });
  const ordered = groups.flatMap(g => g.items);
  const top = groups.map(g => (g.items[0].group_name ? `<th colspan="${g.items.length}">${esc(g.title)}</th>` : `<th rowspan="2">${esc(g.title)}</th>`)).join('');
  const bottom = groups.filter(g => g.items[0].group_name).flatMap(g => g.items.map(i => `<th>${esc(i.code)}</th>`)).join('');
  const fixed = 12;
  const total = (id: string) => sheet.rooms.reduce((sum, r) => sum + (r.amenities.find(a => a.item_id === id)?.qty || 0), 0);
  const rows = sheet.rooms.map(r => `<tr>
    <td><b>${esc(r.room_number)}</b></td><td>${esc(r.time_in)}</td><td>${esc(r.time_out)}</td><td>${esc(r.status_before)}</td>
    <td class="l">${esc(r.guest_name)}</td><td>${shortDay(r.arrival_date)}</td><td>${shortDay(r.departure_date)}</td><td>${r.pax || ''}</td>
    <td class="l">${esc(r.guest_request)}</td><td>${esc(r.status_after)}</td><td>${esc(r.extra_bed)}</td>
    ${ordered.map(i => { const a = r.amenities.find(x => x.item_id === i.id); return `<td>${a ? qtyText(a.qty) : ''}</td>`; }).join('')}
    <td class="l">${r.amenities.filter(a => !own.has(a.item_id)).map(a => `${esc(a.item)} ${qtyText(a.qty)}`).join(', ')}</td></tr>`);
  while (rows.length < MIN_ROWS) rows.push(`<tr>${'<td>&nbsp;</td>'.repeat(fixed + ordered.length)}</tr>`);
  const others = new Map<string, number>();
  sheet.rooms.forEach(r => r.amenities.filter(a => !own.has(a.item_id)).forEach(a => others.set(a.item, (others.get(a.item) || 0) + a.qty)));
  const remarks = [sheet.notes, ...sheet.rooms.filter(r => r.remarks).map(r => `${r.room_number}: ${r.remarks}`)].filter(Boolean).map(esc).join('<br>');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${esc(sheet.sheet_number)}</title><style>
    @page { size: A4 landscape; margin: 8mm; } * { box-sizing: border-box; }
    body { font: 10px Calibri, Arial, sans-serif; color: #000; margin: 0; } .form { border: 1.5px solid #000; }
    .head { text-align: center; padding: 6px; border-bottom: 1.5px solid #000; } .head b { font-size: 15px; }
    .info { display: grid; grid-template-columns: 1fr 1.3fr 1fr; gap: 3px 16px; padding: 5px 6px; } .info .t { text-align: center; font-weight: 700; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #000; padding: 2px 3px; text-align: center; height: 16px; }
    th { background: #a6a6a6; font-weight: 400; } .l { text-align: left; } tfoot td { font-weight: 700; } tr { break-inside: avoid; }
    .box { border-top: 1px solid #000; padding: 4px 6px; } .remarks { min-height: 44px; } .sign { display: grid; grid-template-columns: 1fr 1fr; padding-top: 26px; }
    .codes { display: grid; grid-template-columns: repeat(5, 1fr); gap: 2px 8px; } * { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  </style></head><body><div class="form">
    <div class="head"><b>${esc(hotelTitle(hotel))}</b><br>${esc([hotel.address, hotel.phone].filter(Boolean).join(' · '))}</div>
    <div class="info"><span></span><span class="t">Housekeeping Attendant Daily Assignment Sheet</span><span>No: ${esc(sheet.sheet_number)}${sheet.status === 'DRAFT' ? ' (DRAF)' : ''}</span>
      <span><b>Name:</b> ${esc(sheet.maid_name)}</span><span style="text-align:center"><b>Task for the Day:</b> ${esc(sheet.task_of_day || '-')}</span><span><b>House Keeping Supervisor:</b> ${esc(sheet.supervisor_name || '-')}</span>
      <span><b>Floor:</b> ${esc(sheet.floor_section || '-')}</span><span style="text-align:center"><b>Shift:</b> ${SHIFTS[sheet.shift]} &nbsp; <b>Key:</b> ${esc(sheet.key_number || '-')}</span><span><b>Date:</b> ${dayText(sheet.sheet_date)}</span></div>
    <table><thead><tr><th rowspan="2">Room<br>No.</th><th rowspan="2">Time<br>In</th><th rowspan="2">Time<br>Out</th><th rowspan="2">Status<br>Before</th><th rowspan="2" style="min-width:110px">Guest Name</th>
      <th rowspan="2">Arr.<br>Date</th><th rowspan="2">Dep.<br>Date</th><th rowspan="2">No of<br>Pax</th><th rowspan="2" style="min-width:80px">Request</th><th rowspan="2">Status<br>After</th><th rowspan="2">E/Bed<br>B/Cot</th>${top}<th rowspan="2" style="min-width:120px">Amenities</th></tr><tr>${bottom}</tr></thead>
      <tbody>${rows.join('')}</tbody>
      <tfoot><tr><td colspan="${fixed - 1}" class="l">Total ${sheet.rooms.length} kamar</td>${ordered.map(i => `<td>${total(i.id) ? qtyText(total(i.id)) : ''}</td>`).join('')}<td class="l">${[...others].map(([n, q]) => `${esc(n)} ${qtyText(q)}`).join(', ')}</td></tr></tfoot></table>
    <div class="box remarks" style="border-top:0"><b>Remarks</b><br>${remarks}</div>
    <div class="box sign"><span>Housekeeping Attendant Signature ....................................</span><span>Housekeeping Supervisor Signature ....................................</span></div>
    <div class="box"><b>Lost and Found if Any:</b> ${esc(sheet.lost_found || '')}</div>
    <div class="box"><b>CODES</b><div class="codes">${STATUS_CODES.slice(0, 10).map(([c, n]) => `<span>${c} - ${n}</span>`).join('')}</div></div>
  </div></body></html>`;
}

/** false bila browser memblokir jendela cetak. */
export function printSheet(sheet: Sheet, items: AmenityItem[], hotel: HotelIdentity): boolean {
  const target = window.open('', '_blank', 'width=1150,height=800');
  if (!target) return false;
  target.document.write(sheetHtml(sheet, items, hotel));
  target.document.close();
  target.focus();
  setTimeout(() => target.print(), 300);
  return true;
}
