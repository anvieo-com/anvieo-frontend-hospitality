'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { Target, Plus, ChevronRight, Calendar, DollarSign, RefreshCw, Layers } from 'lucide-react';

const fmtIDR = (val?: number | string | null) => {
  if (val === null || val === undefined) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(val));
};

export default function SalesTargetsListPage() {
  const { can, canManage } = useCrmPerm('targets');
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // New plan form
  const [formData, setFormData] = useState({
    name: `Target Penjualan ${new Date().getFullYear()}`,
    fiscal_year: new Date().getFullYear(),
    business_unit: 'all',
    total_annual_revenue_target: '1200000000',
    distribution_pattern: 'even',
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/targets/plans');
      setPlans(res?.data || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat daftar target penjualan', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/crm/targets/plans', {
        ...formData,
        fiscal_year: Number(formData.fiscal_year),
        total_annual_revenue_target: Number(formData.total_annual_revenue_target),
      });
      notify('Target tahunan baru berhasil dibuat');
      setShowModal(false);
      fetchPlans();
    } catch (err: any) {
      notify(err?.message || 'Gagal membuat target tahunan', false);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Rencana Target..." />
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
          <div className="erp-topbar-title">Annual Sales Targets & Pacing</div>
          <div className="erp-topbar-sub">
            Penyusunan target pendapatan per unit bisnis, proration 12 bulan, dan sinkronisasi realisasi
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {canManage && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={() => setShowModal(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={14} /> Buat Target Tahunan
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div className="erp-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-main)' }}>
              Daftar Rencana Target Penjualan
            </div>
            <button
              type="button"
              className="erp-btn-icon"
              onClick={fetchPlans}
              title="Refresh"
            >
              <RefreshCw size={14} />
            </button>
          </div>

          <table className="erp-table">
            <thead>
              <tr>
                <th>Kode / Nama Rencana</th>
                <th>Tahun Fiskal</th>
                <th>Unit Bisnis</th>
                <th style={{ textAlign: 'right' }}>Target Tahunan</th>
                <th style={{ textAlign: 'center' }}>Pacing Status</th>
                <th style={{ textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((p: any) => (
                <tr key={p.id}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{p.plan_code}</div>
                  </td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                      <Calendar size={13} style={{ color: 'var(--text-faint)' }} /> {p.fiscal_year}
                    </span>
                  </td>
                  <td>
                    <span style={{ textTransform: 'capitalize', fontSize: 12 }}>
                      {p.business_unit || 'Semua Unit'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 700, color: '#16a34a' }}>
                    {fmtIDR(p.total_annual_revenue_target)}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 4,
                        fontSize: 11,
                        background: '#eff6ff',
                        color: '#2563eb',
                        fontWeight: 600,
                      }}
                    >
                      Aktif
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <Link
                      href={`/crm/targets/${p.id}`}
                      className="erp-btn erp-btn-ghost"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, padding: '4px 10px' }}
                    >
                      Buka Rincian <ChevronRight size={13} />
                    </Link>
                  </td>
                </tr>
              ))}
              {plans.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>
                    Belum ada rencana target tahunan. Klik "Buat Target Tahunan" untuk memulai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Buat Target */}
      {showModal && (
        <div className="erp-overlay" onClick={(e) => e.target === e.currentTarget && !creating && setShowModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Buat Target Penjualan Tahunan</div>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)} disabled={creating}>
                &times;
              </button>
            </div>
            <form onSubmit={handleCreatePlan}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Nama Rencana Target *</label>
                  <input
                    className="erp-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div>
                    <label className="erp-label">Tahun Fiskal *</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={formData.fiscal_year}
                      onChange={(e) => setFormData({ ...formData, fiscal_year: e.target.value as any })}
                      required
                    />
                  </div>
                  <div>
                    <label className="erp-label">Unit Bisnis</label>
                    <select
                      className="erp-select"
                      value={formData.business_unit}
                      onChange={(e) => setFormData({ ...formData, business_unit: e.target.value })}
                    >
                      <option value="all">Semua Unit (Konsolidasi)</option>
                      <option value="hotel">Rooms / Front Desk</option>
                      <option value="banquet">Banquet & MICE</option>
                      <option value="fnb">Food & Beverage</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="erp-label">Total Target Pendapatan Tahunan (IDR) *</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={formData.total_annual_revenue_target}
                    onChange={(e) => setFormData({ ...formData, total_annual_revenue_target: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Pola Distribusi 12 Bulan</label>
                  <select
                    className="erp-select"
                    value={formData.distribution_pattern}
                    onChange={(e) => setFormData({ ...formData, distribution_pattern: e.target.value })}
                  >
                    <option value="even">Rata (Bagi 12 Sama Rata)</option>
                    <option value="seasonal">Seasonal Hospitality (High Season Q2 & Q4)</option>
                  </select>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)} disabled={creating}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={creating}>
                  {creating ? 'Menyimpan...' : 'Simpan & Hitung Prorasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
