'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Lock, Save, Unlock, Wallet } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { usePerm } from '@/components/PermissionGate';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  SectionCard,
  SimpleModal,
  StatusBadge,
  btnDangerCls,
  btnPrimaryCls,
  btnSecondaryCls,
  btnSmDangerCls,
  inputCls,
} from '../components/SpaPrimitives';
import { SpaCashShift, extractErrorMessage, formatDateTime, formatIdr, shortId } from '../components/spaTypes';

export default function SpaCashShiftsPage() {
  const { canCreate, canUpdate } = usePerm('/spa-wellness/cash-shifts');
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [shifts, setShifts] = useState<SpaCashShift[]>([]);
  const [loading, setLoading] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [closeTarget, setCloseTarget] = useState<SpaCashShift | null>(null);
  const [openingCash, setOpeningCash] = useState('500000');
  const [actualCounted, setActualCounted] = useState('');
  const [varianceReason, setVarianceReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const list = await api.get<SpaCashShift[]>(`/spa-wellness/cash-shifts?outlet_id=${selectedOutletId}`);
      setShifts(list || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  return (
    <SpaShell
      title="Shift kasir"
      subtitle="Buka dan tutup laci kas. Shift yang sudah tercatat tidak bisa diubah atau dihapus"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={canCreate && <button type="button" onClick={() => setOpenModal(true)} className={btnPrimaryCls}><Unlock size={14} /> Buka shift</button>}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SectionCard title={`Riwayat Shift Kasir (${shifts.length})`} icon={<Wallet size={14} />} flushTable footer={<span style={{ fontSize: 11 }}>Total: {shifts.length} shift</span>}>
        {shifts.length === 0 ? <EmptyState message="Belum ada shift kasir pada outlet ini." /> : (
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ minWidth: 160 }}>Shift & Waktu</th>
                <th style={{ width: 130, textAlign: 'right' }}>Modal Awal</th>
                <th style={{ minWidth: 160, textAlign: 'right' }}>Sistem Tunai / QRIS</th>
                <th style={{ minWidth: 160, textAlign: 'right' }}>Hitung Fisik & Selisih</th>
                <th style={{ width: 100, textAlign: 'center' }}>Status</th>
                <th style={{ width: 130, textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {shifts.map((s) => (
                <tr key={s.id}>
                  <td>
                    <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>SH-{shortId(s.id)}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{formatDateTime(s.opened_at)}</div>
                  </td>
                  <td style={{ textAlign: 'right' }}>{formatIdr(s.opening_cash)}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div>Tunai: {formatIdr(s.system_cash_total)}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>QRIS: {formatIdr(s.system_qris_total)}</div>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div>{s.actual_cash_counted != null ? formatIdr(s.actual_cash_counted) : '-'}</div>
                    <div style={{ fontSize: 11, color: s.cash_variance !== 0 ? 'var(--danger)' : 'var(--text-sub)', fontWeight: 600 }}>
                      Selisih: {formatIdr(s.cash_variance)}
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}><StatusBadge status={s.status} /></td>
                  <td style={{ textAlign: 'right' }}>
                    {s.status === 'OPEN' && (canCreate || canUpdate) && (
                      <button type="button" onClick={() => { setCloseTarget(s); setActualCounted(''); setVarianceReason(''); }} className={btnSmDangerCls}>
                        <Lock size={12} /> Tutup Shift
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionCard>

      <SimpleModal open={openModal} title="Buka Shift Kasir Baru" onClose={() => setOpenModal(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/cash-shifts/open', { outlet_id: selectedOutletId, opening_cash: Number(openingCash || 0) });
            setOpenModal(false); setSuccess('Shift kasir dibuka.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Modal Kas Awal (Rp) *"><input type="number" min="0" required value={openingCash} onChange={(e) => setOpeningCash(e.target.value)} className={inputCls} /></ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setOpenModal(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Buka Shift Baru</button>
          </div>
        </form>
      </SimpleModal>

      <SimpleModal open={Boolean(closeTarget)} title="Tutup & Rekonsiliasi Shift Kasir" onClose={() => setCloseTarget(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (!closeTarget) return;
          try {
            await api.post(`/spa-wellness/cash-shifts/${closeTarget.id}/close`, { actual_cash_counted: Number(actualCounted || 0), variance_reason: varianceReason.trim() || null });
            setCloseTarget(null); setSuccess('Shift kasir ditutup & direkonsiliasi.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Total Uang Fisik Tunai (Rp) *"><input type="number" min="0" required value={actualCounted} onChange={(e) => setActualCounted(e.target.value)} className={inputCls} /></ErpField>
          <ErpField label="Catatan Selisih (jika ada)"><input value={varianceReason} onChange={(e) => setVarianceReason(e.target.value)} className={inputCls} /></ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setCloseTarget(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnDangerCls}><Lock size={14} /> Tutup Shift</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}
