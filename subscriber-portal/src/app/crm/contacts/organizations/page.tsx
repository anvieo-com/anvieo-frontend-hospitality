'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api, apiErrorMessage } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import {
  Building2,
  Plus,
  Search,
  MapPin,
  ChevronRight,
  RefreshCw,
  Globe,
  Briefcase,
} from 'lucide-react';

const EMPTY_FORM = { name: '', industry: '', address: '', city: '', website: '' };

export default function OrganizationsListPage() {
  const { canCreate, canUpdate, canDelete } = useCrmPerm('organizations');

  const [loading, setLoading] = useState(true);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  // Drawer
  const [showDrawer, setShowDrawer] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchOrganizations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/contacts/organizations');
      setOrganizations(res?.data || res?.items || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat daftar organisasi', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrganizations();
  }, [fetchOrganizations]);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const street = formData.address.trim();
      const city = formData.city.trim();
      await api.post('/crm/contacts/organizations', {
        name: formData.name,
        industry: formData.industry.trim() || null,
        website: formData.website.trim() || null,
        // Server menyimpan alamat sebagai objek, bukan teks
        address: { ...(street && { street }), ...(city && { city }) },
      });
      notify('Perusahaan / Organisasi berhasil ditambahkan');
      setShowDrawer(false);
      setFormData(EMPTY_FORM);
      fetchOrganizations();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal menambahkan organisasi'), false);
    } finally {
      setSaving(false);
    }
  };

  const filtered = organizations.filter((o) => {
    if (search) {
      const q = search.toLowerCase();
      const matchName = o.name?.toLowerCase().includes(q);
      const matchCity = o.address?.city?.toLowerCase().includes(q);
      return matchName || matchCity;
    }
    return true;
  });

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Daftar Organisasi..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Organizations & Corporates</div>
          <div className="erp-topbar-sub">
            Manajemen akun perusahaan, instansi BUMN/Kementerian, dan agregasi deals kontrak
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canCreate && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={() => setShowDrawer(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={14} /> Tambah Organisasi
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* Search */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="erp-input"
              placeholder="Cari nama perusahaan atau kota..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 280 }}
            />
          </div>
          <button type="button" className="erp-btn-icon" onClick={fetchOrganizations} title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>

        {/* Table */}
        <div className="erp-card" style={{ padding: 16 }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nama Perusahaan / Organisasi</th>
                <th>Industri / Sektor</th>
                <th>Kota / Lokasi</th>
                <th>Situs Web</th>
                <th style={{ textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((org) => (
                <tr key={org.id}>
                  <td>
                    <Link href={`/crm/contacts/organizations/${org.id}`} style={{ fontWeight: 600, color: 'var(--brand, #2563eb)' }}>
                      {org.name}
                    </Link>
                  </td>
                  <td>{org.industry || '-'}</td>
                  <td>{org.address?.city || '-'}</td>
                  <td>
                    {org.website ? (
                      <a href={org.website} target="_blank" rel="noreferrer" style={{ color: 'var(--brand)', fontSize: 12 }}>
                        {org.website}
                      </a>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <Link href={`/crm/contacts/organizations/${org.id}`} className="erp-btn-icon">
                      <ChevronRight size={14} />
                    </Link>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && !loading && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>
                    Tidak ada organisasi yang sesuai filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Drawer Create Organization */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && !saving && setShowDrawer(false)}>
          <div className="erp-drawer" style={{ width: 480 }}>
            <div className="erp-drawer-header">
              <div className="erp-drawer-title">Tambah Organisasi / Perusahaan Baru</div>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)} disabled={saving}>
                &times;
              </button>
            </div>
            <form onSubmit={handleCreateOrg}>
              <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Nama Perusahaan / Instansi *</label>
                  <input
                    className="erp-input"
                    placeholder="PT Telkom Indonesia (Persero) Tbk"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Industri / Sektor</label>
                  <input
                    className="erp-input"
                    placeholder="Telekomunikasi / BUMN"
                    value={formData.industry}
                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                  />
                </div>
                <div>
                  <label className="erp-label">Kota</label>
                  <input
                    className="erp-input"
                    placeholder="Jakarta Pusat"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  />
                </div>
                <div>
                  <label className="erp-label">Alamat Kantor</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="Jl. Japati No. 1..."
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>
                <div>
                  <label className="erp-label">Situs Web</label>
                  <input
                    className="erp-input"
                    placeholder="https://telkom.co.id"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)} disabled={saving}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Organisasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
