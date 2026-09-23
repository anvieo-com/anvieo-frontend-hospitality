'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Plus, Edit2, Trash2, Search, Loader2, Settings, X } from 'lucide-react';
import { usePerm } from '@/components/PermissionGate';

export default function KonfigurasiPesangonPage() {
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const { canUpdate } = usePerm('/payroll/pesangon/konfigurasi');

  const endpoint = '/payroll/severance-config';

  const formatCurrency = (val: number) => new Intl.NumberFormat('id-ID').format(val || 0);

  const defaultFormula = [
    { min_year: 0, max_year: 1, label: '< 1 tahun', base_months: 1, extra_months: 0 },
    { min_year: 1, max_year: 2, label: '1 - 2 tahun', base_months: 2, extra_months: 0 },
    { min_year: 2, max_year: 3, label: '2 - 3 tahun', base_months: 3, extra_months: 0 },
    { min_year: 3, max_year: 4, label: '3 - 4 tahun', base_months: 4, extra_months: 0 },
    { min_year: 4, max_year: 5, label: '4 - 5 tahun', base_months: 5, extra_months: 0 },
    { min_year: 5, max_year: 6, label: '5 - 6 tahun', base_months: 6, extra_months: 0 },
    { min_year: 6, max_year: 7, label: '6 - 7 tahun', base_months: 7, extra_months: 0 },
    { min_year: 7, max_year: 8, label: '7 - 8 tahun', base_months: 8, extra_months: 0 },
    { min_year: 8, max_year: 0, label: '≥ 8 tahun', base_months: 9, extra_months: 0 },
  ];

  const [formula, setFormula] = useState(defaultFormula);
  const [tunjanganTetap, setTunjanganTetap] = useState<string[]>([]);

  const availableTunjangan = [
    { code: 'TUNJANGAN_JABATAN', name: 'Tunjangan Jabatan' },
    { code: 'TUNJANGAN_TRANSPORT', name: 'Tunjangan Transport' },
    { code: 'TUNJANGAN_MAKAN', name: 'Tunjangan Makan' },
    { code: 'TUNJANGAN_KOMUNIKASI', name: 'Tunjangan Komunikasi' },
    { code: 'TUNJANGAN_PERUMAHAN', name: 'Tunjangan Perumahan' },
    { code: 'TUNJANGAN_ANAK', name: 'Tunjangan Anak' },
    { code: 'TUNJANGAN_ISTRI', name: 'Tunjangan Istri' },
  ];

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint).catch(() => null);
      if (data) {
        setConfig(data);
        if (data.formula && Array.isArray(data.formula)) {
          setFormula(data.formula);
        }
        if (data.tunjangan_tetap && Array.isArray(data.tunjangan_tetap)) {
          setTunjanganTetap(data.tunjangan_tetap);
        }
      }
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleFormulaChange = (idx: number, field: string, value: number) => {
    const updated = [...formula];
    updated[idx] = { ...updated[idx], [field]: value };
    setFormula(updated);
  };

  const toggleTunjangan = (code: string) => {
    setTunjanganTetap(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiRequest(endpoint, {
        method: 'PUT',
        body: JSON.stringify({ formula, tunjangan_tetap: tunjanganTetap }),
      });
      setToast({ message: 'Konfigurasi pesangon berhasil disimpan!', type: 'success' });
      fetchData();
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menyimpan konfigurasi', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        <div className="erp-topbar" style={{ flexShrink: 0 }}>
          <div>
            <div className="erp-topbar-title"><Settings size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Konfigurasi Pesangon</div>
            <div className="erp-topbar-sub">Pengaturan formula pesangon berdasarkan PP 35/2021</div>
          </div>
        </div>
        <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
          <div className="erp-empty"><Loader2 size={24} className="erp-spin" /><p style={{ margin: '8px 0 0', fontSize: 13 }}>Memuat konfigurasi...</p></div>
        </div>
      </div>
    );
  }

  return (
    <div className="erp-page" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="erp-topbar" style={{ flexShrink: 0 }}>
        <div>
          <div className="erp-topbar-title"><Settings size={18} style={{ marginRight: 8, verticalAlign: 'middle' }} />Konfigurasi Pesangon</div>
          <div className="erp-topbar-sub">Pengaturan formula pesangon berdasarkan PP 35/2021</div>
        </div>
        {canUpdate && (
          <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 size={14} className="erp-spin" /> : null} Simpan Konfigurasi
          </button>
        )}
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '0 24px' }}>
        <div className="erp-card" style={{ marginBottom: 16 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 16 }}>Formula Pesangon (PP 35/2021)</div>
          <table className="erp-table erp-table-compact">
            <thead>
              <tr>
                <th>Masa Kerja</th>
                <th style={{ textAlign: 'center' }}>Dari (Tahun)</th>
                <th style={{ textAlign: 'center' }}>Sampai (Tahun)</th>
                <th style={{ textAlign: 'center' }}>Pesangon (Bulan)</th>
                <th style={{ textAlign: 'center' }}>Uang Penghargaan (Bulan)</th>
              </tr>
            </thead>
            <tbody>
              {formula.map((row: any, idx: number) => (
                <tr key={idx}>
                  <td style={{ fontWeight: 600 }}>{row.label}</td>
                  <td style={{ textAlign: 'center' }}>
                    <input className="erp-input" type="number" value={row.min_year}
                      onChange={e => handleFormulaChange(idx, 'min_year', parseInt(e.target.value) || 0)}
                      style={{ width: 70, textAlign: 'center' }} disabled={!canUpdate} />
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <input className="erp-input" type="number" value={row.max_year}
                      onChange={e => handleFormulaChange(idx, 'max_year', parseInt(e.target.value) || 0)}
                      style={{ width: 70, textAlign: 'center' }} disabled={!canUpdate} />
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <input className="erp-input" type="number" value={row.base_months}
                      onChange={e => handleFormulaChange(idx, 'base_months', parseInt(e.target.value) || 0)}
                      style={{ width: 70, textAlign: 'center' }} disabled={!canUpdate} />
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <input className="erp-input" type="number" value={row.extra_months}
                      onChange={e => handleFormulaChange(idx, 'extra_months', parseInt(e.target.value) || 0)}
                      style={{ width: 70, textAlign: 'center' }} disabled={!canUpdate} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="erp-card">
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 16 }}>Tunjangan Tetap yang Masuk Perhitungan</div>
          <p style={{ fontSize: 12, color: 'var(--text-sub)', marginBottom: 16 }}>
            Pilih komponen tunjangan tetap yang diikutsertakan dalam dasar perhitungan pesangon.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
            {availableTunjangan.map(t => (
              <label key={t.code} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px',
                border: `1px solid ${tunjanganTetap.includes(t.code) ? '#3b82f6' : 'var(--border)'}`,
                borderRadius: 8, cursor: canUpdate ? 'pointer' : 'default',
                background: tunjanganTetap.includes(t.code) ? '#eff6ff' : 'transparent',
                transition: 'all 0.15s',
              }}>
                <input type="checkbox" checked={tunjanganTetap.includes(t.code)}
                  onChange={() => toggleTunjangan(t.code)} disabled={!canUpdate} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{t.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-faint)', fontFamily: 'monospace' }}>{t.code}</div>
                </div>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="erp-card-footer" style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)', padding: '12px 24px', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: '#94a3b8' }}>{tunjanganTetap.length} tunjangan dipilih</span>
        {canUpdate && (
          <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        )}
      </div>

      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 99999, display: 'flex', alignItems: 'center', gap: 10, padding: '12px 20px',
          background: toast.type === 'success' ? '#f0fdf4' : '#fef2f2', border: `1px solid ${toast.type === 'success' ? '#bbf7d0' : '#fecaca'}`,
          borderRadius: 10, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontSize: 13, fontWeight: 600, color: toast.type === 'success' ? '#166534' : '#991b1b',
        }}>
          {toast.type === 'success' ? '✓' : '✕'} {toast.message}
        </div>
      )}
    </div>
  );
}
