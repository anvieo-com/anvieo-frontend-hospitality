'use client';

import React, { useState, useEffect } from 'react';
import {
  Calendar, Users, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Eye, Edit, X, Check, Lock, Unlock, AlertTriangle, ShieldAlert,
  Clock, BedDouble, ArrowRight, Printer, Save, ChevronDown, ChevronRight,
  Layers, CheckSquare, Trash2, UserCheck
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface HkMaid {
  id: string;
  name: string;
  staff_code: string;
  shift: string;
  assigned_floor: string;
}

interface MasterTask {
  id: string;
  task_code: string;
  task_name: string;
  alias?: string;
  estimated_minutes: number;
  cost?: number;
}

interface RoomType {
  id: string;
  name: string;
  code: string;
}

interface PhysicalRoom {
  id: string;
  room_number: string;
  room_type_id: string;
  room_type_name: string;
  floor: string;
  fd_status: string;
  hk_status: string;
  guest_name?: string;
}

interface ScheduleItem {
  id: string;
  room_number: string;
  maid_id: string;
  maid_name: string;
  task_id?: string;
  task_name: string;
  work_status: 'PENDING' | 'IN_PROGRESS' | 'DONE' | 'INSPECTED';
  hk_pax_adult: number;
  hk_pax_child: number;
  fd_pax: number;
  has_pax_discrepancy: boolean;
  is_locked: boolean;
  completed_at?: string;
  inspected_by?: string;
  notes?: string;
}

interface HkSchedule {
  id: string;
  schedule_number: string;
  schedule_date: string;
  status: string;
  notes?: string;
  created_by_user?: string;
}

export default function HousekeepingSchedulesPage() {
  const [loading, setLoading] = useState(true);
  const [schedules, setSchedules] = useState<HkSchedule[]>([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>('');
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>([]);
  const [maids, setMaids] = useState<HkMaid[]>([]);
  const [tasks, setTasks] = useState<MasterTask[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [allRooms, setAllRooms] = useState<PhysicalRoom[]>([]);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // ── MODALS STATE (Matching User Images 1, 2, 3) ──────────────────────────
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false); // Image 3: Schedule Add/Edit
  const [isHkPaxModalOpen, setIsHkPaxModalOpen] = useState(false);       // Image 2: Add/Edit Hk Pax
  const [isWorkStatusModalOpen, setIsWorkStatusModalOpen] = useState(false); // Image 1: Work Status Sheet

  // ── 1. STATE FOR "Schedule Add/Edit" (IMAGE 3) ───────────────────────────
  const [schedDate, setSchedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedRoomTypeFilter, setSelectedRoomTypeFilter] = useState('--All--');
  const [roomStatusFilter, setRoomStatusFilter] = useState({
    vacant: true,
    occupied: true,
    reserved: true,
    dirty: true,
    mark_oo: false,
    suspense: false,
  });
  const [showUnassignedMaid, setShowUnassignedMaid] = useState(false);
  const [showUnassignedRoom, setShowUnassignedRoom] = useState(false);
  const [genAreaChoice, setGenAreaChoice] = useState('Grand Ballroom Banquet');

  // Center Canvas: Maids placed on board with their room & tasks
  interface MaidBoardState {
    maid_id: string;
    maid_name: string;
    is_expanded: boolean;
    rooms: {
      room_number: string;
      is_expanded: boolean;
      tasks: { task_id: string; task_name: string; checked: boolean }[];
    }[];
  }
  const [boardMaids, setBoardMaids] = useState<MaidBoardState[]>([]);
  const [selectedInspectorRoom, setSelectedInspectorRoom] = useState<string | null>(null);

  // ── 2. STATE FOR "Add/Edit Hk Pax" (IMAGE 2) ──────────────────────────────
  const [paxFilterRoom, setPaxFilterRoom] = useState('Select Room');
  const [paxRows, setPaxRows] = useState<Array<{
    checked: boolean;
    room_number: string;
    guest_name: string;
    adult: number;
    child: number;
  }>>([]);

  // ── 3. STATE FOR "Work Status Sheet" (IMAGE 1) ────────────────────────────
  const [sheetFilterMaid, setSheetFilterMaid] = useState('--Select--');
  const [sheetRows, setSheetRows] = useState<Array<{
    room_number: string;
    maid_name: string;
    is_done: boolean;
    is_locked: boolean;
  }>>([]);

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadInitial = async () => {
    setLoading(true);
    try {
      const [sRes, mRes, tRes, rtRes, roomsRes] = await Promise.all([
        api.get('/hotel/housekeeping/schedules'),
        api.get('/hotel/housekeeping/maids'),
        api.get('/hotel/housekeeping/tasks'),
        api.get('/hotel/room-types').catch(() => []),
        api.get('/hotel/housekeeping/rooms').catch(() => ({ rooms: [] }))
      ]);
      setSchedules(sRes || []);
      setMaids(mRes || []);
      setTasks(tRes || []);
      setRoomTypes(rtRes || []);
      setAllRooms(roomsRes?.rooms || []);

      if (sRes && sRes.length > 0) {
        setSelectedScheduleId(sRes[0].id);
      }
    } catch (err: any) {
      notify(err.message || 'Gagal memuat jadwal housekeeping', false);
    } finally {
      setLoading(false);
    }
  };

  const loadScheduleDetail = async (schedId: string) => {
    if (!schedId) return;
    setLoading(true);
    try {
      const detail = await api.get(`/hotel/housekeeping/schedules/${schedId}`);
      setScheduleItems(detail?.items || []);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat rincian penugasan', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitial();
  }, []);

  useEffect(() => {
    if (selectedScheduleId) {
      loadScheduleDetail(selectedScheduleId);
    }
  }, [selectedScheduleId]);

  // ── OPEN SCHEDULE ADD/EDIT (IMAGE 3) ──────────────────────────────────────
  const openScheduleAddEdit = () => {
    setSchedDate(new Date().toISOString().split('T')[0]);
    // Initialize board with first 3 maids if available
    const initialMaids: MaidBoardState[] = maids.slice(0, 3).map((m, idx) => {
      // Sample assign rooms
      const assignedRoomsSlice = allRooms.slice(idx * 3, idx * 3 + 3);
      return {
        maid_id: m.id,
        maid_name: m.name,
        is_expanded: true,
        rooms: assignedRoomsSlice.map(r => ({
          room_number: r.room_number,
          is_expanded: true,
          tasks: tasks.slice(0, 3).map(t => ({
            task_id: t.id,
            task_name: t.task_name,
            checked: true
          }))
        }))
      };
    });
    setBoardMaids(initialMaids);
    if (initialMaids[0]?.rooms[0]) {
      setSelectedInspectorRoom(initialMaids[0].rooms[0].room_number);
    }
    setIsAddEditModalOpen(true);
  };

  // ── OPEN HK PAX (IMAGE 2) ────────────────────────────────────────────────
  const openHkPaxModal = () => {
    // Populate from current schedule items or all rooms
    const rows = (scheduleItems.length > 0 ? scheduleItems : allRooms).map(item => {
      const roomNum = (item as any).room_number;
      const physical = allRooms.find(r => r.room_number === roomNum);
      const isSched = 'hk_pax_adult' in item;
      return {
        checked: false,
        room_number: roomNum,
        guest_name: physical?.guest_name || (item as any).guest_name || '-',
        adult: isSched ? (item as ScheduleItem).hk_pax_adult : 1,
        child: isSched ? (item as ScheduleItem).hk_pax_child : 0
      };
    });
    setPaxRows(rows);
    setPaxFilterRoom('Select Room');
    setIsHkPaxModalOpen(true);
  };

  // ── OPEN WORK STATUS SHEET (IMAGE 1) ──────────────────────────────────────
  const openWorkStatusModal = () => {
    const rows = scheduleItems.map(item => ({
      room_number: item.room_number,
      maid_name: item.maid_name,
      is_done: item.work_status === 'DONE' || item.work_status === 'INSPECTED',
      is_locked: item.is_locked
    }));
    setSheetRows(rows);
    setSheetFilterMaid('--Select--');
    setIsWorkStatusModalOpen(true);
  };

  // ── SCHEDULE ADD/EDIT CONTROLS (IMAGE 3) ──────────────────────────────────
  const addAllMaidsToBoard = () => {
    const existingIds = new Set(boardMaids.map(b => b.maid_id));
    const newAdditions: MaidBoardState[] = maids
      .filter(m => !existingIds.has(m.id))
      .map(m => ({
        maid_id: m.id,
        maid_name: m.name,
        is_expanded: true,
        rooms: []
      }));
    setBoardMaids(prev => [...prev, ...newAdditions]);
  };

  const addMaidToBoard = (maid: HkMaid) => {
    if (boardMaids.some(b => b.maid_id === maid.id)) return;
    setBoardMaids(prev => [
      ...prev,
      {
        maid_id: maid.id,
        maid_name: maid.name,
        is_expanded: true,
        rooms: []
      }
    ]);
  };

  const removeMaidFromBoard = (maidId: string) => {
    setBoardMaids(prev => prev.filter(b => b.maid_id !== maidId));
  };

  const removeAllMaidsFromBoard = () => {
    setBoardMaids([]);
  };

  const toggleExpandAll = (expanded: boolean) => {
    setBoardMaids(prev =>
      prev.map(m => ({
        ...m,
        is_expanded: expanded,
        rooms: m.rooms.map(r => ({ ...r, is_expanded: expanded }))
      }))
    );
  };

  const assignRoomToFirstAvailableMaid = (room: PhysicalRoom) => {
    if (boardMaids.length === 0) {
      notify('Tambahkan minimal satu maid terlebih dahulu di kolom Maids', false);
      return;
    }
    // Check if room already on board
    for (const b of boardMaids) {
      if (b.rooms.some(r => r.room_number === room.room_number)) {
        notify(`Kamar ${room.room_number} sudah ditugaskan ke ${b.maid_name}`, false);
        return;
      }
    }
    // Assign to first maid
    setBoardMaids(prev => {
      const copy = [...prev];
      copy[0].rooms.push({
        room_number: room.room_number,
        is_expanded: true,
        tasks: tasks.slice(0, 3).map(t => ({
          task_id: t.id,
          task_name: t.task_name,
          checked: true
        }))
      });
      return copy;
    });
    setSelectedInspectorRoom(room.room_number);
  };

  const handleSaveAddEditSchedule = async () => {
    const flatItems: Array<{ room_number: string; maid_id: string; task_id?: string }> = [];
    boardMaids.forEach(m => {
      m.rooms.forEach(r => {
        const primaryTask = r.tasks.find(t => t.checked);
        flatItems.push({
          room_number: r.room_number,
          maid_id: m.maid_id,
          task_id: primaryTask?.task_id || tasks[0]?.id
        });
      });
    });

    if (flatItems.length === 0) {
      notify('Belum ada kamar yang ditugaskan ke maid', false);
      return;
    }

    try {
      const res = await api.post('/hotel/housekeeping/schedules', {
        schedule_date: schedDate,
        notes: `Jadwal harian: ${boardMaids.length} maids, ${flatItems.length} rooms`,
        items: flatItems
      });
      notify('Schedule Add/Edit berhasil disimpan!');
      setIsAddEditModalOpen(false);
      loadInitial();
      if (res?.id) {
        setSelectedScheduleId(res.id);
      }
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan jadwal', false);
    }
  };

  // ── SAVE HK PAX (IMAGE 2) ────────────────────────────────────────────────
  const handleSaveHkPax = async () => {
    if (!selectedScheduleId) {
      notify('Pilih jadwal terlebih dahulu', false);
      return;
    }

    try {
      const payload = {
        items: paxRows.map(r => ({
          room_number: r.room_number,
          hk_pax_adult: Number(r.adult || 0),
          hk_pax_child: Number(r.child || 0)
        }))
      };
      await api.post(`/hotel/housekeeping/schedules/${selectedScheduleId}/bulk-pax`, payload);
      notify('Data HK Pax (Headcount Tamu Fisik) berhasil disimpan!');
      setIsHkPaxModalOpen(false);
      loadScheduleDetail(selectedScheduleId);
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan HK Pax', false);
    }
  };

  // ── SAVE WORK STATUS SHEET (IMAGE 1) ──────────────────────────────────────
  const handleSaveWorkStatusSheet = async () => {
    if (!selectedScheduleId) {
      notify('Pilih jadwal terlebih dahulu', false);
      return;
    }

    const doneRooms = sheetRows
      .filter(r => r.is_done && !r.is_locked)
      .map(r => r.room_number);

    if (doneRooms.length === 0) {
      notify('Tidak ada kamar baru yang ditandai Done', true);
      setIsWorkStatusModalOpen(false);
      return;
    }

    try {
      await api.post(`/hotel/housekeeping/schedules/${selectedScheduleId}/bulk-done`, {
        room_numbers: doneRooms
      });
      notify(`${doneRooms.length} Kamar BERHASIL DITANDAI DONE & TERKUNCI PERMANEN! Status kamar otomatis bersih.`);
      setIsWorkStatusModalOpen(false);
      loadScheduleDetail(selectedScheduleId);
    } catch (err: any) {
      notify(err.message || 'Gagal menyimpan Work Status Sheet', false);
    }
  };

  const totalAssignedRoomsCount = boardMaids.reduce((acc, m) => acc + m.rooms.length, 0);

  // Inspector data for selected room
  const inspectorRoomData = allRooms.find(r => r.room_number === selectedInspectorRoom);
  const inspectorTasks = tasks.slice(0, 3);

  // Filtered rooms for left sidebar (Image 3)
  const filteredRoomsLeft = allRooms.filter(r => {
    if (selectedRoomTypeFilter !== '--All--' && r.room_type_name !== selectedRoomTypeFilter) return false;
    if (showUnassignedRoom) {
      const isAssigned = boardMaids.some(b => b.rooms.some(rm => rm.room_number === r.room_number));
      if (isAssigned) return false;
    }
    return true;
  });

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* ── TOPBAR (ANVIEO STANDARD) ── */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calendar size={18} color="var(--brand)" />
            <span>Penjadwalan Harian</span>
          </div>
          <div className="erp-topbar-sub">
            Hospitality &middot; Housekeeping &middot; Distribusi tugas kamar, verifikasi tamu fisik, dan status kerja
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {schedules.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-sub)' }}>Jadwal:</span>
              <select
                className="erp-select"
                value={selectedScheduleId}
                onChange={e => {
                  setSelectedScheduleId(e.target.value);
                  loadScheduleDetail(e.target.value);
                }}
                style={{ height: 30, fontSize: 11.5, minWidth: 190 }}
              >
                {schedules.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.schedule_number} - {s.schedule_date} ({s.status})
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            className="erp-btn erp-btn-secondary"
            onClick={() => {
              if (selectedScheduleId) loadScheduleDetail(selectedScheduleId);
              else loadInitial();
            }}
            title="Refresh Data Jadwal"
            style={{ padding: '6px 10px', height: 30, fontSize: 11.5 }}
          >
            <RefreshCw size={13} style={{ marginRight: 4 }} />
            Refresh
          </button>

          <button
            className="erp-btn erp-btn-secondary"
            onClick={openHkPaxModal}
            style={{ padding: '6px 12px', height: 30, fontSize: 11.5 }}
            title="Add/Edit HK Pax (Verifikasi Tamu Fisik)"
          >
            <Users size={13} style={{ marginRight: 4 }} />
            HK Pax
          </button>

          <button
            className="erp-btn erp-btn-secondary"
            onClick={openWorkStatusModal}
            style={{ padding: '6px 12px', height: 30, fontSize: 11.5 }}
            title="Work Status Sheet (Pelaporan Selesai)"
          >
            <CheckSquare size={13} style={{ marginRight: 4 }} />
            Work Status Sheet
          </button>

          <button
            className="erp-btn erp-btn-primary"
            onClick={openScheduleAddEdit}
            style={{ padding: '6px 14px', height: 30, fontSize: 12 }}
            title="Buat Lembar Jadwal Baru"
          >
            <Plus size={14} style={{ marginRight: 4 }} />
            New Scheduling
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

      {/* ── SCHEDULE ITEMS TABLE (MAIN LIST VIEW) ───────────────────────────── */}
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
              <th style={{ width: 90 }}>Kamar</th>
              <th style={{ width: 170 }}>Attendant Ditugaskan</th>
              <th style={{ width: 220 }}>Tugas SOP Pembersihan</th>
              <th style={{ width: 120, textAlign: 'center' }}>Status Kerja</th>
              <th style={{ width: 110, textAlign: 'center' }}>Pax (HK / FD)</th>
              <th style={{ width: 150, textAlign: 'center' }}>Anomali Tamu</th>
              <th style={{ width: 100, textAlign: 'center' }}>Audit Lock</th>
              <th>Catatan Lapangan</th>
            </tr>
          </thead>
          <tbody>
            {scheduleItems.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '36px 0', color: '#94a3b8' }}>
                  Belum ada kamar dalam jadwal ini. Klik <strong>New Scheduling</strong> untuk menyusun jadwal kerja harian.
                </td>
              </tr>
            ) : (
              scheduleItems.map(item => (
                <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ fontWeight: 800 }}>{item.room_number}</td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--brand, #2563eb)' }}>
                      {item.maid_name}
                    </div>
                  </td>
                  <td>{item.task_name}</td>
                  <td style={{ textAlign: 'center' }}>
                    {item.work_status === 'DONE' ? (
                      <span className="chip chip-success" style={{ fontSize: 10 }}>DONE</span>
                    ) : item.work_status === 'INSPECTED' ? (
                      <span className="chip chip-primary" style={{ fontSize: 10 }}>INSPECTED</span>
                    ) : item.work_status === 'IN_PROGRESS' ? (
                      <span className="chip chip-warning" style={{ fontSize: 10 }}>IN PROGRESS</span>
                    ) : (
                      <span className="chip chip-neutral" style={{ fontSize: 10 }}>PENDING</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center', fontWeight: 600 }}>
                    {item.hk_pax_adult + item.hk_pax_child} / {item.fd_pax}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {item.has_pax_discrepancy ? (
                      <span className="chip chip-danger" style={{ fontSize: 10 }}>
                        <AlertTriangle size={10} style={{ marginRight: 2 }} />
                        Selisih Tamu
                      </span>
                    ) : (
                      <span style={{ color: '#10b981', fontSize: 11 }}>Cocok (Sesuai)</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {item.is_locked ? (
                      <span title="Terkunci Permanen (Done Lock)" style={{ color: '#10b981' }}>
                        <Lock size={14} />
                      </span>
                    ) : (
                      <span title="Dapat diubah" style={{ color: '#94a3b8' }}>
                        <Unlock size={14} />
                      </span>
                    )}
                  </td>
                  <td style={{ fontSize: 11, color: '#64748b' }}>{item.notes || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL 1: SCHEDULE ADD/EDIT (EXACT AS IMAGE 3)
      ═══════════════════════════════════════════════════════════════════════ */}
      {isAddEditModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            className="erp-card"
            style={{
              width: '94vw',
              maxWidth: 1100,
              height: '92vh',
              padding: 0,
              borderRadius: 6,
              background: '#fcfcfd',
              border: '1px solid #cbd5e1',
              boxShadow: '0 8px 30px rgba(0,0,0,0.2)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Modal Title Bar */}
            <div
              style={{
                padding: '8px 14px',
                background: '#eef2f6',
                borderBottom: '1px solid #cbd5e1',
                fontWeight: 700,
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span>Schedule Add/Edit</span>
              <button
                onClick={() => setIsAddEditModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={16} />
              </button>
            </div>

            {/* General Information Bar (Image 3 Top) */}
            <div
              style={{
                padding: '8px 14px',
                background: '#f8fafc',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                fontSize: 11.5,
                fontWeight: 600,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ color: '#1e293b', fontWeight: 700 }}>General Information</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ color: '#64748b' }}>Date</label>
                <input
                  type="date"
                  className="erp-input"
                  value={schedDate}
                  onChange={e => setSchedDate(e.target.value)}
                  style={{ height: 25, fontSize: 11, width: 125 }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ color: '#64748b' }}>Total Maids</label>
                <input
                  type="text"
                  readOnly
                  value={boardMaids.length}
                  className="erp-input"
                  style={{ height: 25, fontSize: 11, width: 45, textAlign: 'center', background: '#ffffff' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ color: '#64748b' }}>Total Rooms</label>
                <input
                  type="text"
                  readOnly
                  value={totalAssignedRoomsCount}
                  className="erp-input"
                  style={{ height: 25, fontSize: 11, width: 45, textAlign: 'center', background: '#ffffff' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ color: '#64748b' }}>Total General Area</label>
                <input
                  type="text"
                  readOnly
                  value="0"
                  className="erp-input"
                  style={{ height: 25, fontSize: 11, width: 45, textAlign: 'center', background: '#ffffff' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ color: '#64748b' }}>Total Labour Cost</label>
                <input
                  type="text"
                  readOnly
                  value={`Rp ${(totalAssignedRoomsCount * 25000).toLocaleString('id-ID')}`}
                  className="erp-input"
                  style={{ height: 25, fontSize: 11, width: 105, textAlign: 'right', background: '#ffffff' }}
                />
              </div>
            </div>

            {/* Main Center Area: Left Sidebar (Maids & Rooms) + Center Work Board (Image 3) */}
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
              {/* Left Column: Maids, Rooms, General Areas (Image 3) */}
              <div
                style={{
                  width: 250,
                  borderRight: '1px solid #cbd5e1',
                  background: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  overflowY: 'auto',
                  padding: 8,
                  gap: 8,
                }}
              >
                {/* Box 1: Maids */}
                <div className="erp-card" style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontWeight: 700, fontSize: 11.5 }}>Maids</span>
                    <button
                      type="button"
                      onClick={addAllMaidsToBoard}
                      style={{ background: 'none', border: 'none', color: 'var(--brand, #2563eb)', fontSize: 10.5, cursor: 'pointer', fontWeight: 600 }}
                    >
                      Add All Maid
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, maxHeight: 90, overflowY: 'auto', fontSize: 10.5 }}>
                    {maids.map(m => {
                      const isAdded = boardMaids.some(b => b.maid_id === m.id);
                      return (
                        <div
                          key={m.id}
                          onClick={() => addMaidToBoard(m)}
                          style={{
                            padding: '3px 6px',
                            background: isAdded ? '#dbeafe' : '#ffffff',
                            border: '1px solid #cbd5e1',
                            borderRadius: 3,
                            cursor: 'pointer',
                            fontWeight: isAdded ? 700 : 500,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          title={m.name}
                        >
                          {m.name}
                        </div>
                      );
                    })}
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10, marginTop: 4, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={showUnassignedMaid}
                      onChange={e => setShowUnassignedMaid(e.target.checked)}
                    />
                    <span>Show Unassigned Maid</span>
                  </label>
                </div>

                {/* Box 2: Rooms */}
                <div className="erp-card" style={{ padding: 8, border: '1px solid #cbd5e1', borderRadius: 4, flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <div style={{ fontWeight: 700, fontSize: 11.5, marginBottom: 4 }}>Rooms</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 6 }}>
                    <label style={{ fontSize: 10, color: '#64748b' }}>Room Type</label>
                    <select
                      className="erp-select"
                      value={selectedRoomTypeFilter}
                      onChange={e => setSelectedRoomTypeFilter(e.target.value)}
                      style={{ height: 23, fontSize: 10.5, flex: 1 }}
                    >
                      <option value="--All--">--All--</option>
                      {roomTypes.map(rt => (
                        <option key={rt.id} value={rt.name}>{rt.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Room List & Legend */}
                  <div style={{ flex: 1, display: 'flex', gap: 6, overflow: 'hidden' }}>
                    {/* Rooms List */}
                    <div style={{ flex: 1, border: '1px solid #cbd5e1', borderRadius: 3, background: '#ffffff', overflowY: 'auto', padding: 4 }}>
                      {filteredRoomsLeft.map((r, idx) => (
                        <div
                          key={`filtered-rm-${r.room_number}-${idx}`}
                          onClick={() => assignRoomToFirstAvailableMaid(r)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '2px 4px',
                            cursor: 'pointer',
                            fontSize: 10.5,
                            borderBottom: '1px solid #f1f5f9',
                          }}
                          title="Klik untuk menugaskan ke maid"
                        >
                          <span style={{ fontSize: 11 }}>🧹</span>
                          <span style={{ fontWeight: 600 }}>{r.room_number}</span>
                        </div>
                      ))}
                    </div>

                    {/* Status Checkbox Legend (Image 3) */}
                    <div style={{ width: 85, fontSize: 9.5, display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 3, color: '#0284c7' }}>
                        <input type="checkbox" checked={roomStatusFilter.vacant} onChange={e => setRoomStatusFilter({ ...roomStatusFilter, vacant: e.target.checked })} />
                        <span>Vacant</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 3, color: '#ea580c' }}>
                        <input type="checkbox" checked={roomStatusFilter.occupied} onChange={e => setRoomStatusFilter({ ...roomStatusFilter, occupied: e.target.checked })} />
                        <span>Occupied</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 3, color: '#16a34a' }}>
                        <input type="checkbox" checked={roomStatusFilter.reserved} onChange={e => setRoomStatusFilter({ ...roomStatusFilter, reserved: e.target.checked })} />
                        <span>Reserved</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 3, color: '#ca8a04' }}>
                        <input type="checkbox" checked={roomStatusFilter.dirty} onChange={e => setRoomStatusFilter({ ...roomStatusFilter, dirty: e.target.checked })} />
                        <span>Dirty</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 3, color: '#dc2626' }}>
                        <input type="checkbox" checked={roomStatusFilter.mark_oo} onChange={e => setRoomStatusFilter({ ...roomStatusFilter, mark_oo: e.target.checked })} />
                        <span>Mark O/O</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 3, color: '#9333ea' }}>
                        <input type="checkbox" checked={roomStatusFilter.suspense} onChange={e => setRoomStatusFilter({ ...roomStatusFilter, suspense: e.target.checked })} />
                        <span>Suspense</span>
                      </label>
                    </div>
                  </div>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 10, marginTop: 4, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={showUnassignedRoom}
                      onChange={e => setShowUnassignedRoom(e.target.checked)}
                    />
                    <span>Show Unassigned Room</span>
                  </label>
                </div>

                {/* Box 3: General Areas */}
                <div className="erp-card" style={{ padding: 6, border: '1px solid #cbd5e1', borderRadius: 4 }}>
                  <div style={{ fontWeight: 700, fontSize: 11, marginBottom: 3 }}>General Areas</div>
                  <select
                    className="erp-select"
                    value={genAreaChoice}
                    onChange={e => setGenAreaChoice(e.target.value)}
                    style={{ height: 23, fontSize: 10.5, width: '100%' }}
                  >
                    <option value="Grand Ballroom Banquet">Grand Ballroom Banquet</option>
                    <option value="VIP Function Hall">VIP Function Hall</option>
                    <option value="Main Lobby & Reception">Main Lobby</option>
                  </select>
                </div>
              </div>

              {/* Center Canvas: Active Maids Side-by-Side Cards (Image 3) */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <div style={{ flex: 1, padding: 10, overflowX: 'auto', overflowY: 'hidden', display: 'flex', gap: 10 }}>
                  {boardMaids.length === 0 ? (
                    <div style={{ margin: 'auto', textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>
                      Belum ada maid yang dipilih. Klik <strong>Add All Maid</strong> di panel kiri untuk mulai menyusun jadwal.
                    </div>
                  ) : (
                    boardMaids.map(b => (
                      <div
                        key={b.maid_id}
                        className="erp-card"
                        style={{
                          width: 220,
                          minWidth: 220,
                          height: '100%',
                          padding: 0,
                          border: '1px solid #cbd5e1',
                          borderRadius: 4,
                          display: 'flex',
                          flexDirection: 'column',
                          background: '#ffffff',
                        }}
                      >
                        {/* Maid Card Header (Image 3) */}
                        <div
                          style={{
                            padding: '6px 8px',
                            background: '#eef2f6',
                            borderBottom: '1px solid #cbd5e1',
                            fontWeight: 700,
                            fontSize: 11.5,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <span>{b.maid_name}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setBoardMaids(prev =>
                                prev.map(m => m.maid_id === b.maid_id ? { ...m, is_expanded: !m.is_expanded } : m)
                              );
                            }}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                          >
                            <ChevronDown size={14} />
                          </button>
                        </div>

                        {/* Maid Rooms & Tasks Tree (Image 3) */}
                        <div style={{ flex: 1, padding: 6, overflowY: 'auto', fontSize: 11 }}>
                          {b.is_expanded && b.rooms.map((r, rIdx) => (
                            <div key={`maid-rm-${b.maid_id}-${r.room_number}-${rIdx}`} style={{ marginBottom: 6 }}>
                              <div
                                onClick={() => setSelectedInspectorRoom(r.room_number)}
                                style={{
                                  fontWeight: 700,
                                  color: selectedInspectorRoom === r.room_number ? 'var(--brand, #2563eb)' : '#1e293b',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 4,
                                }}
                              >
                                <span>[-]</span>
                                <input type="checkbox" checked={true} readOnly style={{ margin: 0 }} />
                                <span>{r.room_number}</span>
                              </div>

                              {/* Task Sub-tree */}
                              <div style={{ paddingLeft: 16, marginTop: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
                                {r.tasks.map(t => (
                                  <label key={t.task_id} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, cursor: 'pointer' }}>
                                    <input
                                      type="checkbox"
                                      checked={t.checked}
                                      onChange={e => {
                                        const chk = e.target.checked;
                                        setBoardMaids(prev =>
                                          prev.map(m => {
                                            if (m.maid_id !== b.maid_id) return m;
                                            return {
                                              ...m,
                                              rooms: m.rooms.map(rm => {
                                                if (rm.room_number !== r.room_number) return rm;
                                                return {
                                                  ...rm,
                                                  tasks: rm.tasks.map(tk => tk.task_id === t.task_id ? { ...tk, checked: chk } : tk)
                                                };
                                              })
                                            };
                                          })
                                        );
                                      }}
                                    />
                                    <span style={{ color: '#475569' }}>{t.task_name}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Remove Maid Link */}
                        <div style={{ padding: '4px 8px', borderTop: '1px solid #f1f5f9', textAlign: 'left' }}>
                          <button
                            type="button"
                            onClick={() => removeMaidFromBoard(b.maid_id)}
                            style={{ background: 'none', border: 'none', color: 'var(--brand, #2563eb)', fontSize: 10.5, cursor: 'pointer', textDecoration: 'underline' }}
                          >
                            Remove Maid
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Control Buttons below Canvas (Image 3) */}
                <div
                  style={{
                    padding: '4px 10px',
                    background: '#eef2f6',
                    borderTop: '1px solid #cbd5e1',
                    borderBottom: '1px solid #cbd5e1',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <button
                    type="button"
                    className="erp-btn erp-btn-secondary"
                    onClick={removeAllMaidsFromBoard}
                    style={{ padding: '3px 10px', fontSize: 11 }}
                  >
                    Remove All Maids
                  </button>
                  <button
                    type="button"
                    className="erp-btn erp-btn-secondary"
                    onClick={() => toggleExpandAll(true)}
                    style={{ padding: '3px 10px', fontSize: 11 }}
                  >
                    Expand All
                  </button>
                  <button
                    type="button"
                    className="erp-btn erp-btn-secondary"
                    onClick={() => toggleExpandAll(false)}
                    style={{ padding: '3px 10px', fontSize: 11 }}
                  >
                    Collapse All
                  </button>
                </div>

                {/* Bottom Inspector (3 Columns: Assigned Maid, Room Status, Room Tasks - Image 3) */}
                <div
                  style={{
                    height: 130,
                    background: '#f8fafc',
                    display: 'grid',
                    gridTemplateColumns: '220px 220px 1fr',
                    gap: 8,
                    padding: 8,
                    fontSize: 11,
                  }}
                >
                  {/* Column 1: List of Assigned Maid */}
                  <div className="erp-card" style={{ padding: 6, border: '1px solid #cbd5e1', borderRadius: 4, overflowY: 'auto' }}>
                    <div style={{ fontWeight: 700, fontSize: 11, marginBottom: 4 }}>List of Assigned Maid</div>
                    {boardMaids.map(b => (
                      <div key={b.maid_id} style={{ marginBottom: 4 }}>
                        <div style={{ fontWeight: 600 }}>[-] {b.maid_name}</div>
                        <div style={{ paddingLeft: 12 }}>
                          {b.rooms.map((r, rIdx) => (
                            <div
                              key={`assigned-rm-${b.maid_id}-${r.room_number}-${rIdx}`}
                              onClick={() => setSelectedInspectorRoom(r.room_number)}
                              style={{
                                cursor: 'pointer',
                                padding: '1px 4px',
                                background: selectedInspectorRoom === r.room_number ? '#0284c7' : 'transparent',
                                color: selectedInspectorRoom === r.room_number ? '#ffffff' : '#475569',
                                borderRadius: 2,
                                fontWeight: selectedInspectorRoom === r.room_number ? 700 : 400,
                              }}
                            >
                              {r.room_number}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Column 2: Room Status */}
                  <div className="erp-card" style={{ padding: 6, border: '1px solid #cbd5e1', borderRadius: 4, overflowY: 'auto' }}>
                    <div style={{ fontWeight: 700, fontSize: 11, marginBottom: 4 }}>Room Status</div>
                    {selectedInspectorRoom ? (
                      <div>
                        <div style={{ fontSize: 10.5, color: '#64748b', marginBottom: 2 }}>
                          Kamar: <strong>{selectedInspectorRoom}</strong>
                        </div>
                        <div style={{ color: '#dc2626', fontWeight: 600 }}>Occupied Dirty</div>
                        <div style={{ color: '#0284c7', fontWeight: 600 }}>Occupied Clean</div>
                      </div>
                    ) : (
                      <div style={{ color: '#94a3b8', fontSize: 10.5 }}>Pilih kamar untuk melihat status</div>
                    )}
                  </div>

                  {/* Column 3: List of Room Tasks */}
                  <div className="erp-card" style={{ padding: 6, border: '1px solid #cbd5e1', borderRadius: 4, overflowY: 'auto' }}>
                    <div style={{ fontWeight: 700, fontSize: 11, marginBottom: 4 }}>List of Room Tasks</div>
                    {inspectorTasks.map(t => (
                      <div key={t.id} style={{ padding: '2px 0', borderBottom: '1px solid #f1f5f9', color: '#334155' }}>
                        &bull; {t.task_name}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Footer Action Bar (Image 3) */}
            <div
              style={{
                padding: '8px 14px',
                background: '#eef2f6',
                borderTop: '1px solid #cbd5e1',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ fontSize: 11, color: '#ef4444', fontWeight: 600 }}>
                Note : No Task has been assigned to the room marked with &apos;*&apos;. So they cannot be assigned to the maid.
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="erp-btn erp-btn-secondary"
                  onClick={handleSaveAddEditSchedule}
                  style={{ padding: '5px 14px', fontSize: 11.5 }}
                >
                  Save &amp; Print
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleSaveAddEditSchedule}
                  style={{ padding: '5px 20px', fontSize: 11.5 }}
                >
                  Save
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-secondary"
                  onClick={() => setIsAddEditModalOpen(false)}
                  style={{ padding: '5px 16px', fontSize: 11.5 }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL 2: ADD/EDIT HK PAX (EXACT AS IMAGE 2)
      ═══════════════════════════════════════════════════════════════════════ */}
      {isHkPaxModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            className="erp-card"
            style={{
              width: 580,
              padding: 0,
              borderRadius: 6,
              background: '#fcfcfd',
              border: '1px solid #cbd5e1',
              boxShadow: '0 8px 30px rgba(0,0,0,0.2)',
              overflow: 'hidden',
            }}
          >
            {/* Header Title (Image 2) */}
            <div
              style={{
                padding: '8px 14px',
                background: '#eef2f6',
                borderBottom: '1px solid #cbd5e1',
                fontWeight: 700,
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span>Add/Edit Hk Pax</span>
              <button
                onClick={() => setIsHkPaxModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Search Criteria Bar (Image 2) */}
            <div
              style={{
                padding: '8px 14px',
                background: '#f8fafc',
                borderBottom: '1px solid #cbd5e1',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                fontSize: 11.5,
              }}
            >
              <div style={{ fontWeight: 700, color: '#334155' }}>Search</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ color: '#64748b' }}>Schedule Date</label>
                <input
                  type="date"
                  className="erp-input"
                  value={schedDate}
                  onChange={e => setSchedDate(e.target.value)}
                  style={{ height: 26, fontSize: 11, width: 125 }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ color: '#64748b' }}>Room</label>
                <select
                  className="erp-select"
                  value={paxFilterRoom}
                  onChange={e => setPaxFilterRoom(e.target.value)}
                  style={{ height: 26, fontSize: 11, minWidth: 110 }}
                >
                  <option value="Select Room">Select Room</option>
                  {Array.from(new Set(allRooms.map(r => r.room_number).filter(Boolean))).map((rn, idx) => (
                    <option key={`pax-room-opt-${rn}-${idx}`} value={rn}>{rn}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
                <button className="erp-btn erp-btn-secondary" style={{ padding: '3px 8px', height: 26 }}>
                  <Search size={13} />
                </button>
                <button className="erp-btn erp-btn-secondary" style={{ padding: '3px 8px', height: 26 }}>
                  <RefreshCw size={13} />
                </button>
              </div>
            </div>

            {/* Table (Image 2) */}
            <div style={{ maxHeight: 320, overflowY: 'auto' }}>
              <table className="erp-table" style={{ fontSize: 11.5, width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#f1f5f9', position: 'sticky', top: 0 }}>
                  <tr>
                    <th style={{ width: 35, textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={paxRows.length > 0 && paxRows.every(r => r.checked)}
                        onChange={e => {
                          const val = e.target.checked;
                          setPaxRows(prev => prev.map(r => ({ ...r, checked: val })));
                        }}
                      />
                    </th>
                    <th style={{ width: 90 }}>Room Name</th>
                    <th>Guest Name</th>
                    <th style={{ width: 100, textAlign: 'center' }}>No. Of Adult</th>
                    <th style={{ width: 100, textAlign: 'center' }}>No. Of Child</th>
                  </tr>
                </thead>
                <tbody>
                  {paxRows
                    .filter(r => paxFilterRoom === 'Select Room' || r.room_number === paxFilterRoom)
                    .map((row, idx) => (
                      <tr key={`pax-row-${row.room_number}-${idx}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={row.checked}
                            onChange={e => {
                              const val = e.target.checked;
                              setPaxRows(prev => prev.map((r, i) => i === idx ? { ...r, checked: val } : r));
                            }}
                          />
                        </td>
                        <td style={{ fontWeight: 700 }}>{row.room_number}</td>
                        <td style={{ fontWeight: 600 }}>{row.guest_name}</td>
                        <td style={{ textAlign: 'center' }}>
                          <input
                            type="number"
                            min={0}
                            value={row.adult}
                            onChange={e => {
                              const val = Number(e.target.value);
                              setPaxRows(prev => prev.map((r, i) => i === idx ? { ...r, adult: val } : r));
                            }}
                            className="erp-input"
                            style={{ width: 60, height: 24, textAlign: 'center', fontSize: 11 }}
                          />
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <input
                            type="number"
                            min={0}
                            value={row.child}
                            onChange={e => {
                              const val = Number(e.target.value);
                              setPaxRows(prev => prev.map((r, i) => i === idx ? { ...r, child: val } : r));
                            }}
                            className="erp-input"
                            style={{ width: 60, height: 24, textAlign: 'center', fontSize: 11 }}
                          />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* Footer Buttons (Image 2) */}
            <div
              style={{
                padding: '8px 14px',
                background: '#eef2f6',
                borderTop: '1px solid #cbd5e1',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10,
              }}
            >
              <button
                type="button"
                className="erp-btn erp-btn-primary"
                onClick={handleSaveHkPax}
                style={{ padding: '5px 22px', fontSize: 11.5 }}
              >
                Save
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={() => setIsHkPaxModalOpen(false)}
                style={{ padding: '5px 22px', fontSize: 11.5 }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL 3: WORK STATUS SHEET (EXACT AS IMAGE 1)
      ═══════════════════════════════════════════════════════════════════════ */}
      {isWorkStatusModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            className="erp-card"
            style={{
              width: 580,
              padding: 0,
              borderRadius: 6,
              background: '#fcfcfd',
              border: '1px solid #cbd5e1',
              boxShadow: '0 8px 30px rgba(0,0,0,0.2)',
              overflow: 'hidden',
            }}
          >
            {/* Header Title (Image 1) */}
            <div
              style={{
                padding: '8px 14px',
                background: '#eef2f6',
                borderBottom: '1px solid #cbd5e1',
                fontWeight: 700,
                fontSize: 13,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span>Work Status Sheet</span>
              <button
                onClick={() => setIsWorkStatusModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Search Criteria Bar (Image 1) */}
            <div
              style={{
                padding: '8px 14px',
                background: '#f8fafc',
                borderBottom: '1px solid #cbd5e1',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                fontSize: 11.5,
              }}
            >
              <div style={{ fontWeight: 700, color: '#334155' }}>Search</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ color: '#64748b' }}>Schedule Date</label>
                <input
                  type="date"
                  className="erp-input"
                  value={schedDate}
                  onChange={e => setSchedDate(e.target.value)}
                  style={{ height: 26, fontSize: 11, width: 125 }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ color: '#64748b' }}>Maid</label>
                <select
                  className="erp-select"
                  value={sheetFilterMaid}
                  onChange={e => setSheetFilterMaid(e.target.value)}
                  style={{ height: 26, fontSize: 11, minWidth: 120 }}
                >
                  <option value="--Select--">--Select--</option>
                  {maids.map(m => (
                    <option key={m.id} value={m.name}>{m.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
                <button className="erp-btn erp-btn-secondary" style={{ padding: '3px 8px', height: 26 }}>
                  <Search size={13} />
                </button>
                <button className="erp-btn erp-btn-secondary" style={{ padding: '3px 8px', height: 26 }}>
                  <RefreshCw size={13} />
                </button>
              </div>
            </div>

            {/* Table (Image 1) */}
            <div style={{ maxHeight: 320, overflowY: 'auto' }}>
              <table className="erp-table" style={{ fontSize: 11.5, width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#f1f5f9', position: 'sticky', top: 0 }}>
                  <tr>
                    <th style={{ width: 110 }}>Room/Area</th>
                    <th>Maid</th>
                    <th style={{ width: 80, textAlign: 'center' }}>Done ?</th>
                  </tr>
                </thead>
                <tbody>
                  {sheetRows
                    .filter(r => sheetFilterMaid === '--Select--' || r.maid_name === sheetFilterMaid)
                    .map((row, idx) => (
                      <tr key={`sheet-row-${row.room_number}-${idx}`} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ fontWeight: 800 }}>{row.room_number}</td>
                        <td style={{ fontWeight: 600 }}>{row.maid_name}</td>
                        <td style={{ textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={row.is_done}
                            disabled={row.is_locked}
                            onChange={e => {
                              const val = e.target.checked;
                              setSheetRows(prev => prev.map((r, i) => i === idx ? { ...r, is_done: val } : r));
                            }}
                            title={row.is_locked ? "Terkunci (Sudah selesai disetujui)" : "Tandai Done"}
                            style={{ cursor: row.is_locked ? 'not-allowed' : 'pointer' }}
                          />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* Bottom Actions & Done Rule Note (Image 1) */}
            <div
              style={{
                padding: '8px 14px',
                background: '#eef2f6',
                borderTop: '1px solid #cbd5e1',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setSheetRows(prev => prev.map(r => r.is_locked ? r : { ...r, is_done: true }));
                  }}
                  style={{ background: 'none', border: 'none', color: 'var(--brand, #2563eb)', fontSize: 11, cursor: 'pointer', textDecoration: 'underline', fontWeight: 600 }}
                >
                  Select All
                </button>
                <div style={{ fontSize: 9.5, color: '#64748b', marginTop: 2 }}>
                  *Catatan: Kamar yang sudah disimpan sebagai &apos;Done&apos; otomatis terkunci permanen.
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  className="erp-btn erp-btn-primary"
                  onClick={handleSaveWorkStatusSheet}
                  style={{ padding: '5px 22px', fontSize: 11.5 }}
                >
                  Save
                </button>
                <button
                  type="button"
                  className="erp-btn erp-btn-secondary"
                  onClick={() => setIsWorkStatusModalOpen(false)}
                  style={{ padding: '5px 22px', fontSize: 11.5 }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* End erp-scroll */}
      </div>
    </div>
  );
}
