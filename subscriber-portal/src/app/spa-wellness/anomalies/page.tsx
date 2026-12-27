'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Save } from 'lucide-react';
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
  btnPrimaryCls,
  btnSecondaryCls,
  btnSmPrimaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { extractErrorMessage, formatIdr } from '../components/spaTypes';

interface AnomalyRow { id: string; indicator_type: string; severity: string; metric_value: number; threshold_value: number; status: string; }
const SOURCE: Record<string, string> = { AUTO_ANOMALY: 'Dari anomali sistem', MANUAL: 'Dicatat manual', WA_RECEIPT_MISMATCH: 'Struk tidak cocok', LOW_REVIEW: 'Dari ulasan rendah' };
interface CaseRow { id: string; case_number: string; title: string; source: string; status: string; verdict?: string | null; loss_amount: number; }

export default function SpaAnomaliesPage() {
  const { canCreate, canUpdate } = usePerm('/spa-wellness/anomalies');
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [anomalies, setAnomalies] = useState<AnomalyRow[]>([]);
  const [cases, setCases] = useState<CaseRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [closeTarget, setCloseTarget] = useState<CaseRow | null>(null);
  const [form, setForm] = useState({ verdict: 'PROCEDURE_ERROR', action_taken: '', loss_amount: '0' });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [an, cs] = await Promise.all([
        api.get<AnomalyRow[]>(`/spa-wellness/anomalies?outlet_id=${selectedOutletId}`),
        api.get<CaseRow[]>(`/spa-wellness/cases?outlet_id=${selectedOutletId}`),
      ]);
      setAnomalies(an || []);
      setCases(cs || []);
    } catch (e) { setError(extractErrorMessage(e)); }
    finally { setLoading(false); }
  }, [selectedOutletId]);

  useEffect(() => { loadData(); }, [loadData]);

  return (
    <SpaShell
      title="Anomali dan kasus"
      subtitle="Dibuat otomatis oleh sistem. Kasus ditutup dengan putusan, tidak dihapus"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <div className="erp-two-col-grid">
        <SectionCard title={`Anomali sistem (${anomalies.length})`} icon={<AlertTriangle size={14} />} flushTable>
          {anomalies.length === 0 ? <EmptyState message="Tidak ada anomali terdeteksi." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Indikator & Nilai</th><th style={{ textAlign: 'center' }}>Tingkat dan status</th></tr></thead>
              <tbody>
                {anomalies.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{a.indicator_type === 'UNEXPLAINED_STOCK_DIFF' ? 'Selisih stok tanpa penjelasan' : a.indicator_type}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Nilai {a.metric_value} (Batas {a.threshold_value})</div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', gap: 4 }}><StatusBadge status={a.severity} /><StatusBadge status={a.status} /></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>

        <SectionCard title={`Kasus Investigasi & Sanksi (${cases.length})`} icon={<AlertTriangle size={14} />} flushTable>
          {cases.length === 0 ? <EmptyState message="Belum ada kasus investigasi." /> : (
            <table className="erp-table erp-table-compact">
              <thead><tr><th>Kasus dan perkiraan kerugian</th><th style={{ textAlign: 'center' }}>Status</th><th style={{ textAlign: 'right' }}>Aksi</th></tr></thead>
              <tbody>
                {cases.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}><span style={{ fontFamily: 'monospace', color: 'var(--brand)' }}>{c.case_number}</span> — {c.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{SOURCE[c.source] || c.source} · Kerugian {formatIdr(c.loss_amount)} {c.verdict ? `· ${c.verdict}` : ''}</div>
                    </td>
                    <td style={{ textAlign: 'center' }}><StatusBadge status={c.status} /></td>
                    <td style={{ textAlign: 'right' }}>
                      {c.status !== 'CLOSED' && (canCreate || canUpdate) && (
                        <button type="button" onClick={() => setCloseTarget(c)} className={btnSmPrimaryCls}><CheckCircle2 size={12} /> Tutup</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </SectionCard>
      </div>

      <SimpleModal open={Boolean(closeTarget)} title={`Tutup Kasus: ${closeTarget?.case_number || ''}`} onClose={() => setCloseTarget(null)}>
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (!closeTarget) return;
          try { await api.post(`/spa-wellness/cases/${closeTarget.id}/close`, { ...form, loss_amount: Number(form.loss_amount || 0) }); setCloseTarget(null); setSuccess('Kasus ditutup.'); await loadData(); } catch (err) { setError(extractErrorMessage(err)); }
        }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Verdict *">
            <select value={form.verdict} onChange={(e) => setForm({ ...form, verdict: e.target.value })} className={selectCls}>
              <option value="UNSUBSTANTIATED">Tidak terbukti</option>
              <option value="PROCEDURE_ERROR">Salah prosedur</option>
              <option value="MISCONDUCT">Pelanggaran</option>
            </select>
          </ErpField>
          <ErpField label="Tindakan yang Diambil *"><input required value={form.action_taken} onChange={(e) => setForm({ ...form, action_taken: e.target.value })} className={inputCls} /></ErpField>
          <ErpField label="Estimasi Kerugian (Rp)"><input type="number" value={form.loss_amount} onChange={(e) => setForm({ ...form, loss_amount: e.target.value })} className={inputCls} /></ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setCloseTarget(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Simpan Putusan</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}
