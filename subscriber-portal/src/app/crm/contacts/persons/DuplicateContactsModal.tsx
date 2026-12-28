'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { GitMerge } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';

interface ContactEntry {
  value: string;
}

interface DuplicatePerson {
  id: string;
  name: string;
  job_title?: string | null;
  organization_name?: string | null;
  emails: ContactEntry[];
  contact_numbers: ContactEntry[];
}

interface DuplicateGroup {
  matched_on: string[];
  persons: DuplicatePerson[];
}

interface DuplicateGroupsResponse {
  data: DuplicateGroup[];
  total: number;
}

interface Props {
  canMerge: boolean;
  onClose: () => void;
  onMerged: () => void;
}

const joinValues = (entries: ContactEntry[]) => entries.map((e) => e.value).join(', ');

/** Daftar kontak yang berbagi email atau nomor telepon, dengan penggabungan satu per satu */
export default function DuplicateContactsModal({ canMerge, onClose, onMerged }: Props) {
  const [result, setResult] = useState<DuplicateGroupsResponse | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [merging, setMerging] = useState(false);
  // Kontak utama pilihan pengguna; tanpa pilihan, kontak terlama di kelompoknya
  const [chosen, setChosen] = useState<string[]>([]);

  const load = useCallback(async () => {
    try {
      setResult(await api.get<DuplicateGroupsResponse>('/crm/contacts/persons/duplicates'));
    } catch (e) {
      setError(apiErrorMessage(e, 'Gagal memeriksa duplikasi'));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const merge = async (source: DuplicatePerson, target: DuplicatePerson) => {
    const ok = confirm(
      `Gabungkan "${source.name}" ke "${target.name}"?\n\n` +
        `Deals, penawaran, aktivitas, email, dan nomor telepon "${source.name}" pindah ke "${target.name}", ` +
        `lalu kontak "${source.name}" dihapus dari daftar. Pemindahan ini tidak bisa dibatalkan dari layar.`
    );
    if (!ok) return;
    setMerging(true);
    setError('');
    setDone('');
    try {
      await api.post('/crm/contacts/persons/merge', { source_id: source.id, target_id: target.id });
      setDone(`"${source.name}" sudah digabung ke "${target.name}".`);
      onMerged();
      await load();
    } catch (e) {
      setError(apiErrorMessage(e, 'Gagal menggabungkan kontak'));
    } finally {
      setMerging(false);
    }
  };

  const groups = result?.data || [];

  return (
    <div className="erp-modal-overlay" onClick={(e) => e.target === e.currentTarget && !merging && onClose()}>
      <div className="erp-modal" style={{ maxWidth: 820 }}>
        <div className="erp-modal-header">
          <div className="erp-modal-title">Cek Duplikasi Kontak</div>
          <button type="button" className="erp-modal-close" onClick={onClose} disabled={merging} aria-label="Tutup">
            &times;
          </button>
        </div>
        <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && <div style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</div>}
          {done && <div style={{ color: 'var(--success)', fontSize: 13, fontWeight: 600 }}>{done}</div>}
          {!result && !error && <div style={{ color: 'var(--text-sub)' }}>Memeriksa kontak...</div>}
          {result && groups.length === 0 && (
            <div style={{ color: 'var(--text-sub)' }}>Tidak ada kontak dengan email atau nomor telepon yang sama.</div>
          )}
          {result && groups.length > 0 && (
            <div style={{ fontSize: 13, color: 'var(--text-sub)' }}>
              {result.total} kelompok kontak memakai email atau nomor telepon yang sama
              {result.total > groups.length && `; ${groups.length} yang pertama ditampilkan`}. Orang yang berbeda bisa
              saja berbagi nomor kantor, jadi periksa dulu sebelum menggabungkan.
            </div>
          )}
          {groups.map((group) => {
            const primary = group.persons.find((p) => chosen.includes(p.id)) || group.persons[0];
            const groupIds = group.persons.map((p) => p.id);
            return (
              <div key={groupIds.join()} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 12 }}>
                <div style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 8 }}>
                  Sama: <strong style={{ color: 'var(--text-main)' }}>{group.matched_on.join(', ')}</strong>
                </div>
                <table className="erp-table">
                  <thead>
                    <tr>
                      {canMerge && <th>Utama</th>}
                      <th>Kontak</th>
                      <th>Perusahaan</th>
                      <th>Email & Telepon</th>
                      {canMerge && <th />}
                    </tr>
                  </thead>
                  <tbody>
                    {group.persons.map((p) => (
                      <tr key={p.id}>
                        {canMerge && (
                          <td>
                            <input
                              type="radio"
                              name={`utama-${groupIds[0]}`}
                              aria-label={`Jadikan ${p.name} kontak utama`}
                              checked={p.id === primary.id}
                              disabled={merging}
                              onChange={() => setChosen((ids) => [...ids.filter((id) => !groupIds.includes(id)), p.id])}
                            />
                          </td>
                        )}
                        <td>
                          <div style={{ fontWeight: 600 }}>{p.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{p.job_title || '-'}</div>
                        </td>
                        <td>{p.organization_name || '-'}</td>
                        <td>
                          <div style={{ fontSize: 12 }}>{joinValues(p.emails) || '-'}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{joinValues(p.contact_numbers) || '-'}</div>
                        </td>
                        {canMerge && (
                          <td style={{ textAlign: 'right' }}>
                            {p.id === primary.id ? (
                              <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>Kontak utama</span>
                            ) : (
                              <button
                                type="button"
                                className="erp-btn"
                                disabled={merging}
                                onClick={() => merge(p, primary)}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                              >
                                <GitMerge size={13} /> Gabungkan
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
        <div className="erp-modal-footer">
          <button type="button" className="erp-btn" onClick={onClose} disabled={merging}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
