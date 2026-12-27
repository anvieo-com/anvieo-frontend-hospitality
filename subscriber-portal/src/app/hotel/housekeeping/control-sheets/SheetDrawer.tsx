'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, Copy, Minus, Plus, Printer, RotateCcw, Save, Search, Sparkles, Trash2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Select2 } from '@/components/Select2';
import Drawer, { Notice } from './Drawer';
import { SHIFTS, STATUS_CODES, dayText, qtyText, rupiah, shortDay, type AmenityItem, type FormOptions, type Maid, type RoomOption, type Sheet, type Shift } from './types';

interface Row {
  room_number: string; room_type_name: string | null; guest_name: string; arrival_date: string | null; departure_date: string | null;
  pax: number; guest_request: string; extra_bed: string; status_before: string; status_after: string; time_in: string; time_out: string;
  remarks: string; qty: Record<string, number>;
}
type Head = { sheet_date: string; maid_id: string; shift: Shift; floor_section: string; key_number: string; supervisor_name: string; task_of_day: string; lost_found: string; notes: string };

const fromOption = (r: RoomOption): Row => ({
  room_number: r.room_number, room_type_name: r.room_type_name, guest_name: r.guest_name || '', arrival_date: r.arrival_date, departure_date: r.departure_date,
  pax: r.pax, guest_request: r.guest_request || '', extra_bed: '', status_before: r.status, status_after: '', time_in: '', time_out: '', remarks: '',
  qty: Object.fromEntries(r.standard.map(s => [s.item_id, s.qty])),
});
const fromSheet = (s: Sheet): Row[] => s.rooms.map(r => ({
  room_number: r.room_number, room_type_name: r.room_type_name, guest_name: r.guest_name || '', arrival_date: r.arrival_date, departure_date: r.departure_date,
  pax: r.pax, guest_request: r.guest_request || '', extra_bed: r.extra_bed || '', status_before: r.status_before || '', status_after: r.status_after || '',
  time_in: r.time_in || '', time_out: r.time_out || '', remarks: r.remarks || '', qty: Object.fromEntries(r.amenities.map(a => [a.item_id, a.qty])),
}));
const cell: React.CSSProperties = { height: 30, padding: '0 6px', fontSize: 12 };

export default function SheetDrawer({ sheet, allItems, maids, today, canSave, onClose, onSaved, onPrint, onReopen, onOpenMaster }: {
  sheet: Sheet | null; allItems: AmenityItem[]; maids: Maid[]; today: string; canSave: boolean; onClose: () => void;
  onSaved: (message: string, ok?: boolean) => void; onPrint: (s: Sheet) => void; onReopen: (s: Sheet) => void; onOpenMaster: () => void;
}) {
  const locked = !canSave || sheet?.status === 'POSTED';
  const [head, setHead] = useState<Head>({
    sheet_date: sheet?.sheet_date || today, maid_id: sheet?.maid_id || '', shift: sheet?.shift || 'MORNING', floor_section: sheet?.floor_section || '',
    key_number: sheet?.key_number || '', supervisor_name: sheet?.supervisor_name || '', task_of_day: sheet?.task_of_day || '',
    lost_found: sheet?.lost_found || '', notes: sheet?.notes || '',
  });
  const [savedId, setSavedId] = useState(sheet?.id || '');
  const [rows, setRows] = useState<Row[]>(sheet ? fromSheet(sheet) : []);
  const [active, setActive] = useState(sheet?.rooms[0]?.room_number || '');
  const [options, setOptions] = useState<FormOptions | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!head.sheet_date) return;
    let live = true;
    api.get<FormOptions>(`/hotel/housekeeping/control-sheets/options?sheet_date=${head.sheet_date}${head.maid_id ? `&maid_id=${head.maid_id}` : ''}`)
      .then(res => { if (live) { setOptions(res); setError(''); } })
      .catch(e => { if (live) setError(apiErrorMessage(e, 'Gagal memuat data kamar.')); });
    return () => { live = false; };
  }, [head.sheet_date, head.maid_id]);

  // Barang nonaktif tetap tampil bila sudah tercatat di lembar ini.
  const items = useMemo(() => {
    const used = new Set(rows.flatMap(r => Object.keys(r.qty)));
    return allItems.filter(i => i.is_active || used.has(i.id));
  }, [allItems, rows]);
  const byId = useMemo(() => new Map(items.map(i => [i.id, i])), [items]);
  const current = rows.find(r => r.room_number === active) || null;
  const option = options?.rooms.find(r => r.room_number === active);
  const pending = (options?.assigned || []).filter(n => !rows.some(r => r.room_number === n));
  // Same rounding as the server: stock leaves the warehouse in 4 decimals, money in 2.
  const costOf = (r: Row) => Object.entries(r.qty).reduce((sum, [id, q]) => {
    const i = byId.get(id);
    return i ? sum + Math.round(Math.round(q / (i.units_per_stock || 1) * 1e4) / 1e4 * i.stock_cost * 100) / 100 : sum;
  }, 0);
  const total = sheet?.status === 'POSTED' ? sheet.cost : rows.reduce((sum, r) => sum + costOf(r), 0);
  const close = useCallback(() => { if (!busy) onClose(); }, [busy, onClose]);

  const set = (change: Partial<Head>) => setHead(h => ({ ...h, ...change }));
  const patch = (room: string, change: Partial<Row>) => setRows(all => all.map(r => (r.room_number === room ? { ...r, ...change } : r)));
  const addRooms = (numbers: string[]) => {
    const fresh = (options?.rooms || []).filter(r => numbers.includes(r.room_number) && !rows.some(x => x.room_number === r.room_number)).map(fromOption);
    if (!fresh.length) return;
    setRows(all => [...all, ...fresh]);
    setActive(fresh[0].room_number);
  };
  const setQty = (id: string, value: number) => {
    if (!current) return;
    const qty = { ...current.qty };
    const next = Math.min(999, Math.max(0, Math.round((value || 0) * 100) / 100));
    if (next) qty[id] = next; else delete qty[id];
    patch(current.room_number, { qty });
  };

  const save = async (finish: boolean) => {
    if (!head.maid_id) { setError('Pilih room attendant dulu.'); return; }
    if (finish && !rows.length) { setError('Tambahkan minimal satu kamar.'); return; }
    setBusy(true); setError('');
    try {
      const body = { ...head, rooms: rows.map(({ qty, room_type_name: _type, ...r }) => ({ ...r, amenities: Object.entries(qty).map(([item_id, q]) => ({ item_id, qty: q })) })) };
      const saved = savedId ? await api.put<Sheet>(`/hotel/housekeeping/control-sheets/${savedId}`, body) : await api.post<Sheet>('/hotel/housekeeping/control-sheets', body);
      setSavedId(saved.id);
      if (!finish) { onSaved(`${saved.sheet_number} disimpan sebagai draf.`); return; }
      const res = await api.post<{ stock_deducted: number; stock_pending: { item: string; reason: string }[]; unlinked: string[]; connected: boolean }>(`/hotel/housekeeping/control-sheets/${saved.id}/post`);
      const notes = [
        !res.connected && 'Gudang housekeeping belum dipilih, jadi stok belum terpotong.',
        res.stock_pending.length > 0 && `Stok belum terpotong: ${res.stock_pending.slice(0, 3).map(p => `${p.item} (${p.reason})`).join('; ')}${res.stock_pending.length > 3 ? ` dan ${res.stock_pending.length - 3} lainnya` : ''}.`,
        res.unlinked.length > 0 && `Belum ditautkan ke barang gudang: ${res.unlinked.join(', ')}.`,
      ].filter(Boolean);
      onSaved(`${saved.sheet_number} selesai.${res.stock_deducted ? ` ${res.stock_deducted} baris stok terpotong.` : ''} ${notes.join(' ')}`.trim(), notes.length === 0);
    } catch (e) {
      setError(apiErrorMessage(e, 'Lembar gagal disimpan.'));
    } finally { setBusy(false); }
  };

  const statusSelect = (r: Row, key: 'status_before' | 'status_after', label: string) => (
    <select className="erp-select" style={{ ...cell, width: 74 }} aria-label={`${label} kamar ${r.room_number}`} value={r[key]} disabled={locked} onChange={e => patch(r.room_number, { [key]: e.target.value })}>
      <option value="">-</option>
      {r[key] && !STATUS_CODES.some(([c]) => c === r[key]) && <option value={r[key]}>{r[key]}</option>}
      {STATUS_CODES.map(([c, n]) => <option key={c} value={c} title={n}>{c}</option>)}
    </select>
  );
  const text = (r: Row, key: 'guest_name' | 'guest_request' | 'extra_bed', label: string, width: number, max: number) => (
    <input className="erp-input" style={{ ...cell, width }} maxLength={max} aria-label={`${label} kamar ${r.room_number}`} title={r[key]} value={r[key]} disabled={locked} onChange={e => patch(r.room_number, { [key]: e.target.value })} />
  );
  const time = (r: Row, key: 'time_in' | 'time_out', label: string) => (
    <input type="time" className="erp-input" style={{ ...cell, width: 92 }} aria-label={`${label} kamar ${r.room_number}`} value={r[key]} disabled={locked} onChange={e => patch(r.room_number, { [key]: e.target.value })} />
  );
  const shown = items.filter(i => i.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <Drawer title={sheet ? `Control Sheet ${sheet.sheet_number}` : 'Control Sheet Baru'} onClose={close}
      sub={sheet?.status === 'POSTED' ? `Selesai oleh ${sheet.posted_by_name || '-'}. Buka kembali untuk mengubah.` : 'Room Attendant Daily Control Sheet'}
      footer={<>
        <div style={{ marginRight: 'auto', fontSize: 12.5, color: 'var(--text-sub)' }}>
          {rows.length} kamar · biaya amenities <b style={{ color: 'var(--text-main)' }}>{rupiah(total)}</b>{sheet?.status === 'POSTED' && sheet.cost_final ? '' : ' (perkiraan)'}
        </div>
        {sheet && <button type="button" className="erp-btn erp-btn-secondary" onClick={() => onPrint(sheet)} title="Mencetak data yang terakhir disimpan"><Printer size={14} /> Cetak</button>}
        {sheet?.status === 'POSTED' && canSave && <button type="button" className="erp-btn erp-btn-secondary" onClick={() => onReopen(sheet)}><RotateCcw size={14} /> Buka Kembali</button>}
        {!locked && <>
          <button type="button" className="erp-btn erp-btn-secondary" disabled={busy} onClick={() => save(false)}><Save size={14} /> Simpan Draf</button>
          <button type="button" className="erp-btn erp-btn-primary" disabled={busy} onClick={() => save(true)}><CheckCircle2 size={14} /> Selesai &amp; Potong Stok</button>
        </>}
      </>}>
      {busy && <LoadingOverlay />}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && <Notice tone="error">{error}</Notice>}
        {options && !options.connected && !locked && <Notice tone="warn">Gudang housekeeping belum dipilih, jadi stok belum akan terpotong. Pilih di Inventory → Pemakaian Outlet.</Notice>}

        <div className="erp-form-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          <label className="erp-field"><span className="erp-label">Tanggal *</span>
            <input type="date" className="erp-input" value={head.sheet_date} disabled={locked} onChange={e => set({ sheet_date: e.target.value })} /></label>
          <div className="erp-field"><span className="erp-label">Room Attendant *</span>
            <Select2 value={head.maid_id} disabled={locked} placeholder="Pilih petugas" searchPlaceholder="Cari petugas..."
              options={maids.filter(m => m.is_active || m.id === head.maid_id).map(m => ({ value: m.id, label: m.name, subLabel: m.assigned_floor || undefined }))}
              onChange={id => { const m = maids.find(x => x.id === id); set({ maid_id: id, ...(m && !savedId ? { shift: SHIFTS[m.shift] ? m.shift : 'MORNING', floor_section: head.floor_section || m.assigned_floor || '' } : {}) }); }} /></div>
          <label className="erp-field"><span className="erp-label">Shift</span>
            <select className="erp-select" value={head.shift} disabled={locked} onChange={e => set({ shift: e.target.value as Shift })}>{Object.entries(SHIFTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="erp-field"><span className="erp-label">Floor / Section</span><input className="erp-input" maxLength={100} value={head.floor_section} disabled={locked} onChange={e => set({ floor_section: e.target.value })} /></label>
          <label className="erp-field"><span className="erp-label">No. Kunci</span><input className="erp-input" maxLength={50} value={head.key_number} disabled={locked} onChange={e => set({ key_number: e.target.value })} /></label>
          <label className="erp-field"><span className="erp-label">Housekeeping Supervisor</span><input className="erp-input" maxLength={150} value={head.supervisor_name} disabled={locked} onChange={e => set({ supervisor_name: e.target.value })} /></label>
          <label className="erp-field"><span className="erp-label">Task for the Day</span><input className="erp-input" maxLength={255} value={head.task_of_day} disabled={locked} onChange={e => set({ task_of_day: e.target.value })} /></label>
        </div>

        {!locked && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ width: 280 }}>
              <Select2 value="" onChange={n => addRooms([n])} placeholder="+ Tambah kamar" searchPlaceholder="Cari nomor kamar..."
                options={(options?.rooms || []).filter(r => !rows.some(x => x.room_number === r.room_number)).map(r => ({ value: r.room_number, label: `${r.room_number} · ${r.status}`, subLabel: [r.room_type_name, r.guest_name].filter(Boolean).join(' · ') }))} />
            </div>
            {head.maid_id && <button type="button" className="erp-btn erp-btn-secondary" disabled={!pending.length} onClick={() => addRooms(pending)}>
              <CalendarCheck size={14} /> {pending.length ? `Ambil ${pending.length} kamar dari jadwal` : 'Tidak ada kamar terjadwal lain'}
            </button>}
          </div>
        )}

        <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ flex: '3 1 560px', minWidth: 0, overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
            <table className="erp-table erp-table-compact" style={{ minWidth: 1180 }}>
              <thead><tr>{['Room', 'Time In', 'Time Out', 'Status Before', 'Guest Name', 'Arr.', 'Dep.', 'Pax', 'Request', 'Status After', 'E/Bed B/Cot', 'Linen & Amenities', ''].map((h, i) => <th key={i} style={{ padding: '8px 6px', whiteSpace: 'nowrap' }}>{h}</th>)}</tr></thead>
              <tbody>
                {!rows.length && <tr><td colSpan={13} style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>Belum ada kamar. Tambahkan kamar atau ambil dari jadwal petugas.</td></tr>}
                {rows.map(r => {
                  const count = Object.keys(r.qty).length;
                  const on = r.room_number === active;
                  const problems = sheet?.rooms.find(x => x.room_number === r.room_number)?.amenities.filter(a => a.problem) || [];
                  return (
                    <tr key={r.room_number} onFocus={() => setActive(r.room_number)} style={{ boxShadow: on ? 'inset 3px 0 0 var(--brand)' : undefined }}>
                      {[
                        <b key="n" title={r.room_type_name || ''}>{r.room_number}</b>,
                        time(r, 'time_in', 'Jam masuk'), time(r, 'time_out', 'Jam keluar'), statusSelect(r, 'status_before', 'Status sebelum'),
                        text(r, 'guest_name', 'Nama tamu', 150, 150), <span key="a" title={dayText(r.arrival_date)}>{shortDay(r.arrival_date) || '-'}</span>, <span key="d" title={dayText(r.departure_date)}>{shortDay(r.departure_date) || '-'}</span>,
                        <input key="p" type="number" min={0} max={50} className="erp-input" style={{ ...cell, width: 52 }} aria-label={`Jumlah tamu kamar ${r.room_number}`} value={r.pax} disabled={locked} onChange={e => patch(r.room_number, { pax: Math.min(50, Math.max(0, Math.trunc(Number(e.target.value)) || 0)) })} />,
                        text(r, 'guest_request', 'Permintaan', 130, 255), statusSelect(r, 'status_after', 'Status sesudah'), text(r, 'extra_bed', 'Extra bed atau baby cot', 74, 50),
                        <button key="b" type="button" className={`erp-btn erp-btn-sm ${on ? 'erp-btn-primary' : 'erp-btn-secondary'}`} style={{ whiteSpace: 'nowrap' }} onClick={() => setActive(r.room_number)}>
                          {count ? `${count} barang` : 'Pilih barang'}{problems.length ? ` · ${problems.length} belum terpotong` : ''}
                        </button>,
                        !locked && <button key="x" type="button" className="erp-btn-icon" aria-label={`Hapus kamar ${r.room_number}`} onClick={() => setRows(all => all.filter(x => x.room_number !== r.room_number))}><Trash2 size={14} color="#dc2626" /></button>,
                      ].map((node, i) => <td key={i} style={{ padding: '6px' }}>{node}</td>)}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <aside aria-label="Pemakaian barang" style={{ flex: '1 1 300px', minWidth: 280, border: '1px solid var(--border)', borderRadius: 8, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {!current ? <div style={{ fontSize: 12.5, color: 'var(--text-faint)', textAlign: 'center', padding: '28px 0' }}>Pilih kamar untuk mengisi linen dan amenities.</div> : <>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <div><b style={{ fontSize: 14 }}>Kamar {current.room_number}</b><div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>{current.room_type_name}</div></div>
                <b style={{ fontSize: 13 }}>{rupiah(sheet?.status === 'POSTED' ? sheet.rooms.find(r => r.room_number === active)?.cost || 0 : costOf(current))}</b>
              </div>
              {!locked && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button type="button" className="erp-btn erp-btn-secondary erp-btn-sm" disabled={!option?.standard.length} title={option?.standard.length ? 'Pakai jumlah standar tipe kamar ini' : 'Tipe kamar ini belum punya standar di menu Task Assignment'}
                  onClick={() => option && patch(active, { qty: Object.fromEntries(option.standard.map(s => [s.item_id, s.qty])) })}><Sparkles size={12} /> Isi standar</button>
                <button type="button" className="erp-btn erp-btn-secondary erp-btn-sm" disabled={rows.length < 2 || !Object.keys(current.qty).length}
                  onClick={() => setRows(all => all.map(r => (Object.keys(r.qty).length ? r : { ...r, qty: { ...current.qty } })))} title="Hanya mengisi kamar yang barangnya masih kosong"><Copy size={12} /> Salin ke kamar kosong</button>
              </div>}
              <div style={{ position: 'relative' }}>
                <Search size={13} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--text-faint)' }} />
                <input className="erp-input" style={{ height: 32, paddingLeft: 30, fontSize: 12 }} placeholder="Cari sabun, handuk, selimut..." aria-label="Cari barang" value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              {!items.length && <div style={{ fontSize: 12.5, color: 'var(--text-sub)' }}>Daftar amenities masih kosong. <button type="button" className="erp-btn erp-btn-secondary erp-btn-sm" onClick={onOpenMaster}>Buka daftar amenities</button></div>}
              {([['LINEN', 'Linen (dicuci, dipakai lagi)'], ['CONSUMABLE', 'Amenities (habis pakai)']] as const).map(([kind, title]) => {
                const list = shown.filter(i => i.kind === kind);
                if (!list.length) return null;
                return (
                  <section key={kind} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', borderBottom: '1px solid var(--border)', paddingBottom: 4 }}>{title}</div>
                    {list.map(i => {
                      const qty = current.qty[i.id] || 0;
                      const problem = sheet?.rooms.find(r => r.room_number === active)?.amenities.find(a => a.item_id === i.id)?.problem;
                      return (
                        <div key={i.id} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 0' }}>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 12.5, fontWeight: qty ? 700 : 500 }}>{i.name}</div>
                            <div style={{ fontSize: 11, color: problem ? '#dc2626' : 'var(--text-faint)' }}>
                              {problem || [i.unit, i.kind === 'CONSUMABLE' && (i.product_id ? `${rupiah(i.unit_cost)} · stok ${qtyText(i.stock || 0)}` : 'belum ditautkan ke gudang')].filter(Boolean).join(' · ')}
                            </div>
                          </div>
                          {locked ? <b style={{ fontSize: 13 }}>{qtyText(qty)}</b> : <>
                            <button type="button" className="erp-btn-icon" aria-label={`Kurangi ${i.name}`} disabled={!qty} onClick={() => setQty(i.id, qty - 1)}><Minus size={13} /></button>
                            <input type="number" min={0} max={999} step="any" className="erp-input" style={{ ...cell, width: 48, textAlign: 'center' }} aria-label={`Jumlah ${i.name}`} value={qty || ''} placeholder="0" onChange={e => setQty(i.id, Number(e.target.value))} />
                            <button type="button" className="erp-btn-icon" aria-label={`Tambah ${i.name}`} onClick={() => setQty(i.id, qty + 1)}><Plus size={13} /></button>
                          </>}
                        </div>
                      );
                    })}
                  </section>
                );
              })}
              <label className="erp-field"><span className="erp-label">Remarks kamar {current.room_number}</span>
                <input className="erp-input" maxLength={500} value={current.remarks} disabled={locked} onChange={e => patch(active, { remarks: e.target.value })} /></label>
            </>}
          </aside>
        </div>

        <div className="erp-form-row" style={{ gap: 12 }}>
          <label className="erp-field"><span className="erp-label">Remarks</span><textarea className="erp-textarea" rows={3} style={{ height: 72, padding: 10 }} maxLength={1000} value={head.notes} disabled={locked} onChange={e => set({ notes: e.target.value })} /></label>
          <label className="erp-field"><span className="erp-label">Lost and Found (bila ada)</span><textarea className="erp-textarea" rows={3} style={{ height: 72, padding: 10 }} maxLength={1000} value={head.lost_found} disabled={locked} onChange={e => set({ lost_found: e.target.value })} /></label>
        </div>
        <div style={{ display: 'flex', gap: '4px 14px', flexWrap: 'wrap', fontSize: 11.5, color: 'var(--text-sub)' }}>{STATUS_CODES.map(([c, n]) => <span key={c}><b>{c}</b> {n}</span>)}</div>
      </div>
    </Drawer>
  );
}
