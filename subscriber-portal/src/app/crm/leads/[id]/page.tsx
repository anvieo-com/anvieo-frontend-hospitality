'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import ActivityQuickDrawer, { ActivityItem } from '@/components/crm/ActivityQuickDrawer';
import DocumentHubPanel, { DocumentRecord } from '@/components/crm/DocumentHubPanel';
import {
  ArrowLeft,
  Building,
  User,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
  Plus,
  RefreshCw,
  Layers,
  ChevronRight,
  ShieldAlert,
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

export default function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = React.use(params);
  const leadId = unwrappedParams.id;

  const { can, canUpdate, canConvert, canDelete } = useCrmPerm('leads');

  const [loading, setLoading] = useState(true);
  const [lead, setLead] = useState<any>(null);
  const [stages, setStages] = useState<any[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'activities' | 'documents'>('overview');

  // Activity Drawer
  const [showActivityDrawer, setShowActivityDrawer] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<ActivityItem | null>(null);

  // Convert Modal
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [dpAmount, setDpAmount] = useState('15000000');
  const [converting, setConverting] = useState(false);

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchLeadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/crm/leads/${leadId}`);
      const data = res?.data || res || {};
      setLead(data);

      // Fetch stages for this lead's pipeline
      if (data.lead_pipeline_id) {
        const stgRes = await api.get(`/crm/pipelines/${data.lead_pipeline_id}/stages`);
        setStages(stgRes?.data || stgRes || []);
      }

      // Fetch activities & documents linked to this lead
      const [actRes, docRes] = await Promise.all([
        api.get(`/crm/activities?lead_id=${leadId}`),
        api.get(`/crm/documents?entity_type=crm_leads&entity_id=${leadId}`),
      ]);
      setActivities(actRes?.data || actRes?.items || actRes || []);
      setDocuments(docRes?.data || docRes?.items || docRes || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat rincian lead', false);
    } finally {
      setLoading(false);
    }
  }, [leadId]);

  useEffect(() => {
    fetchLeadDetail();
  }, [fetchLeadDetail]);

  const handleStageChange = async (targetStageId: string) => {
    try {
      await api.put(`/crm/leads/${leadId}/stage`, { lead_pipeline_stage_id: targetStageId });
      notify('Tahapan deal berhasil diperbarui');
      fetchLeadDetail();
    } catch (err: any) {
      notify(err?.message || 'Gagal mengubah tahapan deal', false);
    }
  };

  const handleConvert = async () => {
    setConverting(true);
    try {
      const payload = {
        dp_amount: dpAmount,
        status_target: 'CONFIRMED',
        minimum_deposit: '10000000',
        subtotal: lead?.lead_value || 40000000,
        service_charge: 4000000,
        tax_pb1: 4400000,
        grand_total: 48400000,
        payment_mode: 'BANK_TRANSFER',
      };

      if (lead?.business_unit === 'banquet') {
        await api.post(`/crm/leads/${leadId}/convert-banquet`, payload);
        notify('Lead berhasil dikonversi ke Reservasi Banquet!');
      } else {
        await api.post(`/crm/leads/${leadId}/convert-frontdesk`, payload);
        notify('Lead berhasil dikonversi ke Front Desk Folio!');
      }

      setShowConvertModal(false);
      fetchLeadDetail();
    } catch (err: any) {
      notify(err?.message || 'Gagal melakukan konversi lead', false);
    } finally {
      setConverting(false);
    }
  };

  const currentStage = stages.find((s) => s.id === lead?.lead_pipeline_stage_id);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Rincian Deals..." />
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/crm/leads" className="erp-btn-icon" aria-label="Kembali ke Kanban">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="erp-topbar-title">{lead?.title || 'Detail Prospek'}</span>
              {lead?.is_rotten && (
                <span style={{ fontSize: 11, padding: '2px 6px', borderRadius: 4, background: '#fee2e2', color: '#dc2626', fontWeight: 600 }}>
                  Rotten Deal
                </span>
              )}
              {lead?.status === true && (
                <span style={{ fontSize: 11, padding: '2px 6px', borderRadius: 4, background: '#dcfce7', color: '#15803d', fontWeight: 600 }}>
                  Won / Selesai
                </span>
              )}
              {lead?.status === false && (
                <span style={{ fontSize: 11, padding: '2px 6px', borderRadius: 4, background: '#fee2e2', color: '#dc2626', fontWeight: 600 }}>
                  Lost / Gagal
                </span>
              )}
            </div>
            <div className="erp-topbar-sub">
              Nilai: <strong style={{ color: '#16a34a' }}>{fmtIDR(lead?.lead_value)}</strong> &bull; Unit:{' '}
              <strong style={{ textTransform: 'capitalize' }}>{lead?.business_unit || 'Umum'}</strong> &bull; Close:{' '}
              {lead?.expected_close_date || '-'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {canConvert && lead?.status !== true && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={() => setShowConvertModal(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <CheckCircle2 size={14} /> Konversi ke Folio / Banquet
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* Pipeline Stage Progression Breadcrumb */}
        <div className="erp-card" style={{ padding: 12, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', overflowX: 'auto', gap: 6 }}>
            {stages.map((stg, idx) => {
              const isCurrent = stg.id === lead?.lead_pipeline_stage_id;
              const isPast = stages.findIndex((s) => s.id === lead?.lead_pipeline_stage_id) > idx;

              return (
                <React.Fragment key={stg.id}>
                  <button
                    type="button"
                    onClick={() => canUpdate && handleStageChange(stg.id)}
                    disabled={!canUpdate || isCurrent}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 4,
                      fontSize: 12,
                      fontWeight: isCurrent ? 700 : 500,
                      background: isCurrent
                        ? 'var(--brand, #2563eb)'
                        : isPast
                        ? 'var(--brand-light, #eff6ff)'
                        : 'var(--surface-hover)',
                      color: isCurrent
                        ? '#ffffff'
                        : isPast
                        ? 'var(--brand, #2563eb)'
                        : 'var(--text-sub)',
                      border: '1px solid var(--border)',
                      cursor: canUpdate && !isCurrent ? 'pointer' : 'default',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {stg.name} ({stg.probability}%)
                  </button>
                  {idx < stages.length - 1 && <ChevronRight size={14} style={{ color: 'var(--text-faint)' }} />}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: 12, borderBottom: '1px solid var(--border)', marginBottom: 16 }}>
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            style={{
              padding: '8px 16px',
              fontSize: 13,
              fontWeight: 600,
              color: activeTab === 'overview' ? 'var(--brand, #2563eb)' : 'var(--text-sub)',
              borderBottom: activeTab === 'overview' ? '2px solid var(--brand, #2563eb)' : '2px solid transparent',
              background: 'transparent',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              cursor: 'pointer',
            }}
          >
            Ringkasan & Kontak
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('activities')}
            style={{
              padding: '8px 16px',
              fontSize: 13,
              fontWeight: 600,
              color: activeTab === 'activities' ? 'var(--brand, #2563eb)' : 'var(--text-sub)',
              borderBottom: activeTab === 'activities' ? '2px solid var(--brand, #2563eb)' : '2px solid transparent',
              background: 'transparent',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              cursor: 'pointer',
            }}
          >
            Aktivitas & Log ({activities.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('documents')}
            style={{
              padding: '8px 16px',
              fontSize: 13,
              fontWeight: 600,
              color: activeTab === 'documents' ? 'var(--brand, #2563eb)' : 'var(--text-sub)',
              borderBottom: activeTab === 'documents' ? '2px solid var(--brand, #2563eb)' : '2px solid transparent',
              background: 'transparent',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              cursor: 'pointer',
            }}
          >
            Dokumen & Berkas ({documents.length})
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
            {/* Info Card */}
            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-main)', marginBottom: 12 }}>
                Informasi Prospek & Acara
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                <div>
                  <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>Judul Deals:</span>
                  <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{lead?.title}</div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>Unit Bisnis:</span>
                  <div style={{ textTransform: 'capitalize' }}>{lead?.business_unit || 'Umum'}</div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>Estimasi Tamu / Pax:</span>
                  <div>{lead?.expected_pax || '-'} Orang</div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>Tanggal Acara:</span>
                  <div>
                    {lead?.event_start_date || '-'} s/d {lead?.event_end_date || '-'}
                  </div>
                </div>
                <div>
                  <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>Status Integrasi Operasional:</span>
                  <div>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 4,
                        fontSize: 11,
                        background: lead?.sync_status === 'synced' ? '#dcfce7' : '#f1f5f9',
                        color: lead?.sync_status === 'synced' ? '#15803d' : '#475569',
                        fontWeight: 600,
                      }}
                    >
                      {lead?.sync_status || 'Belum Terkonversi'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Card */}
            <div className="erp-card" style={{ padding: 16 }}>
              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-main)', marginBottom: 12 }}>
                Kontak & Perusahaan Terkait
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Building size={16} style={{ color: 'var(--brand, #2563eb)' }} />
                  <div>
                    <div style={{ fontWeight: 600 }}>{lead?.organization?.name || lead?.organization_name || 'Tidak ada organisasi'}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Perusahaan / Instansi</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <User size={16} style={{ color: 'var(--brand, #2563eb)' }} />
                  <div>
                    <div style={{ fontWeight: 600 }}>{lead?.person?.name || lead?.person_name || 'Tidak ada PIC'}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Person in Charge (PIC)</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'activities' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={() => {
                  setSelectedActivity(null);
                  setShowActivityDrawer(true);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}
              >
                <Plus size={14} /> Catat Aktivitas Baru
              </button>
            </div>
            <div className="erp-card" style={{ padding: 16 }}>
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Tipe</th>
                    <th>Judul Aktivitas</th>
                    <th>Jadwal</th>
                    <th>Lokasi</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {activities.map((a: any) => (
                    <tr key={a.id}>
                      <td style={{ textTransform: 'capitalize', fontWeight: 600 }}>{a.type}</td>
                      <td style={{ fontWeight: 600 }}>{a.title}</td>
                      <td>{a.schedule_from ? new Date(a.schedule_from).toLocaleString('id-ID') : '-'}</td>
                      <td>{a.location || '-'}</td>
                      <td>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: 4,
                            fontSize: 11,
                            background: a.is_done ? '#dcfce7' : '#fef3c7',
                            color: a.is_done ? '#15803d' : '#b45309',
                            fontWeight: 600,
                          }}
                        >
                          {a.is_done ? 'Selesai' : 'Terjadwal'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {activities.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)' }}>
                        Belum ada aktivitas yang dicatat untuk prospek ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'documents' && (
          <DocumentHubPanel
            documents={documents}
            onUploadSuccess={fetchLeadDetail}
            entityType="crm_leads"
            entityId={leadId}
            canUpload={true}
            canDelete={canDelete}
          />
        )}
      </div>

      {/* Activity Drawer */}
      <ActivityQuickDrawer
        open={showActivityDrawer}
        onClose={() => setShowActivityDrawer(false)}
        onSaved={fetchLeadDetail}
        activity={selectedActivity}
        defaultLeadId={leadId}
        defaultOrgId={lead?.organization_id}
        defaultPersonId={lead?.person_id}
      />

      {/* Convert Modal */}
      {showConvertModal && (
        <div className="erp-overlay" onClick={(e) => e.target === e.currentTarget && !converting && setShowConvertModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={18} style={{ color: '#16a34a' }} />
                <span className="erp-modal-title">Konversi ke Folio Operasional</span>
              </div>
              <button className="erp-btn-icon" onClick={() => setShowConvertModal(false)} disabled={converting}>
                &times;
              </button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="erp-label">Uang Muka / Down Payment (DP) yang Disetor (IDR) *</label>
                <input
                  type="number"
                  className="erp-input"
                  value={dpAmount}
                  onChange={(e) => setDpAmount(e.target.value)}
                  placeholder="15000000"
                  required
                />
                <span style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 4, display: 'block' }}>
                  Banquet status CONFIRMED mewajibkan DP &ge; minimum deposit (Rp 10.000.000).
                </span>
              </div>
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn" onClick={() => setShowConvertModal(false)} disabled={converting}>
                Batal
              </button>
              <button type="button" className="erp-btn erp-btn-primary" onClick={handleConvert} disabled={converting}>
                {converting ? 'Memproses...' : 'Konfirmasi Konversi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
