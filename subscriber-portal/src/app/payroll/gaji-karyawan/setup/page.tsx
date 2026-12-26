'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiErrorMessage, apiRequest } from '@/lib/api';
import EmployeeSelect, { useEmployees } from '@/components/EmployeeSelect';
import { StatusBadge } from '@/components/payroll/shared';
import { UserPlus, Search, Loader2, X, Save } from 'lucide-react';

export default function SetupGajiKaryawan() {
  const { employees } = useEmployees();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [form, setForm] = useState({
    employee_id: '',
    basic_salary: '',
    ptkp_status: 'TK/0',
    npwp: '',
    tax_method: 'GROSS',
    bank_code: '',
    bank_account_no: '',
    bank_account_name: '',
    effective_date: '',
    notes: '',
  });

  const endpoint = '/payroll/employee-salary';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint);
      setItems(data || []);
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal memuat data'), type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const resetForm = () => {
    setForm({
      employee_id: '',
      basic_salary: '',
      ptkp_status: 'TK/0',
      npwp: '',
      tax_method: 'GROSS',
      bank_code: '',
      bank_account_no: '',
      bank_account_name: '',
      effective_date: '',
      notes: '',
    });
  };

  const handleSave = async () => {
    if (!form.employee_id || !form.effective_date || Number(form.basic_salary) <= 0) { setToast({ message: 'Karyawan, gaji pokok, dan tanggal efektif wajib diisi', type: 'error' }); return; }
    setSaving(true);
    try {
      await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          basic_salary: Number(form.basic_salary),
        }),
      });
      setToast({ message: 'Tersimpan, berlaku setelah disetujui di Approval Perubahan Gaji', type: 'success' });
      resetForm();
      fetchData();
    } catch (err: any) {
      setToast({ message: apiErrorMessage(err, 'Gagal menyimpan data'), type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const filtered = items.filter((item: any) =>
    `${item.employee_name || ''} ${item.nip || ''}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="erp-page">
      {toast && (
        <div className={`erp-toast erp-toast-${toast.type}`}>
          {toast.message}
        </div>
      )}

      <div className="erp-topbar">
        <div className="erp-topbar-left">
          <UserPlus size={20} />
          <h1>Setup Gaji Karyawan</h1>
        </div>
      </div>

      <div className="erp-card">
        <h2 className="erp-card-title">Tambah Setup Gaji Baru</h2>
        <div className="erp-form-grid">
          <div className="erp-form-group">
            <label>Karyawan <span className="erp-required">*</span></label>
            <EmployeeSelect employees={employees} value={form.employee_id} onChange={id => setForm({ ...form, employee_id: id })} />
          </div>
          <div className="erp-form-group">
            <label>Gaji Pokok <span className="erp-required">*</span></label>
            <input
              type="number"
              className="erp-input"
              value={form.basic_salary}
              onChange={(e) => setForm({ ...form, basic_salary: e.target.value })}
            />
          </div>
          <div className="erp-form-group">
            <label>PTKP Status</label>
            <select
              className="erp-select"
              value={form.ptkp_status}
              onChange={(e) => setForm({ ...form, ptkp_status: e.target.value })}
            >
              <option value="TK/0">TK/0</option>
              <option value="TK/1">TK/1</option>
              <option value="TK/2">TK/2</option>
              <option value="TK/3">TK/3</option>
              <option value="K/0">K/0</option>
              <option value="K/1">K/1</option>
              <option value="K/2">K/2</option>
              <option value="K/3">K/3</option>
            </select>
          </div>
          <div className="erp-form-group">
            <label>NPWP</label>
            <input
              type="text"
              className="erp-input"
              value={form.npwp}
              onChange={(e) => setForm({ ...form, npwp: e.target.value })}
            />
          </div>
          <div className="erp-form-group">
            <label>Tax Method</label>
            <select
              className="erp-select"
              value={form.tax_method}
              onChange={(e) => setForm({ ...form, tax_method: e.target.value })}
            >
              <option value="GROSS">GROSS</option>
              <option value="GROSS_UP">GROSS_UP</option>
              <option value="NETT">NETT</option>
            </select>
          </div>
          <div className="erp-form-group">
            <label>Bank Code</label>
            <input
              type="text"
              className="erp-input"
              value={form.bank_code}
              onChange={(e) => setForm({ ...form, bank_code: e.target.value })}
            />
          </div>
          <div className="erp-form-group">
            <label>Bank Account No</label>
            <input
              type="text"
              className="erp-input"
              value={form.bank_account_no}
              onChange={(e) => setForm({ ...form, bank_account_no: e.target.value })}
            />
          </div>
          <div className="erp-form-group">
            <label>Bank Account Name</label>
            <input
              type="text"
              className="erp-input"
              value={form.bank_account_name}
              onChange={(e) => setForm({ ...form, bank_account_name: e.target.value })}
            />
          </div>
          <div className="erp-form-group">
            <label>Tanggal Efektif <span className="erp-required">*</span></label>
            <input
              type="date"
              className="erp-input"
              value={form.effective_date}
              onChange={(e) => setForm({ ...form, effective_date: e.target.value })}
            />
          </div>
          <div className="erp-form-group erp-form-group-full">
            <label>Notes</label>
            <textarea
              className="erp-textarea"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
        </div>
        <div className="erp-form-actions">
          <button className="erp-btn erp-btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 size={16} className="erp-spin" /> : <Save size={16} />}
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
          <button className="erp-btn erp-btn-secondary" onClick={resetForm}>
            <X size={16} /> Reset
          </button>
        </div>
      </div>

      <div className="erp-card">
        <div className="erp-topbar">
          <div className="erp-topbar-left">
            <h2 className="erp-card-title">Riwayat Setup Terbaru</h2>
          </div>
          <div className="erp-topbar-right">
            <div className="erp-search">
              <Search size={16} />
              <input
                type="text"
                placeholder="Cari Employee ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="erp-loading"><Loader2 size={24} className="erp-spin" /></div>
        ) : (
          <div className="erp-table-wrapper">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Karyawan</th>
                  <th>Gaji Pokok</th>
                  <th>PTKP Status</th>
                  <th>Tax Method</th>
                  <th>Tanggal Efektif</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="erp-empty">Tidak ada data</td></tr>
                ) : (
                  filtered.map((item: any, idx: number) => (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td>{item.employee_name || '-'}</td>
                      <td>Rp {new Intl.NumberFormat('id-ID').format(item.basic_salary)}</td>
                      <td>{item.ptkp_status}</td>
                      <td>{item.tax_method}</td>
                      <td>{item.effective_date ? new Date(item.effective_date).toLocaleDateString('id-ID') : '-'}</td>
                      <td>
                        <StatusBadge row={{ status: item.approval_status, rejection_reason: item.rejection_reason }} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
