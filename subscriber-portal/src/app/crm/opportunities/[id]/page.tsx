'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import { useToast } from '@/components/ToastProvider';
import CrmConfirmModal from '@/components/crm/CrmConfirmModal';
import {
  ArrowLeft, Pencil, ChevronsRight, Trophy, XCircle, Plus, FileText,
  Activity as ActivityIcon, History, StickyNote, LayoutGrid, Building2, User, GitCompareArrows,
} from 'lucide-react';

interface Deal {
  id: string;
  name: string;
  description: string | null;
  contact_id: string | null;
  company_id: string | null;
  company_name?: string | null;
  contact_name?: string | null;
  stage_id: string | null;
  stage_name?: string | null;
  stage_color?: string | null;
  stage_sequence?: number | null;
  expected_revenue: number | string | null;
  currency_id?: string | null;
  probability: number | null;
  expected_close_date: string | null;
  actual_close_date: string | null;
  owner_id: string | null;
  owner_name?: string | null;
  deal_type: string | null;
  won: boolean | null;
  won_reason_name?: string | null;
  lost_reason_name?: string | null;
  lost_competitor?: string | null;
  quotation_id: string | null;
  tags?: string[] | null;
  created_at: string;
  updated_at: string;
}

interface Stage {
  id: string;
  name: string;
  sequence: number;
  color: string | null;
  probability: number;
  is_won: boolean;
  is_lost: boolean;
}

const DEAL_TYPES: Record<string, string> = {
  product: 'Produk', service: 'Layanan', hybrid: 'Hybrid', subscription: 'Langganan',
};

const fmt = (n: number | string | null | undefined) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n) || 0);
const fmtRp = (n: number | string | null | undefined) => `Rp ${fmt(n)}`;
const fmtDate = (s?: string | null) =>
  s ? new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';
const fmtDateTime = (s?: string | null) =>
  s ? new Date(s).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-';

const fmtDuration = (seconds?: number | null) => {
  if (seconds == null) return '-';
  const h = Math.floor(seconds / 3600);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d} hari ${h % 24} jam`;
  if (h > 0) return `${h} jam`;
  return `${Math.floor(seconds / 60)} menit`;
};

export default function OpportunityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { can } = useCrmPerm('opportunities');
  const canUpdate = can('update');
  const { showToast } = useToast();
  const notify = (msg: string, ok = true) => showToast(msg, ok ? 'success' : 'error');

  const [deal, setDeal] = useState<Deal | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [notes, setNotes] = useState<any[]>([]);
  const [quotation, setQuotation] = useState<any | null>(null);
  const [similar, setSimilar] = useState<any[]>([]);
  const [contactInfo, setContactInfo] = useState<any | null>(null);
  const [companyInfo, setCompanyInfo] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'activities' | 'quotation' | 'history' | 'notes'>('overview');

  const [busy, setBusy] = useState(false);
  const [showWonConfirm, setShowWonConfirm] = useState(false);
  const [showLost, setShowLost] = useState(false);
  const [lostForm, setLostForm] = useState({ lost_reason_id: '', lost_competitor: '', notes: '' });
  const [lostReasons, setLostReasons] = useState<any[]>([]);
  const [winReasons, setWinReasons] = useState<any[]>([]);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Deal>>({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [showAddActivity, setShowAddActivity] = useState(false);
  const [actForm, setActForm] = useState({ type: 'call', subject: '', description: '', due_date: '' });
  const [savingActivity, setSavingActivity] = useState(false);

  const fetchAll = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await api.get(`/crm/opportunities/${id}`);
      const d: Deal = res.data?.deal || res.data || res;
      setDeal(d);
      setEditForm({ name: d.name, description: d.description || '', expected_revenue: String(d.expected_revenue ?? ''), expected_close_date: d.expected_close_date || '', deal_type: d.deal_type || 'product' });
      const [st, acts, hist, nts, quo, sim, ci, coi] = await Promise.all([
        api.get('/crm/opportunities/stages').catch(() => ({ data: [] })),
        api.get(`/crm/activities?opportunity_id=${id}`).catch(() => ({ data: [] })),
        api.get(`/crm/opportunities/${id}/history`).catch(() => ({ data: [] })),
        api.get(`/crm/opportunities/${id}/notes`).catch(() => ({ data: [] })),
        d.quotation_id ? api.get(`/crm/quotations/${d.quotation_id}`).catch(() => ({ data: null })) : Promise.resolve({ data: null }),
        api.get(`/crm/opportunities?company_id=${d.company_id || 'none'}&limit=5&exclude_id=${id}`).catch(() => ({ data: [] })),
        d.contact_id ? api.get(`/crm/contacts/${d.contact_id}`).catch(() => ({ data: null })) : Promise.resolve({ data: null }),
        d.company_id ? api.get(`/crm/companies/${d.company_id}`).catch(() => ({ data: null })) : Promise.resolve({ data: null }),
      ]);
      setStages(st.data || []);
      setActivities(acts.data || []);
      setHistory(hist.data || []);
      setNotes(nts.data || []);
      setQuotation(quo.data || null);
      setSimilar(sim.data || []);
      setContactInfo(ci.data || null);
      setCompanyInfo(coi.data || null);
    } catch (e: any) { notify(e?.message || 'Gagal memuat detail opportunity', false); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => {
    api.get('/crm/opportunities/lost-reasons').then(r => setLostReasons(r.data || [])).catch(() => setLostReasons([]));
    api.get('/crm/opportunities/win-reasons').then(r => setWinReasons(r.data || [])).catch(() => setWinReasons([]));
  }, []);

  const advanceStage = async () => {
    if (!deal) return;
    const sorted = stages.slice().sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
    const idx = sorted.findIndex(s => s.id === deal.stage_id);
    const next = sorted[idx + 1];
    if (!next) return notify('Deal sudah berada di tahap akhir', false);
    setBusy(true);
    try {
      await api.post(`/crm/opportunities/${id}/advance`, { stage_id: next.id });
      notify(`Tahap dimajukan ke "${next.name}"`);
      fetchAll();
    } catch (e: any) { notify(e?.message || 'Gagal memajukan tahap', false); }
    finally { setBusy(false); }
  };

  const markWon = () => {
    if (!deal) return;
    setShowWonConfirm(true);
  };

  const handleConfirmWon = async () => {
    if (!deal) return;
    setBusy(true);
    try {
      await api.post(`/crm/opportunities/${id}/won`, {});
      notify('Deal ditandai WON 🎉');
      setShowWonConfirm(false);
      fetchAll();
    } catch (e: any) { notify(e?.message || 'Gagal menandai won', false); }
    finally { setBusy(false); }
  };

  const markLost = async () => {
    setBusy(true);
    try {
      await api.post(`/crm/opportunities/${id}/lost`, {
        lost_reason_id: lostForm.lost_reason_id || null,
        lost_competitor: lostForm.lost_competitor.trim() || null,
        notes: lostForm.notes.trim() || null,
      });
      notify('Deal ditandai LOST');
      setShowLost(false);
      fetchAll();
    } catch (e: any) { notify(e?.message || 'Gagal menandai lost', false); }
    finally { setBusy(false); }
  };

  const saveEdit = async () => {
    setSavingEdit(true);
    try {
      await api.put(`/crm/opportunities/${id}`, editForm);
      notify('Deal diperbarui');
      setShowEdit(false);
      fetchAll();
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); }
    finally { setSavingEdit(false); }
  };

  const addActivity = async () => {
    if (!actForm.subject.trim()) return notify('Subjek aktivitas wajib diisi', false);
    setSavingActivity(true);
    try {
      await api.post('/crm/activities', {
        opportunity_id: id, contact_id: deal?.contact_id, company_id: deal?.company_id,
        type: actForm.type, subject: actForm.subject.trim(),
        description: actForm.description.trim() || null, due_date: actForm.due_date || null, status: 'planned',
      });
      notify('Aktivitas ditambahkan');
      setShowAddActivity(false);
      setActForm({ type: 'call', subject: '', description: '', due_date: '' });
      fetchAll();
    } catch (e: any) { notify(e?.message || 'Gagal menambah aktivitas', false); }
    finally { setSavingActivity(false); }
  };

  if (loading && !deal) {
    return <div className="erp-page"><div className="erp-scroll"><LoadingOverlay loading /></div></div>;
  }
  if (!deal) {
    return <div className="erp-page"><div className="erp-scroll">
      <div className="erp-card" style={{ padding: 32, textAlign: 'center', color: '#dc2626', fontWeight: 700 }}>Deal tidak ditemukan.</div>
    </div></div>;
  }

  const sortedStages = stages.slice().sort((a, b) => (a.sequence || 0) - (b.sequence || 0));
  const curStageIdx = sortedStages.findIndex(s => s.id === deal.stage_id);
  const progressPct = curStageIdx >= 0 ? ((curStageIdx + 1) / sortedStages.length) * 100 : 0;
  const isClosed = deal.won === true || deal.won === false;

  const TABS = [
    { key: 'overview', label: 'Overview', icon: LayoutGrid },
    { key: 'activities', label: `Aktivitas (${activities.length})`, icon: ActivityIcon },
    { key: 'quotation', label: 'Quotation', icon: FileText },
    { key: 'history', label: `Riwayat (${history.length})`, icon: History },
    { key: 'notes', label: `Catatan (${notes.length})`, icon: StickyNote },
  ] as const;

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="erp-btn erp-btn-icon" onClick={() => router.push('/crm/opportunities')}><ArrowLeft size={14} /></button>
          <div>
            <div className="erp-topbar-title">{deal.name}</div>
            <div className="erp-topbar-sub">{deal.company_name || '-'} · {fmtRp(deal.expected_revenue)}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canUpdate && <button className="erp-btn" onClick={() => setShowEdit(true)}><Pencil size={14} /> Edit</button>}
          {canUpdate && !isClosed && (
            <>
              <button className="erp-btn" onClick={advanceStage} disabled={busy}><ChevronsRight size={14} /> Majukan Tahap</button>
              <button className="erp-btn" style={{ color: '#059669', borderColor: '#86efac' }} onClick={markWon} disabled={busy}><Trophy size={14} /> WON</button>
              <button className="erp-btn" style={{ color: '#dc2626', borderColor: '#fecaca' }} onClick={() => setShowLost(true)} disabled={busy}><XCircle size={14} /> LOST</button>
            </>
          )}
        </div>
      </div>

      <div className="erp-scroll" style={{ display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {/* Main column */}
        <div style={{ flex: 1, minWidth: 320 }}>
          {/* Header card with stage progress */}
          <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 16 }}>
              <div>
                <div style={{ fontSize: 22, fontWeight: 800 }}>{fmtRp(deal.expected_revenue)}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>Nilai Deal · Probabilitas {Number(deal.probability) || 0}%</div>
              </div>
              <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                <div style={{ fontSize: 11, color: '#64748b' }}>Target Close</div>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{fmtDate(deal.expected_close_date)}</div>
              </div>
              {deal.won === true && (
                <span style={{ padding: '4px 12px', borderRadius: 12, fontSize: 11, fontWeight: 800, background: '#d1fae5', color: '#059669' }} className="dark-keep-bg">WON</span>
              )}
              {deal.won === false && (
                <span style={{ padding: '4px 12px', borderRadius: 12, fontSize: 11, fontWeight: 800, background: '#fee2e2', color: '#dc2626' }} className="dark-keep-bg">LOST</span>
              )}
            </div>

            {/* Stage progress bar */}
            <div style={{ position: 'relative', height: 8, background: 'var(--erp-border, #e2e8f0)', borderRadius: 4 }}>
              <div className="dark-keep-bg" style={{
                height: '100%', width: `${progressPct}%`, borderRadius: 4,
                background: deal.stage_color || '#2563eb', transition: 'width 0.4s ease',
              }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, gap: 4 }}>
              {sortedStages.map((s, i) => (
                <span key={s.id} style={{
                  fontSize: 9.5, fontWeight: 700, flex: 1, textAlign: 'center',
                  color: i <= curStageIdx ? (deal.stage_color || '#2563eb') : '#94a3b8',
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                  {s.name}
                </span>
              ))}
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: 4, marginBottom: 0, borderBottom: '1px solid var(--erp-border, #e2e8f0)', overflowX: 'auto' }}>
            {TABS.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 14px', whiteSpace: 'nowrap',
                  fontSize: 12.5, fontWeight: 700, cursor: 'pointer', border: 'none', background: 'none',
                  color: tab === t.key ? 'var(--erp-brand, #2563eb)' : '#64748b',
                  borderBottom: tab === t.key ? '2px solid var(--erp-brand, #2563eb)' : '2px solid transparent',
                }}>
                <t.icon size={14} /> {t.label}
              </button>
            ))}
          </div>

          <div className="erp-card" style={{ padding: 20, borderTopLeftRadius: 0 }}>
            {tab === 'overview' && (
              <div className="erp-form-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
                {[
                  ['Nama Deal', deal.name],
                  ['Perusahaan', deal.company_name || '-'],
                  ['Kontak', deal.contact_name || '-'],
                  ['Tipe Deal', DEAL_TYPES[deal.deal_type || ''] || deal.deal_type || '-'],
                  ['Tahap', deal.stage_name || '-'],
                  ['Probabilitas', `${Number(deal.probability) || 0}%`],
                  ['Owner', deal.owner_name || '-'],
                  ['Target Close', fmtDate(deal.expected_close_date)],
                  ['Tanggal Close Aktual', fmtDate(deal.actual_close_date)],
                  ['Alasan Menang', deal.won_reason_name || '-'],
                  ['Alasan Kalah', deal.lost_reason_name || '-'],
                  ['Kompetitor', deal.lost_competitor || '-'],
                  ['Dibuat', fmtDate(deal.created_at)],
                ].map(([label, value]) => (
                  <div key={label} className="erp-field">
                    <label className="erp-label">{label}</label>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{value}</div>
                  </div>
                ))}
                {deal.description && (
                  <div className="erp-field" style={{ gridColumn: '1 / -1' }}>
                    <label className="erp-label">Deskripsi</label>
                    <div style={{ fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{deal.description}</div>
                  </div>
                )}
                {deal.tags && deal.tags.length > 0 && (
                  <div className="erp-field" style={{ gridColumn: '1 / -1' }}>
                    <label className="erp-label">Tag</label>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {deal.tags.map((t, i) => (
                        <span key={i} style={{ padding: '2px 10px', borderRadius: 10, fontSize: 10.5, fontWeight: 700, background: '#e0e7ff', color: '#4338ca' }} className="dark-keep-bg">{t}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === 'activities' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
                  {canUpdate && (
                    <button className="erp-btn erp-btn-primary" onClick={() => setShowAddActivity(true)}><Plus size={14} /> Tambah Aktivitas</button>
                  )}
                </div>
                {activities.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Belum ada aktivitas</div>
                ) : (
                  <div style={{ position: 'relative', paddingLeft: 20 }}>
                    <div style={{ position: 'absolute', left: 5, top: 4, bottom: 4, width: 2, background: 'var(--erp-border, #e2e8f0)' }} />
                    {activities.map((a: any) => (
                      <div key={a.id} style={{ position: 'relative', paddingBottom: 16 }}>
                        <div style={{ position: 'absolute', left: -19, top: 4, width: 10, height: 10, borderRadius: 5, background: 'var(--erp-brand, #2563eb)' }} className="dark-keep-bg" />
                        <div style={{ fontSize: 13, fontWeight: 700 }}>{a.subject}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>{a.type} · {fmtDateTime(a.due_date || a.created_at)} · {a.status}</div>
                        {a.description && <div style={{ fontSize: 12.5, marginTop: 2 }}>{a.description}</div>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'quotation' && (
              quotation ? (
                <div className="erp-card" style={{ padding: 16, border: '1px solid var(--erp-border, #e2e8f0)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 800 }}>{quotation.quotation_number}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>Status: {quotation.status} · Berlaku s/d {fmtDate(quotation.valid_until)}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 16, fontWeight: 800 }}>{fmtRp(quotation.total_amount)}</div>
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>Sub: {fmtRp(quotation.subtotal)} · Pajak: {fmtRp(quotation.tax_amount)}</div>
                    </div>
                  </div>
                  <button className="erp-btn" style={{ marginTop: 12 }} onClick={() => router.push(`/crm/quotations/${quotation.id}`)}>
                    <FileText size={14} /> Buka Quotation
                  </button>
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: 24 }}>
                  <div style={{ color: '#94a3b8', marginBottom: 12 }}>Belum ada quotation terhubung</div>
                  {canUpdate && (
                    <button className="erp-btn erp-btn-primary" onClick={() => router.push(`/crm/quotations/create?opportunity_id=${id}`)}>
                      <Plus size={14} /> Buat Quotation
                    </button>
                  )}
                </div>
              )
            )}

            {tab === 'history' && (
              history.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Belum ada perubahan tahap</div>
              ) : (
                <div style={{ position: 'relative', paddingLeft: 20 }}>
                  <div style={{ position: 'absolute', left: 5, top: 4, bottom: 4, width: 2, background: 'var(--erp-border, #e2e8f0)' }} />
                  {history.map((h: any, i: number) => (
                    <div key={h.id || i} style={{ position: 'relative', paddingBottom: 16 }}>
                      <div style={{ position: 'absolute', left: -19, top: 4, width: 10, height: 10, borderRadius: 5, background: 'var(--erp-brand, #2563eb)' }} className="dark-keep-bg" />
                      <div style={{ fontSize: 13, fontWeight: 700 }}>
                        {h.from_stage_name || '—'} → <span style={{ color: h.to_stage_color || 'inherit' }}>{h.to_stage_name || '—'}</span>
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>
                        {fmtDateTime(h.changed_at)} {h.changed_by_name ? `· oleh ${h.changed_by_name}` : ''}
                        {h.duration_in_stage != null && ` · durasi di tahap sebelumnya: ${fmtDuration(h.duration_in_stage)}`}
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {tab === 'notes' && (
              notes.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>Belum ada catatan</div>
              ) : (
                notes.map((n: any) => (
                  <div key={n.id} className="erp-card" style={{ padding: 14, marginBottom: 10 }}>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 6 }}>{n.created_by_name || 'Sistem'} · {fmtDateTime(n.created_at)}</div>
                    <div style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>{n.content || n.body}</div>
                  </div>
                ))
              )
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ width: 260, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <User size={12} /> Kontak
            </div>
            {contactInfo ? (
              <>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{contactInfo.first_name} {contactInfo.last_name || ''}</div>
                <div style={{ fontSize: 11.5, color: '#64748b', marginBottom: 8 }}>{contactInfo.job_title || '-'}</div>
                <div style={{ fontSize: 12 }}>{contactInfo.email || '-'}</div>
                <div style={{ fontSize: 12 }}>{contactInfo.phone || '-'}</div>
                <button className="erp-btn" style={{ marginTop: 10, width: '100%', justifyContent: 'center' }}
                  onClick={() => router.push(`/crm/contacts/${contactInfo.id}`)}>Buka Kontak</button>
              </>
            ) : <div style={{ fontSize: 12, color: '#94a3b8' }}>Tidak ada kontak terhubung</div>}
          </div>

          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Building2 size={12} /> Perusahaan
            </div>
            {companyInfo ? (
              <>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{companyInfo.name}</div>
                <div style={{ fontSize: 11.5, color: '#64748b', marginBottom: 8 }}>{companyInfo.website || '-'}</div>
                <div style={{ fontSize: 12 }}>{companyInfo.email || '-'}</div>
                <div style={{ fontSize: 12 }}>{companyInfo.phone || '-'}</div>
                <button className="erp-btn" style={{ marginTop: 10, width: '100%', justifyContent: 'center' }}
                  onClick={() => router.push(`/crm/companies/${companyInfo.id}`)}>Buka Perusahaan</button>
              </>
            ) : <div style={{ fontSize: 12, color: '#94a3b8' }}>Tidak ada perusahaan terhubung</div>}
          </div>

          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontSize: 11.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
              <GitCompareArrows size={12} /> Deal Serupa
            </div>
            {similar.length === 0 ? (
              <div style={{ fontSize: 12, color: '#94a3b8' }}>Tidak ada deal lain di perusahaan ini</div>
            ) : similar.map((s: any) => (
              <div key={s.id} onClick={() => router.push(`/crm/opportunities/${s.id}`)}
                style={{ padding: '8px 0', borderBottom: '1px solid var(--erp-border, #f1f5f9)', cursor: 'pointer' }}>
                <div style={{ fontSize: 12, fontWeight: 700 }}>{s.name}</div>
                <div style={{ fontSize: 11, color: '#64748b' }}>{fmtRp(s.expected_revenue)} · {s.stage_name || '-'}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Lost modal */}
      {showLost && (
        <div className="erp-overlay" onClick={e => e.target === e.currentTarget && setShowLost(false)}>
          <div className="erp-modal" style={{ width: 440, padding: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 16 }}>Tandai Deal LOST</div>
            <div className="erp-field" style={{ marginBottom: 12 }}>
              <label className="erp-label">Alasan Kalah</label>
              <select className="erp-select" value={lostForm.lost_reason_id} onChange={e => setLostForm(f => ({ ...f, lost_reason_id: e.target.value }))}>
                <option value="">-- Pilih Alasan --</option>
                {lostReasons.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div className="erp-field" style={{ marginBottom: 12 }}>
              <label className="erp-label">Kompetitor</label>
              <input className="erp-input" value={lostForm.lost_competitor}
                onChange={e => setLostForm(f => ({ ...f, lost_competitor: e.target.value }))}
                placeholder="Nama kompetitor yang menang" />
            </div>
            <div className="erp-field" style={{ marginBottom: 16 }}>
              <label className="erp-label">Catatan</label>
              <textarea className="erp-textarea" rows={3} value={lostForm.notes}
                onChange={e => setLostForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="erp-btn" onClick={() => setShowLost(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" style={{ background: '#dc2626' }} onClick={markLost} disabled={busy}>
                {busy ? 'Memproses...' : 'Tandai LOST'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit drawer */}
      {showEdit && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowEdit(false)}>
          <div className="erp-drawer" style={{ width: 560 }}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title">Edit Deal</span>
              <button className="erp-btn-icon" onClick={() => setShowEdit(false)}>×</button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-field" style={{ marginBottom: 12 }}>
                <label className="erp-label">Nama Deal</label>
                <input className="erp-input" value={editForm.name || ''} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Nilai Deal</label>
                  <input className="erp-input" type="number" value={editForm.expected_revenue || ''} onChange={e => setEditForm(f => ({ ...f, expected_revenue: e.target.value as any }))} />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Target Close</label>
                  <input className="erp-input" type="date" value={editForm.expected_close_date || ''} onChange={e => setEditForm(f => ({ ...f, expected_close_date: e.target.value }))} />
                </div>
              </div>
              <div className="erp-field" style={{ marginBottom: 12 }}>
                <label className="erp-label">Tipe Deal</label>
                <select className="erp-select" value={editForm.deal_type || 'product'} onChange={e => setEditForm(f => ({ ...f, deal_type: e.target.value }))}>
                  {Object.entries(DEAL_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">Deskripsi</label>
                <textarea className="erp-textarea" rows={4} value={editForm.description || ''} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))} />
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowEdit(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={saveEdit} disabled={savingEdit}>{savingEdit ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Add activity modal */}
      {showAddActivity && (
        <div className="erp-overlay" onClick={e => e.target === e.currentTarget && setShowAddActivity(false)}>
          <div className="erp-modal" style={{ width: 480, padding: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 16 }}>Tambah Aktivitas</div>
            <div className="erp-form-row">
              <div className="erp-field">
                <label className="erp-label">Jenis</label>
                <select className="erp-select" value={actForm.type} onChange={e => setActForm(f => ({ ...f, type: e.target.value }))}>
                  {['call', 'email', 'meeting', 'demo', 'note', 'task', 'follow_up'].map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="erp-field">
                <label className="erp-label">Jatuh Tempo</label>
                <input className="erp-input" type="datetime-local" value={actForm.due_date} onChange={e => setActForm(f => ({ ...f, due_date: e.target.value }))} />
              </div>
            </div>
            <div className="erp-field" style={{ marginBottom: 12 }}>
              <label className="erp-label">Subjek *</label>
              <input className="erp-input" value={actForm.subject} onChange={e => setActForm(f => ({ ...f, subject: e.target.value }))} />
            </div>
            <div className="erp-field" style={{ marginBottom: 16 }}>
              <label className="erp-label">Deskripsi</label>
              <textarea className="erp-textarea" rows={3} value={actForm.description} onChange={e => setActForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="erp-btn" onClick={() => setShowAddActivity(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={addActivity} disabled={savingActivity}>
                {savingActivity ? 'Menyimpan...' : 'Simpan Aktivitas'}
              </button>
            </div>
          </div>
        </div>
      )}

      <CrmConfirmModal
        isOpen={showWonConfirm}
        onClose={() => setShowWonConfirm(false)}
        onConfirm={handleConfirmWon}
        title="Tandai WON"
        message={`Tandai deal "${deal?.name}" sebagai WON?`}
        confirmText="Tandai WON 🎉"
        type="primary"
        loading={busy}
      />
    </div>
  );
}
