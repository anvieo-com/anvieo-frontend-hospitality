'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Edit, Trash2, X, Check, Phone, MapPin, Clock, Briefcase,
  ExternalLink, ShieldCheck, Mail, DollarSign
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface HrmEmployee {
  id: string;
  emp_number: string;
  name: string;
  mobile?: string;
  email?: string;
  department?: string;
}

interface HkMaid {
  id: string;
  employee_id?: string | null;
  staff_code: string;
  name: string;
  phone?: string;
  email?: string;
  photo?: string;
  shift: string;
  assigned_floor: string;
  is_active: boolean;
  assigned_rooms_today: number;
  is_hrm_synced?: boolean;
  hrm_emp_number?: string;
  hrm_department?: string;
}

export default function HousekeepingMaidsPage() {
  const [loading, setLoading] = useState(true);
  const [maids, setMaids] = useState<HkMaid[]>([]);
  const [hrmEmployees, setHrmEmployees] = useState<HrmEmployee[]>([]);
  const [search, setSearch] = useState('');
  const [shiftFilter, setShiftFilter] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // Modal / Drawer
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  // Choice mode: Pick existing HRM employee or create new
  const [inputMode, setInputMode] = useState<'pick_hrm' | 'new_staff'>('pick_hrm');
  const [selectedHrmId, setSelectedHrmId] = useState('');

  const [formData, setFormData] = useState({
    employee_id: '',
    staff_code: '',
    name: '',
    phone: '',
    email: '',
    photo: '',
    shift: 'MORNING',
    assigned_floor: 'Floor 1',
    is_active: true,
    sync_to_hrm: true,
  });

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [maidData, empData] = await Promise.all([
        api.get('/hotel/housekeeping/maids'),
        api.get('/hotel/housekeeping/hrm-employees').catch(() => [])
      ]);
      setMaids(maidData || []);
      setHrmEmployees(empData || []);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat profil attendant', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setEditingId(null);
    setInputMode(hrmEmployees.length > 0 ? 'pick_hrm' : 'new_staff');
    setSelectedHrmId(hrmEmployees[0]?.id || '');

    const firstEmp = hrmEmployees[0];
    setFormData({
      employee_id: firstEmp?.id || '',
      staff_code: firstEmp?.emp_number || `HK-${String(maids.length + 1).padStart(3, '0')}`,
      name: firstEmp?.name || '',
      phone: firstEmp?.mobile || '',
      email: firstEmp?.email || '',
      photo: '',
      shift: 'MORNING',
      assigned_floor: 'Floor 1',
      is_active: true,
      sync_to_hrm: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (maid: HkMaid) => {
    setModalMode('edit');
    setEditingId(maid.id);
    setInputMode('new_staff');
    setFormData({
      employee_id: maid.employee_id || '',
      staff_code: maid.staff_code,
      name: maid.name,
      phone: maid.phone || '',
      email: maid.email || '',
      photo: maid.photo || '',
      shift: maid.shift,
      assigned_floor: maid.assigned_floor,
      is_active: maid.is_active,
      sync_to_hrm: true,
    });
    setIsModalOpen(true);
  };

  const handleHrmEmployeeSelect = (empId: string) => {
    setSelectedHrmId(empId);
    const emp = hrmEmployees.find(e => e.id === empId);
    if (emp) {
      setFormData(prev => ({
        ...prev,
        employee_id: emp.id,
        staff_code: emp.emp_number,
        name: emp.name,
        phone: emp.mobile || prev.phone,
        email: emp.email || prev.email,
      }));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.staff_code || !formData.name) {
      notify('Kode staf dan nama attendant wajib diisi', false);
      return;
    }

    try {
      const payload = {
        ...formData,
        employee_id: formData.employee_id ? formData.employee_id : undefined,
      };

      if (modalMode === 'create') {
        await api.post('/hotel/housekeeping/maids', payload);
        notify('Attendant berhasil didaftarkan dan disinkronkan ke Modul HRM & Payroll!');
      } else if (editingId) {
        await api.put(`/hotel/housekeeping/maids/${editingId}`, payload);
        notify('Perubahan profil attendant & data HRM berhasil disimpan!');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan attendant', false);
    }
  };

  const handleDelete = async (m: HkMaid) => {
    if (!window.confirm(`Hapus attendant "${m.name}" (${m.staff_code})?`)) return;
    try {
      await api.delete(`/hotel/housekeeping/maids/${m.id}`);
      notify(`Attendant ${m.name} berhasil dihapus!`);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus attendant', false);
    }
  };

  const filtered = maids.filter(m => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.staff_code.toLowerCase().includes(q) ||
      (m.phone || '').toLowerCase().includes(q) ||
      m.assigned_floor.toLowerCase().includes(q);
    const matchShift = !shiftFilter || m.shift === shiftFilter;
    return matchSearch && matchShift;
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* ── TOPBAR (ANVIEO STANDARD) ── */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} color="var(--brand)" />
            <span>Attendants &amp; Maids (HRM Integrated)</span>
          </div>
          <div className="erp-topbar-sub">
            Hospitality &middot; Housekeeping &middot; Master & Konfigurasi &middot; Staf tata graha terintegrasi data karyawan HRM &amp; penggajian (payroll)
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadData} title="Refresh Data">
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateModal}>
            <Plus size={14} /> Tambah Maid / Attendant
          </button>
        </div>
      </div>

      {/* ── SCROLLABLE BODY (ANVIEO STANDARD) ── */}
      <div className="erp-scroll">
        {/* Toast */}
        {toast && (
          <div
            style={{
              position: 'fixed',
              top: 20,
              right: 20,
              zIndex: 9999,
              padding: '10px 18px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              background: toast.ok ? '#10b981' : '#ef4444',
              color: '#fff',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Header Filter Card */}
        <div
          className="erp-card"
          style={{
            marginBottom: 12,
            padding: '12px 16px',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 6,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)' }}>
              Daftar Maid &amp; Housekeeping Attendant ({maids.length})
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 }}>
              Staf attendant kebersihan yang terintegrasi 100% dengan database HRM Karyawan, absensi shift harian, dan sistem Penggajian (Payroll)
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Link
              href="/hrm/employees"
              className="erp-btn erp-btn-secondary"
              style={{ padding: '6px 12px', height: 30, fontSize: 11.5, textDecoration: 'none' }}
              title="Buka Modul HRM Master Karyawan"
            >
              <Briefcase size={13} style={{ marginRight: 4 }} />
              Buka Modul HRM
            </Link>

            <Link
              href="/payroll"
              className="erp-btn erp-btn-secondary"
              style={{ padding: '6px 12px', height: 30, fontSize: 11.5, textDecoration: 'none' }}
              title="Buka Modul Penggajian"
            >
              <DollarSign size={13} style={{ marginRight: 4 }} />
              Payroll
            </Link>

            <button
              className="erp-btn erp-btn-primary"
              onClick={openCreateModal}
              style={{ padding: '6px 14px', height: 30, fontSize: 12 }}
            >
              <Plus size={14} style={{ marginRight: 4 }} />
              New Maid
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, borderTop: '1px solid var(--border, #f1f5f9)', paddingTop: 8 }}>
          <div style={{ position: 'relative', width: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 8, top: 7, color: '#94a3b8' }} />
            <input
              type="text"
              className="erp-input"
              placeholder="Cari nama / kode attendant..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: 28, height: 28, fontSize: 11.5, width: '100%' }}
            />
          </div>

          <select
            className="erp-select"
            value={shiftFilter}
            onChange={e => setShiftFilter(e.target.value)}
            style={{ height: 28, fontSize: 11.5, minWidth: 120 }}
          >
            <option value="">Semua Shift</option>
            <option value="MORNING">Pagi (Morning)</option>
            <option value="EVENING">Sore (Evening)</option>
            <option value="NIGHT">Malam (Night)</option>
          </select>

          <button
            className="erp-btn erp-btn-secondary"
            onClick={loadData}
            style={{ padding: '4px 10px', height: 28 }}
          >
            <RefreshCw size={13} />
          </button>
        </div>

      {/* Maid List Table */}
      <div
        className="erp-card"
        style={{
          padding: 0,
          overflow: 'hidden',
          border: '1px solid var(--border, #cbd5e1)',
          borderRadius: 6,
        }}
      >
        <table className="erp-table" style={{ fontSize: 12, width: '100%', borderCollapse: 'collapse' }}>
          <thead style={{ background: '#f1f5f9' }}>
            <tr>
              <th style={{ width: 110 }}>Staff Code / NIP</th>
              <th style={{ width: 200 }}>Nama Attendant</th>
              <th style={{ width: 140 }}>Telepon / WhatsApp</th>
              <th style={{ width: 110 }}>Shift</th>
              <th style={{ width: 120 }}>Lantai Ditugaskan</th>
              <th style={{ width: 110, textAlign: 'center' }}>Kamar Hari Ini</th>
              <th style={{ width: 180 }}>Integrasi HRM &amp; Payroll</th>
              <th style={{ width: 80, textAlign: 'center' }}>Status</th>
              <th style={{ width: 90, textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', padding: '30px 0', color: '#94a3b8' }}>
                  Belum ada data attendant. Klik <strong>New Maid</strong> untuk menambahkan staf yang terhubung ke HRM &amp; Penggajian.
                </td>
              </tr>
            ) : (
              filtered.map(m => (
                <tr key={m.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ fontWeight: 700, color: 'var(--text-main, #1e293b)' }}>
                    <span style={{ padding: '2px 6px', background: '#e2e8f0', borderRadius: 4, fontSize: 11 }}>
                      {m.staff_code}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{m.name}</div>
                    {m.email && <div style={{ fontSize: 10.5, color: '#64748b' }}>{m.email}</div>}
                  </td>
                  <td>{m.phone || '-'}</td>
                  <td>
                    <span className="chip chip-primary" style={{ fontSize: 10 }}>
                      {m.shift}
                    </span>
                  </td>
                  <td>{m.assigned_floor}</td>
                  <td style={{ textAlign: 'center', fontWeight: 700 }}>
                    <span style={{ padding: '2px 8px', borderRadius: 10, background: '#f1f5f9' }}>
                      {m.assigned_rooms_today} Kamar
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span className="chip chip-success" style={{ fontSize: 9.5 }}>
                        <ShieldCheck size={10} style={{ marginRight: 2 }} />
                        HRM &amp; Payroll Ready
                      </span>
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {m.is_active ? (
                      <span className="chip chip-success" style={{ fontSize: 10 }}>Aktif</span>
                    ) : (
                      <span className="chip chip-neutral" style={{ fontSize: 10 }}>Non-aktif</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
                      <button
                        className="erp-btn erp-btn-secondary"
                        onClick={() => openEditModal(m)}
                        title="Edit Profil"
                        style={{ padding: '3px 7px', height: 26 }}
                      >
                        <Edit size={12} />
                      </button>
                      <button
                        className="erp-btn erp-btn-secondary"
                        onClick={() => handleDelete(m)}
                        title="Hapus"
                        style={{ padding: '3px 7px', height: 26, color: '#ef4444' }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {/* End erp-scroll */}
      </div>

      {/* ── MODAL DIALOG: ADD / EDIT MAID WITH HRM SEAMLESS INTEGRATION ──────── */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            className="erp-card"
            style={{
              width: 440,
              padding: 0,
              borderRadius: 6,
              background: '#fcfcfd',
              border: '1px solid #cbd5e1',
              boxShadow: '0 8px 30px rgba(0,0,0,0.18)',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '10px 14px',
                background: '#eef2f6',
                borderBottom: '1px solid #cbd5e1',
                fontWeight: 700,
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span>{modalMode === 'create' ? 'Add New Maid / Attendant' : 'Edit Maid Profile'}</span>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSave} style={{ padding: '14px 16px', fontSize: 11.5 }}>
              {modalMode === 'create' && hrmEmployees.length > 0 && (
                <div style={{ marginBottom: 12, padding: 8, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6 }}>
                  <label style={{ color: '#334155', fontWeight: 700, display: 'block', marginBottom: 6 }}>
                    Sumber Data Karyawan (HRM Integration):
                  </label>
                  <div style={{ display: 'flex', gap: 14, marginBottom: 8 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="input_mode"
                        value="pick_hrm"
                        checked={inputMode === 'pick_hrm'}
                        onChange={() => setInputMode('pick_hrm')}
                      />
                      <span style={{ fontWeight: 600 }}>Pilih Karyawan HRM</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name="input_mode"
                        value="new_staff"
                        checked={inputMode === 'new_staff'}
                        onChange={() => setInputMode('new_staff')}
                      />
                      <span style={{ fontWeight: 600 }}>Entri Baru (Auto-Sync)</span>
                    </label>
                  </div>

                  {inputMode === 'pick_hrm' && (
                    <div>
                      <select
                        className="erp-select"
                        value={selectedHrmId}
                        onChange={e => handleHrmEmployeeSelect(e.target.value)}
                        style={{ width: '100%', height: 28, fontSize: 11.5 }}
                      >
                        <option value="">-- Pilih dari Database HRM --</option>
                        {hrmEmployees.map(emp => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name} ({emp.emp_number}) - {emp.mobile || 'No Telp'}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              {/* Staff Code / NIP */}
              <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Staff Code / NIP</label>
                <input
                  type="text"
                  className="erp-input"
                  required
                  placeholder="e.g. HK-001 / NIP-2026-01"
                  value={formData.staff_code}
                  onChange={e => setFormData({ ...formData, staff_code: e.target.value })}
                  style={{ height: 26, fontSize: 11.5 }}
                />
              </div>

              {/* Name */}
              <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Full Name</label>
                <input
                  type="text"
                  className="erp-input"
                  required
                  placeholder="Nama Lengkap Karyawan"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  style={{ height: 26, fontSize: 11.5 }}
                />
              </div>

              {/* Phone */}
              <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Phone / WA</label>
                <input
                  type="text"
                  className="erp-input"
                  placeholder="08123456789"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                  style={{ height: 26, fontSize: 11.5 }}
                />
              </div>

              {/* Email */}
              <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Email</label>
                <input
                  type="email"
                  className="erp-input"
                  placeholder="staff@hotel.com"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  style={{ height: 26, fontSize: 11.5 }}
                />
              </div>

              {/* Shift */}
              <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Duty Shift</label>
                <select
                  className="erp-select"
                  value={formData.shift}
                  onChange={e => setFormData({ ...formData, shift: e.target.value })}
                  style={{ height: 26, fontSize: 11.5 }}
                >
                  <option value="MORNING">Pagi (07:00 - 15:00)</option>
                  <option value="EVENING">Sore (15:00 - 23:00)</option>
                  <option value="NIGHT">Malam (23:00 - 07:00)</option>
                </select>
              </div>

              {/* Assigned Floor */}
              <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr', alignItems: 'center', marginBottom: 12 }}>
                <label style={{ color: '#475569', fontWeight: 600 }}>Assigned Floor</label>
                <select
                  className="erp-select"
                  value={formData.assigned_floor}
                  onChange={e => setFormData({ ...formData, assigned_floor: e.target.value })}
                  style={{ height: 26, fontSize: 11.5 }}
                >
                  <option value="Ground Floor">Ground Floor</option>
                  <option value="Floor 1">Floor 1</option>
                  <option value="Floor 2">Floor 2</option>
                  <option value="Floor 3">Floor 3</option>
                  <option value="Floor 4">Floor 4</option>
                  <option value="Public Area / Banquet">Public Area / Banquet</option>
                </select>
              </div>

              {/* HRM & Payroll Checkbox */}
              <div style={{ paddingLeft: 110, marginBottom: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 11 }}>
                  <input
                    type="checkbox"
                    checked={formData.sync_to_hrm}
                    onChange={e => setFormData({ ...formData, sync_to_hrm: e.target.checked })}
                  />
                  <span style={{ fontWeight: 600, color: 'var(--brand, #2563eb)' }}>
                    Sinkronkan ke Modul HRM &amp; Skema Penggajian (Payroll)
                  </span>
                </label>
              </div>

              {/* Buttons */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 12,
                  borderTop: '1px solid #e2e8f0',
                  paddingTop: 10,
                }}
              >
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  style={{ padding: '5px 22px', fontSize: 11.5, minWidth: 80 }}
                >
                  Save Maid
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-secondary"
                  onClick={() => setIsModalOpen(false)}
                  style={{ padding: '5px 22px', fontSize: 11.5, minWidth: 80 }}
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
