'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { api, apiErrorMessage, apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, Upload, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);

interface PreviewRow {
  employee_id: string;
  employee_name: string;
  nip: string;
  old_salary: number;
  new_salary: number;
  diff: number;
}

export default function BulkUpdateGajiPage() {
  const { canCreate } = usePerm('/payroll/gaji-karyawan/bulk-update');
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<PreviewRow[]>([]);
  const [applying, setApplying] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [effectiveDate, setEffectiveDate] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragging(true); };
  const handleDragLeave = () => setDragging(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && (droppedFile.name.endsWith('.xlsx') || droppedFile.name.endsWith('.csv'))) {
      setFile(droppedFile);
      handlePreview(droppedFile);
    } else {
      setToast({ message: 'Format file tidak didukung. Gunakan .xlsx atau .csv', type: 'error' });
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      handlePreview(selectedFile);
    }
  };

  const handlePreview = async (f: File) => {
    setUploading(true);
    setPreview([]);
    setProblems([]);
    try {
      const formData = new FormData();
      formData.append('file', f);
      const data = await api.upload('/payroll/employee-salary/bulk-update/preview', formData);
      setPreview(data.items);
      setProblems(data.errors);
      if (data.items.length === 0) {
        setToast({ message: 'Tidak ada data yang dapat diproses dari file', type: 'error' });
      }
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal memproses file'), type: 'error' });
    } finally { setUploading(false); }
  };

  const handleApply = async () => {
    if (preview.length === 0) { setToast({ message: 'Tidak ada data untuk diupdate', type: 'error' }); return; }
    if (!effectiveDate) { setToast({ message: 'Tanggal berlaku wajib diisi', type: 'error' }); return; }
    if (!confirm(`Ajukan perubahan gaji ${preview.length} karyawan? Gaji baru berlaku setelah disetujui.`)) return;
    setApplying(true);
    try {
      const res = await apiRequest('/payroll/employee-salary/bulk-update', {
        method: 'POST',
        body: JSON.stringify({ items: preview.map(r => ({ employee_id: r.employee_id, new_salary: r.new_salary })), effective_date: effectiveDate }),
      });
      setToast({ message: `${res.count} perubahan gaji diajukan, menunggu persetujuan`, type: 'success' });
      setPreview([]);
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal mengupdate data'), type: 'error' });
    } finally { setApplying(false); }
  };

  const handleReset = () => {
    setFile(null);
    setPreview([]);
    if (fileRef.current) fileRef.current.value = '';
  };

  const totalOld = preview.reduce((s, r) => s + r.old_salary, 0);
  const totalNew = preview.reduce((s, r) => s + r.new_salary, 0);
  const totalDiff = totalNew - totalOld;

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Bulk Update Gaji</div>
          <div className="erp-topbar-sub">Upload file Excel untuk update gaji karyawan secara massal</div>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            style={{
              border: `2px dashed ${dragging ? '#2563eb' : '#cbd5e1'}`,
              borderRadius: 12,
              padding: '40px 24px',
              textAlign: 'center',
              cursor: 'pointer',
              background: dragging ? '#eff6ff' : '#fafbfc',
              transition: 'all 0.2s',
            }}
          >
            <input ref={fileRef} type="file" accept=".xlsx,.csv" onChange={handleFileSelect} style={{ display: 'none' }} />
            <Upload size={36} style={{ color: dragging ? '#2563eb' : '#94a3b8', marginBottom: 12 }} />
            {file ? (
              <div>
                <p style={{ fontWeight: 600, fontSize: 14, margin: '0 0 4px' }}>{file.name}</p>
                <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>{(file.size / 1024).toFixed(1)} KB</p>
              </div>
            ) : (
              <div>
                <p style={{ fontWeight: 600, fontSize: 14, margin: '0 0 4px' }}>Drag & drop file Excel di sini</p>
                <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>atau klik untuk memilih file (.xlsx atau .csv). Kolom wajib: NIP dan Gaji Baru.</p>
              </div>
            )}
          </div>
          {file && (
            <div style={{ display: 'flex', gap: 10, marginTop: 12, justifyContent: 'flex-end' }}>
              <button className="erp-btn" onClick={handleReset}><X size={14} /> Reset</button>
            </div>
          )}
        </div>

        {uploading && (
          <div className="erp-card" style={{ textAlign: 'center', padding: 24 }}>
            <Loader2 size={24} className="erp-spin" />
            <p style={{ margin: '8px 0 0', fontSize: 13 }}>Memproses file...</p>
          </div>
        )}

        {problems.length > 0 && (
          <div style={{ background: '#fef2f2', color: '#991b1b', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 12 }}>
            <strong>{problems.length} baris dilewati</strong>
            {problems.map(p => <div key={p}>{p}</div>)}
          </div>
        )}

        {preview.length > 0 && (
          <>
            <div className="erp-card" style={{ marginBottom: 16, padding: 16 }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Preview Dampak Perubahan Gaji</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
                <div style={{ padding: 12, background: '#f8fafc', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>TOTAL GAJI LAMA</div>
                  <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'monospace' }}>Rp {fmt(totalOld)}</div>
                </div>
                <div style={{ padding: 12, background: '#f0fdf4', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>TOTAL GAJI BARU</div>
                  <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'monospace' }}>Rp {fmt(totalNew)}</div>
                </div>
                <div style={{ padding: 12, background: totalDiff >= 0 ? '#eff6ff' : '#fef2f2', borderRadius: 8 }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>SELISIH TOTAL</div>
                  <div style={{ fontSize: 16, fontWeight: 700, fontFamily: 'monospace', color: totalDiff >= 0 ? '#2563eb' : '#dc2626' }}>{totalDiff >= 0 ? '+' : ''}Rp {fmt(totalDiff)}</div>
                </div>
              </div>
            </div>

            <div className="erp-card">
              <table className="erp-table erp-table-compact">
                <thead>
                  <tr>
                    <th style={{ width: 50 }}>No</th>
                    <th>NIP</th>
                    <th>Nama Karyawan</th>
                    <th style={{ textAlign: 'right' }}>Gaji Lama</th>
                    <th style={{ textAlign: 'right' }}>Gaji Baru</th>
                    <th style={{ textAlign: 'right' }}>Selisih</th>
                    <th style={{ textAlign: 'right' }}>%</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row, idx) => {
                    const pct = row.old_salary > 0 ? ((row.diff / row.old_salary) * 100) : 0;
                    return (
                      <tr key={row.employee_id || idx}>
                        <td>{idx + 1}</td>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12 }}>{row.nip}</td>
                        <td style={{ fontWeight: 600, fontSize: 12 }}>{row.employee_name || '-'}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>Rp {fmt(row.old_salary)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>Rp {fmt(row.new_salary)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: row.diff >= 0 ? '#16a34a' : '#dc2626', fontWeight: 600 }}>{row.diff >= 0 ? '+' : ''}Rp {fmt(row.diff)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: pct >= 0 ? '#16a34a' : '#dc2626' }}>{pct >= 0 ? '+' : ''}{pct.toFixed(1)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {canCreate && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 10, marginTop: 16 }}>
                <label className="erp-label" htmlFor="berlaku-mulai">Berlaku mulai</label>
                <input id="berlaku-mulai" className="erp-input" type="date" value={effectiveDate} onChange={e => setEffectiveDate(e.target.value)} style={{ width: 150 }} />
                <button className="erp-btn erp-btn-primary" onClick={handleApply} disabled={applying}>
                  {applying ? <Loader2 size={14} className="erp-spin" /> : <Upload size={14} />}
                  {applying ? 'Mengajukan...' : `Ajukan ${preview.length} Perubahan`}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}
