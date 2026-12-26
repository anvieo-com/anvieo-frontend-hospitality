'use client';
import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import EmployeeSelect, { useEmployees } from '@/components/EmployeeSelect';
import { Search, X, CheckCircle, AlertCircle, ChevronRight, UserX, Star, ClipboardCheck, Eye } from 'lucide-react';

const STAGES = [
  { key: 'applied', label: 'Applied', bg: '#f3f4f6', color: '#374151' },
  { key: 'screening', label: 'Screening', bg: '#dbeafe', color: '#2563eb' },
  { key: 'interview', label: 'Interview', bg: '#ede9fe', color: '#7c3aed' },
  { key: 'technical_test', label: 'Technical', bg: '#fef3c7', color: '#d97706' },
  { key: 'hr_interview', label: 'HR Interview', bg: '#fce7f3', color: '#db2777' },
  { key: 'offering', label: 'Offering', bg: '#d1fae5', color: '#059669' },
  { key: 'onboarding', label: 'Onboarding', bg: '#ecfeff', color: '#0891b2' },
  { key: 'hired', label: 'Hired', bg: '#dcfce7', color: '#16a34a' },
];

export default function PipelinePage() {
  const { canUpdate } = usePerm('/hcm/rekrutmen/pipeline');
  const [kanban, setKanban] = useState<Record<string, any[]>>({});
  const [vacancies, setVacancies] = useState<any[]>([]);
  const [selectedVacancy, setSelectedVacancy] = useState('');
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<any>(null);
  const [showEvalModal, setShowEvalModal] = useState(false);
  const [evalForm, setEvalForm] = useState({ evaluator_id: '', overall_score: '', recommendation: 'recommend', strengths: '', weaknesses: '', comments: '', status: 'draft' });
  const { employees } = useEmployees();
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchVacancies = useCallback(async () => {
    try { const res = await api.get('/hcm/rekrutmen/vacancies?limit=100&status=open'); setVacancies(res.data || []); } catch { }
  }, []);

  const fetchKanban = useCallback(async () => {
    if (!selectedVacancy) { setKanban({}); setLoading(false); return; }
    setLoading(true);
    try { const res = await api.get(`/hcm/rekrutmen/pipeline/kanban/${selectedVacancy}`); setKanban(res.data || {}); }
    catch { setKanban({}); } finally { setLoading(false); }
  }, [selectedVacancy]);

  useEffect(() => { fetchVacancies(); }, [fetchVacancies]);
  useEffect(() => { fetchKanban(); }, [fetchKanban]);

  const loadDetail = async (id: string) => {
    try { const res = await api.get(`/hcm/rekrutmen/pipeline/${id}`); setDetail(res.data); }
    catch { setDetail(null); }
  };

  const advanceStage = async (id: string) => {
    try { await api.post(`/hcm/rekrutmen/pipeline/${id}/advance`, {}); notify('Berhasil advance'); fetchKanban(); if (detail?.id === id) loadDetail(id); }
    catch (e: any) { notify(e?.message || 'Gagal advance', false); }
  };

  const rejectCandidate = async (id: string) => {
    const reason = prompt('Alasan penolakan:');
    if (!reason) return;
    try { await api.post(`/hcm/rekrutmen/pipeline/${id}/reject`, { reason }); notify('Kandidat ditolak'); fetchKanban(); setDetail(null); }
    catch (e: any) { notify(e?.message || 'Gagal reject', false); }
  };

  const submitEvaluation = async () => {
    if (!detail) return;
    if (!evalForm.evaluator_id) { notify('Pilih penilai terlebih dahulu', false); return; }
    try {
      await api.post(`/hcm/rekrutmen/pipeline/${detail.id}/evaluations`, { ...evalForm, overall_score: evalForm.overall_score ? parseFloat(evalForm.overall_score) : null });
      notify('Evaluasi ditambahkan'); setShowEvalModal(false); loadDetail(detail.id);
      setEvalForm({ evaluator_id: '', overall_score: '', recommendation: 'recommend', strengths: '', weaknesses: '', comments: '', status: 'draft' });
    } catch (e: any) { notify(e?.message || 'Gagal simpan evaluasi', false); }
  };

  const stageColor = (key: string) => STAGES.find(s => s.key === key) || STAGES[0];

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div><div className="erp-topbar-title">Pipeline Kandidat</div><div className="erp-topbar-sub">Kanban board rekrutmen & evaluasi kandidat</div></div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" value={selectedVacancy} onChange={e => setSelectedVacancy(e.target.value)} style={{ width: 250 }}>
            <option value="">-- Pilih Lowongan --</option>
            {vacancies.map(v => <option key={v.id} value={v.id}>{v.code} - {v.title}</option>)}
          </select>
        </div>
      </div>

      <div className="erp-scroll">
        {!selectedVacancy ? (
          <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-faint)' }}><p>Pilih lowongan untuk melihat pipeline</p></div>
        ) : (
          <div style={{ display: 'flex', gap: 12, overflowX: 'auto', padding: '0 4px 16px', minHeight: 'calc(100vh - 200px)' }}>
            {STAGES.map(stage => {
              const cards = kanban[stage.key] || [];
              const sc = stageColor(stage.key);
              return (
                <div key={stage.key} style={{ minWidth: 220, flex: '0 0 220px', background: 'var(--surface, #fff)', borderRadius: 8, border: '1px solid var(--border, #e2e8f0)', display: 'flex', flexDirection: 'column' }}>
                  <div style={{ padding: '10px 12px', borderBottom: `2px solid ${sc.color}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: sc.color }}>{sc.label}</span>
                    <span style={{ background: sc.bg, color: sc.color, padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700 }}>{cards.length}</span>
                  </div>
                  <div style={{ flex: 1, padding: 8, display: 'flex', flexDirection: 'column', gap: 6, overflowY: 'auto' }}>
                    {cards.length === 0 ? <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-faint)', fontSize: 11 }}>Kosong</div> : cards.map((card: any) => (
                      <div key={card.id} onClick={() => loadDetail(card.id)} style={{ padding: 10, background: 'var(--surface-hover, #f8fafc)', borderRadius: 6, cursor: 'pointer', border: '1px solid var(--border, #e2e8f0)', transition: 'box-shadow 0.15s' }}>
                        <div style={{ fontWeight: 600, fontSize: 12, marginBottom: 4 }}>{card.applicant_name}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{card.applicant_email}</div>
                        {card.overall_score > 0 && <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 4, fontSize: 10 }}><Star size={10} color="#d97706" /> {card.overall_score}</div>}
                        {card.is_rejected && <div style={{ fontSize: 10, color: '#dc2626', fontWeight: 600, marginTop: 4 }}>DITOLAK</div>}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            {kanban.rejected && kanban.rejected.length > 0 && (
              <div style={{ minWidth: 200, flex: '0 0 200px', background: 'var(--surface, #fff)', borderRadius: 8, border: '1px solid #fee2e2', display: 'flex', flexDirection: 'column' }}>
                <div style={{ padding: '10px 12px', borderBottom: '2px solid #dc2626', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#dc2626' }}>Rejected</span>
                  <span style={{ background: '#fee2e2', color: '#dc2626', padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700 }}>{kanban.rejected.length}</span>
                </div>
                <div style={{ flex: 1, padding: 8, display: 'flex', flexDirection: 'column', gap: 6, overflowY: 'auto' }}>
                  {kanban.rejected.map((card: any) => (
                    <div key={card.id} onClick={() => loadDetail(card.id)} style={{ padding: 10, background: '#fef2f2', borderRadius: 6, cursor: 'pointer', border: '1px solid #fee2e2' }}>
                      <div style={{ fontWeight: 600, fontSize: 12, color: '#991b1b' }}>{card.applicant_name}</div>
                      <div style={{ fontSize: 10, color: '#b91c1c' }}>{card.applicant_email}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {detail && (
        <div className="erp-overlay" onClick={() => setDetail(null)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 700, maxHeight: '90vh', overflow: 'auto' }}>
            <div className="erp-modal-header">
              <span className="erp-modal-title">{detail.applicant?.full_name || 'Detail Kandidat'}</span>
              <button className="erp-btn-icon" onClick={() => setDetail(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                <div><span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Email</span><div style={{ fontSize: 13 }}>{detail.applicant?.email || '-'}</div></div>
                <div><span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Stage Saat Ini</span><div><span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 700, background: stageColor(detail.current_stage).bg, color: stageColor(detail.current_stage).color, textTransform: 'capitalize' }}>{detail.current_stage?.replace(/_/g, ' ')}</span></div></div>
                <div><span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Lowongan</span><div style={{ fontSize: 13 }}>{detail.vacancy?.title || '-'}</div></div>
                <div><span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Skor</span><div style={{ fontSize: 13, fontWeight: 700 }}>{detail.overall_score || '-'}</div></div>
              </div>

              {!detail.is_rejected && canUpdate && (
                <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                  <button className="erp-btn erp-btn-primary" onClick={() => advanceStage(detail.id)} style={{ fontSize: 12 }}><ChevronRight size={14} /> Advance</button>
                  <button className="erp-btn" onClick={() => rejectCandidate(detail.id)} style={{ fontSize: 12, color: '#dc2626', border: '1px solid #dc2626' }}><UserX size={14} /> Reject</button>
                </div>
              )}

              {detail.stages && detail.stages.length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Riwayat Stage</h4>
                  {detail.stages.map((s: any) => (
                    <div key={s.id} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 0', borderBottom: '1px solid var(--border, #e2e8f0)', fontSize: 12 }}>
                      <span style={{ fontWeight: 600, textTransform: 'capitalize', minWidth: 120 }}>{s.stage_name?.replace(/_/g, ' ')}</span>
                      <span style={{ padding: '2px 6px', borderRadius: 8, fontSize: 10, background: s.stage_status === 'completed' ? '#dcfce7' : '#fef3c7', color: s.stage_status === 'completed' ? '#16a34a' : '#d97706' }}>{s.stage_status}</span>
                      <span style={{ color: 'var(--text-faint)', fontSize: 10, marginLeft: 'auto' }}>{s.completed_at ? new Date(s.completed_at).toLocaleDateString('id-ID') : ''}</span>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <h4 style={{ fontSize: 13, fontWeight: 700 }}>Evaluasi</h4>
                  <button className="erp-btn" onClick={() => setShowEvalModal(true)} style={{ fontSize: 11, padding: '4px 10px' }}><ClipboardCheck size={12} /> Tambah Evaluasi</button>
                </div>
                {(!detail.evaluations || detail.evaluations.length === 0) ? <div style={{ textAlign: 'center', padding: 16, color: 'var(--text-faint)', fontSize: 12 }}>Belum ada evaluasi</div> : detail.evaluations.map((ev: any) => (
                  <div key={ev.id} style={{ padding: 10, background: 'var(--surface-hover, #f8fafc)', borderRadius: 6, marginBottom: 8, border: '1px solid var(--border, #e2e8f0)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontSize: 12, fontWeight: 600 }}>Skor: {ev.overall_score || '-'}</span>
                      <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 8, background: ev.status === 'submitted' ? '#dcfce7' : '#fef3c7', color: ev.status === 'submitted' ? '#16a34a' : '#d97706' }}>{ev.status}</span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Rekomendasi: {ev.recommendation?.replace(/_/g, ' ') || '-'}</div>
                    {ev.strengths && <div style={{ fontSize: 11, marginTop: 4 }}><strong>Strengths:</strong> {ev.strengths}</div>}
                    {ev.weaknesses && <div style={{ fontSize: 11 }}><strong>Weaknesses:</strong> {ev.weaknesses}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {showEvalModal && (
        <div className="erp-overlay" onClick={() => setShowEvalModal(false)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="erp-modal-header"><span className="erp-modal-title">Tambah Evaluasi</span><button className="erp-btn-icon" onClick={() => setShowEvalModal(false)}><X size={16} /></button></div>
            <div className="erp-modal-body">
              <div className="erp-field" style={{ marginBottom: 12 }}><label className="erp-label">Penilai *</label><EmployeeSelect employees={employees} value={evalForm.evaluator_id} onChange={id => setEvalForm({ ...evalForm, evaluator_id: id })} placeholder="-- Pilih Penilai --" /></div>
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Skor</label><input className="erp-input" type="number" min="0" max="100" value={evalForm.overall_score} onChange={e => setEvalForm({ ...evalForm, overall_score: e.target.value })} placeholder="0-100" /></div>
                <div className="erp-field"><label className="erp-label">Rekomendasi</label><select className="erp-select" value={evalForm.recommendation} onChange={e => setEvalForm({ ...evalForm, recommendation: e.target.value })}>
                  <option value="strongly_recommend">Sangat Rekomendasi</option><option value="recommend">Rekomendasi</option><option value="neutral">Netral</option><option value="not_recommend">Tidak Rekomendasi</option><option value="strongly_not_recommend">Sangat Tidak</option>
                </select></div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Kekuatan</label><textarea className="erp-textarea" rows={2} value={evalForm.strengths} onChange={e => setEvalForm({ ...evalForm, strengths: e.target.value })} placeholder="Kekuatan kandidat..." /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Kelemahan</label><textarea className="erp-textarea" rows={2} value={evalForm.weaknesses} onChange={e => setEvalForm({ ...evalForm, weaknesses: e.target.value })} placeholder="Kelemahan kandidat..." /></div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Komentar</label><textarea className="erp-textarea" rows={2} value={evalForm.comments} onChange={e => setEvalForm({ ...evalForm, comments: e.target.value })} placeholder="Komentar..." /></div>
            </div>
            <div className="erp-modal-footer"><button className="erp-btn" onClick={() => setShowEvalModal(false)}>Batal</button><button className="erp-btn erp-btn-primary" onClick={submitEvaluation}>Simpan</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
