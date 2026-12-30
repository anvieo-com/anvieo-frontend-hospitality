'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, Plus, Trash2, X } from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface ExtraBranch {
  branch_id: string;
  can_attend: boolean;
  valid_from: string | null;
  valid_until: string | null;
}

interface Access {
  employee: { id: string; name: string; emp_number: string };
  home_branch: { id: string; name: string } | null;
  group_id: string | null;
  branches: ExtraBranch[];
  group_options: { id: string; name: string; sees_all: boolean; can_approve: boolean; branches: string[] }[];
  branch_options: { id: string; name: string; code: string | null; level: 'provinsi' | 'kota' | 'cabang'; is_active: boolean }[];
}

interface Props {
  loginId: number;
  nik: string;
  canUpdate: boolean;
  onClose: () => void;
  onSaved: (name: string) => void;
}

const LEVEL_NOTE = { provinsi: ' (termasuk semua cabang di provinsinya)', kota: ' (termasuk semua cabang di kotanya)', cabang: '' };

/** Role dan cabang tambahan satu akun aplikasi mobile. Hak akhirnya dihitung server mobile. */
export default function AccessDrawer({ loginId, nik, canUpdate, onClose, onSaved }: Props) {
  const [data, setData] = useState<Access | null>(null);
  const [groupId, setGroupId] = useState('');
  const [rows, setRows] = useState<ExtraBranch[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get(`/hrm/mobile-logins/${loginId}/access`)
      .then((res: Access) => {
        if (!active) return;
        setData(res);
        setGroupId(res.group_id || '');
        setRows(res.branches);
      })
      .catch((e: unknown) => { if (active) setError(apiErrorMessage(e, 'Gagal memuat akses akun ini.')); });
    return () => { active = false; };
  }, [loginId]);

  const update = (index: number, change: Partial<ExtraBranch>) =>
    setRows((list) => list.map((row, i) => (i === index ? { ...row, ...change } : row)));

  const save = async () => {
    if (rows.some((row) => !row.branch_id)) { setError('Pilih cabang di setiap baris, atau hapus baris yang kosong.'); return; }
    if (rows.some((row) => row.valid_from && row.valid_until && row.valid_until < row.valid_from)) {
      setError('Tanggal akhir akses tidak boleh sebelum tanggal mulainya.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.put(`/hrm/mobile-logins/${loginId}/access`, {
        group_id: groupId || null,
        branches: rows.map((row) => ({ ...row, valid_from: row.valid_from || null, valid_until: row.valid_until || null })),
      });
      onSaved(data?.employee.name || nik);
    } catch (e: unknown) {
      setError(apiErrorMessage(e, 'Gagal menyimpan akses.'));
      setSaving(false);
    }
  };

  const group = data?.group_options.find((option) => option.id === groupId);
  const locked = !canUpdate || saving;
  // Lokasi utama selalu boleh dipakai absen, jadi tidak perlu ditambahkan lagi.
  const choices = (row: ExtraBranch) => (data?.branch_options || []).filter((branch) =>
    branch.id === row.branch_id
    || (branch.is_active && branch.id !== data?.home_branch?.id && !rows.some((other) => other.branch_id === branch.id)));
  const canAdd = !!data && choices({ branch_id: '', can_attend: true, valid_from: null, valid_until: null }).length > 0;

  return (
    <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <div className="erp-drawer erp-drawer-wide" role="dialog" aria-label="Role dan wilayah">
        <LoadingOverlay loading={!data && !error} text="Memuat akses..." />
        <div className="erp-drawer-header">
          <div>
            <div className="erp-modal-title">Role & Wilayah Aplikasi Mobile</div>
            <span className="erp-hint">{data ? `${data.employee.name} · ${data.employee.emp_number}` : nik}</span>
          </div>
          <button className="erp-btn erp-btn-icon" aria-label="Tutup" onClick={onClose} disabled={saving}><X size={18} /></button>
        </div>

        <div className="erp-drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {error && (
            <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: 'var(--danger)' }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} /> {error}
            </div>
          )}

          {data && (
            <>
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Lokasi kerja utama</label>
                  <input className="erp-input" readOnly value={data.home_branch?.name || 'Belum diatur'} />
                  <span className="erp-hint">
                    {data.home_branch
                      ? 'Selalu boleh dipakai absen. Mengubahnya lewat data karyawan.'
                      : 'Karyawan ini belum punya cabang di data karyawan, jadi jarak absennya tidak diperiksa.'}
                  </span>
                </div>
                <div className="erp-field">
                  <label className="erp-label" htmlFor="mobile-role">Role</label>
                  <select id="mobile-role" className="erp-select" value={groupId} disabled={locked} onChange={(e) => setGroupId(e.target.value)}>
                    <option value="">Tanpa role</option>
                    {data.group_options.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}
                  </select>
                  <span className="erp-hint">
                    {!group && 'Tanpa role, aksesnya hanya lokasi utama dan cabang tambahan di bawah.'}
                    {group && [
                      group.branches.length > 0 && `Boleh absen di: ${group.branches.join(', ')}.`,
                      group.sees_all && 'Melihat semua cabang, tanpa hak absen di sana.',
                      !group.branches.length && !group.sees_all && 'Role ini tidak menambah cabang.',
                      group.can_approve && 'Boleh menyetujui cuti dan ijin bawahannya di aplikasi.',
                    ].filter(Boolean).join(' ')}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <div>
                    <div className="erp-label">Cabang tambahan</div>
                    <span className="erp-hint">Karyawan memilih cabang aktif di aplikasi, dan lokasi absennya mengikuti pilihan itu.</span>
                  </div>
                  {canUpdate && (
                    <button className="erp-btn" disabled={saving || !canAdd} style={{ whiteSpace: 'nowrap' }}
                      onClick={() => setRows([...rows, { branch_id: '', can_attend: true, valid_from: null, valid_until: null }])}>
                      <Plus size={14} /> Tambah cabang
                    </button>
                  )}
                </div>
                <div className="erp-card" style={{ overflowX: 'auto' }}>
                  <table className="erp-table">
                    <thead>
                      <tr>
                        <th>Cabang</th>
                        <th style={{ width: 170 }}>Hak</th>
                        <th style={{ width: 170 }}>Berlaku dari</th>
                        <th style={{ width: 170 }}>Sampai</th>
                        {canUpdate && <th style={{ width: 50 }} />}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.length === 0 && (
                        <tr><td colSpan={canUpdate ? 5 : 4} style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>Belum ada cabang tambahan.</td></tr>
                      )}
                      {rows.map((row, index) => (
                        <tr key={index}>
                          <td>
                            <select className="erp-select" aria-label="Cabang" value={row.branch_id} disabled={locked} onChange={(e) => update(index, { branch_id: e.target.value })}>
                              <option value="">Pilih cabang...</option>
                              {choices(row).map((branch) => (
                                <option key={branch.id} value={branch.id}>{branch.name}{LEVEL_NOTE[branch.level]}{branch.is_active ? '' : ' (nonaktif)'}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <select className="erp-select" aria-label="Hak" value={row.can_attend ? 'absen' : 'lihat'} disabled={locked} onChange={(e) => update(index, { can_attend: e.target.value === 'absen' })}>
                              <option value="absen">Boleh absen</option>
                              <option value="lihat">Hanya melihat</option>
                            </select>
                          </td>
                          <td><input className="erp-input" type="date" aria-label="Berlaku dari" value={row.valid_from || ''} disabled={locked} onChange={(e) => update(index, { valid_from: e.target.value || null })} /></td>
                          <td><input className="erp-input" type="date" aria-label="Berlaku sampai" value={row.valid_until || ''} min={row.valid_from || undefined} disabled={locked} onChange={(e) => update(index, { valid_until: e.target.value || null })} /></td>
                          {canUpdate && (
                            <td>
                              <button className="erp-btn erp-btn-icon" title="Hapus cabang ini" aria-label="Hapus cabang ini" style={{ color: 'var(--danger)' }} disabled={saving}
                                onClick={() => setRows(rows.filter((_, i) => i !== index))}><Trash2 size={14} /></button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <span className="erp-hint">Tanggal yang kosong berarti tanpa batas. Tanggal dihitung menurut zona waktu cabangnya.</span>
              </div>
            </>
          )}
        </div>

        <div className="erp-drawer-footer">
          <button className="erp-btn" onClick={onClose} disabled={saving}>{canUpdate ? 'Batal' : 'Tutup'}</button>
          {canUpdate && <button className="erp-btn erp-btn-primary" onClick={save} disabled={saving || !data} style={{ minWidth: 120 }}>{saving ? 'Menyimpan...' : 'Simpan'}</button>}
        </div>
      </div>
    </div>
  );
}
