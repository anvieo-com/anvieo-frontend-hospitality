'use client';

import React, { useState, useEffect } from 'react';
import {
  CheckSquare, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Edit, Trash2, X, Check, Clock, Layers, Building, Package, Tag
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface TaskAssignmentItem {
  id: string;
  area_type: string; // GUEST_ROOM or GENERAL_AREA
  room_type_id?: string;
  room_type_name?: string;
  general_area_name?: string;
  task_id: string;
  task_name: string;
  task_code: string;
  alias: string;
  target_minutes: number;
  cost: number;
  amenities_deduct_info: { item: string; qty: number; unit?: string }[];
}

interface RoomType {
  id: string;
  name: string;
  code: string;
}

interface MasterTask {
  id: string;
  task_name: string;
  task_code: string;
  alias: string;
  estimated_minutes: number;
  cost: number;
}

export default function TaskAssignmentsPage() {
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState<TaskAssignmentItem[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [tasks, setTasks] = useState<MasterTask[]>([]);
  const [filterArea, setFilterArea] = useState<'ALL' | 'GUEST_ROOM' | 'GENERAL_AREA'>('ALL');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // Modal Dialog
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    area_type: 'GUEST_ROOM', // GUEST_ROOM or GENERAL_AREA
    room_type_id: '',
    room_type_name: '',
    general_area_name: 'Grand Ballroom',
    task_id: '',
    target_minutes: 30,
    cost: 25000,
    amenities: [
      { item: 'Soap Bar 30g', qty: 2, unit: 'pcs' },
      { item: 'Shampoo Bottle 35ml', qty: 2, unit: 'pcs' },
      { item: 'Dental Kit', qty: 2, unit: 'set' },
      { item: 'Slippers', qty: 2, unit: 'pair' }
    ]
  });

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [assignData, rtData, taskData] = await Promise.all([
        api.get('/hotel/housekeeping/task-assignments'),
        api.get('/hotel/room-types').catch(() => []),
        api.get('/hotel/housekeeping/tasks').catch(() => [])
      ]);
      setAssignments(assignData || []);
      setRoomTypes(rtData || []);
      setTasks(taskData || []);

      if (rtData && rtData.length > 0 && !formData.room_type_id) {
        setFormData(prev => ({
          ...prev,
          room_type_id: rtData[0].id,
          room_type_name: rtData[0].name
        }));
      }
      if (taskData && taskData.length > 0 && !formData.task_id) {
        setFormData(prev => ({
          ...prev,
          task_id: taskData[0].id
        }));
      }
    } catch (err: any) {
      notify(err.message || 'Gagal memuat task assignments', false);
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
    setFormData({
      area_type: 'GUEST_ROOM',
      room_type_id: roomTypes[0]?.id || '',
      room_type_name: roomTypes[0]?.name || 'Deluxe Room',
      general_area_name: 'Grand Ballroom',
      task_id: tasks[0]?.id || '',
      target_minutes: 30,
      cost: 25000,
      amenities: [
        { item: 'Soap Bar 30g', qty: 2, unit: 'pcs' },
        { item: 'Shampoo Bottle 35ml', qty: 2, unit: 'pcs' },
        { item: 'Dental Kit', qty: 2, unit: 'set' }
      ]
    });
    setIsModalOpen(true);
  };

  const openEditModal = (a: TaskAssignmentItem) => {
    setModalMode('edit');
    setEditingId(a.id);
    setFormData({
      area_type: a.area_type,
      room_type_id: a.room_type_id || '',
      room_type_name: a.room_type_name || '',
      general_area_name: a.general_area_name || 'Grand Ballroom',
      task_id: a.task_id,
      target_minutes: a.target_minutes,
      cost: a.cost,
      amenities: a.amenities_deduct_info && a.amenities_deduct_info.length > 0
        ? a.amenities_deduct_info.map(m => ({ item: m.item, qty: m.qty, unit: m.unit || 'pcs' }))
        : [{ item: 'Soap Bar 30g', qty: 1, unit: 'pcs' }]
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.task_id) {
      notify('Tugas wajib dipilih', false);
      return;
    }

    const payload = {
      area_type: formData.area_type,
      room_type_id: formData.area_type === 'GUEST_ROOM' ? formData.room_type_id : null,
      room_type_name: formData.area_type === 'GUEST_ROOM'
        ? (roomTypes.find(rt => rt.id === formData.room_type_id)?.name || formData.room_type_name)
        : null,
      general_area_name: formData.area_type === 'GENERAL_AREA' ? formData.general_area_name : null,
      task_id: formData.task_id,
      target_minutes: formData.target_minutes,
      cost: formData.cost,
      amenities_deduct_info: formData.amenities
    };

    try {
      if (modalMode === 'create') {
        await api.post('/hotel/housekeeping/task-assignments', payload);
        notify('Penugasan tugas SOP berhasil disimpan!');
      } else if (editingId) {
        await api.put(`/hotel/housekeeping/task-assignments/${editingId}`, payload);
        notify('Perubahan task assignment berhasil disimpan!');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan penugasan', false);
    }
  };

  const handleDelete = async (a: TaskAssignmentItem) => {
    if (!window.confirm(`Hapus penugasan tugas "${a.task_name}" untuk ${a.area_type === 'GUEST_ROOM' ? a.room_type_name : a.general_area_name}?`)) return;
    try {
      await api.delete(`/hotel/housekeeping/task-assignments/${a.id}`);
      notify('Task assignment berhasil dihapus!');
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus penugasan', false);
    }
  };

  const addAmenityRow = () => {
    setFormData(prev => ({
      ...prev,
      amenities: [...prev.amenities, { item: '', qty: 1, unit: 'pcs' }]
    }));
  };

  const removeAmenityRow = (idx: number) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.filter((_, i) => i !== idx)
    }));
  };

  const updateAmenityRow = (idx: number, field: string, value: any) => {
    setFormData(prev => {
      const updated = [...prev.amenities];
      updated[idx] = { ...updated[idx], [field]: value };
      return { ...prev, amenities: updated };
    });
  };

  const filtered = assignments.filter(a => {
    const matchArea = filterArea === 'ALL' || a.area_type === filterArea;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (a.room_type_name || '').toLowerCase().includes(q) ||
      (a.general_area_name || '').toLowerCase().includes(q) ||
      a.task_name.toLowerCase().includes(q) ||
      (a.alias || '').toLowerCase().includes(q);
    return matchArea && matchSearch;
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* ── TOPBAR (ANVIEO STANDARD) ── */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckSquare size={18} color="var(--brand)" />
            <span>Task Assignment (Penugasan Tugas ke Kamar &amp; Area)</span>
          </div>
          <div className="erp-topbar-sub">
            Hospitality &middot; Housekeeping &middot; Master & Konfigurasi &middot; Penetapan SOP tugas kebersihan ke Tipe Kamar &amp; Area Publik
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadData} title="Refresh Data">
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="erp-btn erp-btn-primary" onClick={openCreateModal}>
            <Plus size={14} /> Tambah Penugasan Baru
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

        {/* Filter Card */}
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
              Daftar Penugasan Tugas ({assignments.length})
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 }}>
              Penetapan SOP tugas kebersihan ke Tipe Kamar Tamu dan Area Publik / Banquet beserta alokasi par minutes dan inventaris
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {/* Filter Area Tabs */}
            <div style={{ display: 'flex', background: 'var(--border)', padding: 2, borderRadius: 6 }}>
              <button
                className="erp-btn"
                onClick={() => setFilterArea('ALL')}
                style={{
                  padding: '4px 10px',
                  fontSize: 11,
                  background: filterArea === 'ALL' ? '#ffffff' : 'transparent',
                  fontWeight: filterArea === 'ALL' ? 700 : 500,
                  boxShadow: filterArea === 'ALL' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                Semua Area
              </button>
              <button
                className="erp-btn"
                onClick={() => setFilterArea('GUEST_ROOM')}
                style={{
                  padding: '4px 10px',
                  fontSize: 11,
                  background: filterArea === 'GUEST_ROOM' ? '#ffffff' : 'transparent',
                  fontWeight: filterArea === 'GUEST_ROOM' ? 700 : 500,
                  boxShadow: filterArea === 'GUEST_ROOM' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                Kamar Tamu (Room Types)
              </button>
              <button
                className="erp-btn"
                onClick={() => setFilterArea('GENERAL_AREA')}
                style={{
                  padding: '4px 10px',
                  fontSize: 11,
                  background: filterArea === 'GENERAL_AREA' ? '#ffffff' : 'transparent',
                  fontWeight: filterArea === 'GENERAL_AREA' ? 700 : 500,
                  boxShadow: filterArea === 'GENERAL_AREA' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                }}
              >
                Area Umum / Banquet
              </button>
            </div>

            <button
              className="erp-btn erp-btn-secondary"
              onClick={loadData}
              title="Refresh Data"
              style={{ padding: '6px 10px', height: 30 }}
            >
              <RefreshCw size={14} />
            </button>

            <button
              className="erp-btn erp-btn-primary"
              onClick={openCreateModal}
              style={{ padding: '6px 14px', height: 30, fontSize: 12 }}
            >
              <Plus size={14} style={{ marginRight: 4 }} />
              Assign New Task
            </button>
          </div>
        </div>

      {/* Table List of Task Assignments */}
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
              <th style={{ width: 140 }}>Target Area</th>
              <th style={{ width: 180 }}>Area / Tipe Kamar</th>
              <th style={{ width: 220 }}>Tugas SOP Ditugaskan</th>
              <th style={{ width: 100, textAlign: 'center' }}>Target Waktu</th>
              <th style={{ width: 120, textAlign: 'right' }}>Biaya Par</th>
              <th>Daftar Pengurangan Inventaris (Amenities/Chemicals)</th>
              <th style={{ width: 90, textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '30px 0', color: '#94a3b8' }}>
                  Belum ada penugasan tugas kebersihan (Task Assignment). Klik <strong>Assign New Task</strong> untuk memetakan tugas ke kamar atau banquet.
                </td>
              </tr>
            ) : (
              filtered.map(a => (
                <tr key={a.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td>
                    {a.area_type === 'GUEST_ROOM' ? (
                      <span className="chip chip-primary" style={{ fontSize: 10.5 }}>
                        <Building size={11} style={{ marginRight: 3 }} />
                        Kamar Tamu
                      </span>
                    ) : (
                      <span className="chip chip-warning" style={{ fontSize: 10.5 }}>
                        <Layers size={11} style={{ marginRight: 3 }} />
                        Area Publik / Banquet
                      </span>
                    )}
                  </td>
                  <td style={{ fontWeight: 700 }}>
                    {a.area_type === 'GUEST_ROOM' ? (a.room_type_name || 'Standard Room') : (a.general_area_name || 'Banquet')}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{a.task_name}</div>
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      Alias: <span style={{ fontWeight: 600 }}>{a.alias || a.task_code}</span>
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Clock size={11} color="#64748b" />
                      <span style={{ fontWeight: 600 }}>{a.target_minutes} mnt</span>
                    </div>
                  </td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>
                    Rp {Number(a.cost || 0).toLocaleString('id-ID')}
                  </td>
                  <td>
                    {a.amenities_deduct_info && a.amenities_deduct_info.length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {a.amenities_deduct_info.map((item, idx) => (
                          <span
                            key={idx}
                            style={{
                              fontSize: 10.5,
                              padding: '1px 6px',
                              background: '#f8fafc',
                              border: '1px solid #e2e8f0',
                              borderRadius: 4,
                            }}
                          >
                            {item.item} &times; {item.qty} {item.unit || ''}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span style={{ color: '#94a3b8', fontSize: 11 }}>Tidak ada pemakaian bahan</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
                      <button
                        className="erp-btn erp-btn-secondary"
                        onClick={() => openEditModal(a)}
                        title="Edit Penugasan"
                        style={{ padding: '3px 7px', height: 26 }}
                      >
                        <Edit size={12} />
                      </button>
                      <button
                        className="erp-btn erp-btn-secondary"
                        onClick={() => handleDelete(a)}
                        title="Hapus Penugasan"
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
      </div>

      {/* ── MODAL DIALOG: TASK ASSIGNMENT ───────────────────────────────────── */}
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
              width: 520,
              padding: 0,
              borderRadius: 6,
              background: '#fcfcfd',
              border: '1px solid #cbd5e1',
              boxShadow: '0 8px 30px rgba(0,0,0,0.18)',
              overflow: 'hidden',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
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
              <span>{modalMode === 'create' ? 'Assign Task to Area' : 'Edit Task Assignment'}</span>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={15} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSave} style={{ padding: '14px 16px', fontSize: 11.5, overflowY: 'auto' }}>
              {/* Area Type Filter as per eZee Manual */}
              <div style={{ marginBottom: 10 }}>
                <label style={{ color: '#475569', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                  1. Pilih Jenis Area (Filter Area)
                </label>
                <div style={{ display: 'flex', gap: 16 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="area_type"
                      value="GUEST_ROOM"
                      checked={formData.area_type === 'GUEST_ROOM'}
                      onChange={() => setFormData({ ...formData, area_type: 'GUEST_ROOM' })}
                    />
                    <span style={{ fontWeight: 600 }}>Guest Room (Tipe Kamar Tamu)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="area_type"
                      value="GENERAL_AREA"
                      checked={formData.area_type === 'GENERAL_AREA'}
                      onChange={() => setFormData({ ...formData, area_type: 'GENERAL_AREA' })}
                    />
                    <span style={{ fontWeight: 600 }}>General Area (Banquet / Area Umum)</span>
                  </label>
                </div>
              </div>

              {/* Specific Area Selector */}
              {formData.area_type === 'GUEST_ROOM' ? (
                <div style={{ marginBottom: 10 }}>
                  <label style={{ color: '#475569', fontWeight: 600, display: 'block', marginBottom: 3 }}>
                    Tipe Kamar (Room Type)
                  </label>
                  <select
                    className="erp-select"
                    required
                    value={formData.room_type_id}
                    onChange={e => {
                      const sel = roomTypes.find(rt => rt.id === e.target.value);
                      setFormData({
                        ...formData,
                        room_type_id: e.target.value,
                        room_type_name: sel?.name || ''
                      });
                    }}
                    style={{ width: '100%', height: 28, fontSize: 11.5 }}
                  >
                    {roomTypes.map(rt => (
                      <option key={rt.id} value={rt.id}>{rt.name} ({rt.code})</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div style={{ marginBottom: 10 }}>
                  <label style={{ color: '#475569', fontWeight: 600, display: 'block', marginBottom: 3 }}>
                    Nama Area Umum / Banquet
                  </label>
                  <select
                    className="erp-select"
                    required
                    value={formData.general_area_name}
                    onChange={e => setFormData({ ...formData, general_area_name: e.target.value })}
                    style={{ width: '100%', height: 28, fontSize: 11.5 }}
                  >
                    <option value="Grand Ballroom Banquet">Grand Ballroom Banquet</option>
                    <option value="Function Hall VIP">Function Hall VIP</option>
                    <option value="Meeting Room Chrysant">Meeting Room Chrysant</option>
                    <option value="Main Lobby & Reception">Main Lobby &amp; Reception</option>
                    <option value="Restaurant & Coffee Shop">Restaurant &amp; Coffee Shop</option>
                    <option value="Corridor Lantai 1-4">Corridor Lantai 1-4</option>
                    <option value="Fitness & Swimming Pool Area">Fitness &amp; Swimming Pool Area</option>
                  </select>
                </div>
              )}

              {/* Task Selector */}
              <div style={{ marginBottom: 10 }}>
                <label style={{ color: '#475569', fontWeight: 600, display: 'block', marginBottom: 3 }}>
                  2. Pilih Tugas SOP (Task List)
                </label>
                <select
                  className="erp-select"
                  required
                  value={formData.task_id}
                  onChange={e => {
                    const sel = tasks.find(t => t.id === e.target.value);
                    setFormData({
                      ...formData,
                      task_id: e.target.value,
                      target_minutes: sel?.estimated_minutes || 30,
                      cost: sel?.cost || 25000
                    });
                  }}
                  style={{ width: '100%', height: 28, fontSize: 11.5 }}
                >
                  {tasks.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.task_name} ({t.alias || t.task_code}) - {t.estimated_minutes} mnt
                    </option>
                  ))}
                </select>
              </div>

              {/* Target Minutes & Cost */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div>
                  <label style={{ color: '#475569', fontWeight: 600, display: 'block', marginBottom: 3 }}>
                    Target Waktu (Menit)
                  </label>
                  <input
                    type="number"
                    min={1}
                    className="erp-input"
                    value={formData.target_minutes}
                    onChange={e => setFormData({ ...formData, target_minutes: Number(e.target.value) })}
                    style={{ height: 26, fontSize: 11.5 }}
                  />
                </div>

                <div>
                  <label style={{ color: '#475569', fontWeight: 600, display: 'block', marginBottom: 3 }}>
                    Estimasi Biaya Par (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="erp-input"
                    value={formData.cost}
                    onChange={e => setFormData({ ...formData, cost: Number(e.target.value) })}
                    style={{ height: 26, fontSize: 11.5 }}
                  />
                </div>
              </div>

              {/* Advance Configuration: Inventory Deductions */}
              <div
                style={{
                  borderTop: '1px solid #cbd5e1',
                  paddingTop: 8,
                  marginBottom: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: 11.5, color: '#334155' }}>
                      3. Advance Configuration (Item Digunakan / Deduct Inventory)
                    </span>
                    <div style={{ fontSize: 10.5, color: '#64748b' }}>
                      Item yang akan otomatis dipotong dari stok gudang/outlet saat tugas selesai.
                    </div>
                  </div>
                  <button
                    type="button"
                    className="erp-btn erp-btn-secondary"
                    onClick={addAmenityRow}
                    style={{ padding: '2px 8px', fontSize: 10.5 }}
                  >
                    + Item
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {formData.amenities.map((row, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="Nama Item (e.g. Sabun, Handuk, Spray)"
                        value={row.item}
                        onChange={e => updateAmenityRow(idx, 'item', e.target.value)}
                        style={{ flex: 1, height: 25, fontSize: 11 }}
                      />
                      <input
                        type="number"
                        min={1}
                        placeholder="Qty"
                        value={row.qty}
                        onChange={e => updateAmenityRow(idx, 'qty', Number(e.target.value))}
                        style={{ width: 60, height: 25, fontSize: 11 }}
                        className="erp-input"
                      />
                      <input
                        type="text"
                        placeholder="Unit"
                        value={row.unit || 'pcs'}
                        onChange={e => updateAmenityRow(idx, 'unit', e.target.value)}
                        style={{ width: 60, height: 25, fontSize: 11 }}
                        className="erp-input"
                      />
                      <button
                        type="button"
                        onClick={() => removeAmenityRow(idx)}
                        style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 2 }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Submit Buttons */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: 12,
                  borderTop: '1px solid #e2e8f0',
                  paddingTop: 10,
                  marginTop: 10,
                }}
              >
                <button
                  type="submit"
                  className="erp-btn erp-btn-primary"
                  style={{ padding: '5px 22px', fontSize: 11.5, minWidth: 80 }}
                >
                  Save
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
