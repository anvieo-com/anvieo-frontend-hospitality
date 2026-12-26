'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Plus, Save } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  SectionCard,
  SimpleModal,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  btnSmPrimaryCls,
  btnSmSecondaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { extractErrorMessage, formatDateTime } from '../components/spaTypes';

interface OpnameRow { id: string; opname_number: string; opname_type: string; is_blind: boolean; status: string; approved_at?: string | null; notes?: string | null; }
interface BlindSheetItem { item_id: string; sku: string; name: string; unit_of_use: string; }

export default function SpaOpnamePage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [opnames, setOpnames] = useState<OpnameRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [openAdd, setOpenAdd] = useState(false);
  const [opType, setOpType] = useState('WEEKLY_HIGH_VALUE');
  const [notes, setNotes] = useState('');
  const [sheetOpId, setSheetOpId] = useState<string | null>(null);
  const [sheetItems, setSheetItems] = useState<BlindSheetItem[]>([]);
  const [inWarehouse, setInWarehouse] = useState<string[]>([]);
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<OpnameRow[]>(`/spa-wellness/opname?outlet_id=${selectedOutletId}`);
      setOpnames(res || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  const openBlindSheet = async (opId: string) => {
    setError(null);
    try {
      const res = await api.get<{ items: BlindSheetItem[]; counted_in_warehouse?: string[] }>(`/spa-wellness/opname/${opId}/blind-sheet`);
      setSheetItems(res.items || []);
      setInWarehouse(res.counted_in_warehouse || []);
      setCounts({});
      setSheetOpId(opId);
    } catch (e) { setError(extractErrorMessage(e)); }
  };

  const approveOpname = async (opId: string) => {
    setError(null);
    try {
      await api.post(`/spa-wellness/opname/${opId}/approve`, {});
      setSuccess('Opname disetujui (2-person rule terpenuhi) & stok disesuaikan.');
      await loadData();
    } catch (e) { setError(extractErrorMessage(e)); }
  };

  return (
    <SpaShell
      title="Stock Opname Buta (Blind Count)"
      subtitle="Mingguan bahan mahal & bulanan semua item · Hitung fisik tanpa angka sistem · Approval 2 orang"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={<button type="button" onClick={() => setOpenAdd(true)} className={btnPrimaryCls}><Plus size={14} /> Buat Sesi Opname</button>}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SectionCard title={`Daftar Sesi Opname (${opnames.length})`} icon={<ClipboardCheck size={14} />} flushTable footer={<span style={{ fontSize: 11 }}>Total: {opnames.length} sesi</span>}>
        {opnames.length === 0 ? <EmptyState message="Belum ada sesi stock opname." /> : (
          <table className="erp-table">
            <thead>
              <tr>
                <th>No. Opname & Tipe</th>
                <th>Catatan & Waktu Approval</th>
                <th style={{ width: 120, textAlign: 'center' }}>Status</th>
                <th style={{ width: 190, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {opnames.map((o) => (
                <tr key={o.id}>
                  <td>
                    <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>{o.opname_number}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{o.opname_type} · Blind Mode</div>
                  </td>
                  <td>{o.notes || '-'} {o.approved_at ? `· Disetujui ${formatDateTime(o.approved_at)}` : ''}</td>
                  <td style={{ textAlign: 'center' }}><StatusBadge status={o.status} /></td>
                  <td style={{ textAlign: 'right' }}>
                    {o.status === 'DRAFT' && (
                      <button type="button" onClick={() => openBlindSheet(o.id)} className={btnSmPrimaryCls}><ClipboardCheck size={12} /> Input Hitung Buta</button>
                    )}
                    {o.status === 'SUBMITTED' && (
                      <button type="button" onClick={() => approveOpname(o.id)} className={btnSmSecondaryCls}><CheckCircle2 size={12} /> Approve Adjustment</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionCard>

      <SimpleModal open={openAdd} title="Buat Sesi Blind Opname Baru" onClose={() => setOpenAdd(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/opname', { outlet_id: selectedOutletId, opname_type: opType, notes: notes.trim() || null });
            setOpenAdd(false); setSuccess('Sesi opname buta dibuat.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Tipe Opname">
            <select value={opType} onChange={(e) => setOpType(e.target.value)} className={selectCls}>
              <option value="WEEKLY_HIGH_VALUE">WEEKLY_HIGH_VALUE (Bahan Mahal Mingguan)</option>
              <option value="MONTHLY_FULL">MONTHLY_FULL (Semua Item Bulanan)</option>
            </select>
          </ErpField>
          <ErpField label="Catatan"><input placeholder="Opsional" value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} /></ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setOpenAdd(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Buat Sesi Opname</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={Boolean(sheetOpId)} title="Formulir Hitung Fisik (Blind Sheet)" onClose={() => setSheetOpId(null)} variant="drawer">
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (!sheetOpId) return;
          try {
            const payload = sheetItems.map((it) => ({ item_id: it.item_id, physical_qty: Number(counts[it.item_id] || 0) }));
            await api.post(`/spa-wellness/opname/${sheetOpId}/submit`, payload);
            setSheetOpId(null); setSuccess('Hasil hitung fisik dikirim untuk verifikasi Manager.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 4 }}>
            Angka stok sistem disembunyikan secara sengaja untuk menjaga objektivitas opname.
          </div>
          {inWarehouse.length > 0 && (
            <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>{inWarehouse.join(', ')} tersambung ke gudang. Hitung lewat Stock Opname di Inventory.</div>
          )}
          {sheetItems.length === 0 ? <EmptyState message="Tidak ada item yang memenuhi filter opname ini." /> : (
            sheetItems.map((it) => (
              <div key={it.item_id} className="erp-card" style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 12.5 }}>{it.name}</div>
                  <div style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--brand)' }}>{it.sku} ({it.unit_of_use})</div>
                </div>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="Qty Fisik"
                  value={counts[it.item_id] || ''}
                  onChange={(e) => setCounts({ ...counts, [it.item_id]: e.target.value })}
                  className={inputCls}
                  style={{ width: 120, textAlign: 'right' }}
                />
              </div>
            ))
          )}
          <div className="erp-drawer-footer" style={{ margin: '12px -24px -24px', padding: '16px 24px' }}>
            <button type="button" onClick={() => setSheetOpId(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" disabled={!sheetItems.length} className={btnPrimaryCls}><Save size={14} /> Submit Hitung Fisik</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}
