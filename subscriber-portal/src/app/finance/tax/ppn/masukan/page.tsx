'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, Save, X, Loader2, CheckCircle, AlertCircle, FileText,
  ChevronLeft, ChevronRight, RefreshCw, Check, ToggleLeft, ToggleRight,
  TrendingUp, TrendingDown, ShieldCheck, ShieldX, AlertTriangle
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface Period {
  id: string;
  name: string;
  fiscal_year: number;
  period_number: number;
}

interface FakturMasukan {
  id: string;
  tax_date: string;
  bill_number: string;
  faktur_number: string;
  partner_name: string;
  partner_npwp: string;
  dpp: number;
  ppn: number;
  is_kreditable: boolean;
  non_kreditable_reason: string;
  is_validated: boolean;
  faktur_date: string;
}

interface Summary {
  total_dpp: number;
  total_ppn: number;
  kreditable: number;
  non_kreditable: number;
}

const formatRupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);
const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

function daysBetween(d1: string, d2: string) {
  const date1 = new Date(d1);
  const date2 = new Date(d2);
  return Math.floor((date2.getTime() - date1.getTime()) / (1000 * 60 * 60 * 24));
}

export default function FakturMasukanPage() {
  const { canCreate, canUpdate } = usePerm('/finance/tax/ppn/masukan');
  const [items, setItems] = useState<FakturMasukan[]>([]);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [summary, setSummary] = useState<Summary>({ total_dpp: 0, total_ppn: 0, kreditable: 0, non_kreditable: 0 });
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const [form, setForm] = useState({
    tax_date: new Date().toISOString().slice(0, 10),
    period_id: '',
    bill_number: '',
    faktur_number: '',
    partner_name: '',
    partner_npwp: '',
    dpp: 0,
    ppn_rate: 11,
    is_kreditable: true,
    non_kreditable_reason: '',
  });

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchPeriods = useCallback(async () => {
    try {
      const res = await api.get('/finance/fiscal-periods');
      const list = res.data || res.items || [];
      setPeriods(list);
      if (list.length > 0) setSelectedPeriod(list[0].id);
    } catch {}
  }, []);

  const fetchData = useCallback(async () => {
    if (!selectedPeriod) { setLoading(false); return; }
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('period_id', selectedPeriod);
      params.set('page', String(page));
      params.set('limit', '20');
      if (search) params.set('search', search);
      const res = await api.get(`/finance/tax/ppn/faktur-masukan?${params}`);
      const data = res.data || res.items || [];
      setItems(data);
      setTotalPages(res.total_pages || res.pagination?.total_pages || 1);
      setSummary({
        total_dpp: res.summary?.total_dpp ?? data.reduce((s: number, i: FakturMasukan) => s + (i.dpp || 0), 0),
        total_ppn: res.summary?.total_ppn ?? data.reduce((s: number, i: FakturMasukan) => s + (i.ppn || 0), 0),
        kreditable: res.summary?.kreditable ?? data.filter((i: FakturMasukan) => i.is_kreditable).reduce((s: number, i: FakturMasukan) => s + (i.ppn || 0), 0),
        non_kreditable: res.summary?.non_kreditable ?? data.filter((i: FakturMasukan) => !i.is_kreditable).reduce((s: number, i: FakturMasukan) => s + (i.ppn || 0), 0),
      });
    } catch {} finally { setLoading(false); }
  }, [selectedPeriod, page, search]);

  useEffect(() => { fetchPeriods(); }, [fetchPeriods]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSave = async () => {
    if (!form.partner_name) { notify('Nama vendor wajib diisi', false); return; }
    if (!form.faktur_number) { notify('Nomor faktur wajib diisi', false); return; }
    if (form.dpp <= 0) { notify('DPP harus lebih dari 0', false); return; }
    if (!form.is_kreditable && !form.non_kreditable_reason) { notify('Alasan non-kreditable wajib diisi', false); return; }
    setSaving(true);
    try {
      const ppnAmount = Math.round(form.dpp * form.ppn_rate / 100);
      await api.post('/finance/tax/ppn/faktur-masukan', {
        tax_date: form.tax_date,
        period_id: form.period_id || selectedPeriod,
        bill_number: form.bill_number,
        faktur_number: form.faktur_number,
        partner_name: form.partner_name,
        partner_npwp: form.partner_npwp,
        dpp: form.dpp,
        ppn: ppnAmount,
        ppn_rate: form.ppn_rate,
        is_kreditable: form.is_kreditable,
        non_kreditable_reason: form.is_kreditable ? '' : form.non_kreditable_reason,
      });
      setShowForm(false);
      resetForm();
      fetchData();
      notify('Faktur masukan berhasil disimpan');
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const resetForm = () => setForm({
    tax_date: new Date().toISOString().slice(0, 10), period_id: '', bill_number: '', faktur_number: '',
    partner_name: '', partner_npwp: '', dpp: 0, ppn_rate: 11, is_kreditable: true, non_kreditable_reason: '',
  });

  const handleToggleKreditable = async (item: FakturMasukan) => {
    const newKreditable = !item.is_kreditable;
    let reason = item.non_kreditable_reason || '';
    if (!newKreditable) {
      reason = prompt('Alasan Non-Kreditable:', reason) || '';
      if (!reason) { notify('Alasan non-kreditable wajib diisi', false); return; }
    }
    try {
      await api.put(`/finance/tax/ppn/faktur-masukan/${item.id}`, {
        is_kreditable: newKreditable,
        non_kreditable_reason: newKreditable ? '' : reason,
      });
      fetchData();
      notify(`Faktur diubah ke ${newKreditable ? 'Kreditable' : 'Non-Kreditable'}`);
    } catch (e: any) { notify(e?.message || 'Gagal mengubah status', false); }
  };

  const handleValidate = async (item: FakturMasukan) => {
    if (!confirm('Validasi faktur masukan ini?')) return;
    try {
      await api.put(`/finance/tax/ppn/faktur-masukan/${item.id}`, { is_validated: true });
      fetchData();
      notify('Faktur berhasil divalidasi');
    } catch (e: any) { notify(e?.message || 'Gagal validasi', false); }
  };

  const ppnPreview = Math.round(form.dpp * form.ppn_rate / 100);
  const today = new Date().toISOString().slice(0, 10);
  const approachingDeadline = items.filter(i => {
    if (!i.faktur_date || i.is_validated) return false;
    const elapsed = daysBetween(i.faktur_date, today);
    return elapsed >= 60 && elapsed < 90;
  });
  const pastDeadline = items.filter(i => {
    if (!i.faktur_date || i.is_validated) return false;
    return daysBetween(i.faktur_date, today) >= 90;
  });

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat faktur pajak masukan..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Faktur Masukan PPN</div>
          <div className="erp-topbar-sub">Kelola faktur pajak masukan (PPN Input)</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 200 }} value={selectedPeriod} onChange={e => { setSelectedPeriod(e.target.value); setPage(1); }}>
            <option value="">Pilih Periode</option>
            {periods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={() => { resetForm(); setForm(f => ({ ...f, period_id: selectedPeriod })); setShowForm(true); }}>
              <Plus size={14} /> Input Faktur
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {(approachingDeadline.length > 0 || pastDeadline.length > 0) && (
          <div style={{
            padding: '10px 16px', marginBottom: 16, borderRadius: 'var(--radius)',
            background: pastDeadline.length > 0 ? '#fee2e2' : '#fef3c7',
            border: `1px solid ${pastDeadline.length > 0 ? '#fca5a5' : '#fde68a'}`,
            display: 'flex', alignItems: 'center', gap: 8, fontSize: 12,
          }}>
            <AlertTriangle size={16} color={pastDeadline.length > 0 ? '#dc2626' : '#d97706'} />
            <span style={{ fontWeight: 600 }}>
              {pastDeadline.length > 0 && `${pastDeadline.length} faktur melewati batas 3 bulan (tidak dapat dikreditkan). `}
              {approachingDeadline.length > 0 && `${approachingDeadline.length} faktur mendekati batas 3 bulan.`}
            </span>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><TrendingUp size={20} color="#2563eb" /></div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total DPP</div>
                <div style={{ fontSize: 18, fontWeight: 700 }}>{formatRupiah(summary.total_dpp)}</div>
              </div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><TrendingDown size={20} color="#d97706" /></div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total PPN</div>
                <div style={{ fontSize: 18, fontWeight: 700 }}>{formatRupiah(summary.total_ppn)}</div>
              </div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ShieldCheck size={20} color="#16a34a" /></div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Kreditable</div>
                <div style={{ fontSize: 18, fontWeight: 700 }}>{formatRupiah(summary.kreditable)}</div>
              </div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ShieldX size={20} color="#ea580c" /></div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Non-Kreditable</div>
                <div style={{ fontSize: 18, fontWeight: 700 }}>{formatRupiah(summary.non_kreditable)}</div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari vendor atau no faktur..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /></button>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Bill</th>
                <th>Vendor</th>
                <th>NPWP</th>
                <th>No Faktur</th>
                <th style={{ textAlign: 'right' }}>DPP</th>
                <th style={{ textAlign: 'right' }}>PPN</th>
                <th style={{ textAlign: 'center' }}>Status K/NK</th>
                <th style={{ textAlign: 'center' }}>Validated</th>
                <th style={{ textAlign: 'center', width: 100 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={10} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <FileText size={32} style={{ opacity: 0.1, marginBottom: 8 }} />
                  <p>Belum ada faktur pajak masukan.</p>
                </td></tr>
              ) : items.map(item => {
                const isApproaching = item.faktur_date && !item.is_validated && daysBetween(item.faktur_date, today) >= 60 && daysBetween(item.faktur_date, today) < 90;
                const isPast = item.faktur_date && !item.is_validated && daysBetween(item.faktur_date, today) >= 90;
                return (
                  <tr key={item.id} style={!item.is_validated ? { background: isPast ? '#fff1f2' : isApproaching ? '#fffbeb' : '#fffbeb' } : undefined}>
                    <td style={{ fontSize: 12 }}>{item.tax_date}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{item.bill_number || '-'}</td>
                    <td style={{ fontSize: 12 }}>{item.partner_name}</td>
                    <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-faint)' }}>{item.partner_npwp || '-'}</td>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12, color: '#2563eb' }}>{item.faktur_number}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{formatRupiah(item.dpp)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{formatRupiah(item.ppn)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span
                        title={!item.is_kreditable ? item.non_kreditable_reason : undefined}
                        style={{
                          padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700,
                          background: item.is_kreditable ? '#dcfce7' : '#fee2e2',
                          color: item.is_kreditable ? '#16a34a' : '#dc2626',
                          cursor: !item.is_kreditable && item.non_kreditable_reason ? 'help' : 'default',
                        }}>
                        {item.is_kreditable ? 'K' : 'NK'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {item.is_validated ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#dcfce7', color: '#16a34a' }}>
                          <Check size={10} /> Valid
                        </span>
                      ) : (
                        <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: '#fef3c7', color: '#d97706' }}>Pending</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        {canUpdate && (
                          <button className="erp-btn-icon" onClick={() => handleToggleKreditable(item)} title={item.is_kreditable ? 'Ubah ke Non-Kreditable' : 'Ubah ke Kreditable'}>
                            {item.is_kreditable ? <ToggleRight size={14} color="#16a34a" /> : <ToggleLeft size={14} color="#dc2626" />}
                          </button>
                        )}
                        {!item.is_validated && canUpdate && (
                          <button className="erp-btn-icon" onClick={() => handleValidate(item)} title="Validasi">
                            <CheckCircle size={12} color="#16a34a" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--text-faint)' }}>Halaman {page} dari {totalPages}</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button className="erp-btn-icon" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={14} /></button>
              <button className="erp-btn-icon" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight size={14} /></button>
            </div>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="erp-drawer" style={{ width: 520 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Input Faktur Pajak Masukan</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Tanggal Faktur *</label><input className="erp-input" type="date" value={form.tax_date} onChange={e => setForm({ ...form, tax_date: e.target.value })} /></div>
                <div className="erp-field"><label className="erp-label">Periode</label>
                  <select className="erp-select" value={form.period_id} onChange={e => setForm({ ...form, period_id: e.target.value })}>
                    <option value={selectedPeriod}>Periode Aktif</option>
                    {periods.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">No Bill</label><input className="erp-input" value={form.bill_number} onChange={e => setForm({ ...form, bill_number: e.target.value })} placeholder="Nomor bill" /></div>
                <div className="erp-field"><label className="erp-label">No Faktur Pajak *</label><input className="erp-input" value={form.faktur_number} onChange={e => setForm({ ...form, faktur_number: e.target.value })} placeholder="XXX.XXX-XX.XXXXXXXXXX" /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">Nama Vendor *</label><input className="erp-input" value={form.partner_name} onChange={e => setForm({ ...form, partner_name: e.target.value })} placeholder="Nama vendor" /></div>
                <div className="erp-field"><label className="erp-label">NPWP Vendor</label><input className="erp-input" value={form.partner_npwp} onChange={e => setForm({ ...form, partner_npwp: e.target.value })} placeholder="00.000.000.0-000.000" /></div>
              </div>
              <div className="erp-form-row" style={{ marginTop: 12 }}>
                <div className="erp-field"><label className="erp-label">DPP *</label><input className="erp-input" type="number" min={0} value={form.dpp || ''} onChange={e => setForm({ ...form, dpp: parseFloat(e.target.value) || 0 })} /></div>
                <div className="erp-field"><label className="erp-label">Tarif PPN (%)</label><input className="erp-input" type="number" min={0} max={100} value={form.ppn_rate} onChange={e => setForm({ ...form, ppn_rate: parseFloat(e.target.value) || 0 })} /></div>
              </div>
              <div style={{ marginTop: 12, padding: '8px 12px', background: '#f8fafc', borderRadius: 'var(--radius)', fontSize: 12, display: 'flex', justifyContent: 'space-between' }}>
                <span>PPN ({form.ppn_rate}%):</span>
                <strong style={{ fontFamily: 'monospace' }}>{formatRupiah(ppnPreview)}</strong>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
                  <input type="checkbox" checked={form.is_kreditable} onChange={e => setForm({ ...form, is_kreditable: e.target.checked })} />
                  <span>Kreditable (dapat dikreditkan)</span>
                </label>
              </div>
              {!form.is_kreditable && (
                <div className="erp-field" style={{ marginTop: 12 }}>
                  <label className="erp-label">Alasan Non-Kreditable *</label>
                  <input className="erp-input" value={form.non_kreditable_reason} onChange={e => setForm({ ...form, non_kreditable_reason: e.target.value })} placeholder="Alasan tidak dapat dikreditkan" />
                </div>
              )}
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowForm(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
