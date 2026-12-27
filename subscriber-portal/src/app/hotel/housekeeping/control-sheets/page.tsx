'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ClipboardList, Package, Pencil, Eye, Plus, Printer, RefreshCw, RotateCcw, Send, Trash2 } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { usePerm } from '@/components/PermissionGate';
import ConfirmDialog, { DEFAULT_CONFIRM_STATE } from '@/components/hotel/ConfirmDialog';
import { getHotelDay, loadHotelToday } from '@/lib/hotelBusinessDate';
import { useHotelIdentity } from '@/lib/hotelIdentity';
import SheetDrawer from './SheetDrawer';
import AmenityDrawer from './AmenityDrawer';
import RequestDrawer from './RequestDrawer';
import { Notice } from './Drawer';
import { printSheet } from './printSheet';
import { SHIFTS, dayText, qtyText, rupiah, type AmenityItem, type Maid, type Recap, type Sheet } from './types';

type Tab = 'sheets' | 'usage' | 'cost';
const TABS: [Tab, string][] = [['sheets', 'Lembar Harian'], ['usage', 'Pemakaian & Stok'], ['cost', 'Biaya per Kamar']];
const right: React.CSSProperties = { textAlign: 'right' };

const Empty = ({ span, children }: { span: number; children: React.ReactNode }) => (
  <tr><td colSpan={span} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>{children}</td></tr>
);

export default function ControlSheetsPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/housekeeping/control-sheets');
  const hotel = useHotelIdentity();
  const [tab, setTab] = useState<Tab>('sheets');
  const [today, setToday] = useState('');
  const [range, setRange] = useState({ from: '', to: '' });
  const [maidId, setMaidId] = useState('');
  const [maids, setMaids] = useState<Maid[]>([]);
  const [items, setItems] = useState<AmenityItem[]>([]);
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [recap, setRecap] = useState<Recap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [open, setOpen] = useState<{ sheet: Sheet | null } | null>(null);
  const [panel, setPanel] = useState<'items' | 'request' | null>(null);
  const [confirm, setConfirm] = useState(DEFAULT_CONFIRM_STATE);
  const answer = useRef<((ok: boolean) => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = (msg: string, ok = true) => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ msg, ok });
    timer.current = setTimeout(() => setToast(null), ok ? 4000 : 12000);
  };
  const ask = (title: string, message: string, confirmLabel: string, tone: 'danger' | 'brand' = 'danger') => new Promise<boolean>(resolve => {
    answer.current = resolve;
    setConfirm({ ...DEFAULT_CONFIRM_STATE, open: true, title, message, confirmLabel, tone });
  });

  useEffect(() => {
    loadHotelToday().catch(() => '').finally(() => {
      setToday(getHotelDay(0));
      setRange({ from: getHotelDay(-6), to: getHotelDay(0) });
    });
    api.get<Maid[]>('/hotel/housekeeping/maids').then(setMaids).catch(e => setError(apiErrorMessage(e, 'Gagal memuat daftar petugas.')));
  }, []);

  const load = useCallback(async () => {
    if (!range.from || !range.to) return;
    setLoading(true);
    try {
      const period = `date_from=${range.from}&date_to=${range.to}`;
      const [list, summary, catalog] = await Promise.all([
        api.get<Sheet[]>(`/hotel/housekeeping/control-sheets?${period}${maidId ? `&maid_id=${maidId}` : ''}`),
        api.get<Recap>(`/hotel/housekeeping/control-sheets/recap?${period}`),
        api.get<AmenityItem[]>('/hotel/housekeeping/amenity-items'),
      ]);
      setSheets(list); setRecap(summary); setItems(catalog); setError('');
    } catch (e) { setError(apiErrorMessage(e, 'Gagal memuat control sheet.')); } finally { setLoading(false); }
  }, [range, maidId]);
  useEffect(() => { load(); }, [load]);

  const print = (sheet: Sheet) => { if (!printSheet(sheet, items, hotel)) notify('Browser memblokir jendela cetak. Izinkan pop-up untuk situs ini, lalu coba lagi.', false); };
  const act = async (action: () => Promise<unknown>, done: string) => {
    try { await action(); setOpen(null); notify(done); await load(); } catch (e) { notify(apiErrorMessage(e, 'Tindakan gagal.'), false); }
  };
  const reopen = async (s: Sheet) => {
    if (await ask('Buka kembali lembar', `Stok yang dipotong ${s.sheet_number} dikembalikan ke gudang housekeeping sampai lembar ini diselesaikan lagi.`, 'Buka Kembali', 'brand'))
      await act(() => api.post(`/hotel/housekeeping/control-sheets/${s.id}/reopen`), `${s.sheet_number} dibuka kembali sebagai draf.`);
  };
  const remove = async (s: Sheet) => {
    if (await ask('Hapus lembar', `Hapus draf ${s.sheet_number} milik ${s.maid_name}? Tindakan ini tidak dapat dibatalkan.`, 'Hapus'))
      await act(() => api.delete(`/hotel/housekeeping/control-sheets/${s.id}`), `${s.sheet_number} dihapus.`);
  };
  const usage = recap?.items || [];
  const costRooms = recap?.rooms || [];

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}
      <div className="erp-topbar" style={{ height: 'auto', minHeight: 64, padding: '10px 24px', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><ClipboardList size={18} color="var(--brand)" /> Room Attendant Daily Control Sheet</div>
          <div className="erp-topbar-sub">Catatan kerja harian, linen, dan amenities per kamar</div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setPanel('items')}><Package size={14} /> Daftar Amenities</button>
          <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setPanel('request')} disabled={!recap}><Send size={14} /> Request ke Gudang</button>
          {canCreate && <button type="button" className="erp-btn erp-btn-primary" disabled={!today} onClick={() => setOpen({ sheet: null })}><Plus size={14} /> Buat Control Sheet</button>}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {error && <Notice tone="error">{error}</Notice>}
          {recap && !recap.connected && <Notice tone="warn">Gudang housekeeping belum dipilih, jadi pemakaian dicatat tanpa memotong stok dan biayanya masih perkiraan. Pilih di Inventory → Pemakaian Outlet.</Notice>}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <div role="tablist" style={{ display: 'flex', gap: 6 }}>
              {TABS.map(([key, label]) => <button key={key} type="button" role="tab" aria-selected={tab === key} className={`erp-btn ${tab === key ? 'erp-btn-primary' : 'erp-btn-secondary'}`} onClick={() => setTab(key)}>{label}</button>)}
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', fontSize: 12.5 }}>
              {tab === 'sheets' && <select className="erp-select" style={{ width: 190 }} aria-label="Room attendant" value={maidId} onChange={e => setMaidId(e.target.value)}><option value="">Semua room attendant</option>{maids.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>}
              <input type="date" className="erp-input" style={{ width: 145 }} aria-label="Dari tanggal" value={range.from} max={range.to} onChange={e => setRange(r => ({ ...r, from: e.target.value }))} />
              <span>s.d.</span>
              <input type="date" className="erp-input" style={{ width: 145 }} aria-label="Sampai tanggal" value={range.to} min={range.from} onChange={e => setRange(r => ({ ...r, to: e.target.value }))} />
              <button type="button" className="erp-btn erp-btn-secondary" onClick={load} aria-label="Muat ulang"><RefreshCw size={14} /></button>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 0, overflowX: 'auto' }}>
            {tab === 'sheets' && <table className="erp-table erp-table-compact">
              <thead><tr><th>No. Lembar</th><th>Tanggal</th><th>Room Attendant</th><th>Shift</th><th>Floor</th><th style={right}>Kamar</th><th style={right}>Biaya Amenities</th><th>Status</th><th /></tr></thead>
              <tbody>
                {!loading && !sheets.length && <Empty span={9}>Belum ada control sheet di periode ini.</Empty>}
                {sheets.map(s => {
                  const draft = s.status === 'DRAFT';
                  return <tr key={s.id}>
                    <td><b>{s.sheet_number}</b></td><td>{dayText(s.sheet_date)}</td><td>{s.maid_name}</td><td>{SHIFTS[s.shift]}</td><td>{s.floor_section || '-'}</td>
                    <td style={right}>{s.rooms.length}</td><td style={right}>{rupiah(s.cost)}{!s.cost_final && <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>perkiraan</div>}</td>
                    <td><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10.5, fontWeight: 700, background: draft ? '#fef3c7' : '#dcfce7', color: draft ? '#b45309' : '#15803d' }}>{draft ? 'Draf' : 'Selesai'}</span>
                      {s.problems > 0 && <div style={{ fontSize: 11, color: '#dc2626' }}>{s.problems} barang belum terpotong</div>}</td>
                    <td><div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                      <button type="button" className="erp-btn-icon" aria-label={`${draft && canUpdate ? 'Ubah' : 'Lihat'} ${s.sheet_number}`} title={draft && canUpdate ? 'Ubah' : 'Lihat'} onClick={() => setOpen({ sheet: s })}>{draft && canUpdate ? <Pencil size={14} /> : <Eye size={14} />}</button>
                      <button type="button" className="erp-btn-icon" aria-label={`Cetak ${s.sheet_number}`} title="Cetak" onClick={() => print(s)}><Printer size={14} /></button>
                      {!draft && canUpdate && <button type="button" className="erp-btn-icon" aria-label={`Buka kembali ${s.sheet_number}`} title="Buka kembali" onClick={() => reopen(s)}><RotateCcw size={14} /></button>}
                      {draft && canDelete && <button type="button" className="erp-btn-icon" aria-label={`Hapus ${s.sheet_number}`} title="Hapus" onClick={() => remove(s)}><Trash2 size={14} color="#dc2626" /></button>}
                    </div></td>
                  </tr>;
                })}
              </tbody>
            </table>}

            {tab === 'usage' && <table className="erp-table erp-table-compact">
              <thead><tr><th>Barang</th><th>Jenis</th><th style={right}>Dari control sheet</th><th style={right}>Otomatis (standar)</th><th style={right}>Biaya</th><th style={right}>Stok HK sekarang</th><th style={right}>Saran request</th></tr></thead>
              <tbody>
                {!usage.length && <Empty span={7}>Belum ada pemakaian di periode ini.</Empty>}
                {usage.map(i => <tr key={i.id}>
                  <td><b>{i.name}</b></td><td>{i.kind === 'LINEN' ? 'Linen' : 'Habis pakai'}</td>
                  <td style={right}>{qtyText(i.qty)} {i.unit}</td><td style={right}>{i.standard_qty ? `${qtyText(i.standard_qty)} ${i.unit}` : '-'}</td>
                  <td style={right}>{i.cost ? rupiah(i.cost) : '-'}</td><td style={right}>{i.stock === null ? 'Belum ditautkan' : `${qtyText(i.stock)} ${i.unit}`}</td>
                  <td style={right}>{i.suggested ? <b style={{ color: '#b45309' }}>{i.suggested} {i.product_uom}</b> : '-'}</td>
                </tr>)}
              </tbody>
              {usage.length > 0 && <tfoot><tr><td colSpan={4}><b>Total biaya amenities</b></td><td style={right}><b>{rupiah(recap?.total_cost || 0)}</b></td><td colSpan={2} /></tr></tfoot>}
            </table>}

            {tab === 'cost' && <table className="erp-table erp-table-compact">
              <thead><tr><th>Tanggal</th><th>Kamar</th><th>Tipe</th><th>Room Attendant</th><th>Barang dipakai</th><th>Sumber</th><th style={right}>Biaya</th></tr></thead>
              <tbody>
                {!costRooms.length && <Empty span={7}>Belum ada biaya kamar di periode ini.</Empty>}
                {costRooms.map((r, i) => <tr key={i}>
                  <td>{dayText(r.date)}</td><td><b>{r.room_number}</b></td><td>{r.room_type_name || '-'}</td><td>{r.maid_name || '-'}</td><td style={{ maxWidth: 380 }}>{r.items || '-'}</td><td>{r.source}</td>
                  <td style={right}>{rupiah(r.cost)}{!r.cost_final && <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>perkiraan</div>}</td>
                </tr>)}
              </tbody>
              {costRooms.length > 0 && <tfoot><tr><td colSpan={6}><b>{costRooms.length} pembersihan kamar, rata-rata {rupiah((recap?.total_cost || 0) / costRooms.length)} per kamar</b></td><td style={right}><b>{rupiah(recap?.total_cost || 0)}</b></td></tr></tfoot>}
            </table>}
          </div>
          {tab !== 'sheets' && !!recap?.drafts && <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>{recap.drafts} lembar masih draf dan belum dihitung di sini.</div>}
        </div>
      </div>

      {open && <SheetDrawer key={open.sheet?.id || 'new'} sheet={open.sheet} allItems={items} maids={maids} today={today} canSave={open.sheet ? canUpdate : canCreate}
        onClose={() => setOpen(null)} onPrint={print} onReopen={reopen} onOpenMaster={() => setPanel('items')} onSaved={(msg, ok = true) => { setOpen(null); notify(msg, ok); load(); }} />}
      {panel === 'items' && <AmenityDrawer items={items} can={{ create: canCreate, update: canUpdate, delete: canDelete }} ask={ask} onClose={() => setPanel(null)} onChanged={msg => { notify(msg); load(); }} />}
      {panel === 'request' && recap && <RequestDrawer items={recap.items} canCreate={canCreate} onClose={() => setPanel(null)} onSent={msg => { setPanel(null); notify(msg); load(); }} />}
      <ConfirmDialog state={confirm} onClose={ok => { setConfirm(DEFAULT_CONFIRM_STATE); answer.current?.(ok); answer.current = null; }} />
      {toast && <div role="status" data-keep-color style={{ position: 'fixed', top: 20, right: 20, zIndex: 11000, maxWidth: 460, padding: '10px 16px', borderRadius: 8, fontSize: 13, fontWeight: 600, lineHeight: 1.5, background: toast.ok ? '#059669' : '#b45309', color: '#fff', boxShadow: '0 4px 16px rgba(0,0,0,.2)' }}>{toast.msg}</div>}
    </div>
  );
}
