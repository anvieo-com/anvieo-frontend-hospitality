'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Clock, DoorOpen, UserCheck } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import { EmptyState, FeedbackBanner, KpiCard, KpiGrid, SectionCard, StatusBadge, TherapistAvatar, inputCls } from '../components/SpaPrimitives';
import { extractErrorMessage, formatDateTime } from '../components/spaTypes';

interface AvailabilityData {
  outlet_id: string;
  target_date: string;
  therapists: { id: string; employee_code: string; full_name: string; avatar_url?: string | null; status: string }[];
  rooms: { id: string; code: string; name: string; room_type: string; bed_count: number; status: string }[];
  rosters: { id: string; therapist_id: string; start_at?: string; end_at?: string; availability_status: string; max_bookings?: number }[];
  bookings: {
    id: string;
    booking_number: string;
    therapist_id?: string | null;
    room_id?: string | null;
    bed_number: number;
    service_status: string;
    payment_status: string;
    scheduled_start?: string | null;
    scheduled_end?: string | null;
  }[];
}

export default function SpaAvailabilityPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [targetDate, setTargetDate] = useState(new Date().toISOString().slice(0, 10));
  const [data, setData] = useState<AvailabilityData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<AvailabilityData>(
        `/spa-wellness/availability?outlet_id=${selectedOutletId}&target_date=${targetDate}`
      );
      setData(res);
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [selectedOutletId, targetDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <SpaShell
      title="Ketersediaan Slot & Ruangan"
      subtitle="Timeline harian terapis, roster shift & okupansi bed anti double-booking"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={
        <input
          type="date"
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          className={inputCls}
          style={{ width: 150 }}
        />
      }
    >
      <FeedbackBanner error={error} onClear={() => setError(null)} />

      <KpiGrid>
        <KpiCard label="Terapis Terdaftar" value={data?.therapists.length ?? 0} icon={<UserCheck size={16} />} />
        <KpiCard label="Shift Roster Hari Ini" value={data?.rosters.length ?? 0} icon={<Clock size={16} />} />
        <KpiCard label="Ruangan / Bed" value={data?.rooms.length ?? 0} icon={<DoorOpen size={16} />} />
      </KpiGrid>

      <div className="erp-two-col-grid">
        <SectionCard title="Ketersediaan Terapis" subtitle={`Tanggal ${targetDate}`} icon={<UserCheck size={14} />} flushTable>
          {!data || data.therapists.length === 0 ? (
            <EmptyState message="Belum ada terapis di outlet ini." />
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ minWidth: 180 }}>Terapis</th>
                  <th style={{ minWidth: 180 }}>Jadwal & Booking</th>
                  <th style={{ width: 110, textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.therapists.map((t) => {
                  const roster = data.rosters.find((r) => r.therapist_id === t.id);
                  const tBookings = data.bookings.filter((b) => b.therapist_id === t.id);
                  return (
                    <tr key={t.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <TherapistAvatar name={t.full_name} avatarUrl={t.avatar_url} size={30} />
                          <div>
                            <div style={{ fontWeight: 700 }}>{t.full_name}</div>
                            <div style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-sub)' }}>{t.employee_code}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: 11.5 }}>
                          {roster
                            ? `${formatDateTime(roster.start_at)} – ${formatDateTime(roster.end_at)}`
                            : 'Belum ada roster tanggal ini'}
                        </div>
                        {tBookings.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                            {tBookings.map((b) => (
                              <span key={b.id} className="chip chip-info">{b.booking_number}</span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <StatusBadge status={roster?.availability_status || 'NO_ROSTER'} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </SectionCard>

        <SectionCard title="Status Ruangan & Bed" subtitle="Single, couple, VIP & hair station" icon={<DoorOpen size={14} />} flushTable>
          {!data || data.rooms.length === 0 ? (
            <EmptyState message="Belum ada ruangan terdaftar di outlet ini." />
          ) : (
            <table className="erp-table erp-table-compact">
              <thead>
                <tr>
                  <th style={{ minWidth: 180 }}>Ruangan</th>
                  <th style={{ width: 130 }}>Tipe & Bed</th>
                  <th style={{ width: 100, textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.rooms.map((r) => {
                  const rBookings = data.bookings.filter((b) => b.room_id === r.id);
                  return (
                    <tr key={r.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{r.name}</div>
                        <div style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--brand)' }}>{r.code}</div>
                      </td>
                      <td>
                        <div>{r.room_type} ({r.bed_count} bed)</div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{rBookings.length} booking</div>
                      </td>
                      <td style={{ textAlign: 'center' }}><StatusBadge status={r.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </SectionCard>
      </div>
    </SpaShell>
  );
}
