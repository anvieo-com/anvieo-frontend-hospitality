'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import KanbanBoard, { KanbanLeadItem, KanbanStage } from '@/components/crm/KanbanBoard';
import {
  UserPlus,
  LayoutGrid,
  List,
  Search,
  Filter,
  Layers,
  Building,
  User,
  Plus,
  RefreshCw,
  AlertCircle,
  Calendar,
  DollarSign,
  CheckCircle2,
} from 'lucide-react';

const fmtIDR = (val?: number | string | null) => {
  if (val === null || val === undefined) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(val));
};

export default function LeadsPipelinePage() {
  const router = useRouter();
  const { canCreate, canUpdate, canConvert } = useCrmPerm('leads');

  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [pipelines, setPipelines] = useState<any[]>([]);
  const [selectedPipelineId, setSelectedPipelineId] = useState<string>('');
  const [stages, setStages] = useState<KanbanStage[]>([]);
  const [leads, setLeads] = useState<KanbanLeadItem[]>([]);
  const [search, setSearch] = useState('');
  const [filterRottenOnly, setFilterRottenOnly] = useState(false);

  // New Lead Drawer
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [savingLead, setSavingLead] = useState(false);
  const [newLead, setNewLead] = useState({
    title: '',
    lead_value: '50000000',
    business_unit: 'banquet',
    expected_close_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    organization_name: '',
    person_name: '',
    lead_pipeline_stage_id: '',
  });

  // Convert Modal
  const [convertingLead, setConvertingLead] = useState<KanbanLeadItem | null>(null);
  const [dpAmount, setDpAmount] = useState('10000000');
  const [converting, setConverting] = useState(false);

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  // 1. Fetch Pipelines
  const fetchPipelines = useCallback(async () => {
    try {
      const res = await api.get('/crm/pipelines');
      const list = res?.data || res || [];
      setPipelines(list);
      if (list.length > 0 && !selectedPipelineId) {
        setSelectedPipelineId(list[0].id);
      }
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat pipeline', false);
    }
  }, [selectedPipelineId]);

  // 2. Fetch Stages and Leads for Selected Pipeline
  const fetchLeadsAndStages = useCallback(async () => {
    if (!selectedPipelineId) return;
    setLoading(true);
    try {
      const [stagesRes, leadsRes] = await Promise.all([
        api.get(`/crm/pipelines/${selectedPipelineId}/stages`),
        api.get(`/crm/leads?lead_pipeline_id=${selectedPipelineId}`),
      ]);

      const stgList: KanbanStage[] = stagesRes?.data || stagesRes || [];
      const ldList: KanbanLeadItem[] = (leadsRes?.data || leadsRes?.items || leadsRes || []).map((l: any) => ({
        id: l.id,
        title: l.title,
        lead_value: l.lead_value,
        lead_pipeline_stage_id: l.lead_pipeline_stage_id,
        organization_name: l.organization?.name || l.organization_name,
        person_name: l.person?.name || l.person_name,
        expected_close_date: l.expected_close_date,
        stage_entered_at: l.stage_entered_at,
        is_rotten: !!l.is_rotten,
        business_unit: l.business_unit,
        status: l.status,
      }));

      setStages(stgList);
      setLeads(ldList);
      if (stgList.length > 0) {
        setNewLead((prev) => ({ ...prev, lead_pipeline_stage_id: stgList[0].id }));
      }
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat tahapan dan leads', false);
    } finally {
      setLoading(false);
    }
  }, [selectedPipelineId]);

  useEffect(() => {
    fetchPipelines();
  }, [fetchPipelines]);

  useEffect(() => {
    fetchLeadsAndStages();
  }, [fetchLeadsAndStages]);

  // Move Stage Handler
  const handleMoveStage = async (leadId: string, targetStageId: string) => {
    try {
      await api.put(`/crm/leads/${leadId}/stage`, {
        lead_pipeline_stage_id: targetStageId,
      });
      // Optimistic update
      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, lead_pipeline_stage_id: targetStageId } : l))
      );
      notify('Tahapan deal berhasil dipindahkan');
    } catch (err: any) {
      notify(err?.message || 'Gagal memindahkan tahapan deal', false);
      fetchLeadsAndStages();
    }
  };

  // Create Lead Submit
  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLead(true);
    try {
      await api.post('/crm/leads', {
        ...newLead,
        lead_pipeline_id: selectedPipelineId,
        lead_value: Number(newLead.lead_value),
        base_lead_value: Number(newLead.lead_value),
      });
      notify('Lead baru berhasil ditambahkan');
      setShowCreateModal(false);
      fetchLeadsAndStages();
    } catch (err: any) {
      notify(err?.message || 'Gagal membuat lead', false);
    } finally {
      setSavingLead(false);
    }
  };

  // Convert Won Lead
  const handleConfirmConvert = async () => {
    if (!convertingLead) return;
    setConverting(true);
    try {
      const payload = {
        dp_amount: dpAmount,
        status_target: 'CONFIRMED',
        minimum_deposit: '10000000',
        subtotal: convertingLead.lead_value || 40000000,
        service_charge: 4000000,
        tax_pb1: 4400000,
        grand_total: 48400000,
        payment_mode: 'BANK_TRANSFER',
      };

      if (convertingLead.business_unit === 'banquet') {
        await api.post(`/crm/leads/${convertingLead.id}/convert-banquet`, payload);
        notify('Berhasil mengonversi lead ke Reservasi Banquet & Function Hall!');
      } else {
        await api.post(`/crm/leads/${convertingLead.id}/convert-frontdesk`, payload);
        notify('Berhasil mengonversi lead ke Front Desk Reservation Folio!');
      }

      setConvertingLead(null);
      fetchLeadsAndStages();
    } catch (err: any) {
      notify(err?.message || 'Gagal melakukan konversi lead', false);
    } finally {
      setConverting(false);
    }
  };

  const filteredLeads = leads.filter((l) => {
    if (filterRottenOnly && !l.is_rotten) return false;
    if (search) {
      const q = search.toLowerCase();
      const matchTitle = l.title.toLowerCase().includes(q);
      const matchOrg = l.organization_name?.toLowerCase().includes(q);
      const matchPerson = l.person_name?.toLowerCase().includes(q);
      return matchTitle || matchOrg || matchPerson;
    }
    return true;
  });

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Pipeline & Prospek..." />
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}
        >
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Sales Pipeline & Deals</div>
          <div className="erp-topbar-sub">
            Kanban visual interaktif, deteksi rotten deal otomatis, dan integrasi konversi perhotelan
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {canCreate && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={() => setShowCreateModal(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={14} /> Tambah Prospek / Lead
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* Controls Bar: Pipeline Selector, View Toggle, Search */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            marginBottom: 16,
          }}
        >
          {/* Pipeline Switcher */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={16} style={{ color: 'var(--brand, #2563eb)' }} />
            <select
              className="erp-select"
              value={selectedPipelineId}
              onChange={(e) => setSelectedPipelineId(e.target.value)}
              style={{ fontWeight: 600, minWidth: 220 }}
            >
              {pipelines.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.is_default ? '(Default)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Search & Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ position: 'relative' }}>
              <input
                className="erp-input"
                placeholder="Cari lead, perusahaan, kontak..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ paddingLeft: 30, width: 260 }}
              />
              <Search size={14} style={{ position: 'absolute', left: 9, top: 10, color: 'var(--text-faint)' }} />
            </div>

            <button
              type="button"
              className={`erp-btn ${filterRottenOnly ? 'erp-btn-primary' : ''}`}
              onClick={() => setFilterRottenOnly(!filterRottenOnly)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}
            >
              <AlertCircle size={14} /> Rotten Deals
            </button>

            {/* View Mode Toggle */}
            <div style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: 6, overflow: 'hidden' }}>
              <button
                type="button"
                className="erp-btn-icon"
                onClick={() => setViewMode('kanban')}
                style={{
                  background: viewMode === 'kanban' ? 'var(--brand-light, #eff6ff)' : 'transparent',
                  color: viewMode === 'kanban' ? 'var(--brand, #2563eb)' : 'var(--text-sub)',
                  borderRadius: 0,
                  padding: '6px 10px',
                }}
                title="Tampilan Kanban"
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                className="erp-btn-icon"
                onClick={() => setViewMode('list')}
                style={{
                  background: viewMode === 'list' ? 'var(--brand-light, #eff6ff)' : 'transparent',
                  color: viewMode === 'list' ? 'var(--brand, #2563eb)' : 'var(--text-sub)',
                  borderRadius: 0,
                  padding: '6px 10px',
                }}
                title="Tampilan List / Tabel"
              >
                <List size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* View Mode Component */}
        {viewMode === 'kanban' ? (
          <KanbanBoard
            stages={stages}
            leads={filteredLeads}
            onMoveStage={canUpdate ? handleMoveStage : undefined}
            onLeadClick={(lead) => router.push(`/crm/leads/${lead.id}`)}
            onConvertClick={canConvert ? (lead) => setConvertingLead(lead) : undefined}
            loading={loading}
          />
        ) : (
          <div className="erp-card" style={{ padding: 16 }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Judul Lead / Deals</th>
                  <th>Perusahaan / Tamu</th>
                  <th>Unit Bisnis</th>
                  <th>Tahapan Pipeline</th>
                  <th style={{ textAlign: 'right' }}>Nilai Deals</th>
                  <th>Target Closing</th>
                  <th style={{ textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <Link href={`/crm/leads/${l.id}`} style={{ fontWeight: 600, color: 'var(--brand, #2563eb)' }}>
                        {l.title}
                      </Link>
                      {l.is_rotten && (
                        <span style={{ marginLeft: 6, fontSize: 10, padding: '1px 5px', borderRadius: 3, background: '#fee2e2', color: '#dc2626', fontWeight: 600 }}>
                          Rotten
                        </span>
                      )}
                    </td>
                    <td>{l.organization_name || l.person_name || '-'}</td>
                    <td style={{ textTransform: 'capitalize' }}>{l.business_unit || 'Umum'}</td>
                    <td>
                      {stages.find((s) => s.id === l.lead_pipeline_stage_id)?.name || '-'}
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: '#16a34a' }}>
                      {fmtIDR(l.lead_value)}
                    </td>
                    <td>{l.expected_close_date || '-'}</td>
                    <td style={{ textAlign: 'center' }}>
                      <Link href={`/crm/leads/${l.id}`} className="erp-btn-icon">
                        Detail
                      </Link>
                    </td>
                  </tr>
                ))}
                {filteredLeads.length === 0 && !loading && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>
                      Tidak ada prospek yang sesuai filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah Lead */}
      {showCreateModal && (
        <div className="erp-overlay" onClick={(e) => e.target === e.currentTarget && !savingLead && setShowCreateModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Tambah Prospek / Lead Baru</div>
              <button className="erp-btn-icon" onClick={() => setShowCreateModal(false)} disabled={savingLead}>
                &times;
              </button>
            </div>
            <form onSubmit={handleCreateLead}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Judul Acara / Deals *</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Gala Dinner Bank Mandiri 2026"
                    value={newLead.title}
                    onChange={(e) => setNewLead({ ...newLead, title: e.target.value })}
                    required
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="erp-label">Unit Bisnis</label>
                    <select
                      className="erp-select"
                      value={newLead.business_unit}
                      onChange={(e) => setNewLead({ ...newLead, business_unit: e.target.value })}
                    >
                      <option value="banquet">Banquet & MICE</option>
                      <option value="hotel">Rooms / Front Desk</option>
                      <option value="fnb">Food & Beverage</option>
                      <option value="corporate">Corporate Contract</option>
                    </select>
                  </div>
                  <div>
                    <label className="erp-label">Tahapan Awal</label>
                    <select
                      className="erp-select"
                      value={newLead.lead_pipeline_stage_id}
                      onChange={(e) => setNewLead({ ...newLead, lead_pipeline_stage_id: e.target.value })}
                    >
                      {stages.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.probability}%)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="erp-label">Estimasi Nilai Deals (IDR) *</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={newLead.lead_value}
                      onChange={(e) => setNewLead({ ...newLead, lead_value: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Target Tanggal Closing</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={newLead.expected_close_date}
                      onChange={(e) => setNewLead({ ...newLead, expected_close_date: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowCreateModal(false)} disabled={savingLead}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={savingLead}>
                  {savingLead ? 'Menyimpan...' : 'Simpan Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konversi Lead ke Operasional Folio / Banquet */}
      {convertingLead && (
        <div className="erp-overlay" onClick={(e) => e.target === e.currentTarget && !converting && setConvertingLead(null)}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={18} style={{ color: '#16a34a' }} />
                <span className="erp-modal-title">Konversi Lead ke Operasional Hotel</span>
              </div>
              <button className="erp-btn-icon" onClick={() => setConvertingLead(null)} disabled={converting}>
                &times;
              </button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ padding: 10, borderRadius: 6, background: 'var(--surface-hover)', border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-main)' }}>{convertingLead.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-faint)', marginTop: 2 }}>
                  Unit: <strong>{convertingLead.business_unit}</strong> &bull; Nilai:{' '}
                  <strong style={{ color: '#16a34a' }}>{fmtIDR(convertingLead.lead_value)}</strong>
                </div>
              </div>

              <div>
                <label className="erp-label">Uang Muka / Down Payment (DP) yang Diterima *</label>
                <input
                  type="number"
                  className="erp-input"
                  value={dpAmount}
                  onChange={(e) => setDpAmount(e.target.value)}
                  placeholder="10000000"
                  required
                />
                <span style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 4, display: 'block' }}>
                  Banquet status CONFIRMED mewajibkan DP &ge; minimum deposit (Rp 10.000.000). Jika DP = 0, status
                  dibuat TENTATIVE.
                </span>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setConvertingLead(null)} disabled={converting}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleConfirmConvert} disabled={converting}>
                {converting ? 'Memproses Konversi...' : 'Konfirmasi & Terbitkan Folio'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
