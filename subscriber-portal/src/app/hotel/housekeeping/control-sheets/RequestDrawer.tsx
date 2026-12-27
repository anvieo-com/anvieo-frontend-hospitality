'use client';

import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import Drawer, { Notice } from './Drawer';
import { dayText, qtyText, type RecapItem } from './types';

interface Warehouses {
  connected: boolean; warehouse: string | null; sources: { id: string; name: string }[]; stock: Record<string, Record<string, number>>;
  requests: { id: string; mr_number: string; request_date: string; status: string; requester_name: string; items: string[] }[];
}
const STATUS: Record<string, string> = { Draft: 'Draf', Submitted: 'Menunggu persetujuan', Approved: 'Disetujui', Issued: 'Sudah diserahkan', Rejected: 'Ditolak' };

/** Permintaan amenities ke gudang; menjadi Material Request yang disetujui dan diserahkan bagian gudang. */
export default function RequestDrawer({ items, canCreate, onClose, onSent }: { items: RecapItem[]; canCreate: boolean; onClose: () => void; onSent: (message: string) => void }) {
  const [data, setData] = useState<Warehouses | null>(null);
  const [source, setSource] = useState('');
  const [required, setRequired] = useState('');
  const [notes, setNotes] = useState('');
  const [qty, setQty] = useState<Record<string, number>>(() => Object.fromEntries(items.filter(i => i.suggested > 0).map(i => [i.id, i.suggested])));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const rows = items.filter(i => i.product_id && !i.id.startsWith('product:'));

  useEffect(() => {
    let live = true;
    api.get<Warehouses>('/hotel/housekeeping/amenity-requests').then(res => {
      if (!live) return;
      setData(res);
      // Gudang yang paling banyak menyimpan barang ini menjadi pilihan awal.
      const count = (id: string) => Object.values(res.stock).filter(s => (s[id] || 0) > 0).length;
      setSource([...res.sources].sort((a, b) => count(b.id) - count(a.id))[0]?.id || '');
    }).catch(e => { if (live) setError(apiErrorMessage(e, 'Gagal memuat data gudang.')); });
    return () => { live = false; };
  }, []);

  const lines = rows.filter(i => (qty[i.id] || 0) > 0).map(i => ({ item_id: i.id, qty: qty[i.id] }));
  const send = async () => {
    setBusy(true); setError('');
    try {
      const res = await api.post<{ mr_number: string }>('/hotel/housekeeping/amenity-requests', { source_warehouse_id: source, required_date: required || null, notes: notes || null, lines });
      onSent(`${res.mr_number} dikirim ke gudang dan menunggu persetujuan.`);
    } catch (e) { setError(apiErrorMessage(e, 'Permintaan gagal dikirim.')); } finally { setBusy(false); }
  };

  return (
    <Drawer title="Request Amenities ke Gudang" sub={data?.warehouse ? `Masuk ke ${data.warehouse}` : undefined} size="erp-drawer-70" onClose={onClose}
      footer={canCreate ? <button type="button" className="erp-btn erp-btn-primary" disabled={busy || !data?.connected || !source || !lines.length} onClick={send}><Send size={14} /> Kirim Request ({lines.length} barang)</button> : undefined}>
      {(busy || (!data && !error)) && <LoadingOverlay />}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {error && <Notice tone="error">{error}</Notice>}
        {data && !data.connected && <Notice tone="warn">Gudang housekeeping belum dipilih. Atur dulu di Inventory → Pemakaian Outlet, lalu kirim request.</Notice>}
        <div className="erp-form-row" style={{ gap: 12 }}>
          <label className="erp-field"><span className="erp-label">Diminta dari gudang *</span><select className="erp-select" value={source} onChange={e => setSource(e.target.value)}>{data?.sources.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <label className="erp-field"><span className="erp-label">Dibutuhkan tanggal</span><input type="date" className="erp-input" value={required} onChange={e => setRequired(e.target.value)} /></label>
          <label className="erp-field"><span className="erp-label">Catatan</span><input className="erp-input" maxLength={500} value={notes} onChange={e => setNotes(e.target.value)} /></label>
        </div>
        <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 8 }}>
          <table className="erp-table erp-table-compact">
            <thead><tr><th>Barang</th><th style={{ textAlign: 'right' }}>Pemakaian periode</th><th style={{ textAlign: 'right' }}>Stok HK</th><th style={{ textAlign: 'right' }}>Stok gudang asal</th><th style={{ width: 170 }}>Jumlah diminta</th></tr></thead>
            <tbody>
              {!rows.length && <tr><td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--text-faint)' }}>Belum ada amenities yang ditautkan ke barang gudang. Tautkan dulu di Daftar Amenities.</td></tr>}
              {rows.map(i => {
                const available = data?.stock[i.product_id || '']?.[source] || 0;
                const over = (qty[i.id] || 0) > available;
                return (
                  <tr key={i.id}>
                    <td><b>{i.name}</b><div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{i.product_name}</div></td>
                    <td style={{ textAlign: 'right' }}>{qtyText(i.qty + i.standard_qty)} {i.unit}</td>
                    <td style={{ textAlign: 'right' }}>{qtyText(i.stock || 0)} {i.unit}</td>
                    <td style={{ textAlign: 'right', color: over ? '#dc2626' : undefined }}>{qtyText(available)} {i.product_uom}</td>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input type="number" min={0} step="any" className="erp-input" style={{ height: 32, width: 90, textAlign: 'right' }} aria-label={`Jumlah ${i.name}`} value={qty[i.id] || ''} placeholder="0" onChange={e => setQty(q => ({ ...q, [i.id]: Math.max(0, Number(e.target.value) || 0) }))} />
                      <span style={{ fontSize: 12 }}>{i.product_uom}</span></div>
                      {over && <div style={{ fontSize: 11, color: '#dc2626' }}>Melebihi stok gudang asal</div>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>Jumlah awal = pemakaian periode yang tampil dikurangi stok housekeeping, dibulatkan ke satuan gudang.</div>
        {!!data?.requests.length && <section style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <b style={{ fontSize: 13 }}>Request terakhir</b>
          {data.requests.map(r => (
            <div key={r.id} style={{ display: 'flex', gap: 12, justifyContent: 'space-between', border: '1px solid var(--border)', borderRadius: 8, padding: '9px 12px', fontSize: 12.5 }}>
              <div><b>{r.mr_number}</b> · {dayText(r.request_date)} · {r.requester_name}<div style={{ fontSize: 11.5, color: 'var(--text-sub)' }}>{r.items.join(', ')}</div></div>
              <b style={{ whiteSpace: 'nowrap' }}>{STATUS[r.status] || r.status}</b>
            </div>
          ))}
        </section>}
      </div>
    </Drawer>
  );
}
