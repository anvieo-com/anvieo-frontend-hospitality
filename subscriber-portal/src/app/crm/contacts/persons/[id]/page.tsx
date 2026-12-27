'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, apiErrorMessage } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import OrganizationSelect from '../OrganizationSelect';
import { ArrowLeft, User, Building, Mail, Phone, ShieldAlert, Calendar, Briefcase } from 'lucide-react';

export default function PersonDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = React.use(params);
  const personId = unwrappedParams.id;
  const router = useRouter();

  const { can, canUpdate, canDelete, hasCode } = useCrmPerm('persons');
  const canAnonymize = hasCode('crm.persons.anonymize');

  const [loading, setLoading] = useState(true);
  const [person, setPerson] = useState<any>(null);
  const [leads, setLeads] = useState<any[]>([]);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchPersonDetail = useCallback(async () => {
    setLoading(true);
    try {
      const [res, leadsRes] = await Promise.all([
        api.get(`/crm/contacts/persons/${personId}`),
        api.get(`/crm/leads?person_id=${personId}`),
      ]);
      setPerson(res?.data || res || {});
      setLeads(leadsRes?.data || leadsRes?.items || leadsRes || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat detail kontak', false);
    } finally {
      setLoading(false);
    }
  }, [personId]);

  useEffect(() => {
    fetchPersonDetail();
  }, [fetchPersonDetail]);

  // null = tidak sedang mengubah perusahaan
  const [orgDraft, setOrgDraft] = useState<string | null>(null);
  const [savingOrg, setSavingOrg] = useState(false);

  const handleSaveOrg = async () => {
    setSavingOrg(true);
    try {
      const res = await api.put(`/crm/contacts/persons/${personId}`, { organization_id: orgDraft || null });
      setPerson(res?.data || res);
      setOrgDraft(null);
      notify('Perusahaan kontak berhasil disimpan');
    } catch (err) {
      notify(apiErrorMessage(err, 'Gagal menyimpan perusahaan kontak'), false);
    } finally {
      setSavingOrg(false);
    }
  };

  const handleAnonymize = async () => {
    if (!confirm('Apakah Anda yakin ingin menganonimkan data pribadi kontak ini sesuai ketentuan UU PDP? Tindakan ini tidak dapat dibatalkan.')) return;
    try {
      await api.post(`/crm/contacts/persons/${personId}/anonymize`);
      notify('Data pribadi kontak berhasil dianonimkan');
      fetchPersonDetail();
    } catch (err: any) {
      notify(err?.message || 'Gagal menganonimkan data kontak', false);
    }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Rincian Kontak..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/crm/contacts/persons" className="erp-btn-icon" aria-label="Kembali">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="erp-topbar-title">{person?.name}</span>
              {person?.is_anonymized && (
                <span style={{ fontSize: 11, padding: '2px 6px', borderRadius: 4, background: '#f1f5f9', color: '#64748b' }}>
                  Anonymized (UU PDP)
                </span>
              )}
            </div>
            <div className="erp-topbar-sub">{person?.job_title || 'Kontak Tamu / PIC'}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {canAnonymize && !person?.is_anonymized && (
            <button
              type="button"
              className="erp-btn erp-btn-danger"
              onClick={handleAnonymize}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <ShieldAlert size={14} /> Anonymize PII (UU PDP)
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 20 }}>
          {/* Contact Details */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-main)', marginBottom: 12 }}>
              Data Profil & Kontak
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              <div>
                <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>Nama Lengkap:</span>
                <div style={{ fontWeight: 600 }}>{person?.name}</div>
              </div>
              <div>
                <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>Jabatan:</span>
                <div>{person?.job_title || '-'}</div>
              </div>
              <div>
                <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>Perusahaan:</span>
                {orgDraft === null ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {person?.organization_name ? (
                      <Link href={`/crm/contacts/organizations/${person.organization_id}`} style={{ color: 'var(--brand)' }}>
                        {person.organization_name}
                      </Link>
                    ) : (
                      '-'
                    )}
                    {canUpdate && person && (
                      <button type="button" className="erp-btn" onClick={() => setOrgDraft(person.organization_id || '')}>
                        Ubah
                      </button>
                    )}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <OrganizationSelect
                      value={orgDraft}
                      onChange={setOrgDraft}
                      currentName={person?.organization_name}
                      disabled={savingOrg}
                    />
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="erp-btn erp-btn-primary" onClick={handleSaveOrg} disabled={savingOrg}>
                        {savingOrg ? 'Menyimpan...' : 'Simpan'}
                      </button>
                      <button type="button" className="erp-btn" onClick={() => setOrgDraft(null)} disabled={savingOrg}>
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div>
                <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>Email:</span>
                <div>{Array.isArray(person?.emails) ? person.emails.map((e: any) => e.value || e).join(', ') : '-'}</div>
              </div>
              <div>
                <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>Nomor Telepon:</span>
                <div>{Array.isArray(person?.contact_numbers) ? person.contact_numbers.map((e: any) => e.value || e).join(', ') : '-'}</div>
              </div>
            </div>
          </div>

          {/* Linked Deals */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-main)', marginBottom: 12 }}>
              Riwayat Deals & Prospek ({leads.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {leads.map((l: any) => (
                <div
                  key={l.id}
                  style={{
                    padding: 8,
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-hover)',
                  }}
                >
                  <Link href={`/crm/leads/${l.id}`} style={{ fontWeight: 600, fontSize: 12, color: 'var(--brand, #2563eb)' }}>
                    {l.title}
                  </Link>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>
                    Nilai: <strong>Rp {new Intl.NumberFormat('id-ID').format(Number(l.lead_value || 0))}</strong>
                  </div>
                </div>
              ))}
              {leads.length === 0 && (
                <div style={{ fontSize: 12, color: 'var(--text-faint)', padding: 12, textAlign: 'center' }}>
                  Belum ada deals yang ditautkan ke kontak ini.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
