'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  AlarmClock, Plus, RefreshCw, PhoneCall, PhoneForwarded,
  CheckCircle, AlertCircle, X, Search, Clock, Calendar,
  Bell, Volume2, ShieldCheck, Check, Trash2, Edit2,
  Zap, AlertTriangle, PhoneOff, RotateCcw
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';
import ToolsUtilitiesNavTabs from '@/components/hotel/ToolsUtilitiesNavTabs';

interface WakeUpCallItem {
  id: string;
  reservation_id?: string;
  room_number: string;
  guest_name: string;
  guest_phone?: string;
  call_date: string;
  call_time: string;
  repeat_type: string;
  status: string; // 'SCHEDULED', 'IN_PROGRESS', 'ANSWERED', 'SNOOZED', 'NO_ANSWER', 'CANCELED'
  epbx_status: string; // 'QUEUED', 'ARMED', 'DIALED_OK', 'BUSY', 'FAILED'
  epbx_extension?: string;
  snooze_interval_minutes: number;
  snooze_count: number;
  notes?: string;
  requested_by?: string;
  executed_by?: string;
  executed_at?: string;
}

export default function WakeUpCallsPage() {
  const [calls, setCalls] = useState<WakeUpCallItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Drawer Form State
  const [showDrawer, setShowDrawer] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [form, setForm] = useState({
    room_number: '',
    guest_name: '',
    guest_phone: '',
    call_date: new Date().toISOString().slice(0, 10),
    call_time: '06:00',
    repeat_type: 'ONCE',
    epbx_extension: '',
    notes: ''
  });

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchCalls = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (dateFilter) params.append('call_date', dateFilter);
      if (search) params.append('search', search);

      const res = await api.get(`/hotel/utilities/wake-up-calls?${params.toString()}`);
      if (Array.isArray(res)) {
        setCalls(res);
      } else {
        setCalls([]);
      }
    } catch (err: any) {
      console.error('Fetch wakeup calls error', err);
      notify('Gagal memuat jadwal wakeup call', false);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, dateFilter, search]);

  useEffect(() => {
    fetchCalls();
  }, [fetchCalls]);

  const handleOpenCreate = () => {
    setIsEditing(false);
    setEditingId(null);
    setForm({
      room_number: '',
      guest_name: '',
      guest_phone: '',
      call_date: new Date().toISOString().slice(0, 10),
      call_time: '06:00',
      repeat_type: 'ONCE',
      epbx_extension: '',
      notes: ''
    });
    setShowDrawer(true);
  };

  const handleOpenEdit = (item: WakeUpCallItem) => {
    setIsEditing(true);
    setEditingId(item.id);
    setForm({
      room_number: item.room_number,
      guest_name: item.guest_name,
      guest_phone: item.guest_phone || '',
      call_date: item.call_date,
      call_time: item.call_time,
      repeat_type: item.repeat_type,
      epbx_extension: item.epbx_extension || item.room_number,
      notes: item.notes || ''
    });
    setShowDrawer(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.room_number.trim() || !form.guest_name.trim()) {
      notify('Nomor kamar dan nama tamu wajib diisi', false);
      return;
    }

    setIsSaving(true);
    try {
      if (isEditing && editingId) {
        await api.put(`/hotel/utilities/wake-up-calls/${editingId}`, form);
        notify('Jadwal Wakeup Call berhasil diperbarui');
      } else {
        await api.post('/hotel/utilities/wake-up-calls', form);
        notify('Jadwal Wakeup Call berhasil ditambahkan & antrean EPBX diaktifkan');
      }
      setShowDrawer(false);
      fetchCalls();
    } catch (err: any) {
      console.error('Save wakeup call error', err);
      notify('Gagal menyimpan wakeup call', false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: string, roomNo: string) => {
    try {
      await api.post(`/hotel/utilities/wake-up-calls/${id}/status`, { status: newStatus });
      notify(`Status panggilan kamar ${roomNo} diubah menjadi "${newStatus}"`);
      fetchCalls();
    } catch (err) {
      notify('Gagal memperbarui status panggilan', false);
    }
  };

  const handleTriggerEpbxTest = async (id: string, roomNo: string) => {
    try {
      const res: any = await api.post(`/hotel/utilities/wake-up-calls/${id}/epbx-test`, {});
      notify(res?.message || `Sinyal alarm EPBX dikirim ke kamar ${roomNo}`);
      fetchCalls();
    } catch (err) {
      notify('Gagal memicu uji alarm EPBX', false);
    }
  };

  const handleDelete = async (id: string, roomNo: string) => {
    if (!confirm(`Hapus jadwal wakeup call untuk kamar ${roomNo}?`)) return;
    try {
      await api.delete(`/hotel/utilities/wake-up-calls/${id}`);
      notify('Jadwal wakeup call berhasil dihapus');
      fetchCalls();
    } catch (err) {
      notify('Gagal menghapus wakeup call', false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'ANSWERED':
        return <span className="chip chip-success">Terjawab (Answered)</span>;
      case 'SCHEDULED':
        return <span className="chip chip-info">Terjadwal (Armed)</span>;
      case 'SNOOZED':
        return <span className="chip chip-warning">Ditunda (Snoozed)</span>;
      case 'NO_ANSWER':
        return <span className="chip chip-danger">Tidak Menjawab</span>;
      case 'CANCELED':
        return <span className="chip chip-purple">Dibatalkan</span>;
      default:
        return <span className="chip">{status}</span>;
    }
  };

  // KPI Calculations
  const scheduledCount = calls.filter(c => c.status === 'SCHEDULED').length;
  const answeredCount = calls.filter(c => c.status === 'ANSWERED').length;
  const snoozedCount = calls.filter(c => c.status === 'SNOOZED').length;
  const noAnswerCount = calls.filter(c => c.status === 'NO_ANSWER').length;

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat antrean wakeup call & EPBX..." />
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`} style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}>
          {toast.ok ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlarmClock size={18} color="var(--brand)" />
            <span>Wakeup Call List (Alarm Otomatis EPBX Telepon Kamar)</span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Utilities &middot; Antarmuka otomatisasi panggilan bangun pagi tamu dengan sistem telekomunikasi hotel (EPBX / PABX)
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={fetchCalls} title="Refresh data">
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="erp-btn erp-btn-primary" onClick={handleOpenCreate}>
            <Plus size={14} /> Jadwalkan Wakeup Call Baru
          </button>
        </div>
      </div>

      {/* Main Body */}
      <div className="erp-scroll">
        <ToolsUtilitiesNavTabs counts={{ wakeups: scheduledCount }} />

        {/* EPBX Gateway Status Banner */}
        <div
          className="erp-card"
          style={{
            padding: '12px 18px',
            marginBottom: 16,
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }} />
            <div>
              <span style={{ fontWeight: 800, fontSize: 13, color: 'var(--text-main)' }}>
                Interkoneksi Gateway EPBX:
              </span>
              <span style={{ marginLeft: 6, fontWeight: 700, color: '#10b981', fontSize: 13 }}>
                TERHUBUNG (AUTO-DIAL ACTIVE)
              </span>
              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Sistem secara otomatis mendial nomor ekstensi kamar tamu pada jam yang telah ditentukan
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Protokol: SIP / IP-PBX Direct Extension Interface
            </span>
          </div>
        </div>

        {/* KPI Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Terjadwal (Armed)</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--brand)', marginTop: 4 }}>{scheduledCount} Kamar</div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Menunggu Waktu Dering</div>
          </div>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Terjawab (Answered)</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#10b981', marginTop: 4 }}>{answeredCount}</div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Tamu Bangun & Merespons</div>
          </div>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Ditunda (Snoozed)</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#f59e0b', marginTop: 4 }}>{snoozedCount}</div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Dering Ulang 5 Menit</div>
          </div>
          <div className="erp-card" style={{ padding: '14px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Tidak Menjawab</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: noAnswerCount > 0 ? '#ef4444' : 'var(--text-main)', marginTop: 4 }}>{noAnswerCount}</div>
            <div style={{ fontSize: 11, color: 'var(--text-sub)', marginTop: 2 }}>Perlu Pengecekan Petugas</div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="erp-card" style={{ padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, position: 'relative', minWidth: 200 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              className="erp-input"
              style={{ paddingLeft: 34, fontSize: 12 }}
              placeholder="Cari nomor kamar, nama tamu, catatan..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>Tanggal:</span>
            <input
              type="date"
              className="erp-input"
              style={{ width: 140, height: 32 }}
              value={dateFilter}
              onChange={e => setDateFilter(e.target.value)}
            />
            {dateFilter && (
              <button
                className="erp-btn-icon"
                style={{ width: 26, height: 26 }}
                onClick={() => setDateFilter('')}
                title="Hapus filter tanggal"
              >
                <X size={12} />
              </button>
            )}
          </div>
          <select className="erp-select" style={{ width: 160 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="all">Semua Status</option>
            <option value="SCHEDULED">Terjadwal (Armed)</option>
            <option value="ANSWERED">Terjawab (Answered)</option>
            <option value="SNOOZED">Ditunda (Snoozed)</option>
            <option value="NO_ANSWER">Tidak Menjawab</option>
            <option value="CANCELED">Dibatalkan</option>
          </select>
        </div>

        {/* Primary Data Table */}
        <div className="erp-card" style={{ display: 'flex', flexDirection: 'column', minHeight: 400 }}>
          <div className="erp-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="erp-card-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlarmClock size={15} />
              <span>Daftar Jadwal Panggilan Alarm Tamu ({calls.length})</span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-sub)' }}>
              Klik icon telepon untuk uji pemicu dering alarm instan
            </span>
          </div>

          <div style={{ overflowX: 'auto', flex: 1 }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th style={{ width: 100, textAlign: 'center' }}>Kamar</th>
                  <th style={{ width: 130 }}>Waktu Alarm</th>
                  <th style={{ minWidth: 200 }}>Tamu & Kontak</th>
                  <th style={{ width: 120 }}>Ekstensi EPBX</th>
                  <th style={{ width: 110 }}>Pengulangan</th>
                  <th style={{ minWidth: 200 }}>Catatan Khusus Tamu</th>
                  <th style={{ width: 130, textAlign: 'center' }}>Status Alarm</th>
                  <th style={{ width: 180, textAlign: 'center' }}>Aksi Operasional</th>
                </tr>
              </thead>
              <tbody>
                {calls.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 50, color: 'var(--text-faint)' }}>
                      Belum ada jadwal wakeup call tercatat. Klik tombol "+ Jadwalkan Wakeup Call Baru" di atas.
                    </td>
                  </tr>
                ) : (
                  calls.map(item => (
                    <tr key={item.id}>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ fontWeight: 800, fontSize: 16, color: 'var(--brand)' }}>
                          {item.room_number}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--text-main)', fontFamily: 'monospace' }}>
                          {item.call_time}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{item.call_date}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{item.guest_name}</div>
                        {item.guest_phone && (
                          <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{item.guest_phone}</div>
                        )}
                      </td>
                      <td>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#38bdf8' }}>
                          Ext. {item.epbx_extension || item.room_number}
                        </span>
                        <div style={{ fontSize: 10, color: '#10b981', fontWeight: 600 }}>EPBX ARMED</div>
                      </td>
                      <td>
                        <span style={{ fontSize: 11, textTransform: 'capitalize' }}>
                          {item.repeat_type.toLowerCase()}
                        </span>
                      </td>
                      <td style={{ fontSize: 12 }}>
                        {item.notes ? (
                          <span style={{ color: 'var(--text-main)' }}>{item.notes}</span>
                        ) : (
                          <span style={{ color: 'var(--text-faint)', fontStyle: 'italic' }}>Tidak ada catatan.</span>
                        )}
                        {item.snooze_count > 0 && (
                          <div style={{ fontSize: 10, color: '#f59e0b', fontWeight: 700, marginTop: 2 }}>
                            (Telah ditunda {item.snooze_count}x)
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {getStatusBadge(item.status)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
                          {/* Test Trigger Call */}
                          <button
                            className="erp-btn-icon"
                            title="Uji Pemicu Dering EPBX (Test Call)"
                            onClick={() => handleTriggerEpbxTest(item.id, item.room_number)}
                          >
                            <PhoneForwarded size={13} color="var(--brand)" />
                          </button>

                          {/* Answered */}
                          <button
                            className="erp-btn-icon"
                            title="Tandai Sudah Bangun / Terjawab"
                            onClick={() => handleStatusChange(item.id, 'ANSWERED', item.room_number)}
                          >
                            <Check size={13} color="#10b981" />
                          </button>

                          {/* Snooze */}
                          <button
                            className="erp-btn-icon"
                            title="Tunda 5 Menit (Snooze)"
                            onClick={() => handleStatusChange(item.id, 'SNOOZED', item.room_number)}
                          >
                            <RotateCcw size={13} color="#f59e0b" />
                          </button>

                          {/* Edit & Delete */}
                          <button
                            className="erp-btn-icon"
                            title="Edit Jadwal"
                            onClick={() => handleOpenEdit(item)}
                          >
                            <Edit2 size={13} color="var(--brand)" />
                          </button>
                          <button
                            className="erp-btn-icon"
                            title="Hapus Jadwal"
                            onClick={() => handleDelete(item.id, item.room_number)}
                          >
                            <Trash2 size={13} color="#ef4444" />
                          </button>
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
              Total: {calls.length} jadwal wakeup call terdaftar
            </span>
          </div>
        </div>
      </div>

      {/* Drawer: Add / Edit Wakeup Call */}
      {showDrawer && (
        <div className="erp-drawer-overlay" onClick={() => setShowDrawer(false)}>
          <div
            className="erp-drawer"
            style={{ maxWidth: 520 }}
            onClick={e => e.stopPropagation()}
          >
            <div className="erp-drawer-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlarmClock size={16} color="var(--brand)" />
                <span className="erp-drawer-title">
                  {isEditing ? 'Ubah Jadwal Wakeup Call' : 'Jadwalkan Wakeup Call Baru'}
                </span>
              </div>
              <button
                className="erp-drawer-close"
                onClick={() => setShowDrawer(false)}
                title="Tutup Formulir"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
              <div className="erp-drawer-body">
                <div className="erp-form-row" style={{ marginBottom: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Nomor Kamar *</label>
                    <input
                      className="erp-input"
                      placeholder="Contoh: 801"
                      value={form.room_number}
                      onChange={e => {
                        const val = e.target.value;
                        setForm({
                          ...form,
                          room_number: val,
                          epbx_extension: form.epbx_extension ? form.epbx_extension : val
                        });
                      }}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Ekstensi Telepon EPBX</label>
                    <input
                      className="erp-input"
                      placeholder="Nomor ekstensi telepon..."
                      value={form.epbx_extension}
                      onChange={e => setForm({ ...form, epbx_extension: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-field" style={{ marginBottom: 12 }}>
                  <label className="erp-label">Nama Tamu *</label>
                  <input
                    className="erp-input"
                    placeholder="Nama tamu yang meminta panggilan bangun..."
                    value={form.guest_name}
                    onChange={e => setForm({ ...form, guest_name: e.target.value })}
                    required
                  />
                </div>

                <div className="erp-form-row" style={{ marginBottom: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Tanggal Panggilan *</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={form.call_date}
                      onChange={e => setForm({ ...form, call_date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">Waktu Alarm (Jam:Menit) *</label>
                    <input
                      type="time"
                      className="erp-input"
                      value={form.call_time}
                      onChange={e => setForm({ ...form, call_time: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="erp-form-row" style={{ marginBottom: 12 }}>
                  <div className="erp-field">
                    <label className="erp-label">Pengulangan (Repeat)</label>
                    <select
                      className="erp-select"
                      value={form.repeat_type}
                      onChange={e => setForm({ ...form, repeat_type: e.target.value })}
                    >
                      <option value="ONCE">Satu Kali Saja (Once)</option>
                      <option value="DAILY">Setiap Hari Selama Menginap</option>
                      <option value="WEEKDAYS">Hari Kerja Saja (Senin-Jumat)</option>
                    </select>
                  </div>
                  <div className="erp-field">
                    <label className="erp-label">No. HP Cadangan Tamu</label>
                    <input
                      className="erp-input"
                      placeholder="0812-..."
                      value={form.guest_phone}
                      onChange={e => setForm({ ...form, guest_phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-field" style={{ marginBottom: 12 }}>
                  <label className="erp-label">Catatan Tambahan / Kebutuhan Tamu</label>
                  <textarea
                    className="erp-textarea"
                    rows={4}
                    placeholder="Contoh: Tamu butuh taksi bandara jam 06:45, siapkan breakfast box di resepsionis..."
                    value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                  />
                </div>
              </div>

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
                  <Check size={14} /> {isSaving ? 'Menyimpan...' : isEditing ? 'Perbarui Jadwal' : 'Simpan & Aktifkan Alarm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
