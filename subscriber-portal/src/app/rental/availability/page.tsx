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
  slot_time: string; // e.g. "08:00", "09:00"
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

// Fallback timeline generator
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

  // Reservation modal trigger state
  const [reservationModal, setReservationModal] = useState<{
    isOpen: boolean;
    itemId?: string;
    date?: string;
    startTime?: string;
  }>({
    isOpen: false,
  });

  // Selected slot info drawer/tooltip popover
  const [activeSlotInfo, setActiveSlotInfo] = useState<{
    item: ItemTimeline;
    slot: SlotData;
  } | null>(null);

  // Fetch timeline from backend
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

  // Date navigation handlers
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

  // Filter items by category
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
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white pb-16">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Hourly Timeline Grid
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                08:00 – 24:00 Real-time Slot Availability
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              Jadwal & Ketersediaan Slot Waktu
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Visual grid jam-jaman persewaan ruang karaoke, studio yoga, fitness loker, dan sound system. Klik slot hijau untuk reservasi langsung.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              onClick={() => fetchTimeline(selectedDate)}
              disabled={isLoading}
              title="Perbarui Timeline"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors shadow-xs"
            >
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            </button>

            <button
              onClick={() =>
                setReservationModal({
                  isOpen: true,
                  date: selectedDate,
                })
              }
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition-colors"
            >
              <Plus size={16} />
              <span>Reservasi di Tanggal Ini</span>
            </button>
          </div>
        </div>
      </div>

      {/* Nav Tabs Bar */}
      <RentalNavTabs />

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Date Selector & Category Filters Bar */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Date Navigator */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handlePrevDay}
              title="Hari Sebelumnya"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
            >
              <ChevronLeft size={16} />
            </button>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 shadow-inner">
              <Calendar size={15} className="text-emerald-600 dark:text-emerald-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-900 dark:text-white focus:outline-none cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={handleNextDay}
              title="Hari Berikutnya"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
            >
              <ChevronRight size={16} />
            </button>

            <button
              type="button"
              onClick={handleToday}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Hari Ini
            </button>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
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
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === cat.id
                    ? 'bg-slate-900 text-white dark:bg-emerald-600 dark:text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Legend Bar */}
        <div className="flex items-center justify-between flex-wrap gap-3 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="font-semibold text-slate-900 dark:text-white">Status Slot:</span>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-emerald-500 inline-block"></span>
              <span>Tersedia (Bisa Reservasi)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-amber-500 inline-block"></span>
              <span>Dipesan (Reserved)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-sky-500 inline-block"></span>
              <span>Sedang Disewa (Rented)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-rose-500 inline-block"></span>
              <span>Pemeliharaan (Maintenance)</span>
            </div>
          </div>
          <span className="text-[11px] text-slate-400">💡 Klik slot hijau untuk langsung buat reservasi</span>
        </div>

        {/* Selected Occupied Slot Info Banner */}
        {activeSlotInfo && (
          <div className="p-4 rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/40 flex items-start justify-between gap-4 animate-in fade-in">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                  Rincian Slot Terisi:
                </span>
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  {activeSlotInfo.item.item_name} [{activeSlotInfo.slot.slot_time}]
                </span>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    activeSlotInfo.slot.status === 'rented'
                      ? 'bg-sky-200 text-sky-800 dark:bg-sky-900 dark:text-sky-200'
                      : activeSlotInfo.slot.status === 'reserved'
                      ? 'bg-amber-200 text-amber-800 dark:bg-amber-900 dark:text-amber-200'
                      : 'bg-rose-200 text-rose-800 dark:bg-rose-900 dark:text-rose-200'
                  }`}
                >
                  {activeSlotInfo.slot.status}
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                Penyewa / Keterangan: <strong>{activeSlotInfo.slot.reference_title || 'Tidak ada rincian keterangan'}</strong>
              </p>
            </div>
            <button
              onClick={() => setActiveSlotInfo(null)}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Horizontal Timeline Grid Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[1020px]">
              {/* Timeline Header Row (Hours) */}
              <div 
                className="grid bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
                style={{ gridTemplateColumns: 'minmax(220px, 2fr) repeat(16, minmax(56px, 1fr))' }}
              >
                {/* 1 Col for Unit Info */}
                <div className="p-3 border-r border-slate-200 dark:border-slate-800 uppercase tracking-wider">
                  Unit & Fasilitas
                </div>
                {/* 16 Cols for Hours 08:00 to 23:00 */}
                {HOURS.map((hr) => (
                  <div
                    key={hr}
                    className="p-3 text-center border-r border-slate-200 dark:border-slate-800/60 font-mono last:border-r-0"
                  >
                    {hr}
                  </div>
                ))}
              </div>

              {/* Timeline Item Rows */}
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredTimelines.map((item) => (
                  <div
                    key={item.item_id}
                    className="grid items-stretch hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors"
                    style={{ gridTemplateColumns: 'minmax(220px, 2fr) repeat(16, minmax(56px, 1fr))' }}
                  >
                    {/* Unit Info Column */}
                    <div className="p-3 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-center">
                      <div className="font-semibold text-xs text-slate-900 dark:text-white leading-tight">
                        {item.item_name}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-[10px] font-mono text-slate-400">
                          {item.item_code}
                        </span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-medium">
                          {item.category_name}
                        </span>
                      </div>
                      <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                        {formatRupiah(item.rate_per_hour)}/jam
                      </div>
                    </div>

                    {/* 16 Hour Slot Cells */}
                    {item.slots.map((slot) => {
                      const isAvail = slot.status === 'available';
                      const isRented = slot.status === 'rented';
                      const isRes = slot.status === 'reserved';
                      const isMaint = slot.status === 'maintenance';

                      return (
                        <div
                          key={slot.slot_time}
                          onClick={() => handleSlotClick(item, slot)}
                          title={`${item.item_name} @ ${slot.slot_time} (${slot.status}${slot.reference_title ? `: ${slot.reference_title}` : ''})`}
                          className={`p-1.5 border-r border-slate-200 dark:border-slate-800/60 last:border-r-0 flex items-center justify-center cursor-pointer transition-all ${
                            isAvail
                              ? 'bg-emerald-500/10 hover:bg-emerald-500/25 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40'
                              : isRented
                              ? 'bg-sky-500/20 hover:bg-sky-500/35 dark:bg-sky-950/40'
                              : isRes
                              ? 'bg-amber-500/20 hover:bg-amber-500/35 dark:bg-amber-950/40'
                              : 'bg-rose-500/20 hover:bg-rose-500/35 dark:bg-rose-950/40'
                          }`}
                        >
                          <div
                            className={`w-full h-8 rounded-lg flex items-center justify-center text-[10px] font-semibold transition-transform ${
                              isAvail
                                ? 'text-emerald-700 dark:text-emerald-400 hover:scale-105'
                                : isRented
                                ? 'text-sky-800 dark:text-sky-300 font-bold'
                                : isRes
                                ? 'text-amber-800 dark:text-amber-300'
                                : 'text-rose-800 dark:text-rose-300'
                            }`}
                          >
                            {isAvail ? (
                              <span className="opacity-0 hover:opacity-100 text-[9px] font-mono">+ Sewa</span>
                            ) : isRented ? (
                              <span className="text-[9px] uppercase font-mono">SEWA</span>
                            ) : isRes ? (
                              <span className="text-[9px] uppercase font-mono">BOOK</span>
                            ) : (
                              <span className="text-[9px] uppercase font-mono">SRVS</span>
                            )}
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
        onClose={() =>
          setReservationModal({
            isOpen: false,
          })
        }
        initialItemId={reservationModal.itemId}
        initialDate={reservationModal.date}
        initialStartTime={reservationModal.startTime}
        onSuccess={() => {
          fetchTimeline(selectedDate);
        }}
      />
    </div>
  );
}
