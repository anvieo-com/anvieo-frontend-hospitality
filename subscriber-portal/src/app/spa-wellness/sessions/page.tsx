'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Activity, CheckCircle2, Pause, Play, Save, ShieldAlert, Square } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  SectionCard,
  SimpleModal,
  StatusBadge,
  TherapistAvatar,
  btnPrimaryCls,
  btnSecondaryCls,
  btnSmDangerCls,
  btnSmPrimaryCls,
  btnSmSecondaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import { SpaSession, SpaTherapist, extractErrorMessage, formatDateTime, formatIdr, shortId } from '../components/spaTypes';

export default function SpaSessionsPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [sessions, setSessions] = useState<SpaSession[]>([]);
  const [therapists, setTherapists] = useState<SpaTherapist[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [abortTarget, setAbortTarget] = useState<SpaSession | null>(null);
  const [abortFault, setAbortFault] = useState<'CUSTOMER' | 'THERAPIST'>('CUSTOMER');
  const [billedNet, setBilledNet] = useState('0');

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const [s, t] = await Promise.all([
        api.get<SpaSession[]>(`/spa-wellness/sessions?outlet_id=${selectedOutletId}`),
        api.get<SpaTherapist[]>(`/spa-wellness/therapists?outlet_id=${selectedOutletId}`),
      ]);
      setSessions(s || []);
      setTherapists(t || []);
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [selectedOutletId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const callSessionAction = async (path: string, body: Record<string, unknown>, msg: string) => {
    setError(null);
    try {
      await api.post(path, body);
      setSuccess(msg);
      await loadData();
    } catch (e) {
      setError(extractErrorMessage(e));
    }
  };

  const handleDecideAbort = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!abortTarget) return;
    await callSessionAction(
      `/spa-wellness/sessions/${abortTarget.id}/decide-abort`,
      {
        fault: abortFault,
        billed_net_amount: abortFault === 'CUSTOMER' ? Number(billedNet || 0) : null,
        manager_partial_for_therapist_abort: abortFault === 'THERAPIST' ? Number(billedNet || 0) : null,
      },
      `Keputusan Manager atas ABORT sesi selesai (${abortFault}).`
    );
    setAbortTarget(null);
  };

  return (
    <SpaShell
      title="Sesi Treatment & Timer Server"
      subtitle="Freeze tarif saat START · Deduksi FEFO & toleransi BOM saat FINISH · Putusan ABORT oleh Manager"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <SectionCard
        title={`Daftar Sesi Treatment (${sessions.length})`}
        subtitle="Hanya booking yang sudah CHECKED_IN oleh CS yang dapat dimulai"
        icon={<Activity size={14} />}
        flushTable
        footer={<span style={{ fontSize: 11 }}>Total: {sessions.length} sesi</span>}
      >
        {sessions.length === 0 ? (
          <EmptyState message="Belum ada sesi treatment pada outlet ini." />
        ) : (
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ minWidth: 160 }}>Booking & Sesi</th>
                <th style={{ minWidth: 160 }}>Terapis</th>
                <th style={{ width: 170, textAlign: 'center' }}>Status, Size & BOM</th>
                <th style={{ minWidth: 180 }}>Durasi & Clock</th>
                <th style={{ width: 220, textAlign: 'right' }}>Kontrol Timer</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => {
                const ther = therapists.find((t) => t.id === s.therapist_id);
                return (
                  <tr key={s.id}>
                    <td>
                      <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>
                        BK-{shortId(s.booking_id)}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{s.session_type} · {s.role}</div>
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <TherapistAvatar name={ther?.full_name} avatarUrl={ther?.avatar_url} size={28} />
                        <span>{ther?.full_name || shortId(s.therapist_id)}</span>
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <StatusBadge status={s.status} />
                      <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                        Size {s.size_code || 'M'} · BOM {s.usage_approval_status}
                      </div>
                      {s.abort_fault && (
                        <div style={{ fontSize: 11, color: 'var(--danger)', fontWeight: 600 }}>
                          {s.abort_fault} ({formatIdr(s.abort_billed_amount)})
                        </div>
                      )}
                    </td>
                    <td>
                      <div>Std {s.standard_duration_minutes}m / Aktual {s.actual_duration_minutes ?? '-'}m</div>
                      <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                        Mulai: {formatDateTime(s.start_at)} ({s.time_source || 'SERVER'})
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' }}>
                        {s.status === 'READY' && (
                          <button
                            type="button"
                            onClick={() => callSessionAction(`/spa-wellness/sessions/${s.id}/start`, {}, 'Sesi dimulai (server clock).')}
                            className={btnSmPrimaryCls}
                          >
                            <Play size={12} /> Start
                          </button>
                        )}
                        {s.status === 'RUNNING' && (
                          <>
                            <button
                              type="button"
                              onClick={() => callSessionAction(`/spa-wellness/sessions/${s.id}/pause`, { reason: 'Jeda sementara' }, 'Sesi dijeda.')}
                              className={btnSmSecondaryCls}
                            >
                              <Pause size={12} /> Pause
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                callSessionAction(
                                  `/spa-wellness/sessions/${s.id}/finish`,
                                  { use_recipe_defaults: true, materials: [] },
                                  'Sesi selesai & pemakaian bahan BOM FEFO diposting.'
                                )
                              }
                              className={btnSmPrimaryCls}
                            >
                              <CheckCircle2 size={12} /> Finish
                            </button>
                            <button
                              type="button"
                              onClick={() => callSessionAction(`/spa-wellness/sessions/${s.id}/abort`, { reason: 'Dihentikan lebih awal' }, 'Sesi ABORT. Menunggu keputusan Manager.')}
                              className={btnSmDangerCls}
                            >
                              <Square size={12} /> Abort
                            </button>
                          </>
                        )}
                        {s.status === 'PAUSED' && (
                          <button
                            type="button"
                            onClick={() => callSessionAction(`/spa-wellness/sessions/${s.id}/resume`, {}, 'Sesi dilanjutkan.')}
                            className={btnSmPrimaryCls}
                          >
                            <Activity size={12} /> Resume
                          </button>
                        )}
                        {s.status === 'ABORTED' && !s.abort_fault && (
                          <button type="button" onClick={() => setAbortTarget(s)} className={btnSmPrimaryCls}>
                            <ShieldAlert size={12} /> Putusan Manager
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </SectionCard>

      <SimpleModal open={Boolean(abortTarget)} title="Keputusan Manager: Sesi Aborted" onClose={() => setAbortTarget(null)}>
        <form onSubmit={handleDecideAbort} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Pihak Penyebab Abort *">
            <select value={abortFault} onChange={(e) => setAbortFault(e.target.value as 'CUSTOMER' | 'THERAPIST')} className={selectCls}>
              <option value="CUSTOMER">CUSTOMER (Minimum Charge / Komisi Pro-Rata)</option>
              <option value="THERAPIST">THERAPIST (Partial Dibayarkan Outlet Manager)</option>
            </select>
          </ErpField>
          <ErpField label="Nominal Net Ditagihkan / Diakui (Rp)">
            <input type="number" min="0" value={billedNet} onChange={(e) => setBilledNet(e.target.value)} className={inputCls} />
          </ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setAbortTarget(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><Save size={14} /> Tetapkan Keputusan</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}
