'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Megaphone,
  Plus,
  Search,
  Calendar,
  DollarSign,
  Users,
  Target,
  RefreshCw,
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

export default function MarketingCampaignsPage() {
  const { can, canManage } = useCrmPerm('marketing');

  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    status: 'draft',
    channel: 'email',
    budget: '5000000',
  });

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/marketing/campaigns');
      setCampaigns(res?.data || res?.items || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat kampanye pemasaran', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/crm/marketing/campaigns', {
        ...formData,
        budget: Number(formData.budget),
      });
      notify('Kampanye pemasaran baru berhasil dibuat');
      setShowModal(false);
      fetchCampaigns();
    } catch (err: any) {
      notify(err?.message || 'Gagal membuat kampanye', false);
    } finally {
      setSaving(false);
    }
  };

  const filtered = campaigns.filter((c) => {
    if (search) {
      const q = search.toLowerCase();
      return c.name?.toLowerCase().includes(q) || c.subject?.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Kampanye Pemasaran..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Marketing Campaigns</div>
          <div className="erp-topbar-sub">
            Email blast, broadcast promosi banquet akhir tahun, dan pelacakan anggaran pemasaran
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canManage && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={() => setShowModal(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={14} /> Buat Kampanye
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <input
            className="erp-input"
            placeholder="Cari kampanye..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 260 }}
          />
          <button type="button" className="erp-btn-icon" onClick={fetchCampaigns} title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>

        <div className="erp-card" style={{ padding: 16 }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nama Kampanye</th>
                <th>Kanal</th>
                <th style={{ textAlign: 'right' }}>Anggaran (Budget)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{c.name}</div>
                    {c.subject && <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{c.subject}</div>}
                  </td>
                  <td>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: 'var(--surface-hover)', textTransform: 'uppercase' }}>
                      {c.channel || 'Email'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{fmtIDR(c.budget)}</td>
                  <td>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 4,
                        fontSize: 11,
                        background: c.status === 'active' ? '#dcfce7' : '#f1f5f9',
                        color: c.status === 'active' ? '#15803d' : '#475569',
                        fontWeight: 600,
                        textTransform: 'capitalize',
                      }}
                    >
                      {c.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && !loading && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>
                    Belum ada kampanye pemasaran.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="erp-overlay" onClick={() => !saving && setShowModal(false)}>
          <div className="erp-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Buat Kampanye Pemasaran Baru</div>
              <button className="erp-btn-icon" onClick={() => setShowModal(false)} disabled={saving}>&times;</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Nama Kampanye *</label>
                  <input
                    className="erp-input"
                    placeholder="Promo Paket Liburan Akhir Tahun 2026"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Subjek / Judul Pesan</label>
                  <input
                    className="erp-input"
                    placeholder="Dapatkan Diskon Spesial Booking MICE Hingga 25%"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  />
                </div>
                <div>
                  <label className="erp-label">Kanal Promosi</label>
                  <select
                    className="erp-select"
                    value={formData.channel}
                    onChange={(e) => setFormData({ ...formData, channel: e.target.value })}
                  >
                    <option value="email">Email Newsletter</option>
                    <option value="whatsapp">WhatsApp Broadcast</option>
                    <option value="event">Pameran / Event</option>
                  </select>
                </div>
                <div>
                  <label className="erp-label">Anggaran Promosi (IDR)</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={formData.budget}
                    onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setShowModal(false)} disabled={saving}>Batal</button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Kampanye'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
