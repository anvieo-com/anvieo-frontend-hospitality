'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, Settings, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function KonfigurasiTHRPage() {
  const { canUpdate } = usePerm('/payroll/thr/konfigurasi');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    formula: 'gaji_pokok_x_bulan_kerja_12',
    min_work_months: 12,
    rounding_method: 'nearest_thousand',
    components_included: [] as string[],
    custom_formula: '',
    prorate_method: 'monthly',
    payment_month: 4,
    notes: '',
  });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const endpoint = '/payroll/thr-config';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint).catch(() => null);
      if (data) {
        setForm({
          formula: data.formula || 'gaji_pokok_x_bulan_kerja_12',
          min_work_months: data.min_work_months ?? 12,
          rounding_method: data.rounding_method || 'nearest_thousand',
          components_included: data.components_included || [],
          custom_formula: data.custom_formula || '',
          prorate_method: data.prorate_method || 'monthly',
          payment_month: data.payment_month ?? 4,
          notes: data.notes || '',
        });
      }
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat konfigurasi', type: 'error' });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiRequest(endpoint, { method: 'PUT', body: JSON.stringify(form) });
      setToast({ message: 'Konfigurasi THR berhasil disimpan!', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menyimpan konfigurasi', type: 'error' });
    } finally { setSaving(false); }
  };

  const formulaOptions = [
    { value: 'gaji_pokok_x_bulan_kerja_12', label: 'Gaji Pokok × (Bulan Kerja / 12)' },
    { value: 'gaji_pokok_full', label: 'Gaji Pokok (Full)' },
    { value: 'gaji_pokok_plus_tunjangan', label: 'Gaji Pokok + Tunjangan Tetap' },
    { value: 'custom', label: 'Custom Formula' },
  ];

  const roundingOptions = [
    { value: 'none', label: 'Tanpa Pembulatan' },
    { value: 'nearest_hundred', label: 'Pembulatan ke Ratusan' },
    { value: 'nearest_thousand', label: 'Pembulatan ke Ribuan' },
    { value: 'nearest_ten_thousand', label: 'Pembulatan ke Puluhan Ribu' },
    { value: 'floor_thousand', label: 'Bulatkan ke Bawah (Ribuan)' },
  ];

  const componentOptions = [
    { key: 'basic_salary', label: 'Gaji Pokok' },
    { key: 'fixed_allowance', label: 'Tunjangan Tetap' },
    { key: 'position_allowance', label: 'Tunjangan Jabatan' },
    { key: 'transport_allowance', label: 'Tunjangan Transport' },
    { key: 'meal_allowance', label: 'Tunjangan Makan' },
  ];

  const toggleComponent = (key: string) => {
    setForm(prev => ({
      ...prev,
      components_included: prev.components_included.includes(key)
        ? prev.components_included.filter(c => c !== key)
        : [...prev.components_included, key],
    }));
  };

  if (loading) {
    return (
      <div className="erp-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={24} className="erp-spin" />
      </div>
    );
  }

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title">Konfigurasi THR</div>
          <div className="erp-topbar-sub">Atur formula dan parameter perhitungan THR</div>
        </div>
        {canUpdate && (
          <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 size={14} className="erp-spin" /> : <Settings size={14} />}
            {saving ? 'Menyimpan...' : 'Simpan Konfigurasi'}
          </button>
        )}
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, maxWidth: 900 }}>
          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Settings size={16} style={{ color: '#2563eb' }} />
              Formula THR
            </div>

            <div className="erp-field">
              <label className="erp-label">Formula Perhitungan <span style={{ color: '#ef4444' }}>*</span></label>
              <select className="erp-select" value={form.formula} onChange={e => setForm({ ...form, formula: e.target.value })}>
                {formulaOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>

            {form.formula === 'custom' && (
              <div className="erp-field">
                <label className="erp-label">Custom Formula</label>
                <textarea className="erp-input" rows={3} value={form.custom_formula} onChange={e => setForm({ ...form, custom_formula: e.target.value })} placeholder="Contoh: basic_salary * work_months / 12" style={{ resize: 'vertical', fontFamily: 'monospace', fontSize: 12 }} />
              </div>
            )}

            <div className="erp-field">
              <label className="erp-label">Minimum Masa Kerja (bulan)</label>
              <input className="erp-input" type="number" value={form.min_work_months} onChange={e => setForm({ ...form, min_work_months: parseInt(e.target.value) || 0 })} placeholder="12" />
              <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>Karyawan dengan masa kerja kurang dari ini tidak mendapat THR</div>
            </div>

            <div className="erp-field">
              <label className="erp-label">Metode Pembulatan</label>
              <select className="erp-select" value={form.rounding_method} onChange={e => setForm({ ...form, rounding_method: e.target.value })}>
                {roundingOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>

            <div className="erp-field">
              <label className="erp-label">Metode Prorata</label>
              <select className="erp-select" value={form.prorate_method} onChange={e => setForm({ ...form, prorate_method: e.target.value })}>
                <option value="monthly">Per Bulan</option>
                <option value="daily">Per Hari</option>
                <option value="exact">Tepat</option>
              </select>
            </div>

            <div className="erp-field">
              <label className="erp-label">Bulan Pembayaran THR</label>
              <select className="erp-select" value={form.payment_month} onChange={e => setForm({ ...form, payment_month: parseInt(e.target.value) })}>
                {[1,2,3,4,5,6,7,8,9,10,11,12].map(m => (
                  <option key={m} value={m}>{new Date(2024, m - 1).toLocaleString('id-ID', { month: 'long' })}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="erp-card" style={{ padding: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 16 }}>Komponen yang Masuk Hitungan</div>
            <p style={{ fontSize: 12, color: '#64748b', marginBottom: 16 }}>Pilih komponen penghasilan yang digunakan dalam perhitungan THR.</p>

            {componentOptions.map(comp => (
              <label key={comp.key} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', marginBottom: 6, borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer', background: form.components_included.includes(comp.key) ? '#eff6ff' : 'transparent', transition: 'all 0.15s' }}>
                <input type="checkbox" checked={form.components_included.includes(comp.key)} onChange={() => toggleComponent(comp.key)} />
                <span style={{ fontSize: 13, fontWeight: form.components_included.includes(comp.key) ? 600 : 400 }}>{comp.label}</span>
              </label>
            ))}

            <div className="erp-field" style={{ marginTop: 20 }}>
              <label className="erp-label">Catatan</label>
              <textarea className="erp-input" rows={3} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Catatan konfigurasi THR..." style={{ resize: 'vertical' }} />
            </div>

            <div style={{ marginTop: 16, padding: 12, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, fontSize: 12 }}>
              <strong>Preview Formula:</strong>
              <div style={{ marginTop: 4, fontFamily: 'monospace', fontSize: 11 }}>
                {form.formula === 'gaji_pokok_x_bulan_kerja_12' && 'THR = Gaji Pokok × (Masa Kerja Bulan / 12)'}
                {form.formula === 'gaji_pokok_full' && 'THR = Gaji Pokok (1 bulan penuh)'}
                {form.formula === 'gaji_pokok_plus_tunjangan' && 'THR = (Gaji Pokok + Tunjangan Tetap) × (Masa Kerja / 12)'}
                {form.formula === 'custom' && (form.custom_formula || 'Masukkan formula custom...')}
              </div>
              <div style={{ marginTop: 4, fontSize: 11, color: '#92400e' }}>
                Min. masa kerja: {form.min_work_months} bulan | Pembulatan: {roundingOptions.find(o => o.value === form.rounding_method)?.label}
              </div>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px', background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`, borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b' }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}
