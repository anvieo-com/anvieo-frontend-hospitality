'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, Plus, Save } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';
import { apiErrorMessage } from '@/lib/api';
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
import { SpaTherapist, formatIdr, shortId } from '../components/spaTypes';

interface PayoutRow {
  id: string;
  payout_number: string;
  therapist_id: string;
  employment_status_snapshot: string;
  service_commission_total: number;
  product_commission_total: number;
  package_sale_commission_total: number;
  bonus_total: number;
  tip_total: number;
  kasbon_deduction: number;
  net_payout_amount: number;
  status: string;
  journal_status: string | null;
  journal_pending: string | null;
}

export default function SpaPayoutsPage() {
  const { canApprove, canCreate, canUpdate } = usePerm('/spa-wellness/payouts');
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [therapists, setTherapists] = useState<SpaTherapist[]>([]);
  const [loading, setLoading] = useState(false);
  const [approving, setApproving] = useState(false);
  const [openGen, setOpenGen] = useState(false);
  const [form, setForm] = useState({ therapist_id: '', period_start: new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10), period_end: new Date().toISOString().slice(0, 10) });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [p, t] = await Promise.all([
        api.get<PayoutRow[]>(`/spa-wellness/payouts?outlet_id=${selectedOutletId}`),
        api.get<SpaTherapist[]>(`/spa-wellness/therapists?outlet_id=${selectedOutletId}`),
      ]);
      setPayouts(p || []);
      setTherapists(t || []);
    } catch (e) { setError(apiErrorMessage(e, 'Gagal memuat daftar payout.')); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  const approveStage = async (payout: PayoutRow, stage: 1 | 2) => {
    if (stage === 2 && !window.confirm(`Konfirmasi transfer ${formatIdr(payout.net_payout_amount)} untuk ${payout.payout_number}?`)) return;
    setError(null);
    setSuccess(null);
    setApproving(true);
    try {
      const expectedAmount = stage === 2 ? `?expected_net_amount=${payout.net_payout_amount}` : '';
      const result = await api.post<{ journal_pending?: string | null }>(
        `/spa-wellness/payouts/${payout.id}/approve-stage/${stage}${expectedAmount}`, {},
      );
      await loadData();
      if (result.journal_pending) {
        setError(`Pencairan tersimpan. Jurnal tertunda: ${result.journal_pending}`);
      } else {
        setSuccess(stage === 2 ? 'Transfer payout tercatat.' : 'Persetujuan tahap pertama tersimpan.');
      }
    } catch (e) {
      setError(apiErrorMessage(e, 'Gagal menyetujui payout.'));
    } finally {
      setApproving(false);
    }
  };

  return (
    <SpaShell
      title="Payout Terapis (2-Stage Approval)"
      subtitle="Segregation of Duties · Komisi eligible + Tip 100% − Cicilan kasbon"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={(canCreate || canUpdate) && <button type="button" onClick={() => setOpenGen(true)} className={btnPrimaryCls}><Plus size={14} /> Generate Payout</button>}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SectionCard title={`Daftar Slip Payout (${payouts.length})`} icon={<Award size={14} />} flushTable footer={<span style={{ fontSize: 11 }}>Total: {payouts.length} slip</span>}>
        {payouts.length === 0 ? <EmptyState message="Belum ada payout digenerate." /> : (
          <table className="erp-table">
            <thead>
              <tr>
                <th>No. Payout & Terapis</th>
                <th style={{ textAlign: 'right' }}>Komisi + Tip</th>
                <th style={{ textAlign: 'right', width: 130 }}>Pot. Kasbon</th>
                <th style={{ textAlign: 'right', width: 140 }}>Net Cair</th>
                <th style={{ textAlign: 'center', width: 130 }}>Status</th>
                <th style={{ textAlign: 'right', width: 160 }}>Approval</th>
              </tr>
            </thead>
            <tbody>
              {payouts.map((p) => {
                const th = therapists.find((t) => t.id === p.therapist_id);
                return (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>{p.payout_number}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{th?.full_name || shortId(p.therapist_id)} ({p.employment_status_snapshot})</div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {formatIdr(p.service_commission_total + p.product_commission_total + p.package_sale_commission_total + p.bonus_total)} + {formatIdr(p.tip_total)}
                    </td>
                    <td style={{ textAlign: 'right', color: 'var(--danger)' }}>-{formatIdr(p.kasbon_deduction)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--brand)' }}>{formatIdr(p.net_payout_amount)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <StatusBadge status={p.status} />
                      {p.journal_status === 'posted' && <div>Jurnal terposting</div>}
                      {p.journal_status === 'pending' && <div title={p.journal_pending ?? undefined}>Jurnal tertunda</div>}
                      {p.status === 'PAID' && !p.journal_status && p.net_payout_amount > 0 && <div>Jurnal belum tersedia</div>}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {canApprove && p.status === 'DRAFT' && (
                        <button type="button" disabled={approving} onClick={() => approveStage(p, 1)} className={btnSmSecondaryCls}><CheckCircle2 size={12} /> Stage 1</button>
                      )}
                      {canApprove && p.status === 'STAGE1_APPROVED' && (
                        <button type="button" disabled={approving} onClick={() => approveStage(p, 2)} className={btnSmPrimaryCls}><CheckCircle2 size={12} /> Konfirmasi transfer</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </SectionCard>

      <SimpleModal open={openGen} title="Generate Payout Terapis" onClose={() => setOpenGen(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/payouts/generate', { outlet_id: selectedOutletId, therapist_id: form.therapist_id, period_start: form.period_start, period_end: form.period_end, cutoff_at: new Date().toISOString() });
            setOpenGen(false); setSuccess('Draft payout berhasil digenerate.'); await loadData();
          } catch (err) { setError(apiErrorMessage(err, 'Gagal membuat draft payout.')); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Terapis *">
            <select required value={form.therapist_id} onChange={(e) => setForm({ ...form, therapist_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Terapis --</option>
              {therapists.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
            </select>
          </ErpField>
          <div className="erp-form-row">
            <ErpField label="Periode Mulai"><input type="date" value={form.period_start} onChange={(e) => setForm({ ...form, period_start: e.target.value })} className={inputCls} /></ErpField>
            <ErpField label="Periode Akhir"><input type="date" value={form.period_end} onChange={(e) => setForm({ ...form, period_end: e.target.value })} className={inputCls} /></ErpField>
          </div>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setOpenGen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Generate Payout</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}
