'use client';

import React, { useState, useEffect } from 'react';
import {
  Wrench, Plus, Search, RefreshCw, CheckCircle, AlertCircle,
  Eye, Play, CheckSquare, Trash2, X, Check, Clock, User,
  Building, AlertTriangle, ShieldCheck, Tag, Kanban, List,
  RotateCcw, Sparkles
} from 'lucide-react';
import { api } from '@/lib/api';
import LoadingOverlay from '@/components/LoadingOverlay';

interface WorkOrder {
  id: string;
  work_order_no: string;
  submission_date: string;
  submission_time: string;
  reported_by_name: string;
  target_type: 'ITEM' | 'ITEM_PART';
  item_id?: string;
  item_name?: string;
  location_id: string;
  location_name: string;
  room_number?: string;
  priority: 'URGENT' | 'HIGH' | 'NORMAL' | 'LOW';
  description: string;
  is_room_blocked: boolean;
  room_block_type?: string;
  status: 'SUBMITTED' | 'ASSIGNED' | 'STARTED' | 'COMPLETED' | 'UNCOMPLETED' | 'VOIDED';
  assigned_worker_name?: string;
  start_date?: string;
  start_time?: string;
  start_comment?: string;
  end_date?: string;
  end_time?: string;
  root_cause_category?: string;
  feedback?: string;
  total_parts_cost: number;
  uncompleted_reason?: string;
  is_in_warranty?: boolean;
  warranty_message?: string;
}

interface LocationItem {
  id: string;
  name: string;
  room_number?: string;
}

interface AssetItem {
  id: string;
  name: string;
  location_id: string;
  vendor_name?: string;
  warranty_status?: string;
  warranty_till?: string;
}

interface PartItem {
  id: string;
  part_name: string;
  unit_cost: number;
}

export default function MaintenanceWorkOrdersPage() {
  const [loading, setLoading] = useState(true);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [items, setItems] = useState<AssetItem[]>([]);
  const [parts, setParts] = useState<PartItem[]>([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // Modals & Drawers
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isStartOpen, setIsStartOpen] = useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [isUncompleteOpen, setIsUncompleteOpen] = useState(false);
  const [selectedWO, setSelectedWO] = useState<WorkOrder | null>(null);

  // Form states
  const [createForm, setCreateForm] = useState({
    location_id: '',
    item_id: '',
    priority: 'NORMAL',
    description: '',
    is_room_blocked: false,
    room_block_type: 'OUT_OF_SERVICE',
    reported_by_name: 'Supervisor HK'
  });

  const [startForm, setStartForm] = useState({
    assigned_worker_name: 'Budi Santoso (Teknisi)',
    start_date: new Date().toISOString().split('T')[0],
    start_time: '09:00',
    start_comment: ''
  });

  const [completeForm, setCompleteForm] = useState<{
    end_date: string;
    end_time: string;
    root_cause_category: string;
    feedback: string;
    parts_used: { part_id: string; quantity: number }[];
  }>({
    end_date: new Date().toISOString().split('T')[0],
    end_time: '10:30',
    root_cause_category: 'WEAR_AND_TEAR',
    feedback: '',
    parts_used: []
  });

  const [uncompleteReason, setUncompleteReason] = useState('');

  const notify = (msg: string, ok = true) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [woData, locData, itemData, partData] = await Promise.all([
        api.get('/hotel/engineering/work-orders'),
        api.get('/hotel/engineering/locations'),
        api.get('/hotel/engineering/items'),
        api.get('/hotel/engineering/parts')
      ]);
      setWorkOrders(woData || []);
      setLocations(locData || []);
      setItems(itemData || []);
      setParts(partData || []);
    } catch (err: any) {
      notify(err.message || 'Gagal memuat data work orders', false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered Assets based on selected location
  const availableItems = items.filter(
    it => !createForm.location_id || it.location_id === createForm.location_id
  );

  // Check selected asset warranty
  const selectedAsset = items.find(it => it.id === createForm.item_id);
  const isSelectedAssetInWarranty = selectedAsset?.warranty_status === 'ACTIVE_WARRANTY';

  const handleCreateWO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.location_id || !createForm.description) {
      notify('Lokasi dan deskripsi kerusakan wajib diisi', false);
      return;
    }
    try {
      await api.post('/hotel/engineering/work-orders', {
        ...createForm,
        item_id: createForm.item_id || null
      });
      notify('Tiket Work Order berhasil dibuat & disalurkan ke antrian teknisi!');
      setIsCreateOpen(false);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal membuat work order', false);
    }
  };

  const handleStartWO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWO) return;
    try {
      await api.post(`/hotel/engineering/work-orders/${selectedWO.id}/start`, startForm);
      notify(`Work Order ${selectedWO.work_order_no} resmi dimulai (STARTED)!`);
      setIsStartOpen(false);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal memulai work order', false);
    }
  };

  const handleCompleteWO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWO || !completeForm.feedback) {
      notify('Catatan solusi perbaikan (feedback) wajib diisi', false);
      return;
    }
    try {
      const res: any = await api.post(`/hotel/engineering/work-orders/${selectedWO.id}/complete`, completeForm);
      if (res?.hk_notified) {
        notify(`Work Order selesai! Tim Housekeeping otomatis menerima tugas pembersihan ulang kamar.`);
      } else {
        notify(`Work Order ${selectedWO.work_order_no} berhasil diselesaikan!`);
      }
      setIsCompleteOpen(false);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menyelesaikan work order', false);
    }
  };

  const handleUncompleteWO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWO || !uncompleteReason) {
      notify('Alasan pembukaan ulang tiket (QA Reopen) wajib diisi', false);
      return;
    }
    try {
      await api.post(`/hotel/engineering/work-orders/${selectedWO.id}/uncomplete`, {
        reason: uncompleteReason
      });
      notify(`Work Order ${selectedWO.work_order_no} dibuka kembali (UNCOMPLETED)!`);
      setIsUncompleteOpen(false);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal membuka kembali work order', false);
    }
  };

  const handleDeleteWO = async (wo: WorkOrder) => {
    if (!confirm(`Hapus permanen Work Order "${wo.work_order_no}"?`)) return;
    try {
      await api.delete(`/hotel/engineering/work-orders/${wo.id}`);
      notify(`Work Order ${wo.work_order_no} berhasil dihapus!`);
      loadData();
    } catch (err: any) {
      notify(err.message || 'Gagal menghapus work order', false);
    }
  };

  const filtered = workOrders.filter(w => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      w.work_order_no.toLowerCase().includes(q) ||
      (w.item_name || '').toLowerCase().includes(q) ||
      (w.location_name || '').toLowerCase().includes(q) ||
      (w.assigned_worker_name || '').toLowerCase().includes(q) ||
      w.description.toLowerCase().includes(q);
    const matchStatus = !statusFilter || w.status === statusFilter;
    const matchPriority = !priorityFilter || w.priority === priorityFilter;
    return matchSearch && matchStatus && matchPriority;
  });

  const submittedWOs = filtered.filter(w => w.status === 'SUBMITTED' || w.status === 'ASSIGNED');
  const startedWOs = filtered.filter(w => w.status === 'STARTED');
  const completedWOs = filtered.filter(w => w.status === 'COMPLETED');
  const uncompletedWOs = filtered.filter(w => w.status === 'UNCOMPLETED');

  return (
    <div className="erp-page">
      {loading && <LoadingOverlay />}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wrench size={18} color="var(--brand)" />
            <span>Facilities Engineering &amp; Work Orders Dispatch</span>
          </div>
          <div className="erp-topbar-sub">
            Hotel &middot; Maintenance Operations &middot; Siklus perbaikan aset, dispatch teknisi, garansi vendor, &amp; integrasi kamar OOO/OOS
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button className="erp-btn" onClick={loadData} title="Refresh Data">
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
          <button
            className="erp-btn erp-btn-primary"
            onClick={() => {
              setCreateForm({
                location_id: locations[0]?.id || '',
                item_id: '',
                priority: 'NORMAL',
                description: '',
                is_room_blocked: false,
                room_block_type: 'OUT_OF_SERVICE',
                reported_by_name: 'Supervisor HK'
              });
              setIsCreateOpen(true);
            }}
          >
            <Plus size={14} />
            <span>Buat Work Order Baru</span>
          </button>
        </div>
      </div>

      <div className="erp-scroll">
        {toast && (
          <div
            className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
            style={{
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 16px',
              borderRadius: 8,
              background: toast.ok ? '#10b981' : '#ef4444',
              color: '#fff',
              fontWeight: 600,
              fontSize: 13,
            }}
          >
            {toast.ok ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* STATS OVERVIEW CARDS */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 16 }}>
          <div className="erp-card" style={{ padding: '12px 16px', borderLeft: '4px solid #3b82f6' }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>TOTAL TIKET TERDAFTAR</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{workOrders.length}</div>
            <div style={{ fontSize: 11, color: '#3b82f6', marginTop: 2 }}>Antrian aktif hotel</div>
          </div>
          <div className="erp-card" style={{ padding: '12px 16px', borderLeft: '4px solid #f59e0b' }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>MENUNGGU TEKNISI (SUBMITTED)</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: '#f59e0b' }}>{submittedWOs.length}</div>
            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>Siap di-dispatch</div>
          </div>
          <div className="erp-card" style={{ padding: '12px 16px', borderLeft: '4px solid #8b5cf6' }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>SEDANG DIKERJAKAN (STARTED)</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: '#8b5cf6' }}>{startedWOs.length}</div>
            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>Clock-in teknisi berjalan</div>
          </div>
          <div className="erp-card" style={{ padding: '12px 16px', borderLeft: '4px solid #10b981' }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>SELESAI DIPERBAIKI (COMPLETED)</div>
            <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: '#10b981' }}>{completedWOs.length}</div>
            <div style={{ fontSize: 11, color: '#10b981', marginTop: 2 }}>Diteruskan ke HK Reclean</div>
          </div>
        </div>

        {/* FILTER BAR & VIEW TOGGLE */}
        <div className="erp-card" style={{ marginBottom: 16, padding: '12px 16px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 10, flex: 1, minWidth: 280 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: 11, color: '#94a3b8' }} />
                <input
                  type="text"
                  className="erp-input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Cari WO, nama aset, lokasi, teknisi..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <select
                className="erp-select"
                style={{ width: 150 }}
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
              >
                <option value="">Semua Status</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="STARTED">Started</option>
                <option value="COMPLETED">Completed</option>
                <option value="UNCOMPLETED">Uncompleted (QA)</option>
              </select>
              <select
                className="erp-select"
                style={{ width: 140 }}
                value={priorityFilter}
                onChange={e => setPriorityFilter(e.target.value)}
              >
                <option value="">Semua Prioritas</option>
                <option value="URGENT">Urgent</option>
                <option value="HIGH">High</option>
                <option value="NORMAL">Normal</option>
                <option value="LOW">Low</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className={`erp-btn ${viewMode === 'kanban' ? 'erp-btn-primary' : ''}`}
                onClick={() => setViewMode('kanban')}
                title="Tampilan Kanban Board"
              >
                <Kanban size={14} />
                <span>Kanban Board</span>
              </button>
              <button
                className={`erp-btn ${viewMode === 'table' ? 'erp-btn-primary' : ''}`}
                onClick={() => setViewMode('table')}
                title="Tampilan Tabel Rinci"
              >
                <List size={14} />
                <span>Tabel</span>
              </button>
            </div>
          </div>
        </div>

        {/* KANBAN BOARD VIEW */}
        {viewMode === 'kanban' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(280px, 1fr))', gap: 14, alignItems: 'start' }}>
            {/* 1. SUBMITTED / QUEUED */}
            <div className="erp-card" style={{ padding: '12px 14px', background: 'var(--erp-card-bg, #fff)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderBottom: '2px solid #f59e0b', paddingBottom: 6 }}>
                <span style={{ fontWeight: 800, fontSize: 13, color: '#f59e0b' }}>ANTRIAN SUBMITTED ({submittedWOs.length})</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {submittedWOs.length === 0 ? (
                  <div style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center', padding: '20px 0' }}>Tidak ada antrian baru</div>
                ) : (
                  submittedWOs.map(w => (
                    <div key={w.id} className="erp-card" style={{ padding: 12, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontWeight: 800, fontSize: 12, color: 'var(--brand)' }}>{w.work_order_no}</span>
                        <span className={`chip ${w.priority === 'URGENT' ? 'chip-danger' : w.priority === 'HIGH' ? 'chip-warning' : 'chip-neutral'}`} style={{ fontSize: 9.5 }}>
                          {w.priority}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 2 }}>{w.item_name}</div>
                      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>📍 {w.location_name} {w.room_number ? `(Kamar ${w.room_number})` : ''}</div>
                      <div style={{ fontSize: 11.5, background: 'var(--bg-subtle, #f8fafc)', padding: '6px 8px', borderRadius: 4, marginBottom: 8, color: '#334155' }}>
                        {w.description}
                      </div>
                      {w.is_in_warranty && (
                        <div style={{ fontSize: 10, background: '#ecfdf5', color: '#059669', padding: '4px 6px', borderRadius: 4, marginBottom: 8, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <ShieldCheck size={12} />
                          <span>GARANSI VENDOR AKTIF</span>
                        </div>
                      )}
                      {w.is_room_blocked && (
                        <div style={{ fontSize: 10, background: '#fef2f2', color: '#dc2626', padding: '4px 6px', borderRadius: 4, marginBottom: 8, fontWeight: 700 }}>
                          BLOCKED: {w.room_block_type}
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: 6 }}>
                        <button
                          className="erp-btn erp-btn-sm erp-btn-primary"
                          style={{ padding: '3px 8px', fontSize: 11 }}
                          onClick={() => {
                            setSelectedWO(w);
                            setStartForm({
                              assigned_worker_name: 'Budi Santoso (Teknisi)',
                              start_date: new Date().toISOString().split('T')[0],
                              start_time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
                              start_comment: ''
                            });
                            setIsStartOpen(true);
                          }}
                        >
                          <Play size={11} />
                          <span>Mulai Perbaikan</span>
                        </button>
                        <button
                          className="erp-btn-icon erp-btn-icon-danger"
                          onClick={() => handleDeleteWO(w)}
                          title="Hapus Tiket"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 2. STARTED / IN PROGRESS */}
            <div className="erp-card" style={{ padding: '12px 14px', background: 'var(--erp-card-bg, #fff)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderBottom: '2px solid #8b5cf6', paddingBottom: 6 }}>
                <span style={{ fontWeight: 800, fontSize: 13, color: '#8b5cf6' }}>SEDANG DIKERJAKAN ({startedWOs.length})</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {startedWOs.length === 0 ? (
                  <div style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center', padding: '20px 0' }}>Tidak ada perbaikan aktif</div>
                ) : (
                  startedWOs.map(w => (
                    <div key={w.id} className="erp-card" style={{ padding: 12, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontWeight: 800, fontSize: 12, color: 'var(--brand)' }}>{w.work_order_no}</span>
                        <span className="chip chip-primary" style={{ fontSize: 9.5 }}>STARTED</span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 2 }}>{w.item_name}</div>
                      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>📍 {w.location_name}</div>
                      <div style={{ fontSize: 11, color: '#8b5cf6', fontWeight: 700, marginBottom: 6 }}>
                        👨‍🔧 Teknisi: {w.assigned_worker_name || 'Teknisi On-Duty'}
                      </div>
                      {w.start_comment && (
                        <div style={{ fontSize: 10.5, fontStyle: 'italic', background: '#f5f3ff', padding: '4px 6px', borderRadius: 4, marginBottom: 8, color: '#5b21b6' }}>
                          Diagnosa: {w.start_comment}
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: 6 }}>
                        <button
                          className="erp-btn erp-btn-sm"
                          style={{ padding: '3px 8px', fontSize: 11, background: '#10b981', color: '#fff' }}
                          onClick={() => {
                            setSelectedWO(w);
                            setCompleteForm({
                              end_date: new Date().toISOString().split('T')[0],
                              end_time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
                              root_cause_category: 'WEAR_AND_TEAR',
                              feedback: '',
                              parts_used: []
                            });
                            setIsCompleteOpen(true);
                          }}
                        >
                          <CheckSquare size={11} />
                          <span>Tandai Selesai</span>
                        </button>
                        <button
                          className="erp-btn-icon erp-btn-icon-danger"
                          onClick={() => handleDeleteWO(w)}
                          title="Hapus Tiket"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 3. COMPLETED */}
            <div className="erp-card" style={{ padding: '12px 14px', background: 'var(--erp-card-bg, #fff)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderBottom: '2px solid #10b981', paddingBottom: 6 }}>
                <span style={{ fontWeight: 800, fontSize: 13, color: '#10b981' }}>SELESAI ({completedWOs.length})</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {completedWOs.length === 0 ? (
                  <div style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center', padding: '20px 0' }}>Belum ada tiket selesai</div>
                ) : (
                  completedWOs.map(w => (
                    <div key={w.id} className="erp-card" style={{ padding: 12, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontWeight: 800, fontSize: 12, color: '#10b981' }}>{w.work_order_no}</span>
                        <span className="chip chip-success" style={{ fontSize: 9.5 }}>SOLVED</span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 2 }}>{w.item_name}</div>
                      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>📍 {w.location_name}</div>
                      <div style={{ fontSize: 11, background: '#f0fdf4', color: '#166534', padding: '6px 8px', borderRadius: 4, marginBottom: 8 }}>
                        {w.feedback || 'Perbaikan selesai dilaksanakan.'}
                      </div>
                      {Number(w.total_parts_cost) > 0 && (
                        <div style={{ fontSize: 10.5, color: '#475569', marginBottom: 6 }}>
                          Biaya Parts: <strong>Rp {Number(w.total_parts_cost).toLocaleString('id-ID')}</strong>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: 6 }}>
                        <button
                          className="erp-btn erp-btn-sm erp-btn-secondary"
                          style={{ padding: '3px 8px', fontSize: 10.5 }}
                          onClick={() => {
                            setSelectedWO(w);
                            setUncompleteReason('');
                            setIsUncompleteOpen(true);
                          }}
                          title="Buka kembali jika masih bermasalah saat QA"
                        >
                          <RotateCcw size={11} />
                          <span>QA Reopen</span>
                        </button>
                        <button
                          className="erp-btn-icon erp-btn-icon-danger"
                          onClick={() => handleDeleteWO(w)}
                          title="Hapus Tiket"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 4. UNCOMPLETED (REOPEN QA) */}
            <div className="erp-card" style={{ padding: '12px 14px', background: 'var(--erp-card-bg, #fff)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderBottom: '2px solid #ef4444', paddingBottom: 6 }}>
                <span style={{ fontWeight: 800, fontSize: 13, color: '#ef4444' }}>QA REOPEN ({uncompletedWOs.length})</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {uncompletedWOs.length === 0 ? (
                  <div style={{ fontSize: 11, color: '#94a3b8', textAlign: 'center', padding: '20px 0' }}>Nol komplain QA</div>
                ) : (
                  uncompletedWOs.map(w => (
                    <div key={w.id} className="erp-card" style={{ padding: 12, border: '1px solid #fecaca', background: '#fff5f5' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontWeight: 800, fontSize: 12, color: '#ef4444' }}>{w.work_order_no}</span>
                        <span className="chip chip-danger" style={{ fontSize: 9.5 }}>REOPEN</span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 2 }}>{w.item_name}</div>
                      <div style={{ fontSize: 11, color: '#7f1d1d', marginBottom: 6 }}>
                        Catatan QA: {w.uncompleted_reason || 'Pekerjaan belum memenuhi standar.'}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid #fecaca', paddingTop: 6 }}>
                        <button
                          className="erp-btn erp-btn-sm erp-btn-primary"
                          style={{ padding: '3px 8px', fontSize: 11 }}
                          onClick={() => {
                            setSelectedWO(w);
                            setStartForm({
                              assigned_worker_name: 'Budi Santoso (Teknisi)',
                              start_date: new Date().toISOString().split('T')[0],
                              start_time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
                              start_comment: 'Tindak lanjut perbaikan ulang QA'
                            });
                            setIsStartOpen(true);
                          }}
                        >
                          <Play size={11} />
                          <span>Kerjakan Ulang</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : (
          /* TABLE VIEW */
          <div className="erp-card">
            <div className="erp-table-responsive">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>No. Tiket &amp; Tanggal</th>
                    <th>Aset &amp; Lokasi</th>
                    <th style={{ textAlign: 'center' }}>Prioritas</th>
                    <th>Deskripsi Kerusakan</th>
                    <th>Teknisi Bertugas</th>
                    <th style={{ textAlign: 'center' }}>Status</th>
                    <th style={{ textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '36px 0', color: '#64748b' }}>
                        Tidak ada work order yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filtered.map(w => (
                      <tr key={w.id}>
                        <td>
                          <div style={{ fontWeight: 800, color: 'var(--brand)' }}>{w.work_order_no}</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>{w.submission_date} &middot; {w.submission_time}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{w.item_name}</div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>📍 {w.location_name} {w.room_number ? `(Kamar ${w.room_number})` : ''}</div>
                          {w.is_in_warranty && (
                            <span className="chip chip-success" style={{ fontSize: 9.5, marginTop: 4 }}>
                              GARANSI VENDOR AKTIF
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className={`chip ${w.priority === 'URGENT' ? 'chip-danger' : w.priority === 'HIGH' ? 'chip-warning' : 'chip-neutral'}`}>
                            {w.priority}
                          </span>
                        </td>
                        <td style={{ fontSize: 12, maxWidth: 300 }}>{w.description}</td>
                        <td>
                          {w.assigned_worker_name ? (
                            <div style={{ fontWeight: 600, fontSize: 12 }}>{w.assigned_worker_name}</div>
                          ) : (
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>Belum ditugaskan</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span
                            className={`chip ${
                              w.status === 'COMPLETED'
                                ? 'chip-success'
                                : w.status === 'STARTED'
                                ? 'chip-primary'
                                : w.status === 'UNCOMPLETED'
                                ? 'chip-danger'
                                : 'chip-warning'
                            }`}
                          >
                            {w.status}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            {w.status === 'SUBMITTED' && (
                              <button
                                className="erp-btn-icon erp-btn-icon-primary"
                                onClick={() => {
                                  setSelectedWO(w);
                                  setStartForm({
                                    assigned_worker_name: 'Budi Santoso (Teknisi)',
                                    start_date: new Date().toISOString().split('T')[0],
                                    start_time: '09:00',
                                    start_comment: ''
                                  });
                                  setIsStartOpen(true);
                                }}
                                title="Mulai Perbaikan (Clock-In)"
                              >
                                <Play size={13} />
                              </button>
                            )}
                            {w.status === 'STARTED' && (
                              <button
                                className="erp-btn-icon erp-btn-icon-success"
                                onClick={() => {
                                  setSelectedWO(w);
                                  setCompleteForm({
                                    end_date: new Date().toISOString().split('T')[0],
                                    end_time: '10:30',
                                    root_cause_category: 'WEAR_AND_TEAR',
                                    feedback: '',
                                    parts_used: []
                                  });
                                  setIsCompleteOpen(true);
                                }}
                                title="Selesaikan Perbaikan (Clock-Out)"
                              >
                                <CheckSquare size={13} />
                              </button>
                            )}
                            <button
                              className="erp-btn-icon erp-btn-icon-danger"
                              onClick={() => handleDeleteWO(w)}
                              title="Hapus Tiket"
                            >
                              <Trash2 size={13} />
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
        )}
      </div>

      {/* MODAL 1: BUAT WORK ORDER BARU (LENGKAP DENGAN PROACTIVE WARRANTY ALERTING) */}
      {isCreateOpen && (
        <div className="erp-modal-overlay" onClick={() => setIsCreateOpen(false)}>
          <div className="erp-modal" style={{ maxWidth: 620 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Wrench size={18} color="var(--brand)" />
                <span style={{ fontWeight: 800 }}>Buat Laporan Kerusakan &amp; Work Order</span>
              </div>
              <button className="erp-modal-close" onClick={() => setIsCreateOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateWO}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Lokasi Fasilitas / Kamar *</label>
                    <select
                      className="erp-select"
                      required
                      value={createForm.location_id}
                      onChange={e => setCreateForm({ ...createForm, location_id: e.target.value, item_id: '' })}
                    >
                      <option value="">Pilih Lokasi Fisik</option>
                      {locations.map(l => (
                        <option key={l.id} value={l.id}>
                          {l.name} {l.room_number ? `(Kamar ${l.room_number})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Target Aset / Mesin (Opsional)</label>
                    <select
                      className="erp-select"
                      value={createForm.item_id}
                      onChange={e => setCreateForm({ ...createForm, item_id: e.target.value })}
                    >
                      <option value="">Kerusakan Umum Area / Tanpa Aset Khusus</option>
                      {availableItems.map(it => (
                        <option key={it.id} value={it.id}>
                          {it.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* PROACTIVE WARRANTY CLAIM ALERT BANNER */}
                {isSelectedAssetInWarranty && (
                  <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '10px 14px', borderRadius: 8, display: 'flex', gap: 10, alignItems: 'center' }}>
                    <ShieldCheck size={20} color="#059669" />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 12, color: '#065f46' }}>ASET INI DALAM PERLINDUNGAN GARANSI RESMI!</div>
                      <div style={{ fontSize: 11, color: '#047857' }}>
                        Vendor: <strong>{selectedAsset?.vendor_name || 'Vendor Terdaftar'}</strong> (Berlaku hingga {selectedAsset?.warranty_till}). Disarankan mengajukan klaim servis gratis ke vendor sebelum perbaikan internal.
                      </div>
                    </div>
                  </div>
                )}

                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Prioritas Perbaikan</label>
                    <select
                      className="erp-select"
                      value={createForm.priority}
                      onChange={e => setCreateForm({ ...createForm, priority: e.target.value })}
                    >
                      <option value="LOW">Low (Bisa Dijadwalkan Berkala)</option>
                      <option value="NORMAL">Normal (Standar Operasional)</option>
                      <option value="HIGH">High (Mengganggu Kenyamanan Tamu)</option>
                      <option value="URGENT">Urgent (Bocor, Listrik Korslet, Darurat)</option>
                    </select>
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Dilaporkan Oleh</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={createForm.reported_by_name}
                      onChange={e => setCreateForm({ ...createForm, reported_by_name: e.target.value })}
                    />
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Rincian Kerusakan / Gejala Kerusakan *</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    required
                    placeholder="Contoh: AC meneteskan air ke lantai dan tidak dingin, suhu mentok di 26C..."
                    value={createForm.description}
                    onChange={e => setCreateForm({ ...createForm, description: e.target.value })}
                  />
                </div>

                {/* INTEGRASI ROOM BLOCKING OOO / OOS */}
                <div style={{ background: 'var(--bg-subtle, #f8fafc)', padding: '12px 14px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                    <input
                      type="checkbox"
                      checked={createForm.is_room_blocked}
                      onChange={e => setCreateForm({ ...createForm, is_room_blocked: e.target.checked })}
                    />
                    <span>Kunci / Blokir Kamar Tamu Terkait (Front Desk Integration)</span>
                  </label>
                  {createForm.is_room_blocked && (
                    <div style={{ marginTop: 10, display: 'flex', gap: 16 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                        <input
                          type="radio"
                          name="room_block_type"
                          value="OUT_OF_SERVICE"
                          checked={createForm.room_block_type === 'OUT_OF_SERVICE'}
                          onChange={() => setCreateForm({ ...createForm, room_block_type: 'OUT_OF_SERVICE' })}
                        />
                        <span>OOS (Out of Service) - Peringatan perbaikan ringan</span>
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                        <input
                          type="radio"
                          name="room_block_type"
                          value="OUT_OF_ORDER"
                          checked={createForm.room_block_type === 'OUT_OF_ORDER'}
                          onChange={() => setCreateForm({ ...createForm, room_block_type: 'OUT_OF_ORDER' })}
                        />
                        <span>OOO (Out of Order) - Rusak berat &amp; kurangi kuota kamar</span>
                      </label>
                    </div>
                  )}
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsCreateOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Terbitkan Work Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: MULAI PERBAIKAN (START CLOCK-IN) */}
      {isStartOpen && selectedWO && (
        <div className="erp-modal-overlay" onClick={() => setIsStartOpen(false)}>
          <div className="erp-modal" style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Play size={18} color="#8b5cf6" />
                <span style={{ fontWeight: 800 }}>Clock-In Teknisi: {selectedWO.work_order_no}</span>
              </div>
              <button className="erp-modal-close" onClick={() => setIsStartOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleStartWO}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Nama Teknisi Pelaksana *</label>
                  <input
                    type="text"
                    className="erp-input"
                    required
                    value={startForm.assigned_worker_name}
                    onChange={e => setStartForm({ ...startForm, assigned_worker_name: e.target.value })}
                  />
                </div>
                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Tanggal Mulai</label>
                    <input
                      type="date"
                      className="erp-input"
                      value={startForm.start_date}
                      onChange={e => setStartForm({ ...startForm, start_date: e.target.value })}
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Jam Mulai</label>
                    <input
                      type="time"
                      className="erp-input"
                      value={startForm.start_time}
                      onChange={e => setStartForm({ ...startForm, start_time: e.target.value })}
                    />
                  </div>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Observasi &amp; Diagnosa Awal</label>
                  <textarea
                    className="erp-input"
                    rows={2}
                    placeholder="Contoh: Pemeriksaan pipa drain AC menunjukkan sumbatan debu tebal..."
                    value={startForm.start_comment}
                    onChange={e => setStartForm({ ...startForm, start_comment: e.target.value })}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsStartOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Mulai Clock-In Pengerjaan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: SELESAIKAN PERBAIKAN (COMPLETE CLOCK-OUT & SPARE PARTS) */}
      {isCompleteOpen && selectedWO && (
        <div className="erp-modal-overlay" onClick={() => setIsCompleteOpen(false)}>
          <div className="erp-modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckSquare size={18} color="#10b981" />
                <span style={{ fontWeight: 800 }}>Selesaikan Work Order: {selectedWO.work_order_no}</span>
              </div>
              <button className="erp-modal-close" onClick={() => setIsCompleteOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCompleteWO}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Jam Selesai</label>
                    <input
                      type="time"
                      className="erp-input"
                      value={completeForm.end_time}
                      onChange={e => setCompleteForm({ ...completeForm, end_time: e.target.value })}
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Kategori Akar Masalah (Root Cause)</label>
                    <select
                      className="erp-select"
                      value={completeForm.root_cause_category}
                      onChange={e => setCompleteForm({ ...completeForm, root_cause_category: e.target.value })}
                    >
                      <option value="WEAR_AND_TEAR">Keausan Normal (Wear &amp; Tear)</option>
                      <option value="OPERATOR_ERROR">Kesalahan Penggunaan Tamu/Staff</option>
                      <option value="POWER_SURGE">Lonjakan Arus Listrik (Surge)</option>
                      <option value="DEFECTIVE_PART">Cacat Komponen / Suku Cadang</option>
                      <option value="CLEANLINESS">Kotoran &amp; Penumpukan Debu</option>
                    </select>
                  </div>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Hasil &amp; Tindakan Perbaikan (Feedback) *</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    required
                    placeholder="Contoh: Saluran drain telah diflushing dengan pompa tekanan tinggi, filter dibersihkan, suhu kembali dingin 19C."
                    value={completeForm.feedback}
                    onChange={e => setCompleteForm({ ...completeForm, feedback: e.target.value })}
                  />
                </div>

                {/* NOTIFIKASI OTOMATIS HOUSEKEEPING RECLEAN TRIGGER */}
                {selectedWO.room_number && (
                  <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '10px 14px', borderRadius: 8, fontSize: 11.5, color: '#065f46' }}>
                    ✨ <strong>Housekeeping Auto-Trigger:</strong> Kamar {selectedWO.room_number} akan otomatis berubah ke status <strong>VD (Vacant Dirty)</strong> dan tim Housekeeping akan dikirimi tugas inspeksi &amp; pembersihan ulang pasca-perbaikan teknisi.
                  </div>
                )}
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsCompleteOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn" style={{ background: '#10b981', color: '#fff' }}>
                  Selesaikan &amp; Rilis Kamar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: QA REOPEN (UNCOMPLETE) */}
      {isUncompleteOpen && selectedWO && (
        <div className="erp-modal-overlay" onClick={() => setIsUncompleteOpen(false)}>
          <div className="erp-modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <RotateCcw size={18} color="#ef4444" />
                <span style={{ fontWeight: 800 }}>QA Reopen Tiket: {selectedWO.work_order_no}</span>
              </div>
              <button className="erp-modal-close" onClick={() => setIsUncompleteOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUncompleteWO}>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  Gunakan fitur ini jika perbaikan yang dinyatakan selesai oleh teknisi masih bermasalah saat dicek oleh Supervisor atau Housekeeping.
                </div>
                <div className="erp-field">
                  <label className="erp-label">Alasan Pembukaan Ulang Tiket *</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    required
                    placeholder="Contoh: AC masih meneteskan air saat dicoba menyala selama 30 menit..."
                    value={uncompleteReason}
                    onChange={e => setUncompleteReason(e.target.value)}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn" onClick={() => setIsUncompleteOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-danger">
                  Buka Kembali Tiket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
