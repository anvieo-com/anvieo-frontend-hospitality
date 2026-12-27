'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Loader2, Save, Eye, GripVertical, Type, Image, Table, Hash, AlignLeft, FileText } from 'lucide-react';

interface TemplateField {
  id: string;
  type: 'header' | 'logo' | 'employee_info' | 'earnings_table' | 'deductions_table' | 'net_pay' | 'footer' | 'custom';
  label: string;
  visible: boolean;
  order: number;
}

const defaultFields: TemplateField[] = [
  { id: 'header', type: 'header', label: 'Header (Judul & Periode)', visible: true, order: 0 },
  { id: 'logo', type: 'logo', label: 'Logo Perusahaan', visible: true, order: 1 },
  { id: 'employee_info', type: 'employee_info', label: 'Info Karyawan (Nama, NIK, Dept, PTKP)', visible: true, order: 2 },
  { id: 'earnings_table', type: 'earnings_table', label: 'Tabel Penghasilan', visible: true, order: 3 },
  { id: 'deductions_table', type: 'deductions_table', label: 'Tabel Potongan', visible: true, order: 4 },
  { id: 'net_pay', type: 'net_pay', label: 'Net Pay Summary', visible: true, order: 5 },
  { id: 'footer', type: 'footer', label: 'Footer (Bank & Rekening)', visible: true, order: 6 },
];

const fieldIcons: Record<string, any> = {
  header: Type,
  logo: Image,
  employee_info: Hash,
  earnings_table: Table,
  deductions_table: Table,
  net_pay: AlignLeft,
  footer: FileText,
};

export default function TemplatePayslipPage() {
  const [fields, setFields] = useState<TemplateField[]>(defaultFields);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchTemplate = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/payroll/payslips/template');
      if (data?.fields && Array.isArray(data.fields)) {
        setFields(data.fields);
      }
    } catch {} finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTemplate(); }, [fetchTemplate]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleDragStart = (idx: number) => setDragIdx(idx);
  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    if (dragIdx === null || dragIdx === idx) return;
    const reordered = [...fields];
    const [moved] = reordered.splice(dragIdx, 1);
    reordered.splice(idx, 0, moved);
    setFields(reordered.map((f, i) => ({ ...f, order: i })));
    setDragIdx(idx);
  };
  const handleDragEnd = () => setDragIdx(null);

  const toggleVisibility = (id: string) => {
    setFields(prev => prev.map(f => f.id === id ? { ...f, visible: !f.visible } : f));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiRequest('/payroll/payslips/template', { method: 'PUT', body: JSON.stringify({ fields }) });
      setToast({ message: 'Template berhasil disimpan!', type: 'success' });
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal menyimpan template', type: 'error' });
    } finally {
      setSaving(false);
    }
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
          <div className="erp-topbar-title">Template Payslip</div>
          <div className="erp-topbar-sub">Atur tampilan dan susunan slip gaji</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="erp-btn" onClick={() => setPreview(!preview)}><Eye size={14} /> {preview ? 'Edit' : 'Preview'}</button>
          <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 size={14} className="erp-spin" /> : <Save size={14} />} Simpan Template
          </button>
        </div>
      </div>

      <div className="erp-scroll" style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: preview ? '1fr 1fr' : '1fr', gap: 24, maxWidth: 1000 }}>
          <div className="erp-card">
            <div className="erp-card-header">
              <GripVertical size={14} />
              <span style={{ fontWeight: 600, fontSize: 14 }}>Susunan Field</span>
              <span style={{ fontSize: 11, color: '#94a3b8', marginLeft: 'auto' }}>Drag untuk mengurutkan</span>
            </div>
            <div style={{ padding: 12 }}>
              {fields.map((field, idx) => {
                const Icon = fieldIcons[field.type] || FileText;
                return (
                  <div
                    key={field.id}
                    draggable
                    onDragStart={() => handleDragStart(idx)}
                    onDragOver={e => handleDragOver(e, idx)}
                    onDragEnd={handleDragEnd}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', marginBottom: 6,
                      background: dragIdx === idx ? '#eff6ff' : '#fff', border: '1px solid var(--border)',
                      borderRadius: 6, cursor: 'grab', opacity: field.visible ? 1 : 0.5,
                      transition: 'all 0.15s',
                    }}
                  >
                    <GripVertical size={14} color="#94a3b8" />
                    <Icon size={14} color="#3b82f6" />
                    <span style={{ flex: 1, fontSize: 13, fontWeight: 500 }}>{field.label}</span>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', fontSize: 11, color: '#64748b' }}>
                      <input type="checkbox" checked={field.visible} onChange={() => toggleVisibility(field.id)} />
                      Tampil
                    </label>
                  </div>
                );
              })}
            </div>
          </div>

          {preview && (
            <div className="erp-card">
              <div className="erp-card-header">
                <Eye size={14} />
                <span style={{ fontWeight: 600, fontSize: 14 }}>Preview</span>
              </div>
              <div style={{ padding: 24 }}>
                <div data-paper data-keep-color style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 24, background: '#fff', fontSize: 12 }}>
                  {fields.filter(f => f.visible).map(f => {
                    switch (f.type) {
                      case 'header':
                        return <div key={f.id} style={{ textAlign: 'center', borderBottom: '2px solid #1e293b', paddingBottom: 12, marginBottom: 16 }}><div style={{ fontWeight: 700, fontSize: 16 }}>SLIP GAJI</div><div style={{ color: '#64748b', fontSize: 11 }}>Periode: Agustus 2026</div></div>;
                      case 'logo':
                        return <div key={f.id} style={{ textAlign: 'center', marginBottom: 12 }}><div style={{ width: 80, height: 40, background: '#f1f5f9', borderRadius: 4, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#94a3b8' }}>LOGO</div></div>;
                      case 'employee_info':
                        return <div key={f.id} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, marginBottom: 16 }}><div>Nama: <strong>Budi Santoso</strong></div><div>NIK: <strong>EMP-001</strong></div><div>Dept: <strong>Finance</strong></div><div>PTKP: <strong>K/1</strong></div></div>;
                      case 'earnings_table':
                        return <div key={f.id} style={{ marginBottom: 16 }}><div style={{ fontWeight: 700, fontSize: 11, color: '#166534', marginBottom: 4 }}>PENGHASILAN</div><table style={{ width: '100%' }}><tbody><tr><td>Gaji Pokok</td><td style={{ textAlign: 'right' }}>10.000.000</td></tr><tr><td>Transport</td><td style={{ textAlign: 'right' }}>500.000</td></tr><tr><td>Makan</td><td style={{ textAlign: 'right' }}>500.000</td></tr></tbody></table></div>;
                      case 'deductions_table':
                        return <div key={f.id} style={{ marginBottom: 16 }}><div style={{ fontWeight: 700, fontSize: 11, color: '#991b1b', marginBottom: 4 }}>POTONGAN</div><table style={{ width: '100%' }}><tbody><tr><td>BPJS Kes</td><td style={{ textAlign: 'right' }}>100.000</td></tr><tr><td>BPJS JHT</td><td style={{ textAlign: 'right' }}>200.000</td></tr><tr><td>PPh 21</td><td style={{ textAlign: 'right' }}>350.000</td></tr></tbody></table></div>;
                      case 'net_pay':
                        return <div key={f.id} style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 6, padding: 10, textAlign: 'center', marginBottom: 16 }}><div style={{ fontSize: 10, fontWeight: 600, color: '#166534' }}>NET PAY</div><div style={{ fontSize: 16, fontWeight: 800, color: '#166534' }}>Rp 10.750.000</div></div>;
                      case 'footer':
                        return <div key={f.id} style={{ borderTop: '1px solid #e2e8f0', paddingTop: 8, color: '#64748b', fontSize: 11 }}>Bank: BCA | Rek: 1234567890</div>;
                      default:
                        return null;
                    }
                  })}
                </div>
              </div>
            </div>
          )}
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
