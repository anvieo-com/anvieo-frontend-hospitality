'use client';

import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, CheckSquare, User, Building, FileText, Phone, Mail, MapPin } from 'lucide-react';
import { api } from '@/lib/api';

export interface ActivityItem {
  id?: string;
  title: string;
  type: string; // call, meeting, task, email, lunch, tour
  schedule_from: string;
  schedule_to?: string;
  is_done?: boolean;
  comment?: string;
  location?: string;
  lead_id?: string;
  person_id?: string;
  organization_id?: string;
  user_id?: string;
}

export interface ActivityQuickDrawerProps {
  open: boolean;
  onClose: () => void;
  onSaved: (activity: ActivityItem) => void;
  activity?: ActivityItem | null;
  defaultLeadId?: string;
  defaultOrgId?: string;
  defaultPersonId?: string;
}

const ACTIVITY_TYPES = [
  { value: 'call', label: 'Telepon', icon: Phone },
  { value: 'meeting', label: 'Meeting', icon: Calendar },
  { value: 'task', label: 'Tugas', icon: CheckSquare },
  { value: 'email', label: 'Email', icon: Mail },
  { value: 'lunch', label: 'Jamuan Makan', icon: User },
  { value: 'tour', label: 'Site Inspection / Hotel Tour', icon: MapPin },
];

export default function ActivityQuickDrawer({
  open,
  onClose,
  onSaved,
  activity,
  defaultLeadId,
  defaultOrgId,
  defaultPersonId,
}: ActivityQuickDrawerProps) {
  const [formData, setFormData] = useState<ActivityItem>({
    title: '',
    type: 'call',
    schedule_from: new Date().toISOString().slice(0, 16),
    schedule_to: '',
    comment: '',
    location: '',
    is_done: false,
    lead_id: defaultLeadId,
    organization_id: defaultOrgId,
    person_id: defaultPersonId,
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (activity) {
      setFormData({
        ...activity,
        schedule_from: activity.schedule_from ? activity.schedule_from.slice(0, 16) : new Date().toISOString().slice(0, 16),
        schedule_to: activity.schedule_to ? activity.schedule_to.slice(0, 16) : '',
      });
    } else {
      setFormData({
        title: '',
        type: 'call',
        schedule_from: new Date().toISOString().slice(0, 16),
        schedule_to: '',
        comment: '',
        location: '',
        is_done: false,
        lead_id: defaultLeadId,
        organization_id: defaultOrgId,
        person_id: defaultPersonId,
      });
    }
    setError(null);
  }, [activity, defaultLeadId, defaultOrgId, defaultPersonId, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setError('Judul aktivitas harus diisi.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...formData,
        schedule_from: new Date(formData.schedule_from).toISOString(),
        schedule_to: formData.schedule_to ? new Date(formData.schedule_to).toISOString() : null,
      };

      let res;
      if (activity?.id) {
        res = await api.put(`/crm/activities/${activity.id}`, payload);
      } else {
        res = await api.post('/crm/activities', payload);
      }
      onSaved(res?.data || res);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Gagal menyimpan aktivitas');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="erp-drawer-overlay" onClick={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <div className="erp-drawer" style={{ width: 520 }}>
        <div className="erp-drawer-header">
          <div className="erp-drawer-title">
            {activity?.id ? 'Edit Aktivitas CRM' : 'Catat Aktivitas / Tugas Baru'}
          </div>
          <button className="erp-btn-icon" onClick={onClose} disabled={saving} aria-label="Tutup">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div className="erp-drawer-body" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {error && (
              <div style={{ padding: 10, borderRadius: 6, background: '#fee2e2', color: '#dc2626', fontSize: 12 }}>
                {error}
              </div>
            )}

            {/* Type Selector */}
            <div>
              <label className="erp-label">Tipe Aktivitas</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 4 }}>
                {ACTIVITY_TYPES.map((t) => {
                  const Icon = t.icon;
                  const active = formData.type === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, type: t.value })}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 6,
                        border: active ? '2px solid var(--brand, #2563eb)' : '1px solid var(--border, #e2e8f0)',
                        background: active ? 'var(--brand-light, #eff6ff)' : 'var(--surface)',
                        color: active ? 'var(--brand, #2563eb)' : 'var(--text-main)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12,
                        fontWeight: active ? 600 : 400,
                        cursor: 'pointer',
                      }}
                    >
                      <Icon size={14} />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="erp-label">Judul Aktivitas *</label>
              <input
                className="erp-input"
                placeholder="Contoh: Meeting Negosiasi Banquet Tahunan"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
            </div>

            {/* Schedule From / To */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label className="erp-label">Jadwal Dari *</label>
                <input
                  type="datetime-local"
                  className="erp-input"
                  value={formData.schedule_from}
                  onChange={(e) => setFormData({ ...formData, schedule_from: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="erp-label">Jadwal Hingga</label>
                <input
                  type="datetime-local"
                  className="erp-input"
                  value={formData.schedule_to}
                  onChange={(e) => setFormData({ ...formData, schedule_to: e.target.value })}
                />
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="erp-label">Lokasi / Link Meeting</label>
              <input
                className="erp-input"
                placeholder="Lobby Lounge / Zoom Meeting"
                value={formData.location || ''}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              />
            </div>

            {/* Notes / Comment */}
            <div>
              <label className="erp-label">Catatan & Risalah</label>
              <textarea
                className="erp-input"
                rows={4}
                placeholder="Hasil diskusi, komitmen follow-up..."
                value={formData.comment || ''}
                onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
              />
            </div>

            {/* Done toggle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <input
                type="checkbox"
                id="is_done_checkbox"
                checked={!!formData.is_done}
                onChange={(e) => setFormData({ ...formData, is_done: e.target.checked })}
                style={{ width: 16, height: 16, accentColor: 'var(--brand, #2563eb)' }}
              />
              <label htmlFor="is_done_checkbox" style={{ fontSize: 13, color: 'var(--text-main)', cursor: 'pointer' }}>
                Tandai aktivitas ini sudah selesai (Done)
              </label>
            </div>
          </div>

          <div className="erp-drawer-footer">
            <button type="button" className="erp-btn" onClick={onClose} disabled={saving}>
              Batal
            </button>
            <button type="submit" className="erp-btn erp-btn-primary" disabled={saving}>
              {saving ? 'Menyimpan...' : activity?.id ? 'Perbarui Aktivitas' : 'Simpan Aktivitas'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
