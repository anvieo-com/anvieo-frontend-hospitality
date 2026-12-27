'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import { ArrowLeft, Building2, MapPin, Globe, Users, Briefcase, Plus } from 'lucide-react';

/** Server mengirim alamat sebagai objek bebas, misalnya { city, country } */
const formatAddress = (address?: Record<string, unknown> | null): string =>
  Object.values(address || {}).filter((part) => typeof part === 'string' && part.trim()).join(', ');

export default function OrganizationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = React.use(params);
  const orgId = unwrappedParams.id;
  const router = useRouter();

  const { can, canUpdate, canDelete } = useCrmPerm('organizations');

  const [loading, setLoading] = useState(true);
  const [org, setOrg] = useState<any>(null);
  const [persons, setPersons] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchOrgDetail = useCallback(async () => {
    setLoading(true);
    try {
      const [res, prsRes, ldsRes] = await Promise.all([
        api.get(`/crm/contacts/organizations/${orgId}`),
        api.get(`/crm/contacts/persons?organization_id=${orgId}`),
        api.get(`/crm/leads?organization_id=${orgId}`),
      ]);
      setOrg(res?.data || res || {});
      setPersons(prsRes?.data || prsRes?.items || prsRes || []);
      setLeads(ldsRes?.data || ldsRes?.items || ldsRes || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat rincian organisasi', false);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    fetchOrgDetail();
  }, [fetchOrgDetail]);

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Rincian Perusahaan..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/crm/contacts/organizations" className="erp-btn-icon" aria-label="Kembali">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div className="erp-topbar-title">{org?.name}</div>
            <div className="erp-topbar-sub">
              Sektor: {org?.industry || 'Umum'} &bull; Kota: {org?.address?.city || '-'}
            </div>
          </div>
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 20 }}>
          {/* Org Info */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-main)', marginBottom: 12 }}>
              Profil Perusahaan
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              <div>
                <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>Nama Instansi:</span>
                <div style={{ fontWeight: 600 }}>{org?.name}</div>
              </div>
              <div>
                <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>Alamat Kantor:</span>
                <div>{formatAddress(org?.address) || '-'}</div>
              </div>
              <div>
                <span style={{ color: 'var(--text-faint)', fontSize: 11 }}>Website:</span>
                <div>
                  {org?.website ? (
                    <a href={org.website} target="_blank" rel="noreferrer" style={{ color: 'var(--brand)' }}>
                      {org.website}
                    </a>
                  ) : (
                    '-'
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Linked Persons */}
          <div className="erp-card" style={{ padding: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-main)', marginBottom: 12 }}>
              Daftar Kontak PIC ({persons.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {persons.map((p) => (
                <div
                  key={p.id}
                  style={{
                    padding: 8,
                    borderRadius: 4,
                    border: '1px solid var(--border)',
                    background: 'var(--surface-hover)',
                  }}
                >
                  <Link href={`/crm/contacts/persons/${p.id}`} style={{ fontWeight: 600, fontSize: 12, color: 'var(--brand, #2563eb)' }}>
                    {p.name}
                  </Link>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{p.job_title || 'PIC'}</div>
                </div>
              ))}
              {persons.length === 0 && (
                <div style={{ fontSize: 12, color: 'var(--text-faint)', padding: 12, textAlign: 'center' }}>
                  Belum ada PIC yang terdaftar di perusahaan ini.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Linked Leads */}
        <div className="erp-card" style={{ padding: 16 }}>
          <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-main)', marginBottom: 12 }}>
            Riwayat Deals Perusahaan ({leads.length})
          </div>
          <table className="erp-table">
            <thead>
              <tr>
                <th>Judul Deals</th>
                <th>Unit Bisnis</th>
                <th style={{ textAlign: 'right' }}>Nilai Deals</th>
                <th>Target Closing</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id}>
                  <td>
                    <Link href={`/crm/leads/${l.id}`} style={{ fontWeight: 600, color: 'var(--brand, #2563eb)' }}>
                      {l.title}
                    </Link>
                  </td>
                  <td style={{ textTransform: 'capitalize' }}>{l.business_unit}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600, color: '#16a34a' }}>
                    Rp {new Intl.NumberFormat('id-ID').format(Number(l.lead_value || 0))}
                  </td>
                  <td>{l.expected_close_date || '-'}</td>
                </tr>
              ))}
              {leads.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-faint)' }}>
                    Belum ada riwayat deals untuk perusahaan ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
