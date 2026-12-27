'use client';
import { useState, useEffect, useCallback } from 'react';
import { api, apiErrorMessage, apiRequest } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import { Loader2, Search, RefreshCw, ArrowLeft, CheckCircle, XCircle, Clock } from 'lucide-react';
import { useRouter, useParams } from 'next/navigation';

const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(n || 0);
const fmtCurrency = (n: number) => `Rp ${fmt(n)}`;

const statusConfig: Record<string, { bg: string; text: string; label: string; icon: any }> = {
  success: { bg: '#dcfce7', text: '#166534', label: 'Berhasil', icon: CheckCircle },
  failed: { bg: '#fef2f2', text: '#991b1b', label: 'Gagal', icon: XCircle },
  exported: { bg: '#dbeafe', text: '#1d4ed8', label: 'Menunggu konfirmasi', icon: Clock },
  pending: { bg: '#fef3c7', text: '#92400e', label: 'Belum diekspor', icon: Clock },
};

export default function StatusTransferPage() {
  const { canCreate, canUpdate } = usePerm('/payroll/pencairan/status-transfer');
  const canRecord = canCreate || canUpdate;
  const [picked, setPicked] = useState<number[]>([]);
  const [form, setForm] = useState<{ status: 'SUCCESS' | 'FAILED'; reference: string; date: string; reason: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const params = useParams();
  const disbursementId = params?.id as string;
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [retrying, setRetrying] = useState<string | null>(null);
  const [disbursements, setDisbursements] = useState<any[]>([]);
  const [selectedDisb, setSelectedDisb] = useState(disbursementId || '');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchDisbursements = useCallback(async () => {
    try {
      const data = await apiRequest('/payroll/disbursements').catch(() => []);
      const all = Array.isArray(data) ? data : data?.items || [];
      setDisbursements(all);
    } catch {}
  }, []);

  const fetchData = useCallback(async () => {
    if (!selectedDisb) { setItems([]); setLoading(false); return; }
    setLoading(true);
    setPicked([]);
    try {
      const data = await apiRequest(`/payroll/disbursements/${selectedDisb}/transfer-status`);
      setItems(Array.isArray(data) ? data : data?.items || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [selectedDisb]);

  useEffect(() => { fetchDisbursements(); }, [fetchDisbursements]);
  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleRetry = async (id: string) => {
    setRetrying(id);
    try {
      await apiRequest(`/payroll/disbursements/${selectedDisb}/transfer-status/${id}/retry`, { method: 'POST' });
      setToast({ message: 'Transfer siap diekspor ulang.', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal retry transfer', type: 'error' });
    } finally {
      setRetrying(null);
    }
  };

  // Memakai pencocokan yang sama dengan unggah CSV, supaya jurnalnya terbit lewat satu jalur.
  const saveResult = async () => {
    if (!form) return;
    if (form.status === 'SUCCESS' && !form.reference.trim()) { setToast({ message: 'Isi nomor referensi atau bukti transfer.', type: 'error' }); return; }
    const cell = (v: string) => `"${v.trim().replace(/"/g, '""')}"`;
    const lines = items.filter(i => picked.includes(i.id))
      .map(i => [i.id, Number(i.amount).toFixed(2), form.status, cell(form.reference), cell(form.reason)].join(','));
    const body = new FormData();
    body.append('file', new Blob([['detail_id,amount,status,reference,failure_reason', ...lines].join('\r\n')], { type: 'text/csv' }), 'konfirmasi.csv');
    if (form.date) body.append('transfer_date', form.date);
    setSaving(true);
    try {
      await api.upload(`/payroll/disbursements/${selectedDisb}/upload-confirmation`, body);
      setToast({ message: form.status === 'SUCCESS' ? 'Transfer dikonfirmasi dan dibukukan.' : 'Transfer dicatat gagal.', type: 'success' });
      setForm(null);
      fetchData();
    } catch (e) {
      setToast({ message: apiErrorMessage(e, 'Gagal mencatat hasil transfer'), type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const waiting = items.filter(i => i.status === 'exported');
  const toggle = (id: number) => setPicked(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id]);

  const filtered = items.filter((item: any) => {
    if (filterStatus && item.status !== filterStatus) return false;
    if (search) {
      const s = search.toLowerCase();
      return (item.employee_name || '').toLowerCase().includes(s) || (item.account_no || '').toLowerCase().includes(s) || (item.reference || '').toLowerCase().includes(s);
    }
    return true;
  });

  const successCount = items.filter(i => i.status === 'success').length;
  const failedCount = items.filter(i => i.status === 'failed').length;
  const pendingCount = items.filter(i => i.status === 'pending').length;

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Status Transfer</div>
          <div className="erp-topbar-sub">Monitor status transfer pencairan gaji</div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <select className="erp-select" value={selectedDisb} onChange={e => setSelectedDisb(e.target.value)} style={{ width: 200 }}>
            <option value="">-- Pilih Pencairan --</option>
            {disbursements.map((d: any) => <option key={d.id} value={d.id}>{d.periode} — {d.bank}</option>)}
          </select>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input className="erp-input" value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama/rekening/ref..." style={{ paddingLeft: 32, width: 200 }} />
          </div>
          <select className="erp-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 130 }}>
            <option value="">Semua Status</option>
            {Object.entries(statusConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
      </div>

      {selectedDisb && (
        <div style={{ flexShrink: 0, padding: '8px 24px', display: 'flex', gap: 16, borderBottom: '1px solid var(--border)', background: 'var(--surface)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle size={12} color="#16a34a" />
            <span style={{ fontSize: 12, fontWeight: 600, color: '#166534' }}>{successCount} Berhasil</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <XCircle size={12} color="#ef4444" />
            <span style={{ fontSize: 12, fontWeight: 600, color: '#991b1b' }}>{failedCount} Gagal</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Clock size={12} color="#f59e0b" />
            <span style={{ fontSize: 12, fontWeight: 600, color: '#92400e' }}>{pendingCount} Belum diekspor</span>
          </div>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#1d4ed8' }}>{waiting.length} Menunggu konfirmasi</span>
          {canRecord && waiting.length > 0 && (
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
              <button className="erp-btn" onClick={() => setPicked(picked.length === waiting.length ? [] : waiting.map(i => i.id))}>
                {picked.length === waiting.length ? 'Kosongkan pilihan' : 'Pilih semua yang menunggu'}
              </button>
              <button className="erp-btn erp-btn-primary" disabled={!picked.length} onClick={() => setForm({ status: 'SUCCESS', reference: '', date: '', reason: '' })}>
                Catat Hasil Transfer ({picked.length})
              </button>
            </div>
          )}
        </div>
      )}

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ borderBottom: 'none', borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
          {!selectedDisb ? (
            <div className="erp-empty"><Clock size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Pilih Pencairan</p><p style={{ fontSize: 12, margin: 0 }}>Pilih pencairan untuk melihat status transfer.</p></div>
          ) : loading ? (
            <div className="erp-empty"><Loader2 size={24} className="erp-spin" /><p style={{ margin: '8px 0 0', fontSize: 13 }}>Memuat data...</p></div>
          ) : filtered.length === 0 ? (
            <div className="erp-empty"><Clock size={32} style={{ marginBottom: 8 }} /><p style={{ fontWeight: 600, margin: '0 0 4px' }}>Tidak Ada Data</p><p style={{ fontSize: 12, margin: 0 }}>Belum ada data transfer untuk pencairan ini.</p></div>
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  {canRecord && <th style={{ width: 32 }} />}
                  <th>Nama</th>
                  <th>Rekening</th>
                  <th style={{ textAlign: 'right' }}>Nominal</th>
                  <th style={{ textAlign: 'center' }}>Status</th>
                  <th>Referensi</th>
                  <th>Tanggal Transfer</th>
                  <th style={{ width: 80, textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item: any) => {
                  const sc = statusConfig[item.status] || statusConfig.pending;
                  const StatusIcon = sc.icon;
                  return (
                    <tr key={item.id}>
                      {canRecord && <td>{item.status === 'exported' && <input type="checkbox" aria-label={`Pilih ${item.employee_name}`} checked={picked.includes(item.id)} onChange={() => toggle(item.id)} />}</td>}
                      <td style={{ fontWeight: 600, fontSize: 12 }}>{item.employee_name || item.name || '-'}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{item.account_no || item.bank_account_no || '-'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 700 }}>{fmtCurrency(item.amount || item.net_pay)}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 10px', borderRadius: 8, fontSize: 10, fontWeight: 600, background: sc.bg, color: sc.text }}>
                          <StatusIcon size={10} /> {sc.label}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: 11, color: '#64748b' }}>{item.reference || '-'}</td>
                      <td style={{ fontSize: 12 }}>{item.transfer_date || '-'}</td>
                      <td style={{ textAlign: 'right' }}>
                        {canRecord && item.status === 'failed' && (
                          <button className="erp-btn-icon" onClick={() => handleRetry(item.id)} disabled={retrying === item.id} title="Retry Transfer">
                            {retrying === item.id ? <Loader2 size={13} className="erp-spin" /> : <RefreshCw size={13} color="#f59e0b" />}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} transfer</span>
      </div>

      {form && (
        <div className="erp-overlay" onClick={() => setForm(null)}>
          <div className="erp-modal" onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header"><span className="erp-modal-title">Catat Hasil Transfer</span></div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>{picked.length} penerima, total {fmtCurrency(items.filter(i => picked.includes(i.id)).reduce((s, i) => s + Number(i.amount), 0))}</div>
              <div className="erp-field">
                <label className="erp-label">Hasil</label>
                <select className="erp-select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as 'SUCCESS' | 'FAILED' })}>
                  <option value="SUCCESS">Berhasil ditransfer</option>
                  <option value="FAILED">Gagal</option>
                </select>
              </div>
              {form.status === 'SUCCESS' ? (
                <>
                  <div className="erp-field">
                    <label className="erp-label" htmlFor="trf-ref">Nomor referensi / bukti transfer *</label>
                    <input id="trf-ref" className="erp-input" maxLength={100} value={form.reference} onChange={e => setForm({ ...form, reference: e.target.value })} />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label" htmlFor="trf-date">Tanggal transfer (kosong = hari ini)</label>
                    <input id="trf-date" type="date" className="erp-input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>Jurnal pelunasan utang gaji terbit setelah disimpan dan tidak bisa diubah dari layar ini.</div>
                </>
              ) : (
                <div className="erp-field">
                  <label className="erp-label" htmlFor="trf-reason">Alasan gagal</label>
                  <input id="trf-reason" className="erp-input" maxLength={255} value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} />
                </div>
              )}
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn" onClick={() => setForm(null)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={saveResult} disabled={saving}>{saving ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}
