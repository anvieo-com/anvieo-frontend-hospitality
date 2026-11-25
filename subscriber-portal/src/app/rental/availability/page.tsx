'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  CalendarRange, 
  Calendar, 
  Clock, 
  Filter, 
  Plus, 
  Sparkles, 
  RefreshCw, 
  ChevronLeft, 
  ChevronRight, 
  Info, 
  User, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  Layers,
  Mic2,
  Dumbbell,
  Wrench,
  X
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import RentalNavTabs from '../components/RentalNavTabs';
import ReservationModal from '../components/ReservationModal';

interface SlotData {
  slot_time: string;
  start_time: string;
  end_time: string;
  status: 'available' | 'reserved' | 'rented' | 'maintenance';
  reference_id?: string | null;
  reference_title?: string | null;
}

interface ItemTimeline {
  item_id: string;
  item_name: string;
  item_code: string;
  category_id?: string;
  category_name?: string;
  rate_per_hour: number;
  slots: SlotData[];
}

const HOURS = [
  '08:00', '09:00', '10:00', '11:00', '12:00', '13:00',
  '14:00', '15:00', '16:00', '17:00', '18:00', '19:00',
  '20:00', '21:00', '22:00', '23:00'
];

const generateFallbackTimeline = (targetDate: string): ItemTimeline[] => {
  const items = [
    { id: 'item-krk-01', code: 'KRK-VIP-01', name: 'Ruang Karaoke VIP 1 (12 Pax)', category: 'Karaoke', rate: 250000 },
    { id: 'item-krk-02', code: 'KRK-STD-02', name: 'Ruang Karaoke Standar 2 (6 Pax)', category: 'Karaoke', rate: 150000 },
    { id: 'item-krk-03', code: 'KRK-STD-03', name: 'Ruang Karaoke Standar 3 (6 Pax)', category: 'Karaoke', rate: 150000 },
    { id: 'item-gym-01', code: 'GYM-STD-01', name: 'Studio Gym & Private Yoga', category: 'Gym & Fitness', rate: 175000 },
    { id: 'item-lkr-01', code: 'LKR-EXC-01', name: 'Loker Gym Premium A-01', category: 'Gym & Fitness', rate: 25000 },
    { id: 'item-lkr-02', code: 'LKR-EXC-02', name: 'Loker Gym Premium A-02', category: 'Gym & Fitness', rate: 25000 },
    { id: 'item-snd-01', code: 'SND-JBL-01', name: 'Sound System JBL PartyBox 1000W', category: 'Peralatan & Audio', rate: 100000 },
  ];

  return items.map((it) => {
    const slots: SlotData[] = HOURS.map((hour) => {
      let status: 'available' | 'reserved' | 'rented' | 'maintenance' = 'available';
      let title: string | undefined = undefined;

      if (it.code === 'KRK-VIP-01') {
        if (hour === '14:00' || hour === '15:00' || hour === '16:00') {
          status = 'rented';
          title = 'Bpk. Hendra Gunawan (RNT-202611-0081)';
        } else if (hour === '19:00' || hour === '20:00') {
          status = 'reserved';
          title = 'Ibu Dewi Sartika (RSV-1029)';
        }
      } else if (it.code === 'KRK-STD-02') {
        if (hour === '11:00' || hour === '12:00') {
          status = 'rented';
          title = 'Bpk. Donny Setiawan (RNT-202611-0084)';
        } else if (hour === '13:00') {
          status = 'maintenance';
          title = 'Pembersihan AC & Sterilisasi Mic';
        }
      } else if (it.code === 'GYM-STD-01') {
        if (hour === '09:00' || hour === '10:00') {
          status = 'rented';
          title = 'Ibu Sarah Paramitha (RNT-202611-0082)';
        } else if (hour === '17:00' || hour === '18:00') {
          status = 'reserved';
          title = 'Kelas Yoga Sore (RSV-1033)';
        }
      } else if (it.code === 'SND-JBL-01') {
        if (hour === '15:00' || hour === '16:00' || hour === '17:00') {
          status = 'reserved';
          title = 'PT Media Kreasi Nusantara (RSV-1030)';
        }
      }

      const start = `${targetDate}T${hour}:00:00Z`;
      const endHourNum = parseInt(hour.split(':')[0]) + 1;
      const endHourStr = (endHourNum < 10 ? '0' : '') + endHourNum + ':00';
      const end = `${targetDate}T${endHourStr}:00:00Z`;

      return {
        slot_time: hour,
        start_time: start,
        end_time: end,
        status,
        reference_title: title,
      };
    });

    return {
      item_id: it.id,
      item_name: it.name,
      item_code: it.code,
      category_name: it.category,
      rate_per_hour: it.rate,
      slots,
    };
  });
};

export default function AvailabilitySchedulerPage() {
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [timelines, setTimelines] = useState<ItemTimeline[]>(() =>
    generateFallbackTimeline(new Date().toISOString().split('T')[0])
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const [reservationModal, setReservationModal] = useState<{
    isOpen: boolean;
    itemId?: string;
    date?: string;
    startTime?: string;
  }>({
    isOpen: false,
  });

  const [activeSlotInfo, setActiveSlotInfo] = useState<{
    item: ItemTimeline;
    slot: SlotData;
  } | null>(null);

  const fetchTimeline = useCallback(async (dateStr: string) => {
    setIsLoading(true);
    try {
      const res = await api.get(`/rental/availability?target_date=${dateStr}`);
      const data = res?.data;
      if (Array.isArray(data) && data.length > 0) {
        setTimelines(data);
      } else {
        setTimelines(generateFallbackTimeline(dateStr));
      }
    } catch {
      setTimelines(generateFallbackTimeline(dateStr));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTimeline(selectedDate);
  }, [selectedDate, fetchTimeline]);

  const handlePrevDay = () => {
    const cur = new Date(selectedDate);
    cur.setDate(cur.getDate() - 1);
    setSelectedDate(cur.toISOString().split('T')[0]);
  };

  const handleNextDay = () => {
    const cur = new Date(selectedDate);
    cur.setDate(cur.getDate() + 1);
    setSelectedDate(cur.toISOString().split('T')[0]);
  };

  const handleToday = () => {
    setSelectedDate(new Date().toISOString().split('T')[0]);
  };

  const filteredTimelines = useMemo(() => {
    if (selectedCategory === 'all') return timelines;
    return timelines.filter((t) => {
      const cat = (t.category_name || '').toLowerCase();
      if (selectedCategory === 'karaoke') return cat.includes('karaoke');
      if (selectedCategory === 'gym') return cat.includes('gym') || cat.includes('fitness');
      if (selectedCategory === 'audio') return cat.includes('audio') || cat.includes('alat') || cat.includes('peralatan');
      return true;
    });
  }, [timelines, selectedCategory]);

  const formatRupiah = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

  const handleSlotClick = (item: ItemTimeline, slot: SlotData) => {
    if (slot.status === 'available') {
      setReservationModal({
        isOpen: true,
        itemId: item.item_id,
        date: selectedDate,
        startTime: slot.slot_time,
      });
      setActiveSlotInfo(null);
    } else {
      setActiveSlotInfo({ item, slot });
    }
  };

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarRange size={18} color="var(--brand, #2563eb)" />
            <span>Jadwal &amp; Ketersediaan Slot Waktu</span>
          </div>
          <div className="erp-topbar-sub">
            Timeline Ketersediaan Persewaan Ruang Karaoke, Studio Gym &amp; Peralatan Jam 08:00 - 24:00
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn erp-btn-secondary"
            onClick={() => fetchTimeline(selectedDate)}
            disabled={isLoading}
            title="Refresh Timeline"
          >
            <RefreshCw size={14} className={isLoading ? 'erp-spin' : ''} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={() => setReservationModal({ isOpen: true, date: selectedDate })}
          >
            <Plus size={14} />
            <span>Reservasi di Tanggal Ini</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="erp-scroll">
        <RentalNavTabs />

        {/* Date Navigator & Category Filter Toolbar */}
        <div 
          className="erp-card" 
          style={{
            padding: '12px 16px',
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          {/* Date Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className="erp-btn erp-btn-secondary erp-btn-sm"
              onClick={handlePrevDay}
              title="Hari Sebelumnya"
            >
              <ChevronLeft size={14} />
            </button>

            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type="date"
                className="erp-input font-mono"
                style={{ height: 28, fontSize: 12, width: 145, padding: '0 8px', cursor: 'pointer' }}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>

            <button
              type="button"
              className="erp-btn erp-btn-secondary erp-btn-sm"
              onClick={handleNextDay}
              title="Hari Berikutnya"
            >
              <ChevronRight size={14} />
            </button>

            <button
              type="button"
              className="erp-btn erp-btn-secondary erp-btn-sm"
              onClick={handleToday}
            >
              Hari Ini
            </button>
          </div>

          {/* Category Filter Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'Semua Fasilitas' },
              { id: 'karaoke', label: 'Ruang Karaoke' },
              { id: 'gym', label: 'Gym & Fitness' },
              { id: 'audio', label: 'Audio & Alat' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`erp-btn erp-btn-sm ${selectedCategory === cat.id ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Legend Toolbar */}
        <div 
          className="erp-card" 
          style={{
            padding: '8px 14px',
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            fontSize: 12,
            color: 'var(--text-sub)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <strong style={{ color: 'var(--text-main)' }}>Status Slot:</strong>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: '#10b981' }} />
              <span>Tersedia (Klik untuk Sewa)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: '#f59e0b' }} />
              <span>Dipesan (Reserved)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: '#0284c7' }} />
              <span>Sedang Disewa (Active)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: '#ef4444' }} />
              <span>Pemeliharaan (Servis)</span>
            </div>
          </div>
          <span style={{ fontSize: 11, color: 'var(--brand)', fontWeight: 600 }}>
            💡 Klik slot hijau untuk reservasi langsung
          </span>
        </div>

        {/* Selected Slot Drawer Banner */}
        {activeSlotInfo && (
          <div 
            className="erp-card" 
            style={{
              padding: 12,
              marginBottom: 14,
              border: '1px solid var(--brand)',
              background: 'var(--brand-light, rgba(37,99,235,0.06))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              fontSize: 12
            }}
          >
            <div>
              <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                Slot {activeSlotInfo.slot.slot_time} &bull; {activeSlotInfo.item.item_name}
              </div>
              <div style={{ color: 'var(--text-sub)', marginTop: 2 }}>
                Penyewa / Rincian: <strong>{activeSlotInfo.slot.reference_title || 'Tidak ada catatan'}</strong>
              </div>
            </div>
            <button
              type="button"
              className="erp-btn erp-btn-secondary erp-btn-sm"
              onClick={() => setActiveSlotInfo(null)}
            >
              Tutup
            </button>
          </div>
        )}

        {/* Horizontal Timeline Grid Card */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <div style={{ minWidth: 1020 }}>
              {/* Header Hours Row */}
              <div 
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(220px, 1.8fr) repeat(16, minmax(52px, 1fr))',
                  background: 'var(--surface-hover)',
                  borderBottom: '1px solid var(--border)',
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--text-sub)',
                }}
              >
                <div style={{ padding: '10px 14px', borderRight: '1px solid var(--border)', textTransform: 'uppercase' }}>
                  Unit / Fasilitas
                </div>
                {HOURS.map((hr) => (
                  <div
                    key={hr}
                    style={{
                      padding: '10px 4px',
                      textAlign: 'center',
                      fontFamily: 'monospace',
                      borderRight: '1px solid var(--border)',
                    }}
                  >
                    {hr}
                  </div>
                ))}
              </div>

              {/* Item Rows */}
              <div>
                {filteredTimelines.map((item) => (
                  <div
                    key={item.item_id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(220px, 1.8fr) repeat(16, minmax(52px, 1fr))',
                      borderBottom: '1px solid var(--border)',
                      alignItems: 'stretch',
                    }}
                  >
                    {/* Unit Info */}
                    <div style={{ padding: '10px 14px', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-main)' }}>
                        {item.item_name}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <span style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--text-faint)' }}>{item.item_code}</span>
                        <span className="chip" style={{ fontSize: 8, padding: '1px 4px', background: 'var(--surface-hover)', color: 'var(--text-sub)' }}>{item.category_name}</span>
                      </div>
                      <div style={{ fontSize: 10, fontWeight: 700, color: '#10b981', marginTop: 2 }}>
                        {formatRupiah(item.rate_per_hour)}/jam
                      </div>
                    </div>

                    {/* 16 Slots */}
                    {item.slots.map((slot) => {
                      const isAvail = slot.status === 'available';
                      const isRented = slot.status === 'rented';
                      const isRes = slot.status === 'reserved';

                      return (
                        <div
                          key={slot.slot_time}
                          onClick={() => handleSlotClick(item, slot)}
                          title={`${item.item_name} @ ${slot.slot_time} (${slot.status}${slot.reference_title ? `: ${slot.reference_title}` : ''})`}
                          style={{
                            padding: 3,
                            borderRight: '1px solid var(--border)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            background: isAvail
                              ? 'rgba(16, 185, 129, 0.08)'
                              : isRented
                              ? 'rgba(2, 132, 199, 0.18)'
                              : isRes
                              ? 'rgba(245, 158, 11, 0.18)'
                              : 'rgba(239, 68, 68, 0.18)',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <div
                            style={{
                              width: '100%',
                              height: 28,
                              borderRadius: 4,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 9,
                              fontWeight: 700,
                              fontFamily: 'monospace',
                              color: isAvail
                                ? '#10b981'
                                : isRented
                                ? '#0284c7'
                                : isRes
                                ? '#d97706'
                                : '#ef4444',
                            }}
                          >
                            {isAvail ? '+SEWA' : isRented ? 'SEWA' : isRes ? 'BOOK' : 'SRVS'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reservation Modal */}
      <ReservationModal
        isOpen={reservationModal.isOpen}
        onClose={() => setReservationModal({ isOpen: false })}
        initialItemId={reservationModal.itemId}
        initialDate={reservationModal.date}
        initialStartTime={reservationModal.startTime}
        onSuccess={() => fetchTimeline(selectedDate)}
      />
    </div>
  );
}
