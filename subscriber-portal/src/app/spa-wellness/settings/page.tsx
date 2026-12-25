'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Lock, Save, Settings, ShieldAlert, X } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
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
  btnSmPrimaryCls,
  inputCls,
} from '../components/SpaPrimitives';
import { extractErrorMessage, formatDateTime } from '../components/spaTypes';

interface ApprovalRow { id: string; change_type: string; effective_from_date?: string | null; status: string; reason?: string | null; }
interface BreakGlassRow { id: string; actor_label: string; reason: string; session_expires_at?: string | null; }

export default function SpaSettingsPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [settings, setSettings] = useState<Record<string, unknown> | null>(null);
  const [approvals, setApprovals] = useState<ApprovalRow[]>([]);
  const [bgLogs, setBgLogs] = useState<BreakGlassRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [holdDays, setHoldDays] = useState('3');
  const [cutoffMins, setCutoffMins] = useState('120');
  const [taxRate, setTaxRate] = useState('11');
  const [scRate, setScRate] = useState('5');
  const [bgModal, setBgModal] = useState(false);
  const [bgReason, setBgReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [st, ap, bg] = await Promise.all([
        api.get<Record<string, unknown>>(`/spa-wellness/outlets/${selectedOutletId}/settings`),
        api.get<ApprovalRow[]>(`/spa-wellness/settings/approvals?outlet_id=${selectedOutletId}`),
        api.get<BreakGlassRow[]>(`/spa-wellness/break-glass?outlet_id=${selectedOutletId}`),
      ]);
      setSettings(st);
      setApprovals(ap || []);
      setBgLogs(bg || []);
      if (st) {
        setHoldDays(String(st.commission_hold_days ?? 3));
        setCutoffMins(String(st.same_day_booking_cutoff_minutes ?? 120));
        setTaxRate(String(st.tax_rate ?? 11));
        setScRate(String(st.service_charge_rate ?? 5));
      }
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.patch(`/spa-wellness/outlets/${selectedOutletId}/settings`, {
        commission_hold_days: Number(holdDays),
        same_day_booking_cutoff_minutes: Number(cutoffMins),
        tax_rate: Number(taxRate),
        service_charge_rate: Number(scRate),
        reason: 'Pembaruan kebijakan melalui portal Spa & Wellnes',
      });
      setSuccess('Kebijakan outlet K1–K14 diperbarui & dicatat di audit log.');
      await loadData();
    } catch (err) { setError(extractErrorMessage(err)); }
  };

  const decideApproval = async (id: string, approve: boolean) => {
    try {
      await api.post(`/spa-wellness/settings/approvals/${id}/decide`, { approve });
      setSuccess(approve ? 'Perubahan sensitif disetujui (dual-approval).' : 'Perubahan ditolak.');
      await loadData();
    } catch (err) { setError(extractErrorMessage(err)); }
  };

  return (
    <SpaShell
      title="Kebijakan K1–K14 & Dual-Approval"
      subtitle="Basis komisi K1 terkunci permanen · Perubahan tarif berlaku efektif H+1 via dual-approval"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={<button type="button" onClick={() => setBgModal(true)} className={btnDangerCls}><ShieldAlert size={14} /> Akses Break-Glass</button>}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <div className="erp-two-col-grid">
        <SectionCard title="Parameter Operasional & Pajak Outlet" icon={<Settings size={14} />}>
          {!settings ? <EmptyState message="Pilih outlet untuk melihat kebijakan K1–K14." /> : (
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="erp-card" style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
                <span>Basis Komisi (K1 Terkunci)</span>
                <span className="chip chip-info" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Lock size={11} /> {String(settings.commission_basis)}
                </span>
              </div>
              <div className="erp-form-row">
                <ErpField label="Masa Tahan Komisi H+ (hari)"><input type="number" value={holdDays} onChange={(e) => setHoldDays(e.target.value)} className={inputCls} /></ErpField>
                <ErpField label="Cut-off Booking Hari-H (menit)"><input type="number" value={cutoffMins} onChange={(e) => setCutoffMins(e.target.value)} className={inputCls} /></ErpField>
              </div>
              <div className="erp-form-row">
                <ErpField label="Pajak / PB1 (%)"><input type="number" step="0.1" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className={inputCls} /></ErpField>
                <ErpField label="Service Charge (%)"><input type="number" step="0.1" value={scRate} onChange={(e) => setScRate(e.target.value)} className={inputCls} /></ErpField>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-sub)', lineHeight: 1.6 }}>
                <div>· Costing: {String(settings.inventory_costing_method)} ({String(settings.batch_picking_order)})</div>
                <div>· Toleransi Biasa / Mahal: {String(settings.default_tolerance_regular_pct)}% / {String(settings.default_tolerance_expensive_pct)}%</div>
                <div>· Paket Dual-Point: {String(settings.package_sales_commission_pct)}% (Cap {String(settings.package_total_commission_cap_pct)}%) · Pair Split {String(settings.pair_primary_ratio)}/{String(settings.pair_companion_ratio)}</div>
              </div>
              <div>
                <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Perubahan Parameter</button>
              </div>
            </form>
          )}
        </SectionCard>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <SectionCard title={`Antrean Dual-Approval (${approvals.length})`} subtitle="Perubahan sensitif berlaku H+1" flushTable>
            {approvals.length === 0 ? <EmptyState message="Tidak ada permintaan perubahan tertunda." /> : (
              <table className="erp-table erp-table-compact">
                <thead><tr><th>Perubahan</th><th style={{ textAlign: 'center' }}>Status</th><th style={{ textAlign: 'right' }}>Keputusan</th></tr></thead>
                <tbody>
                  {approvals.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{a.change_type} (Efektif {a.effective_from_date || 'H+1'})</div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{a.reason || '-'}</div>
                      </td>
                      <td style={{ textAlign: 'center' }}><StatusBadge status={a.status} /></td>
                      <td style={{ textAlign: 'right' }}>
                        {a.status === 'PENDING' && (
                          <div style={{ display: 'inline-flex', gap: 4 }}>
                            <button type="button" onClick={() => decideApproval(a.id, true)} className={btnSmPrimaryCls}><Check size={12} /></button>
                            <button type="button" onClick={() => decideApproval(a.id, false)} className={btnSmDangerCls}><X size={12} /></button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </SectionCard>

          <SectionCard title={`Log Akses Darurat Break-Glass (${bgLogs.length})`} icon={<ShieldAlert size={14} />} flushTable>
            {bgLogs.length === 0 ? <EmptyState message="Belum ada penggunaan akses break-glass." /> : (
              <table className="erp-table erp-table-compact">
                <thead><tr><th>Aktor & Alasan</th><th style={{ textAlign: 'right' }}>Kedaluwarsa</th></tr></thead>
                <tbody>
                  {bgLogs.map((b) => (
                    <tr key={b.id}>
                      <td><div style={{ fontWeight: 700 }}>{b.actor_label}</div><div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{b.reason}</div></td>
                      <td style={{ textAlign: 'right', fontSize: 11.5 }}>{formatDateTime(b.session_expires_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </SectionCard>
        </div>
      </div>

      <SimpleModal open={bgModal} title="Catat Akses Darurat Break-Glass (Maks 2 Jam)" onClose={() => setBgModal(false)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.post('/spa-wellness/security/break-glass', { outlet_id: selectedOutletId, actor_label: 'Emergency Superuser', reason: bgReason, notified_recipients: ['owner@outlet.local', 'security@outlet.local'] });
            setBgModal(false); setBgReason(''); setSuccess('Sesi break-glass dicatat & notifikasi darurat dikirim.'); await loadData();
          } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Alasan Darurat (Wajib Diaudit) *"><input required placeholder="Misal pemulihan insiden darurat" value={bgReason} onChange={(e) => setBgReason(e.target.value)} className={inputCls} /></ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setBgModal(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnDangerCls}><ShieldAlert size={14} /> Aktifkan Break-Glass</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}
