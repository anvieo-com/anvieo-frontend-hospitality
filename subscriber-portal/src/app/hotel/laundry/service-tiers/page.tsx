'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Zap, Plus, RefreshCw, Search, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Save, Check, Clock, Percent, Eye
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface ServiceTierType {
  id: string;
  alias: string;
  tier_name: string;
  extra_charge_percent: number;
  turnaround_hours: number | null;
  is_default: boolean;
  is_active: boolean;
}

export default function HotelServiceTiersPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  const [tiers, setTiers] = useState<ServiceTierType[]>([]);
  const [search, setSearch] = useState('');

  // View modal
  const [viewTier, setViewTier] = useState<ServiceTierType | null>(null);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [alias, setAlias] = useState('');
  const [tierName, setTierName] = useState('');
  const [extraPercent, setExtraPercent] = useState<number>(0);
  const [turnaroundHours, setTurnaroundHours] = useState<number | ''>(24);
  const [isDefault, setIsDefault] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // Delete confirm
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchTiers = async () => {
    setLoading(true);
    try {
      const data = await api.get('/hotel/laundry/service-tiers');
      setTiers(data || []);
    } catch (err: any) {
      console.error('Failed to load service tiers:', err);
      notify(err?.message || 'Gagal memuat daftar hotel service tiers.', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTiers();
  }, []);

  const filtered = useMemo(() => {
    return tiers.filter(t => {
      return search === '' ||
        t.tier_name.toLowerCase().includes(search.toLowerCase()) ||
        t.alias.toLowerCase().includes(search.toLowerCase());
    });
  }, [tiers, search]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setAlias('');
    setTierName('');
    setExtraPercent(0);
    setTurnaroundHours(24);
    setIsDefault(false);
    setIsActive(true);
    setShowModal(true);
  };

  const handleOpenEdit = (t: ServiceTierType) => {
    setEditingId(t.id);
    setAlias(t.alias);
    setTierName(t.tier_name);
    setExtraPercent(t.extra_charge_percent);
    setTurnaroundHours(t.turnaround_hours ?? '');
    setIsDefault(t.is_default);
    setIsActive(t.is_active);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alias.trim() || !tierName.trim()) {
      notify('Alias kode dan Nama Layanan Tier wajib diisi.', false);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        alias: alias.trim().toUpperCase(),
        tier_name: tierName.trim(),
        extra_charge_percent: Number(extraPercent) || 0,
        turnaround_hours: turnaroundHours === '' ? null : Number(turnaroundHours),
        is_default: isDefault,
        is_active: isActive
      };

      if (editingId) {
        await api.put(`/hotel/laundry/service-tiers/${editingId}`, payload);
        notify('Service Tier berhasil diperbarui.');
      } else {
        await api.post('/hotel/laundry/service-tiers', payload);
        notify('Service Tier baru berhasil ditambahkan.');
      }
      setShowModal(false);
      fetchTiers();
    } catch (err: any) {
      console.error('Failed to save service tier:', err);
      notify(err?.message || 'Gagal menyimpan service tier.', false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await api.delete(`/hotel/laundry/service-tiers/${deleteId}`);
      notify('Service Tier berhasil dihapus.');
      setDeleteId(null);
      fetchTiers();
    } catch (err: any) {
      console.error('Failed to delete service tier:', err);
      notify(err?.message || 'Gagal menghapus service tier. Pastikan tidak sedang digunakan oleh order laundry.', false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="erp-page relative flex flex-col h-full overflow-hidden bg-slate-900 text-slate-100">
      <LoadingOverlay loading={loading} text="Memuat Hotel Service Tiers..." />

      {/* Pinned Topbar */}
      <div className="erp-topbar flex-shrink-0 flex items-center justify-between px-6 py-4 bg-slate-800 border-b border-slate-700">
        <div>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" />
            <h1 className="text-xl font-bold text-white tracking-wide">Hotel Services (Surcharge Tiers)</h1>
            <span className="chip text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded">
              Kecepatan & Surcharge
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Konfigurasi kecepatan pengerjaan laundry (Regular, Half Day, Express) beserta persentase biaya tambahan (surcharge %)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchTiers}
            className="erp-btn flex items-center gap-1.5 px-3 py-1.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-medium border border-slate-600 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            onClick={handleOpenCreate}
            className="erp-btn flex items-center gap-1.5 px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shadow-sm transition"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Service Tier
          </button>
        </div>
      </div>

      {/* Toast Alert */}
      {toast && (
        <div
          className={`mx-6 mt-4 p-3 rounded text-sm flex items-center gap-2 border transition ${
            toast.ok
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
              : 'bg-rose-500/10 text-rose-300 border-rose-500/20'
          }`}
        >
          {toast.ok ? <CheckCircle className="w-4 h-4 flex-shrink-0" /> : <AlertCircle className="w-4 h-4 flex-shrink-0" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Main Scroll Content */}
      <div className="erp-scroll flex-1 overflow-y-auto p-6 space-y-6">
        {/* Info Card */}
        <div className="erp-card bg-slate-800/60 border border-slate-700/80 rounded-lg p-4 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-200">Kalkulasi Otomatis Surcharge Order</div>
              <div className="text-xs text-slate-400">
                Setiap order Guest Laundry akan menghitung subtotal tambahan sesuai tier yang dipilih oleh tamu saat intake.
              </div>
            </div>
          </div>
          <div className="w-full md:w-72">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari tier atau kode..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded text-xs text-slate-200 focus:outline-none focus:border-amber-500 transition"
              />
            </div>
          </div>
        </div>

        {/* Table Card */}
        <div className="erp-card bg-slate-800 border border-slate-700 rounded-lg overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="erp-table w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900/60 text-slate-400 border-b border-slate-700">
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider">Kode & Nama Service Tier</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider">Surcharge & Durasi Layanan</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider text-center">Status & Default</th>
                  <th className="px-4 py-3 font-semibold uppercase tracking-wider text-center" style={{ width: 195, whiteSpace: 'nowrap' }}>Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/60">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                      {search ? 'Tidak ada service tier yang cocok dengan pencarian.' : 'Belum ada data service tier.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map(t => (
                    <tr key={t.id} className="hover:bg-slate-700/30 transition">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 text-xs">
                            {t.alias}
                          </span>
                          <span className="font-medium text-slate-200">{t.tier_name}</span>
                          {t.is_default && (
                            <span className="text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.5 rounded">
                              DEFAULT
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-semibold text-xs">
                            {t.extra_charge_percent > 0 ? (
                              <span className="text-amber-400">+{t.extra_charge_percent}%</span>
                            ) : (
                              <span className="text-slate-400">0% (Normal)</span>
                            )}
                          </span>
                          <span className="text-slate-500">|</span>
                          {t.turnaround_hours ? (
                            <span className="inline-flex items-center gap-1 text-slate-300 bg-slate-700/50 px-2 py-0.5 rounded text-[11px]">
                              <Clock className="w-3 h-3 text-slate-400" />
                              {t.turnaround_hours} Jam
                            </span>
                          ) : (
                            <span className="text-slate-500 text-[11px]">-</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex items-center gap-2">
                          <span
                            className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded ${
                              t.is_active
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            }`}
                          >
                            {t.is_active ? 'Aktif' : 'Nonaktif'}
                          </span>
                          {t.is_default && (
                            <span className="text-[11px] text-amber-400 flex items-center gap-0.5" title="Default Intake Form">
                              <Check className="w-3 h-3" /> Auto
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center" style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: 5, justifyContent: 'center', alignItems: 'center' }}>
                          <button
                            onClick={() => setViewTier(t)}
                            title="Lihat Detail Service Tier"
                            className="erp-btn erp-btn-secondary"
                            style={{ padding: '3px 8px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <Eye className="w-3 h-3" /> View
                          </button>
                          <button
                            onClick={() => handleOpenEdit(t)}
                            title="Edit Service Tier"
                            className="erp-btn"
                            style={{ padding: '3px 8px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <Edit2 className="w-3 h-3" /> Edit
                          </button>
                          <button
                            onClick={() => setDeleteId(t.id)}
                            title="Hapus Service Tier"
                            className="erp-btn erp-btn-danger"
                            style={{ padding: '3px 8px', fontSize: 11, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* DRAWER CREATE / EDIT SERVICE TIER (RIGHT SLIDER) */}
      {showModal && (
        <div className="erp-drawer-overlay" onClick={() => setShowModal(false)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '560px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, fontWeight: 700 }}>
                <Zap size={18} className="text-amber-400" />
                <span>{editingId ? 'Edit Service Surcharge Tier' : 'Tambah Service Surcharge Tier Baru'}</span>
              </div>
              <button className="erp-drawer-close" onClick={() => setShowModal(false)} title="Tutup Slider">&times;</button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body" style={{ overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">
                      Kode / Alias <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      type="text"
                      className="erp-input"
                      required
                      placeholder="e.g. REG, EXP, URG"
                      value={alias}
                      onChange={e => setAlias(e.target.value.toUpperCase())}
                      style={{ fontFamily: 'monospace', textTransform: 'uppercase' }}
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">
                      Surcharge (%) <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type="number"
                        className="erp-input"
                        required
                        min={0}
                        step={0.5}
                        placeholder="0"
                        value={extraPercent}
                        onChange={e => setExtraPercent(parseFloat(e.target.value) || 0)}
                        style={{ paddingRight: 30, fontFamily: 'monospace' }}
                      />
                      <Percent size={14} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
                    </div>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">
                    Nama Service Tier <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    type="text"
                    className="erp-input"
                    required
                    placeholder="e.g. Regular Service, Express / Same Day"
                    value={tierName}
                    onChange={e => setTierName(e.target.value)}
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Estimasi Selesai (Jam)</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="number"
                      className="erp-input"
                      min={1}
                      placeholder="e.g. 24"
                      value={turnaroundHours}
                      onChange={e => setTurnaroundHours(e.target.value === '' ? '' : parseInt(e.target.value))}
                      style={{ paddingRight: 30, fontFamily: 'monospace' }}
                    />
                    <Clock size={14} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)', pointerEvents: 'none' }} />
                  </div>
                  <p style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 4 }}>
                    Digunakan untuk otomatisasi target estimasi pengembalian cucian tamu.
                  </p>
                </div>

                <div style={{ paddingTop: 10, borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                    <input
                      type="checkbox"
                      checked={isDefault}
                      onChange={e => setIsDefault(e.target.checked)}
                    />
                    <span>Jadikan <strong>Default</strong> saat formulir intake baru dibuka</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 12 }}>
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={e => setIsActive(e.target.checked)}
                    />
                    <span>Status <strong>Aktif</strong> (dapat dipilih di kasir)</span>
                  </label>
                </div>
              </div>

              <div className="erp-drawer-footer">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="erp-btn"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="erp-btn erp-btn-primary"
                  style={{ fontWeight: 700 }}
                >
                  <Save size={14} />
                  {saving ? 'Menyimpan...' : 'Simpan Service Tier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-slate-800 border border-slate-700 rounded-lg p-5 shadow-xl">
            <div className="flex items-center gap-2 text-rose-400 mb-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <h4 className="text-sm font-bold text-white">Konfirmasi Hapus</h4>
            </div>
            <p className="text-xs text-slate-300 mb-4">
              Apakah Anda yakin ingin menghapus Service Tier ini? Layanan yang sudah memiliki riwayat order tidak dapat dihapus.
            </p>
            <div className="flex justify-end gap-2">
              <button
                disabled={deleting}
                onClick={() => setDeleteId(null)}
                className="px-3 py-1.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-medium transition"
              >
                Batal
              </button>
              <button
                disabled={deleting}
                onClick={handleDelete}
                className="flex items-center gap-1 px-3 py-1.5 rounded bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER VIEW DETAIL SERVICE TIER (RIGHT SLIDER) */}
      {viewTier && (
        <div className="erp-drawer-overlay" onClick={() => setViewTier(null)} style={{ zIndex: 9999 }}>
          <div className="erp-drawer" style={{ width: '560px', maxWidth: '95vw' }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, fontWeight: 700 }}>
                <Eye size={18} className="text-amber-400" />
                <span>Detail Service Surcharge Tier</span>
              </div>
              <button className="erp-drawer-close" onClick={() => setViewTier(null)} title="Tutup Slider">&times;</button>
            </div>
            <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', padding: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase', fontWeight: 600 }}>Kode Alias</div>
                  <div style={{ fontFamily: 'monospace', fontSize: 16, fontWeight: 800, color: '#f59e0b' }}>{viewTier.alias}</div>
                </div>
                <div>
                  {viewTier.is_default ? (
                    <span className="chip chip-warning">Default Intake Form</span>
                  ) : (
                    <span className="chip chip-secondary">Standard</span>
                  )}
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)', textTransform: 'uppercase', fontWeight: 600 }}>Nama Tier Layanan</div>
                <div style={{ fontSize: 14, fontWeight: 600, marginTop: 2 }}>{viewTier.tier_name}</div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, background: 'var(--surface-hover)', padding: 12, borderRadius: 6, border: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Surcharge Ekstra</div>
                  <div style={{ fontSize: 15, fontFamily: 'monospace', fontWeight: 800, color: '#f59e0b', marginTop: 2 }}>
                    {viewTier.extra_charge_percent > 0 ? `+${viewTier.extra_charge_percent}%` : '0% (Harga Normal)'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Estimasi Selesai</div>
                  <div style={{ fontSize: 14, fontFamily: 'monospace', fontWeight: 600, marginTop: 2 }}>
                    {viewTier.turnaround_hours ? `${viewTier.turnaround_hours} Jam` : 'Fleksibel / Sesuai Antrian'}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, paddingTop: 4 }}>
                <span style={{ color: 'var(--text-sub)' }}>Status Ketersediaan Kasir:</span>
                <span className={`chip ${viewTier.is_active ? 'chip-success' : 'chip-danger'}`}>
                  {viewTier.is_active ? 'Aktif (Dapat Digunakan)' : 'Non-aktif'}
                </span>
              </div>
            </div>
            <div className="erp-drawer-footer" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <button
                type="button"
                onClick={() => {
                  const t = viewTier;
                  setViewTier(null);
                  handleOpenEdit(t);
                }}
                className="erp-btn"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Edit2 size={13} /> Edit Tier
              </button>
              <button
                type="button"
                onClick={() => setViewTier(null)}
                className="erp-btn erp-btn-secondary"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
