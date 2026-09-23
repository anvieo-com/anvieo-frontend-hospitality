'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Search, Save, X, Trash2, Edit, Loader2, CheckCircle, AlertCircle,
  BookOpen, Send, Ban, ChevronLeft, ChevronRight
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

interface JournalEntry {
  id: string;
  journal_number: string;
  journal_date: string;
  journal_type: string;
  description: string;
  total_debit: number;
  total_credit: number;
  status: string;
}

interface JournalLine {
  id?: string;
  coa_id: string;
  description: string;
  debit: number;
  credit: number;
}

interface COAItem {
  id: string;
  code: string;
  name: string;
}

const STATUS_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  posted: { bg: '#dcfce7', color: '#16a34a', label: 'Posted' },
  voided: { bg: '#fee2e2', color: '#dc2626', label: 'Voided' },
};

const JOURNAL_TYPES = [
  { value: 'general', label: 'Umum' },
  { value: 'sales', label: 'Penjualan' },
  { value: 'purchase', label: 'Pembelian' },
  { value: 'cash_receipt', label: 'Penerimaan Kas' },
  { value: 'cash_disbursement', label: 'Pengeluaran Kas' },
  { value: 'adjustment', label: 'Penyesuaian' },
  { value: 'closing', label: 'Penutupan' },
];

const emptyLine = (): JournalLine => ({ coa_id: '', description: '', debit: 0, credit: 0 });

const fmt = (n: number) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(n);

export default function JournalPage() {
  const { canCreate, canUpdate, canDelete, canApprove, canVoid } = usePerm('/finance/journal');
  const [items, setItems] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [coaList, setCoaList] = useState<COAItem[]>([]);

  const [form, setForm] = useState({
    journal_date: new Date().toISOString().slice(0, 10),
    journal_type: 'general',
    description: '',
    lines: [emptyLine(), emptyLine()] as JournalLine[],
  });

  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const fetchCOA = async () => {
    try {
      const res = await api.get('/finance/coa');
      setCoaList((res.data || res || []).filter((c: any) => !c.is_header));
    } catch {}
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterStatus) params.set('status', filterStatus);
      if (filterType) params.set('journal_type', filterType);
      if (search) params.set('search', search);
      const res = await api.get(`/finance/journal?${params}`);
      setItems(res.data || res.items || []);
      setTotalPages(res.total_pages || res.pagination?.total_pages || 1);
    } catch {} finally { setLoading(false); }
  }, [page, filterStatus, filterType, search]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { fetchCOA(); }, []);

  const updateLine = (idx: number, field: keyof JournalLine, value: any) => {
    const updated = [...form.lines];
    updated[idx] = { ...updated[idx], [field]: value };
    setForm({ ...form, lines: updated });
  };

  const addLine = () => setForm({ ...form, lines: [...form.lines, emptyLine()] });

  const removeLine = (idx: number) => {
    if (form.lines.length <= 2) { notify('Minimal 2 baris jurnal', false); return; }
    setForm({ ...form, lines: form.lines.filter((_, i) => i !== idx) });
  };

  const totalDebit = form.lines.reduce((s, l) => s + (Number(l.debit) || 0), 0);
  const totalCredit = form.lines.reduce((s, l) => s + (Number(l.credit) || 0), 0);

  const handleSave = async () => {
    if (!form.description) { notify('Deskripsi wajib diisi', false); return; }
    const validLines = form.lines.filter(l => l.coa_id && (l.debit > 0 || l.credit > 0));
    if (validLines.length < 2) { notify('Minimal 2 baris dengan akun dan nominal', false); return; }
    if (totalDebit !== totalCredit) { notify(`Total Debit (${fmt(totalDebit)}) harus sama dengan Total Kredit (${fmt(totalCredit)})`, false); return; }
    setSaving(true);
    try {
      const payload = {
        journal_date: form.journal_date,
        journal_type: form.journal_type,
        description: form.description,
        lines: validLines.map(l => ({ coa_id: l.coa_id, description: l.description, debit: Number(l.debit) || 0, credit: Number(l.credit) || 0 })),
      };
      if (editId) await api.put(`/finance/journal/${editId}`, payload);
      else await api.post('/finance/journal', payload);
      setShowForm(false); setEditId(null);
      setForm({ journal_date: new Date().toISOString().slice(0, 10), journal_type: 'general', description: '', lines: [emptyLine(), emptyLine()] });
      fetchData();
      notify(editId ? 'Jurnal berhasil diupdate' : 'Jurnal berhasil dibuat');
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); } finally { setSaving(false); }
  };

  const handlePost = async (id: string) => {
    if (!confirm('Posting jurnal ini? Jurnal yang sudah diposting tidak bisa diubah.')) return;
    try {
      await api.post(`/finance/journal/${id}/post`);
      fetchData(); notify('Jurnal berhasil diposting');
    } catch (e: any) { notify(e?.message || 'Gagal posting', false); }
  };

  const handleVoid = async (id: string) => {
    if (!confirm('Void jurnal ini? Tindakan ini tidak bisa dibatalkan.')) return;
    try {
      await api.post(`/finance/journal/${id}/void`);
      fetchData(); notify('Jurnal berhasil di-void');
    } catch (e: any) { notify(e?.message || 'Gagal void', false); }
  };

  const openEdit = async (item: JournalEntry) => {
    try {
      const res = await api.get(`/finance/journal/${item.id}`);
      const detail = res.data || res;
      setEditId(item.id);
      setForm({
        journal_date: detail.journal_date || item.journal_date,
        journal_type: detail.journal_type || item.journal_type,
        description: detail.description || item.description,
        lines: (detail.lines || []).map((l: any) => ({ coa_id: l.coa_id, description: l.description || '', debit: l.debit || 0, credit: l.credit || 0 })),
      });
      setShowForm(true);
    } catch { notify('Gagal memuat detail', false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat jurnal..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Jurnal Umum</div>
          <div className="erp-topbar-sub">Jurnal entry dan posting</div>
        </div>
        {canCreate && (
          <button className="erp-btn erp-btn-primary" onClick={() => {
            setForm({ journal_date: new Date().toISOString().slice(0, 10), journal_type: 'general', description: '', lines: [emptyLine(), emptyLine()] });
            setEditId(null); setShowForm(true);
          }}>
            <Plus size={14} /> Buat Jurnal
          </button>
        )}
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input className="erp-input" style={{ paddingLeft: 32 }} placeholder="Cari nomor/deskripsi jurnal..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="erp-select" style={{ width: 140 }} value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
            <option value="">Semua Status</option>
            {Object.entries(STATUS_COLORS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <select className="erp-select" style={{ width: 160 }} value={filterType} onChange={e => { setFilterType(e.target.value); setPage(1); }}>
            <option value="">Semua Tipe</option>
            {JOURNAL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Nomor Jurnal</th>
                <th>Tanggal</th>
                <th>Tipe</th>
                <th>Deskripsi</th>
                <th style={{ textAlign: 'right' }}>Total Debit</th>
                <th style={{ textAlign: 'right' }}>Total Kredit</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th style={{ textAlign: 'center', width: 120 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <BookOpen size={32} style={{ opacity: 0.1, marginBottom: 8 }} />
                  <p>Belum ada jurnal.</p>
                </td></tr>
              ) : items.map(item => {
                const st = STATUS_COLORS[item.status] || STATUS_COLORS.draft;
                const tp = JOURNAL_TYPES.find(t => t.value === item.journal_type);
                return (
                  <tr key={item.id}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12, color: '#2563eb' }}>{item.journal_number}</td>
                    <td style={{ fontSize: 12 }}>{item.journal_date}</td>
                    <td style={{ fontSize: 12 }}>{tp?.label || item.journal_type}</td>
                    <td style={{ fontSize: 12, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.description}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.total_debit)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(item.total_credit)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                        {item.status === 'draft' && canUpdate && (
                          <button className="erp-btn-icon" onClick={() => openEdit(item)} title="Edit"><Edit size={12} /></button>
                        )}
                        {item.status === 'draft' && canApprove && (
                          <button className="erp-btn-icon" onClick={() => handlePost(item.id)} title="Posting"><Send size={12} color="#16a34a" /></button>
                        )}
                        {item.status === 'posted' && canVoid && (
                          <button className="erp-btn-icon" onClick={() => handleVoid(item.id)} title="Void"><Ban size={12} color="#dc2626" /></button>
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
          <div className="erp-drawer" style={{ width: 720 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>{editId ? 'Edit Jurnal' : 'Buat Jurnal Baru'}</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field"><label className="erp-label">Tanggal *</label><input className="erp-input" type="date" value={form.journal_date} onChange={e => setForm({ ...form, journal_date: e.target.value })} /></div>
                <div className="erp-field"><label className="erp-label">Tipe Jurnal *</label>
                  <select className="erp-select" value={form.journal_type} onChange={e => setForm({ ...form, journal_type: e.target.value })}>
                    {JOURNAL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}><label className="erp-label">Deskripsi *</label><input className="erp-input" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Deskripsi jurnal" /></div>

              <div style={{ marginTop: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label className="erp-label" style={{ margin: 0 }}>Baris Jurnal</label>
                  <button className="erp-btn" style={{ padding: '4px 10px', fontSize: 11 }} onClick={addLine}><Plus size={12} /> Tambah Baris</button>
                </div>
                <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc' }}>
                        <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid var(--border)', width: 40 }}>#</th>
                        <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>Akun (COA)</th>
                        <th style={{ padding: '8px 10px', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>Keterangan</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)', width: 120 }}>Debit</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', borderBottom: '1px solid var(--border)', width: 120 }}>Kredit</th>
                        <th style={{ padding: '8px 10px', textAlign: 'center', borderBottom: '1px solid var(--border)', width: 40 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {form.lines.map((line, idx) => (
                        <tr key={idx}>
                          <td style={{ padding: '6px 10px', borderBottom: '1px solid var(--border)', color: 'var(--text-faint)' }}>{idx + 1}</td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <select className="erp-select" style={{ width: '100%', fontSize: 11 }} value={line.coa_id} onChange={e => updateLine(idx, 'coa_id', e.target.value)}>
                              <option value="">Pilih Akun</option>
                              {coaList.map(c => <option key={c.id} value={c.id}>{c.code} - {c.name}</option>)}
                            </select>
                          </td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <input className="erp-input" style={{ fontSize: 11 }} value={line.description} onChange={e => updateLine(idx, 'description', e.target.value)} placeholder="Keterangan" />
                          </td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <input className="erp-input" style={{ textAlign: 'right', fontSize: 11 }} type="number" min={0} value={line.debit || ''} onChange={e => updateLine(idx, 'debit', parseFloat(e.target.value) || 0)} />
                          </td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)' }}>
                            <input className="erp-input" style={{ textAlign: 'right', fontSize: 11 }} type="number" min={0} value={line.credit || ''} onChange={e => updateLine(idx, 'credit', parseFloat(e.target.value) || 0)} />
                          </td>
                          <td style={{ padding: '4px 6px', borderBottom: '1px solid var(--border)', textAlign: 'center' }}>
                            <button className="erp-btn-icon" onClick={() => removeLine(idx)}><Trash2 size={12} color="var(--danger)" /></button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                        <td colSpan={3} style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontSize: 12 }}>TOTAL</td>
                        <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(totalDebit)}</td>
                        <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)', textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }}>{fmt(totalCredit)}</td>
                        <td style={{ padding: '8px 10px', borderTop: '2px solid var(--border)' }}></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
                {totalDebit !== totalCredit && (
                  <div style={{ marginTop: 8, padding: '6px 10px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 'var(--radius)', fontSize: 11, color: '#dc2626', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertCircle size={12} /> Total Debit ({fmt(totalDebit)}) harus sama dengan Total Kredit ({fmt(totalCredit)})
                  </div>
                )}
              </div>
            </div>
            <div className="erp-drawer-footer">
              <button className="erp-btn" onClick={() => setShowForm(false)}>Batal</button>
              <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving || totalDebit !== totalCredit}>
                {saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
