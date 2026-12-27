'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell, Plus, RefreshCw, Edit2, Trash2, CheckCircle,
  AlertCircle, X, Search, Clock, Calendar, Users,
  AlertTriangle, Filter, Check, ArrowRight, ShieldCheck,
  Tag, Download
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { useHotelToday } from '@/lib/hotelBusinessDate';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import ToolsUtilitiesNavTabs from '@/components/hotel/ToolsUtilitiesNavTabs';

interface ReminderItem {
  id: string;
  name: string;
  start_date: string;
  time: string;
  reminder_type: string;
  priority: string;
  message?: string;
  interval: string;
  target_users: string[];
  target_departments: string[];
  stop_after_date?: string;
  status: string;
  is_active: boolean;
  created_by_name?: string;
  created_at?: string;
}

const DEPARTMENTS_LIST = [
  'Front Office',
  'Housekeeping',
  'F&B Service',
  'Kitchen / Dapur',
  'Engineering / Maintenance',
  'Security & Lost-Found',
  'Accounting / Kasir',
  'Sales & Marketing',
  'General Manager'
];

export default function RemindersPage() {
  const { canCreate, canUpdate, canDelete } = usePerm('/hotel/tools/reminders');
  const today = useHotelToday();
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Drawer Form State (Right Slide-Over)
  const [showDrawer, setShowDrawer] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    name: '',
    start_date: today,
    time: '09:00',
    reminder_type: 'Task',
    priority: 'Normal',
    message: '',
    interval: 'Once',
    target_departments: [] as string[],
    target_users: [] as string[],
    stop_after_date: ''
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchReminders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (priorityFilter !== 'all') params.append('priority', priorityFilter);
      if (typeFilter !== 'all') params.append('reminder_type', typeFilter);
      if (search) params.append('search', search);

      const res = await api.get(`/hotel/tools/reminders?${params.toString()}`);
      if (Array.isArray(res)) {
        setReminders(res);
      } else {
        setReminders([]);
      }
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Daftar reminder gagal dimuat.'), false);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, priorityFilter, typeFilter, search]);

  useEffect(() => {
    fetchReminders();
  }, [fetchReminders]);

  const handleOpenCreate = () => {
    setIsEditing(false);
    setEditingId(null);
    setForm({
      name: '',
      start_date: today,
      time: '09:00',
      reminder_type: 'Task',
      priority: 'Normal',
      message: '',
      interval: 'Once',
      target_departments: ['Front Office'],
      target_users: [],
      stop_after_date: ''
    });
    setShowDrawer(true);
  };

  const handleOpenEdit = (item: ReminderItem) => {
    setIsEditing(true);
    setEditingId(item.id);
    setForm({
      name: item.name,
      start_date: item.start_date,
      time: item.time,
      reminder_type: item.reminder_type,
      priority: item.priority,
      message: item.message || '',
      interval: item.interval,
      target_departments: item.target_departments || [],
      target_users: item.target_users || [],
      stop_after_date: item.stop_after_date || ''
    });
    setShowDrawer(true);
  };

  const toggleDepartment = (dept: string) => {
    setForm(prev => {
      const exists = prev.target_departments.includes(dept);
      return {
        ...prev,
        target_departments: exists
          ? prev.target_departments.filter(d => d !== dept)
          : [...prev.target_departments, dept]
      };
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      notify('Nama reminder wajib diisi', false);
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        start_date: form.start_date,
        time: form.time,
        reminder_type: form.reminder_type,
        priority: form.priority,
        message: form.message.trim(),
        interval: form.interval,
        target_departments: form.target_departments,
        target_users: form.target_users,
        stop_after_date: form.stop_after_date || null
      };

      if (isEditing && editingId) {
        await api.put(`/hotel/tools/reminders/${editingId}`, payload);
        notify('Reminder berhasil diperbarui');
      } else {
        await api.post('/hotel/tools/reminders', payload);
        notify('Reminder baru berhasil ditambahkan');
      }
      setShowDrawer(false);
      fetchReminders();
    } catch (err: any) {
      notify(apiErrorMessage(err, 'Reminder gagal disimpan.'), false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus reminder "${name}"?`)) return;
    try {
      await api.delete(`/hotel/tools/reminders/${id}`);
      notify('Reminder berhasil dihapus');
      fetchReminders();
    } catch (err) {
      notify(apiErrorMessage(err, 'Reminder gagal dihapus.'), false);
    }
  };

  const handleComplete = async (id: string) => {
    try {
      const res: any = await api.post(`/hotel/tools/reminders/${id}/complete`, {});
      notify(res.message);
      fetchReminders();
    } catch (err) {
      notify(apiErrorMessage(err, 'Reminder gagal diselesaikan.'), false);
    }
  };

  const getPriorityBadge = (priority: string) => {
    const p = (priority || '').toLowerCase();
    if (p === 'urgent') return <span className="chip chip-danger" style={{ fontWeight: 800 }}>Urgent</span>;
    if (p === 'high') return <span className="chip chip-warning" style={{ fontWeight: 700 }}>High</span>;
    if (p === 'low') return <span className="chip chip-info">Low</span>;
    return <span className="chip chip-success">Normal</span>;
  };

  // KPI Calculations
  const totalCount = reminders.length;
  const activeCount = reminders.filter(r => r.status === 'ACTIVE').length;
  const urgentCount = reminders.filter(r => r.priority === 'Urgent' || r.priority === 'High').length;
  const completedCount = reminders.filter(r => r.status === 'COMPLETED').length;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat daftar reminder..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      {/* Top Bar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={18} color="var(--brand)" />
            <span>Reminder & Tugas Operasional</span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Tools &middot; Catat tugas harian, tanggal penting, jadwal briefing, dan komunikasi lintas departemen
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchReminders} title="Refresh data">
            <RefreshCw size={14} /> Refresh
          </button>
          {canCreate && <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate}>
            <Plus size={14} /> Tambah Reminder Baru
          </button>}
        </div>
      </div>

      {/* Body Area */}
      <div className="erp-scroll">
        <ToolsUtilitiesNavTabs counts={{ reminders: activeCount }} />

        {/* KPI Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Total Pengingat</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-main)', marginTop: 4 }}>{totalCount}</div>
            <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 2, fontWeight: 600 }}>Tercatat di Sistem</div>
          </div>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Pengingat Aktif</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#10b981', marginTop: 4 }}>{activeCount}</div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Menunggu Pengecekan</div>
          </div>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Prioritas Urgent / High</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: urgentCount > 0 ? '#ef4444' : 'var(--text-main)', marginTop: 4 }}>{urgentCount}</div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Butuh Tindakan Segera</div>
          </div>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Selesai / Acknowledged</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-sub)', marginTop: 4 }}>{completedCount}</div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Telah Dikonfirmasi</div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari judul reminder, pesan, petugas..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select className="erp-select" style={{ width: 140 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="all">Semua Status</option>
            <option value="ACTIVE">Aktif</option>
            <option value="COMPLETED">Selesai</option>
            <option value="DISMISSED">Dibatalkan</option>
          </select>
          <select className="erp-select" style={{ width: 140 }} value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
            <option value="all">Semua Prioritas</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Normal">Normal</option>
            <option value="Low">Low</option>
          </select>
          <select className="erp-select" style={{ width: 160 }} value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="all">Semua Tipe</option>
            <option value="Task">Task (Tugas)</option>
            <option value="Special Function">Special Function</option>
            <option value="Meeting">Meeting / Briefing</option>
            <option value="Request">Guest Request</option>
            <option value="Maintenance">Maintenance</option>
          </select>
        </div>

        {/* Table View */}
        <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', minHeight: 380 }}>
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bell size={15} />
              <span>Daftar Pengingat ({reminders.length})</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Urut tanggal dan jam. Belum ada bunyi atau notifikasi otomatis
            </span>
          </div>

          <div style={{ overflowX: 'auto', flex: 1 }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 110 }}>Waktu</th>
                  <th style={{ minWidth: 260 }}>Judul & Pesan Reminder</th>
                  <th style={{ width: 130 }}>Tipe Reminder</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Prioritas</th>
                  <th style={{ width: 170 }}>Departemen / User</th>
                  <th style={{ width: 110 }}>Interval</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Status</th>
                  <th style={{ width: 120, textAlign: 'center' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {reminders.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 50, color: 'var(--text-faint)' }}>
                      Belum ada reminder yang tercatat. Klik tombol "+ Tambah Reminder Baru" di atas.
                    </td>
                  </tr>
                ) : (
                  reminders.map(r => (
                    <tr key={r.id} style={{ opacity: r.status === 'COMPLETED' ? 0.7 : 1 }}>
                      <td>
                        <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--brand)', fontFamily: 'monospace' }}>
                          {r.time}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{r.start_date}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-main)' }}>{r.name}</div>
                        {r.message && (
                          <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 3, lineClamp: 2, WebkitLineClamp: 2, display: '-webkit-box', WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {r.message}
                          </div>
                        )}
                        {r.created_by_name && (
                          <div style={{ fontSize: 10, color: 'var(--text-faint)', marginTop: 4 }}>
                            Dibuat oleh: {r.created_by_name}
                          </div>
                        )}
                      </td>
                      <td>
                        <span style={{ fontSize: 12, fontWeight: 600 }}>{r.reminder_type}</span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {getPriorityBadge(r.priority)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {(r.target_departments || []).map((d, i) => (
                            <span key={i} className="chip chip-info" style={{ fontSize: 9, padding: '1px 5px' }}>
                              {d}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: 11, color: 'var(--text-sub)', textTransform: 'capitalize' }}>
                          {r.interval.replace('_', ' ')}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`chip ${r.status === 'ACTIVE' ? 'chip-success' : r.status === 'COMPLETED' ? 'chip-purple' : 'chip-warning'}`}>
                          {r.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
                          {canUpdate && r.status === 'ACTIVE' && (
                            <button
                              className="erp-btn-icon"
                              title="Tandai Selesai (Acknowledge)"
                              onClick={() => handleComplete(r.id)}
                            >
                              <Check size={13} color="#10b981" />
                            </button>
                          )}
                          {canUpdate && <button
                            className="erp-btn-icon"
                            title="Edit Reminder"
                            onClick={() => handleOpenEdit(r)}
                          >
                            <Edit2 size={13} color="var(--brand)" />
                          </button>}
                          {canDelete && <button
                            className="erp-btn-icon"
                            title="Hapus Reminder"
                            onClick={() => handleDelete(r.id, r.name)}
                          >
                            <Trash2 size={13} color="#ef4444" />
                          </button>}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="erp-card-footer">
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Total: {reminders.length} pengingat terdaftar
            </span>
          </div>
        </div>
      </div>

      {/* Slide-Over Drawer: Add / Edit Reminder */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={() => setShowDrawer(false)}>
          <div
            className="erp-drawer"
            style={{ maxWidth: 540 }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bell size={16} color="var(--brand)" />
                <span className="erp-drawer-title">{isEditing ? 'Ubah Pengingat' : 'Tambah Pengingat Baru'}</span>
              </div>
              <button
                className="erp-drawer-close"
                onClick={() => setShowDrawer(false)}
                title="Tutup Formulir"
              >
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div className="erp-field" style={{ marginBottom: 12 }}>
                  <label className="erp-label">Nama / Judul Reminder *</label>
                  <input
                    className="erp-input"
                    placeholder="Contoh: Persiapan Welcome Drink VIP Suite 801"
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                <div className="erp-form-row" style={{ marginBottom: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Mulai Tanggal (Start Date) *</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={form.start_date}
                      onChange={e => setForm({ ...form, start_date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Waktu Alarm (Time) *</label>
                    <input
                      type="time"
                      className="erp-input"
                      value={form.time}
                      onChange={e => setForm({ ...form, time: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row" style={{ marginBottom: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Tipe Reminder</label>
                    <select
                      className="erp-select"
                      value={form.reminder_type}
                      onChange={e => setForm({ ...form, reminder_type: e.target.value })}
                    >
                      <option value="Task">Task (Tugas Operasional)</option>
                      <option value="Special Function">Special Function (Fungsi Khusus)</option>
                      <option value="Meeting">Meeting (Rapat / Briefing)</option>
                      <option value="Request">Guest Request (Permintaan Tamu)</option>
                      <option value="Maintenance">Maintenance (Pemeliharaan)</option>
                      <option value="Event">Event / Acara Hotel</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Prioritas</label>
                    <select
                      className="erp-select"
                      value={form.priority}
                      onChange={e => setForm({ ...form, priority: e.target.value })}
                    >
                      <option value="Normal">Normal</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent (Segera)</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field" style={{ marginBottom: 12 }}>
                  <label className="erp-label">Pesan / Instruksi Detail</label>
                  <textarea
                    className="erp-textarea"
                    rows={4}
                    placeholder="Masukkan pesan atau arahan yang harus dijalankan saat alarm muncul..."
                    value={form.message}
                    onChange={e => setForm({ ...form, message: e.target.value })}
                  />
                </div>

                <div className="erp-form-row" style={{ marginBottom: 14 }}>
                  <div className="erp-field">
                    <label className="erp-label">Interval Pengulangan</label>
                    <select
                      className="erp-select"
                      value={form.interval}
                      onChange={e => setForm({ ...form, interval: e.target.value })}
                    >
                      <option value="Once">Satu Kali Saja (Once)</option>
                      {/* Pilihan lama yang masih tersimpan; pengulangan per menit tidak dijalankan sistem */}
                      {!['Once', 'Daily', 'Weekly'].includes(form.interval) && <option value={form.interval}>{form.interval.replace('_', ' ')}</option>}
                      <option value="Daily">Setiap Hari (Daily)</option>
                      <option value="Weekly">Setiap Minggu (Weekly)</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Berhenti Setelah (Stop After Date)</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={form.stop_after_date}
                      onChange={e => setForm({ ...form, stop_after_date: e.target.value })}
                    />
                  </div>
                </div>

                {/* Target Users / Departments Checkboxes */}
                <div className="erp-field" style={{ marginBottom: 10 }}>
                  <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Users size={13} color="var(--brand)" />
                    <span>Tujuan Departemen / Users (Centang yang Dituju) *</span>
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8, marginTop: 6 }}>
                    {DEPARTMENTS_LIST.map((dept) => {
                      const checked = form.target_departments.includes(dept);
                      return (
                        <label
                          key={dept}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: '6px 10px',
                            borderRadius: 6,
                            background: checked ? 'rgba(37, 99, 235, 0.08)' : 'var(--surface)',
                            border: `1px solid ${checked ? 'var(--brand)' : 'var(--border)'}`,
                            cursor: 'pointer',
                            fontSize: 12
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDepartment(dept)}
                          />
                          <span style={{ fontWeight: checked ? 700 : 500 }}>{dept}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="erp-drawer-footer">
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setShowDrawer(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  disabled={isSaving}
                >
                  <Check size={14} /> {isSaving ? 'Menyimpan...' : isEditing ? 'Perbarui Reminder' : 'Simpan Reminder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
