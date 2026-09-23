'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus, Save, X, Loader2, CheckCircle, AlertCircle, RefreshCw,
  Landmark, ChevronLeft, ChevronRight
} from 'lucide-react';
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';

const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
const formatRupiah = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

interface SetoranItem {
  id: string;
  month: number;
  payment_date: string;
  amount: number;
  cumulative: number;
  remaining: number;
  ntpn: string;
  status: string;
  description: string;
}
interface BankAccount { id: string; name: string; account_number: string; }

const STATUS_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  pending: { bg: '#fef3c7', color: '#d97706', label: 'Pending' },
  paid: { bg: '#dcfce7', color: '#16a34a', label: 'Paid' },
  draft: { bg: '#f1f5f9', color: '#475569', label: 'Draft' },
  confirmed: { bg: '#dcfce7', color: '#16a34a', label: 'Dikonfirmasi' },
};

const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

export default function PPh25Page() {
  const { canCreate, canApprove } = usePerm('/finance/tax/pph25');
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [items, setItems] = useState<SetoranItem[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [estimatedPPh, setEstimatedPPh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };

  const [form, setForm] = useState({
    payment_date: new Date().toISOString().slice(0, 10),
    month: new Date().getMonth() + 1,
    amount: 0,
    bank_account_id: '',
    bukti_setoran: '',
    description: '',
  });

  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/finance/tax/pph25/summary/${selectedYear}`);
      const data = res.data || res;
      setItems(data.setoran || data.transactions || []);
      setEstimatedPPh(data.estimated_pph_badan || data.estimated_tax || 0);
    } catch (e: any) { notify(e?.message || 'Gagal memuat data', false); }
    finally { setLoading(false); }
  }, [selectedYear]);

  const fetchBankAccounts = useCallback(async () => {
    try {
      const res = await api.get('/finance/bank-accounts');
      setBankAccounts(res.data || res.items || []);
    } catch { }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { fetchBankAccounts(); }, [fetchBankAccounts]);

  const totalPaid = items.filter(i => i.status === 'confirmed' || i.status === 'paid').reduce((s, i) => s + (i.amount || 0), 0);
  const sisa = Math.max(0, estimatedPPh - totalPaid);
  const progressPct = estimatedPPh > 0 ? Math.min(100, (totalPaid / estimatedPPh) * 100) : 0;

  const handleSave = async () => {
    if (form.amount <= 0) { notify('Jumlah harus lebih dari 0', false); return; }
    if (!form.month || form.month < 1 || form.month > 12) { notify('Bulan tidak valid', false); return; }
    setSaving(true);
    try {
      await api.post('/finance/tax/pph25/setoran', { ...form, fiscal_year: selectedYear });
      setShowForm(false);
      setForm({ payment_date: new Date().toISOString().slice(0, 10), month: new Date().getMonth() + 1, amount: 0, bank_account_id: '', bukti_setoran: '', description: '' });
      fetchData(); notify('Setoran berhasil disimpan');
    } catch (e: any) { notify(e?.message || 'Gagal menyimpan', false); }
    finally { setSaving(false); }
  };

  const handleConfirm = async (id: string) => {
    if (!confirm('Konfirmasi setoran ini?')) return;
    try {
      await api.post(`/finance/tax/pph25/setoran/${id}/confirm`);
      fetchData(); notify('Setoran dikonfirmasi');
    } catch (e: any) { notify(e?.message || 'Gagal konfirmasi', false); }
  };

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat PPh 25..." />
      {toast && <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>{toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}</div>}

      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">PPh 25 - Angsuran Pajak Badan</div>
          <div className="erp-topbar-sub">Pelacakan angsuran bulanan PPh Badan</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="erp-select" style={{ width: 120 }} value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button className="erp-btn" onClick={fetchData}><RefreshCw size={14} /></button>
          {canCreate && (
            <button className="erp-btn erp-btn-primary" onClick={() => {
              setForm({ payment_date: new Date().toISOString().slice(0, 10), month: new Date().getMonth() + 1, amount: 0, bank_account_id: '', bukti_setoran: '', description: '' });
              setShowForm(true);
            }}>
              <Plus size={14} /> Input Setoran
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Landmark size={20} color="#16a34a" />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Total Setoran</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{formatRupiah(totalPaid)}</div>
              </div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: '#dbeafe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Landmark size={20} color="#2563eb" />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>PPh Badan Terutang</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{formatRupiah(estimatedPPh)}</div>
              </div>
            </div>
          </div>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 8, background: sisa > 0 ? '#fef3c7' : '#dcfce7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Landmark size={20} color={sisa > 0 ? '#d97706' : '#16a34a'} />
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>Sisa</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: sisa > 0 ? '#d97706' : '#16a34a' }}>{formatRupiah(sisa)}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="erp-card" style={{ padding: 20, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>Progress Pembayaran PPh 25</div>
            <div style={{ fontSize: 12, color: 'var(--text-faint)' }}>{progressPct.toFixed(1)}%</div>
          </div>
          <div style={{ background: '#e5e7eb', borderRadius: 8, height: 14, overflow: 'hidden' }}>
            <div style={{
              width: `${progressPct}%`,
              height: '100%',
              borderRadius: 8,
              background: progressPct >= 100 ? '#16a34a' : progressPct >= 75 ? '#d97706' : '#2563eb',
              transition: 'width 0.3s ease',
            }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 11, color: 'var(--text-faint)' }}>
            <span>Terbayar: {formatRupiah(totalPaid)}</span>
            <span>Terutang: {formatRupiah(estimatedPPh)}</span>
          </div>
        </div>

        <div className="erp-card">
          <table className="erp-table">
            <thead>
              <tr>
                <th>Bulan</th>
                <th style={{ textAlign: 'right' }}>Setoran</th>
                <th style={{ textAlign: 'right' }}>Kumulatif</th>
                <th style={{ textAlign: 'right' }}>Sisa</th>
                <th style={{ textAlign: 'center' }}>Status</th>
                <th style={{ textAlign: 'center', width: 80 }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-faint)' }}>
                  <Landmark size={32} style={{ opacity: 0.1, marginBottom: 8 }} />
                  <p>Belum ada setoran PPh 25 untuk tahun {selectedYear}.</p>
                </td></tr>
              ) : items.map((item, idx) => {
                const st = STATUS_COLORS[item.status] || STATUS_COLORS.draft;
                const cumulative = items.slice(0, idx + 1).filter(i => i.status === 'confirmed' || i.status === 'paid').reduce((s, i) => s + (i.amount || 0), 0);
                const rowSisa = Math.max(0, estimatedPPh - cumulative);
                return (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 600, fontSize: 12 }}>{MONTH_NAMES[item.month - 1] || `Bulan ${item.month}`}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, fontWeight: 600 }}>{fmt(item.amount)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: '#16a34a' }}>{fmt(cumulative)}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: rowSisa > 0 ? '#d97706' : '#16a34a' }}>{fmt(rowSisa)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: st.bg, color: st.color }}>{st.label}</span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {(item.status === 'draft' || item.status === 'pending') && canApprove && (
                        <button className="erp-btn-icon" onClick={() => handleConfirm(item.id)} title="Konfirmasi"><CheckCircle size={12} color="#16a34a" /></button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', background: '#fcfcfd', fontSize: 11, color: 'var(--text-faint)' }}>
            {items.length} setoran | Terkonfirmasi: {formatRupiah(totalPaid)}
          </div>
        </div>
      </div>

      {showForm && (
        <div className="erp-drawer-overlay" onClick={e => e.target === e.currentTarget && setShowForm(false)}>
          <div className="erp-drawer" style={{ width: 480 }} onClick={e => e.stopPropagation()}>
            <div className="erp-drawer-header">
              <span className="erp-drawer-title" style={{ fontSize: 16, fontWeight: 700 }}>Input Setoran PPh 25</span>
              <button className="erp-btn-icon" onClick={() => setShowForm(false)}><X size={16} /></button>
            </div>
            <div className="erp-drawer-body">
              <div className="erp-form-row">
                <div className="erp-field">
                  <label className="erp-label">Bulan *</label>
                  <select className="erp-select" value={form.month} onChange={e => setForm({ ...form, month: parseInt(e.target.value) })}>
                    {MONTH_NAMES.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Tanggal Setor *</label>
                  <input className="erp-input" type="date" value={form.payment_date} onChange={e => setForm({ ...form, payment_date: e.target.value })} />
                </div>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Jumlah Setoran *</label>
                <input className="erp-input" type="number" min={0} value={form.amount} onChange={e => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Rekening Bank</label>
                <select className="erp-select" value={form.bank_account_id} onChange={e => setForm({ ...form, bank_account_id: e.target.value })}>
                  <option value="">Pilih Rekening</option>
                  {bankAccounts.map(ba => <option key={ba.id} value={ba.id}>{ba.name} - {ba.account_number}</option>)}
                </select>
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Bukti Setoran</label>
                <input className="erp-input" value={form.bukti_setoran} onChange={e => setForm({ ...form, bukti_setoran: e.target.value })} placeholder="Nomor bukti setoran / NTPN" />
              </div>
              <div className="erp-field" style={{ marginTop: 12 }}>
                <label className="erp-label">Deskripsi</label>
                <textarea className="erp-textarea" rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Keterangan setoran" />
              </div>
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
