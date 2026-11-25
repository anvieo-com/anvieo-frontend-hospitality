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

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setStartDateStr(initialDate || today);
    if (initialStartTime) {
      setStartTimeStr(initialStartTime);
    }
  }, [initialDate, initialStartTime]);

  useEffect(() => {
    async function loadItems() {
      try {
        const res = await api.get('/rental/items');
        const list = Array.isArray(res) ? res : res?.data || [];
        if (list.length > 0) {
          const mapped: RentalItemOption[] = list.map((it: any) => ({
            id: it.id,
            code: it.code,
            name: it.name,
            category_name: it.category?.name || it.category_name || 'Fasilitas',
            type: it.type || 'property',
            rate_per_hour: Number(it.rate_per_hour || 0),
            rate_per_day: Number(it.rate_per_day || 0),
            deposit_amount: Number(it.deposit_amount || 0),
            status: it.status || 'available',
          }));
          setItems(mapped);
          if (!selectedItemId) {
            setSelectedItemId(initialItemId || mapped[0]?.id || '');
          }
        }
      } catch {
        // Fallback
        if (!selectedItemId) {
          setSelectedItemId(initialItemId || FALLBACK_RENTAL_ITEMS[0].id);
        }
      }
    }
    if (isOpen) {
      loadItems();
    }
  }, [isOpen, initialItemId, selectedItemId]);

  const selectedItem = useMemo(() => {
    return items.find((i) => i.id === selectedItemId) || items[0];
  }, [items, selectedItemId]);

  const unitRate = useMemo(() => {
    if (!selectedItem) return 0;
    if (ratePeriod === 'hour') return selectedItem.rate_per_hour;
    if (ratePeriod === 'day') return selectedItem.rate_per_day;
    if (ratePeriod === 'week') return selectedItem.rate_per_day * 6;
    return selectedItem.rate_per_day * 25;
  }, [selectedItem, ratePeriod]);

  const rentSubtotal = useMemo(() => {
    return unitRate * duration;
  }, [unitRate, duration]);

  const taxRate = 0.10;
  const taxAmount = useMemo(() => {
    return Math.round(rentSubtotal * taxRate);
  }, [rentSubtotal, taxRate]);

  const depositAmount = useMemo(() => {
    if (customDeposit !== null) return customDeposit;
    return selectedItem ? selectedItem.deposit_amount : 0;
  }, [customDeposit, selectedItem]);

  const totalBilling = useMemo(() => {
    return rentSubtotal + taxAmount + depositAmount;
  }, [rentSubtotal, taxAmount, depositAmount]);

  const formatRupiah = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

  const { startIso, endIso } = useMemo(() => {
    const baseDate = startDateStr || new Date().toISOString().split('T')[0];
    const [h, m] = (startTimeStr || '09:00').split(':').map(Number);
    const start = new Date(baseDate);
    start.setHours(h, m, 0, 0);

    const end = new Date(start);
    if (ratePeriod === 'hour') {
      end.setHours(start.getHours() + duration);
    } else if (ratePeriod === 'day') {
      end.setDate(start.getDate() + duration);
    } else if (ratePeriod === 'week') {
      end.setDate(start.getDate() + duration * 7);
    } else {
      end.setMonth(start.getMonth() + duration);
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

      const res = await api.post('/rental/reservations', payload);
      onSuccess(res?.data || res);
      onClose();
    } catch {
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
        onSuccess(contractRes?.data || contractRes);
        onClose();
      } catch (innerErr: any) {
        setErrorMessage(innerErr?.message || 'Gagal menyimpan reservasi sewa.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="erp-modal-overlay" onClick={onClose}>
      <div 
        className="erp-modal" 
        style={{ maxWidth: 640 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="erp-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: 'rgba(37,99,235,0.1)', color: 'var(--brand, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={18} />
            </div>
            <div>
              <div className="erp-modal-title" style={{ fontSize: 15 }}>
                Buat Reservasi Sewa & Fasilitas Baru
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Karaoke, Studio Gym, Loker, atau Peralatan
              </div>
            </div>
          </div>
          <button type="button" className="erp-modal-close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {errorMessage && (
              <div className="chip chip-danger" style={{ padding: '8px 12px', borderRadius: 8, fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertCircle size={14} />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="erp-field">
              <label className="erp-label">
                Pilih Ruangan / Fasilitas Sewa <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <select
                className="erp-select"
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
              >
                {items.map((it) => (
                  <option key={it.id} value={it.id}>
                    [{it.code}] {it.name} — {it.category_name} ({formatRupiah(it.rate_per_hour)}/jam)
                  </option>
                ))}
              </select>
            </div>

            <div className="erp-two-col-grid">
              <div className="erp-field">
                <label className="erp-label">
                  Nama Tamu / Pemesan <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  className="erp-input"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Bpk. Hendra Gunawan"
                />
              </div>

              <div className="erp-field">
                <label className="erp-label">
                  No. Telepon / WhatsApp
                </label>
                <input
                  type="text"
                  className="erp-input"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                />
              </div>
            </div>

            <div className="erp-two-col-grid">
              <div className="erp-field">
                <label className="erp-label">
                  No. KTP / Identitas Tamu
                </label>
                <input
                  type="text"
                  className="erp-input font-mono"
                  value={customerIdCard}
                  onChange={(e) => setCustomerIdCard(e.target.value)}
                  placeholder="16 digit NIK KTP / Paspor"
                />
              </div>

              <div className="erp-field">
                <label className="erp-label">
                  Metode Pembayaran
                </label>
                <select
                  className="erp-select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="cash">Tunai (Cash)</option>
                  <option value="qris">QRIS</option>
                  <option value="transfer">Transfer Bank</option>
                  <option value="room_bill">Post to Room Folio</option>
                </select>
              </div>
            </div>

            <div className="erp-two-col-grid">
              <div className="erp-field">
                <label className="erp-label">Tanggal Sewa Mulai</label>
                <input
                  type="date"
                  required
                  className="erp-input cursor-pointer"
                  value={startDateStr}
                  onChange={(e) => setStartDateStr(e.target.value)}
                />
              </div>

              <div className="erp-field">
                <label className="erp-label">Jam Mulai</label>
                <input
                  type="time"
                  required
                  className="erp-input cursor-pointer"
                  value={startTimeStr}
                  onChange={(e) => setStartTimeStr(e.target.value)}
                />
              </div>
            </div>

            <div className="erp-two-col-grid">
              <div className="erp-field">
                <label className="erp-label">Satuan Waktu Sewa</label>
                <select
                  className="erp-select"
                  value={ratePeriod}
                  onChange={(e) => setRatePeriod(e.target.value as any)}
                >
                  <option value="hour">Per Jam (Hourly)</option>
                  <option value="day">Harian (Full Day)</option>
                  <option value="week">Mingguan</option>
                  <option value="month">Bulanan</option>
                </select>
              </div>

              <div className="erp-field">
                <label className="erp-label">Durasi ({ratePeriod === 'hour' ? 'Jam' : ratePeriod === 'day' ? 'Hari' : 'Periode'})</label>
                <input
                  type="number"
                  min="1"
                  className="erp-input font-mono"
                  value={duration}
                  onChange={(e) => setDuration(Math.max(1, parseInt(e.target.value) || 1))}
                />
              </div>
            </div>

            {/* Financial Summary Card */}
            <div 
              style={{
                padding: 14,
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: 'var(--surface-hover)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                fontSize: 12,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>Tarif Sewa Pokok:</span>
                <span style={{ fontWeight: 600 }}>{formatRupiah(rentSubtotal)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-sub)' }}>Pajak (PB1/PPN 10%):</span>
                <span style={{ fontWeight: 600 }}>{formatRupiah(taxAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#d97706' }}>
                <span style={{ fontWeight: 600 }}>Uang Jaminan Escrow (Deposit):</span>
                <span style={{ fontWeight: 700 }}>{formatRupiah(depositAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--border)', fontWeight: 800, fontSize: 14, color: 'var(--brand, #2563eb)' }}>
                <span>Total Estimasi Billing:</span>
                <span>{formatRupiah(totalBilling)}</span>
              </div>
            </div>

            <div className="erp-field">
              <label className="erp-label">Catatan Tambahan</label>
              <textarea
                className="erp-textarea"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Permintaan mikrofon tambahan, lagu anak, dsb..."
              />
            </div>
          </div>

          {/* Footer */}
          <div className="erp-modal-footer">
            <button
              type="button"
              className="erp-btn erp-btn-secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Batal
            </button>
            <button
              type="submit"
              className="erp-btn erp-btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? <Loader2 size={14} className="erp-spin" /> : <Sparkles size={14} />}
              <span>Konfirmasi & Simpan Reservasi</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
