'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { useCrmPerm } from '@/components/CrmPermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
import ActivityQuickDrawer, { ActivityItem } from '@/components/crm/ActivityQuickDrawer';
import {
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  Search,
  Filter,
  CheckSquare,
  Phone,
  Mail,
  MapPin,
  RefreshCw,
} from 'lucide-react';

export default function ActivitiesPage() {
  const { canCreate, canUpdate, canDelete } = useCrmPerm('activities');

  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [filterType, setFilterType] = useState('all');
  const [filterDone, setFilterDone] = useState<'all' | 'pending' | 'completed'>('pending');
  const [search, setSearch] = useState('');

  // Drawer
  const [showDrawer, setShowDrawer] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<ActivityItem | null>(null);

  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchActivities = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterType !== 'all') params.set('type', filterType);
      if (filterDone === 'pending') params.set('is_done', 'false');
      if (filterDone === 'completed') params.set('is_done', 'true');

      const res = await api.get(`/crm/activities?${params}`);
      setActivities(res?.data || res?.items || res || []);
    } catch (err: any) {
      notify(err?.message || 'Gagal memuat daftar aktivitas', false);
    } finally {
      setLoading(false);
    }
  }, [filterType, filterDone]);

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  const toggleDone = async (item: ActivityItem) => {
    try {
      await api.put(`/crm/activities/${item.id}`, { is_done: !item.is_done });
      notify(`Aktivitas ditandai ${!item.is_done ? 'selesai' : 'tertunda'}`);
      fetchActivities();
    } catch (err: any) {
      notify(err?.message || 'Gagal memperbarui status aktivitas', false);
    }
  };

  const filteredList = activities.filter((a) => {
    if (search) {
      const q = search.toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        (a.location && a.location.toLowerCase().includes(q)) ||
        (a.comment && a.comment.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="erp-page">
      <LoadingOverlay loading={loading} text="Memuat Jadwal & Tugas..." />
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999 }}
        >
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Activities & Field Tasks</div>
          <div className="erp-topbar-sub">
            Kalender jadwal interaksi, tugas lapangan sales rep, follow-up, dan site inspection
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {canCreate && (
            <button
              type="button"
              className="erp-btn erp-btn-primary"
              onClick={() => {
                setSelectedActivity(null);
                setShowDrawer(true);
              }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Plus size={14} /> Catat Tugas / Jadwal
            </button>
          )}
        </div>
      </div>

      <div className="erp-scroll">
        {/* Filter Controls */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              className="erp-input"
              placeholder="Cari tugas, lokasi, agenda..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 240 }}
            />
            <select
              className="erp-select"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">Semua Tipe</option>
              <option value="call">Telepon</option>
              <option value="meeting">Meeting</option>
              <option value="task">Tugas</option>
              <option value="lunch">Jamuan Makan</option>
              <option value="tour">Hotel Tour</option>
            </select>
            <select
              className="erp-select"
              value={filterDone}
              onChange={(e) => setFilterDone(e.target.value as any)}
            >
              <option value="pending">Belum Selesai (Pending)</option>
              <option value="completed">Sudah Selesai</option>
              <option value="all">Semua Status</option>
            </select>
          </div>
          <button type="button" className="erp-btn-icon" onClick={fetchActivities} title="Refresh">
            <RefreshCw size={14} />
          </button>
        </div>

        {/* Activities Table */}
        <div className="erp-card" style={{ padding: 16 }}>
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ width: 40, textAlign: 'center' }}>Done</th>
                <th>Tipe</th>
                <th>Judul & Catatan</th>
                <th>Jadwal Pelaksanaan</th>
                <th>Lokasi</th>
                <th style={{ textAlign: 'center' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredList.map((item) => (
                <tr key={item.id}>
                  <td style={{ textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={!!item.is_done}
                      onChange={() => toggleDone(item)}
                      style={{ cursor: 'pointer', accentColor: 'var(--brand, #2563eb)' }}
                    />
                  </td>
                  <td>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 4,
                        fontSize: 11,
                        textTransform: 'capitalize',
                        background: 'var(--brand-light, #eff6ff)',
                        color: 'var(--brand, #2563eb)',
                        fontWeight: 600,
                      }}
                    >
                      {item.type}
                    </span>
                  </td>
                  <td>
                    <div
                      style={{
                        fontWeight: 600,
                        color: item.is_done ? 'var(--text-faint)' : 'var(--text-main)',
                        textDecoration: item.is_done ? 'line-through' : 'none',
                      }}
                    >
                      {item.title}
                    </div>
                    {item.comment && (
                      <div style={{ fontSize: 11, color: 'var(--text-faint)', marginTop: 2 }}>{item.comment}</div>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                      <Calendar size={13} style={{ color: 'var(--text-faint)' }} />
                      <span>{item.schedule_from ? new Date(item.schedule_from).toLocaleString('id-ID') : '-'}</span>
                    </div>
                  </td>
                  <td>
                    {item.location ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
                        <MapPin size={12} style={{ color: 'var(--text-faint)' }} />
                        <span>{item.location}</span>
                      </div>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      type="button"
                      className="erp-btn-icon"
                      onClick={() => {
                        setSelectedActivity(item);
                        setShowDrawer(true);
                      }}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
              {filteredList.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-faint)' }}>
                    Tidak ada aktivitas yang sesuai dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Activity Drawer */}
      <ActivityQuickDrawer
        open={showDrawer}
        onClose={() => setShowDrawer(false)}
        onSaved={fetchActivities}
        activity={selectedActivity}
      />
    </div>
  );
}
