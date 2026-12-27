'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { api, apiErrorMessage } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import OrganizationSelect from './OrganizationSelect';
import {
  Users,
  Plus,
  Search,
  Building,
  Mail,
  Phone,
  ShieldAlert,
  GitMerge,
  ChevronRight,
  RefreshCw,
  UserCheck,
} from 'lucide-react';

const EMPTY_FORM = { name: '', emails: '', contact_numbers: '', job_title: '', organization_id: '' };

export default function PersonsListPage() {
  const { canCreate, canUpdate, canDelete, hasCode } = useCrmPerm('persons');
  const canAnonymize = hasCode('crm.persons.anonymize');

  const [loading, setLoading] = useState(true);
  const [persons, setPersons] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [duplicates, setDuplicates] = useState<any[]>([]);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);

  // Drawer
  const [showDrawer, setShowDrawer] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchPersons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/crm/contacts/persons');
      setPersons(res?.data || res?.items || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat daftar kontak', false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPersons();
  }, [fetchPersons]);

  const handleCheckDuplicates = async () => {
    try {
      const res = await api.get('/crm/contacts/persons/duplicates');
      const dups = res?.data || res || [];
      setDuplicates(dups);
      setShowDuplicateModal(true);
    } catch (err: any) {
      notify(err?.message || 'Gagal memeriksa duplikasi', false);
    }
  };

  const handleAnonymize = async (personId: string, name: string) => {
    if (!confirm(`Apakah Anda yakin ingin menganonimkan data pribadi (UU PDP) untuk "${name}"? Tindakan ini bersifat permanen!`)) return;
    try {
      await api.post(`/crm/contacts/persons/${personId}/anonymize`);
      notify(`Data pribadi "${name}" berhasil dianonimkan (UU PDP compliant)`);
      fetchPersons();
    } catch (err: any) {
      notify(err?.message || 'Gagal menganonimkan data kontak', false);
    }
  };

  const handleCreatePerson = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/crm/contacts/persons', {
        name: formData.name,
        emails: formData.emails ? formData.emails.split(',').map((s) => ({ value: s.trim(), label: 'work' })) : [],
        contact_numbers: formData.contact_numbers
          ? formData.contact_numbers.split(',').map((s) => ({ value: s.trim(), label: 'work' }))
          : [],
        job_title: formData.job_title,
        organization_id: formData.organization_id || null,
      });
      notify('Kontak baru berhasil ditambahkan');
      setShowDrawer(false);
      setFormData(EMPTY_FORM);
      fetchPersons();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Gagal membuat kontak'), false);
    } finally {
      setSaving(false);
    }
  };

  const filtered = persons.filter((p) => {
    if (search) {
      const q = search.toLowerCase();
      const matchName = p.name?.toLowerCase().includes(q);
      const matchOrg = p.organization_name?.toLowerCase().includes(q);
      return matchName || matchOrg;
    }
    return true;
  });

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Daftar Kontak..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Persons & Guests Contacts</div>
          <div className="erp-topbar-sub">
            Buku alamat kontak tamu & PIC corporate, kepatuhan UU PDP (anonymization), dan deduplikasi
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="erp-btn"
            onClick={handleCheckDuplicates}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <GitMerge size={14} /> Cek Duplikasi
          </button>
          {canCreate && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={() => setShowDrawer(true)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={14} /> Tambah Kontak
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
              placeholder="Cari nama, email, perusahaan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 280 }}
            />
          </div>
          <button type="button" className="erp-btn-icon" onClick={fetchPersons} title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>

        {/* Table */}
        <div className="erp-card" style={{ padding: 16 }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nama Kontak</th>
                <th>Jabatan</th>
                <th>Perusahaan</th>
                <th>Email & Kontak</th>
                <th style={{ textAlign: 'center' }}>Aksi & UU PDP</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const emails = Array.isArray(p.emails) ? p.emails.map((e: any) => e.value || e).join(', ') : '-';
                const phones = Array.isArray(p.contact_numbers) ? p.contact_numbers.map((e: any) => e.value || e).join(', ') : '-';

                return (
                  <tr key={p.id}>
                    <td>
                      <Link href={`/crm/contacts/persons/${p.id}`} style={{ fontWeight: 600, color: 'var(--brand, #2563eb)' }}>
                        {p.name}
                      </Link>
                      {p.is_anonymized && (
                        <span style={{ marginLeft: 6, fontSize: 10, padding: '1px 5px', borderRadius: 3, background: '#f1f5f9', color: '#64748b' }}>
                          Anonymized (PDP)
                        </span>
                      )}
                    </td>
                    <td>{p.job_title || '-'}</td>
                    <td>{p.organization_name || '-'}</td>
                    <td>
                      <div style={{ fontSize: 12 }}>{emails}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{phones}</div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        <Link href={`/crm/contacts/persons/${p.id}`} className="erp-btn-icon" title="Detail">
                          <ChevronRight size={14} />
                        </Link>
                        {canAnonymize && !p.is_anonymized && (
                          <button
                            type="button"
                            className="erp-btn-icon"
                            onClick={() => handleAnonymize(p.id, p.name)}
                            title="Anonimkan Data Pribadi (UU PDP)"
                            style={{ color: '#dc2626' }}
                          >
                            <ShieldAlert size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && !loading && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>
                    Tidak ada kontak yang sesuai filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Drawer Create Person */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && !saving && setShowDrawer(false)}>
          <div className="erp-drawer" style={{ width: 480 }}>
            <div className="erp-drawer-header">
              <div className="erp-drawer-title">Tambah Kontak Tamu / PIC Baru</div>
              <button className="erp-btn-icon" onClick={() => setShowDrawer(false)} disabled={saving}>
                &times;
              </button>
            </div>
            <form onSubmit={handleCreatePerson}>
              <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="erp-label">Nama Lengkap *</label>
                  <input
                    className="erp-input"
                    placeholder="Bpk. Hendra Gunawan"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="erp-label">Jabatan (Job Title)</label>
                  <input
                    className="erp-input"
                    placeholder="General Manager HR / Event Director"
                    value={formData.job_title}
                    onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="erp-label">Perusahaan</label>
                  <OrganizationSelect
                    value={formData.organization_id}
                    onChange={(organization_id) => setFormData({ ...formData, organization_id })}
                    disabled={saving}
                  />
                </div>
                <div>
                  <label className="erp-label">Email (pisahkan dengan koma jika lebih dari satu)</label>
                  <input
                    type="email"
                    className="erp-input"
                    placeholder="hendra@telkom.co.id"
                    value={formData.emails}
                    onChange={(e) => setFormData({ ...formData, emails: e.target.value })}
                  />
                </div>
                <div>
                  <label className="erp-label">Nomor Telepon / WhatsApp</label>
                  <input
                    className="erp-input"
                    placeholder="081234567890"
                    value={formData.contact_numbers}
                    onChange={(e) => setFormData({ ...formData, contact_numbers: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-drawer-footer">
                <button type="button" className="erp-btn" onClick={() => setShowDrawer(false)} disabled={saving}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Kontak'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
