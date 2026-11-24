'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, Calendar, Clock, User, Phone, CreditCard, 
  Sparkles, CheckCircle2, AlertCircle, Loader2, 
  Layers, ShieldAlert, ArrowRight, Building2
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';

export interface RentalItemOption {
  id: string;
  code: string;
  name: string;
  category_name?: string;
  type: string;
  rate_per_hour: number;
  rate_per_day: number;
  deposit_amount: number;
  status: string;
}

const FALLBACK_RENTAL_ITEMS: RentalItemOption[] = [
  {
    id: 'item-krk-01',
    code: 'KRK-VIP-01',
    name: 'Ruang Karaoke VIP 1 (Kapasitas 12 Pax)',
    category_name: 'Karaoke',
    type: 'property',
    rate_per_hour: 250000,
    rate_per_day: 2000000,
    deposit_amount: 300000,
    status: 'available',
  },
  {
    id: 'item-krk-02',
    code: 'KRK-STD-02',
    name: 'Ruang Karaoke Standar 2 (Kapasitas 6 Pax)',
    category_name: 'Karaoke',
    type: 'property',
    rate_per_hour: 150000,
    rate_per_day: 1200000,
    deposit_amount: 200000,
    status: 'available',
  },
  {
    id: 'item-gym-01',
    code: 'GYM-STD-01',
    name: 'Studio Gym & Yoga Private',
    category_name: 'Gym & Fitness',
    type: 'property',
    rate_per_hour: 175000,
    rate_per_day: 1400000,
    deposit_amount: 250000,
    status: 'available',
  },
  {
    id: 'item-lkr-01',
    code: 'LKR-EXC-01',
    name: 'Loker Gym Premium A-01',
    category_name: 'Gym & Fitness',
    type: 'equipment',
    rate_per_hour: 25000,
    rate_per_day: 100000,
    deposit_amount: 50000,
    status: 'available',
  },
  {
    id: 'item-eqp-01',
    code: 'SND-JBL-01',
    name: 'Sound System Portable JBL PartyBox 1000W',
    category_name: 'Peralatan & Audio',
    type: 'equipment',
    rate_per_hour: 100000,
    rate_per_day: 750000,
    deposit_amount: 500000,
    status: 'available',
  },
  {
    id: 'item-eqp-02',
    code: 'PRJ-EPS-01',
    name: 'Proyektor Epson 4K + Screen 120 Inch',
    category_name: 'Peralatan & Audio',
    type: 'equipment',
    rate_per_hour: 80000,
    rate_per_day: 600000,
    deposit_amount: 400000,
    status: 'available',
  },
];

interface ReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (data: any) => void;
  initialItemId?: string;
  initialDate?: string;
  initialStartTime?: string;
}

export default function ReservationModal({
  isOpen,
  onClose,
  onSuccess,
  initialItemId,
  initialDate,
  initialStartTime,
}: ReservationModalProps) {
  const [items, setItems] = useState<RentalItemOption[]>(FALLBACK_RENTAL_ITEMS);
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerIdCard, setCustomerIdCard] = useState<string>('');
  const [startDateStr, setStartDateStr] = useState<string>('');
  const [startTimeStr, setStartTimeStr] = useState<string>('09:00');
  const [duration, setDuration] = useState<number>(2);
  const [ratePeriod, setRatePeriod] = useState<'hour' | 'day' | 'week' | 'month'>('hour');
  const [customDeposit, setCustomDeposit] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>('cash');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch items from backend
  useEffect(() => {
    if (isOpen) {
      loadRentalItems();
    }
  }, [isOpen]);

  const loadRentalItems = async () => {
    try {
      const res = await api.get('/rental/items');
      const list = Array.isArray(res) ? res : res?.data || [];
      if (list.length > 0) {
        const mapped: RentalItemOption[] = list.map((i: any) => ({
          id: i.id,
          code: i.code || '',
          name: i.name,
          category_name: i.category?.name || i.category_name || 'Umum',
          type: i.type || 'property',
          rate_per_hour: Number(i.rate_per_hour || 150000),
          rate_per_day: Number(i.rate_per_day || 1200000),
          deposit_amount: Number(i.deposit_amount || 200000),
          status: i.status || 'available',
        }));
        setItems(mapped);
      }
    } catch {
      // Fallback already prefilled
    }
  };

  // Set default initial values on open
  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null);
      const todayStr = initialDate || new Date().toISOString().split('T')[0];
      setStartDateStr(todayStr);
      setStartTimeStr(initialStartTime || '10:00');
      setDuration(2);
      setRatePeriod('hour');
      setCustomerName('');
      setCustomerPhone('');
      setCustomerIdCard('');
      setCustomDeposit(null);
      setNotes('');

      if (initialItemId && items.some((i) => i.id === initialItemId)) {
        setSelectedItemId(initialItemId);
      } else if (items.length > 0) {
        setSelectedItemId(items[0].id);
      }
    }
  }, [isOpen, initialItemId, initialDate, initialStartTime, items]);

  const selectedItem = useMemo(() => {
    return items.find((i) => i.id === selectedItemId) || items[0] || null;
  }, [items, selectedItemId]);

  // Unit rate based on period
  const unitRate = useMemo(() => {
    if (!selectedItem) return 0;
    if (ratePeriod === 'hour') return selectedItem.rate_per_hour;
    if (ratePeriod === 'day') return selectedItem.rate_per_day;
    if (ratePeriod === 'week') return selectedItem.rate_per_day * 6;
    if (ratePeriod === 'month') return selectedItem.rate_per_day * 25;
    return selectedItem.rate_per_hour;
  }, [selectedItem, ratePeriod]);

  // Calculate rent amount, deposit, tax & total
  const rentAmount = unitRate * duration;
  const depositAmount = customDeposit !== null ? customDeposit : (selectedItem?.deposit_amount || 0);
  const taxRate = 0.10; // 10% PB1 pajak hiburan/sewa fasilitas
  const taxAmount = rentAmount * taxRate;
  const grandTotal = rentAmount + taxAmount + depositAmount;

  // Format currency
  const formatRupiah = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

  // Calculate start & end ISO date strings
  const { startIso, endIso } = useMemo(() => {
    if (!startDateStr) {
      const now = new Date();
      return { startIso: now.toISOString(), endIso: now.toISOString() };
    }
    const [hours, minutes] = startTimeStr.split(':').map(Number);
    const start = new Date(startDateStr);
    start.setHours(hours || 0, minutes || 0, 0, 0);

    const end = new Date(start);
    if (ratePeriod === 'hour') {
      end.setHours(end.getHours() + Number(duration));
    } else if (ratePeriod === 'day') {
      end.setDate(end.getDate() + Number(duration));
    } else if (ratePeriod === 'week') {
      end.setDate(end.getDate() + Number(duration) * 7);
    } else if (ratePeriod === 'month') {
      end.setMonth(end.getMonth() + Number(duration));
    }

    return {
      startIso: start.toISOString(),
      endIso: end.toISOString(),
    };
  }, [startDateStr, startTimeStr, duration, ratePeriod]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!customerName.trim()) {
      setErrorMessage('Nama pemesan / penyewa wajib diisi.');
      return;
    }
    if (!selectedItem) {
      setErrorMessage('Pilih unit atau fasilitas sewa.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const payload = {
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim() || undefined,
        customer_id_card: customerIdCard.trim() || undefined,
        start_date: startIso,
        end_date: endIso,
        rate_period: ratePeriod,
        deposit_amount: depositAmount,
        notes: notes.trim() || undefined,
        items: [
          {
            rental_item_id: selectedItem.id,
            quantity: 1,
            rate: unitRate,
          },
        ],
      };

      // Try reservation endpoint first
      const res = await api.post('/rental/reservations', payload);
      const data = res?.data || res;
      onSuccess(data);
      onClose();
    } catch (err: any) {
      console.error('Reservation creation failed:', err);
      // Fallback try contract creation if reservations endpoint fails
      try {
        const contractPayload = {
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim() || undefined,
          customer_id_card: customerIdCard.trim() || undefined,
          start_date: startIso,
          end_date: endIso,
          rate_period: ratePeriod,
          deposit_amount: depositAmount,
          tax_rate: taxRate,
          payment_method: paymentMethod,
          notes: notes.trim() || undefined,
          items: [
            {
              rental_item_id: selectedItem.id,
              quantity: 1,
              rate: unitRate,
            },
          ],
        };
        const contractRes = await api.post('/rental/contracts', contractPayload);
        const data = contractRes?.data || contractRes;
        onSuccess(data);
        onClose();
      } catch (innerErr: any) {
        setErrorMessage(innerErr?.message || err?.message || 'Gagal menyimpan reservasi sewa.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div 
        className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
              <Sparkles size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-base">
                Buat Reservasi Sewa & Fasilitas Baru
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pemesanan Ruang Karaoke, Studio Gym, Loker, atau Peralatan
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {errorMessage && (
            <div className="flex items-start gap-2 p-3 text-xs rounded-xl bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/40 dark:border-rose-900 dark:text-rose-300">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Unit / Item Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Pilih Ruangan / Fasilitas Sewa <span className="text-rose-500">*</span>
            </label>
            <select
              value={selectedItemId}
              onChange={(e) => setSelectedItemId(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  [{it.code}] {it.name} — {it.category_name} ({formatRupiah(it.rate_per_hour)}/jam)
                </option>
              ))}
            </select>
          </div>

          {/* Customer Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nama Lengkap Tamu <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User size={15} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Bpk. Hendra Gunawan"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nomor WhatsApp / HP
              </label>
              <div className="relative">
                <Phone size={15} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nomor KTP / Paspor Tamu
            </label>
            <input
              type="text"
              value={customerIdCard}
              onChange={(e) => setCustomerIdCard(e.target.value)}
              placeholder="327xxxxxxxxxxxx (Identitas Jaminan)"
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Time & Duration Scheduling */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-3">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider block">
              Jadwal & Durasi Penggunaan
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Tanggal Mulai
                </label>
                <input
                  type="date"
                  required
                  value={startDateStr}
                  onChange={(e) => setStartDateStr(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Jam Mulai (Slot)
                </label>
                <input
                  type="time"
                  required
                  value={startTimeStr}
                  onChange={(e) => setStartTimeStr(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Durasi Sewa
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={duration}
                    onChange={(e) => setDuration(Math.max(1, Number(e.target.value)))}
                    className="w-16 px-2 py-1.5 text-xs text-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                  <select
                    value={ratePeriod}
                    onChange={(e) => setRatePeriod(e.target.value as any)}
                    className="grow px-2 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  >
                    <option value="hour">Jam</option>
                    <option value="day">Hari</option>
                    <option value="week">Minggu</option>
                    <option value="month">Bulan</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-700/60">
              <span>Tarif Satuan: <strong className="text-slate-700 dark:text-slate-200 font-mono">{formatRupiah(unitRate)}/{ratePeriod === 'hour' ? 'jam' : ratePeriod === 'day' ? 'hari' : ratePeriod}</strong></span>
              <span>Estimasi Selesai: <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{new Date(endIso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} ({new Date(endIso).toLocaleDateString('id-ID')})</strong></span>
            </div>
          </div>

          {/* Pricing & Deposit Summary Banner */}
          <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/30 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Total Biaya Sewa ({duration} {ratePeriod}):</span>
              <span className="font-semibold text-slate-900 dark:text-white font-mono">{formatRupiah(rentAmount)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Pajak Hiburan & Fasilitas (10%):</span>
              <span className="font-semibold text-slate-900 dark:text-white font-mono">{formatRupiah(taxAmount)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1">
                <ShieldAlert size={14} className="text-amber-500" />
                <span>Uang Jaminan / Deposit Ditahan:</span>
              </span>
              <span className="font-semibold text-amber-600 dark:text-amber-400 font-mono">
                {formatRupiah(depositAmount)}
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-emerald-200 dark:border-emerald-800 text-sm font-bold">
              <span className="text-slate-900 dark:text-white">Total Tagihan Awal (Termasuk Deposit):</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-mono text-base">{formatRupiah(grandTotal)}</span>
            </div>
          </div>

          {/* Payment Method & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Metode Pembayaran
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="cash">Tunai (Cash)</option>
                <option value="transfer">Transfer Bank</option>
                <option value="qris">QRIS / E-Wallet</option>
                <option value="room_charge">Beban Kamar Tamu (Room Charge)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Catatan Permintaan Khusus
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: Tambahan 2 mic wireless, setting suhu dingin"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl shadow-xs transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Menyimpan Reservasi...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  <span>Konfirmasi Reservasi & Slot</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
