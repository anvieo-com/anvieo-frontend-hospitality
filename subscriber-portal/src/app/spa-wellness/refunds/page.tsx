'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Plus, RotateCcw, Save, X } from 'lucide-react';
import { apiErrorMessage } from '@/lib/api';
import { dataApi as api } from '@/lib/dataApi';
import { journalNotice } from '@/lib/journalNotice';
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
  btnSmDangerCls,
  btnSmPrimaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { formatIdr, shortId } from '../components/spaTypes';

interface RefundRow {
  id: string;
  payment_id: string;
  refund_type: string;
  refund_amount: number;
  refunded_tip_amount: number | null;
  paid_tip_refund_amount: number | null;
  reason: string;
  status: string;
}

export default function SpaRefundsPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [refunds, setRefunds] = useState<RefundRow[]>([]);
  const [payments, setPayments] = useState<{ id: string; payment_number: string; total_paid: number }[]>([]);
  const [loading, setLoading] = useState(false);
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({ payment_id: '', refund_type: 'PRE_START_CANCEL', refund_amount: '0', reason: '', restock_retail: false });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [r, p] = await Promise.all([
        api.get<RefundRow[]>(`/spa-wellness/refunds?outlet_id=${selectedOutletId}`),
        api.get<{ id: string; payment_number: string; total_paid: number }[]>(`/spa-wellness/payments?outlet_id=${selectedOutletId}`),
      ]);
      setRefunds(r || []);
      setPayments(p || []);
    } catch (e) { setError(apiErrorMessage(e, 'Gagal memuat refund.')); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  const decideRefund = async (id: string, approve: boolean) => {
    setError(null);
    try {
      const res = await api.post<{ journal_pending: string | null }>(`/spa-wellness/refunds/${id}/approve`, { approve });
      setSuccess((approve ? 'Refund disetujui dan saldo tip disesuaikan.' : 'Refund ditolak.') + journalNotice(res));
      await loadData();
    } catch (e) { setError(apiErrorMessage(e, 'Gagal memproses persetujuan refund.')); }
  };

  return (
    <SpaShell
      title="Refund & Credit Note"
      subtitle="Aturan K10 (maks H+7 retail) · Approval Manager · Clawback komisi otomatis"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={<button type="button" onClick={() => setOpenAdd(true)} className={btnPrimaryCls}><Plus size={14} /> Ajukan Refund Baru</button>}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SectionCard title={`Permintaan Refund (${refunds.length})`} icon={<RotateCcw size={14} />} flushTable footer={<span style={{ fontSize: 11 }}>Total: {refunds.length} pengajuan</span>}>
        {refunds.length === 0 ? <EmptyState message="Belum ada pengajuan refund." /> : (
          <table className="erp-table">
            <thead>
              <tr>
                <th>Payment & Jenis Refund</th>
                <th style={{ textAlign: 'right', width: 150 }}>Nominal</th>
                <th style={{ minWidth: 200 }}>Alasan</th>
                <th style={{ width: 110, textAlign: 'center' }}>Status</th>
                <th style={{ width: 180, textAlign: 'right' }}>Approval Manager</th>
              </tr>
            </thead>
            <tbody>
              {refunds.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>{shortId(r.payment_id)}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{r.refund_type}</div>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700 }}>
                    {formatIdr(r.refund_amount)}
                    {(r.refunded_tip_amount ?? 0) > 0 && <div>Tip dikembalikan {formatIdr(r.refunded_tip_amount ?? 0)}</div>}
                    {(r.paid_tip_refund_amount ?? 0) > 0 && <div>Ditanggung spa {formatIdr(r.paid_tip_refund_amount ?? 0)}</div>}
                  </td>
                  <td>{r.reason}</td>
                  <td style={{ textAlign: 'center' }}><StatusBadge status={r.status} /></td>
                  <td style={{ textAlign: 'right' }}>
                    {r.status === 'PENDING_APPROVAL' && (
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button type="button" onClick={() => decideRefund(r.id, true)} className={btnSmPrimaryCls}><Check size={12} /> Setujui</button>
                        <button type="button" onClick={() => decideRefund(r.id, false)} className={btnSmDangerCls}><X size={12} /> Tolak</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionCard>

      <SimpleModal open={openAdd} title="Ajukan Refund Pembayaran" onClose={() => setOpenAdd(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/refunds', { ...form, refund_amount: Number(form.refund_amount) });
            setOpenAdd(false); setSuccess('Pengajuan refund dikirim.'); await loadData();
          } catch (err) { setError(apiErrorMessage(err, 'Gagal mengajukan refund.')); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Transaksi Pembayaran *">
            <select required value={form.payment_id} onChange={(e) => setForm({ ...form, payment_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Transaksi --</option>
              {payments.map((p) => <option key={p.id} value={p.id}>{p.payment_number} — {formatIdr(p.total_paid)}</option>)}
            </select>
          </ErpField>
          <div className="erp-form-row">
            <ErpField label="Jenis Refund">
              <select value={form.refund_type} onChange={(e) => setForm({ ...form, refund_type: e.target.value })} className={selectCls}>
                <option value="PRE_START_CANCEL">PRE_START_CANCEL</option>
                <option value="SERVICE_COMPLAINT">SERVICE_COMPLAINT</option>
                <option value="RETAIL_RETURN">RETAIL_RETURN</option>
                <option value="CASHIER_ERROR">CASHIER_ERROR</option>
              </select>
            </ErpField>
            <ErpField label="Nominal Refund (Rp) *"><input type="number" required value={form.refund_amount} onChange={(e) => setForm({ ...form, refund_amount: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <ErpField label="Alasan Refund *"><input required placeholder="Alasan lengkap refund" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className={inputCls} /></ErpField>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
            <input type="checkbox" checked={form.restock_retail} onChange={(e) => setForm({ ...form, restock_retail: e.target.checked })} />
            <span>Restock item retail (belum dibuka)</span>
          </label>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setOpenAdd(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Kirim Pengajuan</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}
