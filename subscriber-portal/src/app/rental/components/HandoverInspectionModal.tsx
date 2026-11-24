'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, ClipboardCheck, AlertTriangle, ShieldCheck, 
  CheckCircle2, DollarSign, Camera, FileText, Loader2, ArrowRight
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';

export interface HandoverContractItem {
  rental_item_id: string;
  item_name: string;
  item_code: string;
  quantity?: number;
}

export interface HandoverContract {
  id: string;
  contract_number: string;
  customer_name: string;
  customer_phone?: string;
  deposit_amount?: number;
  items?: HandoverContractItem[];
}

interface ChecklistItemState {
  id: string;
  label: string;
  category: string;
  checked: boolean;
}

interface ItemInspectionState {
  rental_item_id: string;
  item_name: string;
  item_code: string;
  condition: 'good' | 'fair' | 'damaged';
  damage_charge: number;
  damage_notes: string;
  needs_maintenance: boolean;
}

interface HandoverInspectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  contract: HandoverContract | null;
  mode: 'checkout' | 'checkin';
  onSuccess: (result: any) => void;
}

const DEFAULT_CHECKLIST_ITEMS = [
  { id: 'cleanliness', label: 'Kebersihan & Kerapian Ruangan / Unit', category: 'Umum' },
  { id: 'remote_control', label: 'Remote TV, Layar & Kontroler Suhu/Musik', category: 'Elektronik' },
  { id: 'mic_audio', label: 'Mikrofon Nirkabel, Kabel & Unit Audio', category: 'Elektronik' },
  { id: 'ac_ventilation', label: 'AC & Sistem Sirkulasi Udara Berfungsi Optimal', category: 'Fasilitas' },
  { id: 'gym_equipment', label: 'Beban, Matras, & Mekanisme Pengaman Mesin', category: 'Gym' },
  { id: 'safety_body', label: 'Struktur Bodi Bebas Retak, Goresan Dalam / Pecah', category: 'Fisik' },
  { id: 'lighting_power', label: 'Penerangan & Stop Kontak Berfungsi Normal', category: 'Kelistrikan' },
];

export default function HandoverInspectionModal({
  isOpen,
  onClose,
  contract,
  mode,
  onSuccess,
}: HandoverInspectionModalProps) {
  const [checklist, setChecklist] = useState<ChecklistItemState[]>([]);
  const [inspections, setInspections] = useState<ItemInspectionState[]>([]);
  const [inspectorName, setInspectorName] = useState<string>('Staff Operasional');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Initialize checklist and item inspections
  useEffect(() => {
    if (isOpen && contract) {
      setErrorMessage(null);
      setNotes('');
      // Standard initial checklist
      setChecklist(
        DEFAULT_CHECKLIST_ITEMS.map((item) => ({
          ...item,
          checked: true, // default all checked
        }))
      );

      // Initialize inspection per rented item
      const initialItems: ItemInspectionState[] = (contract.items || []).map((i) => ({
        rental_item_id: i.rental_item_id,
        item_name: i.item_name || 'Unit Sewa',
        item_code: i.item_code || '',
        condition: 'good',
        damage_charge: 0,
        damage_notes: '',
        needs_maintenance: false,
      }));

      // Fallback if contract has no explicit items
      if (initialItems.length === 0) {
        initialItems.push({
          rental_item_id: 'b8180631-ec7b-4040-97f4-d53fbe988940',
          item_name: 'Fasilitas / Unit Tersewa',
          item_code: 'FAS-01',
          condition: 'good',
          damage_charge: 0,
          damage_notes: '',
          needs_maintenance: false,
        });
      }

      setInspections(initialItems);
    }
  }, [isOpen, contract]);

  const toggleChecklist = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  };

  const updateItemInspection = (
    index: number,
    field: keyof ItemInspectionState,
    value: any
  ) => {
    setInspections((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      // Reset damage charge if condition is good/fair
      if (field === 'condition' && value !== 'damaged') {
        copy[index].damage_charge = 0;
      }
      return copy;
    });
  };

  // Deposit reconciliation calculations (Rp)
  const depositHeld = Number(contract?.deposit_amount || 0);
  const totalDamageCharges = useMemo(() => {
    return inspections.reduce((acc, curr) => acc + Number(curr.damage_charge || 0), 0);
  }, [inspections]);

  const netRefundAmount = Math.max(0, depositHeld - totalDamageCharges);
  const excessPaymentDue = Math.max(0, totalDamageCharges - depositHeld);

  const formatRupiah = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contract) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const checklistPayload = checklist.map((c) => ({
        id: c.id,
        label: c.label,
        category: c.category,
        passed: c.checked,
      }));

      if (mode === 'checkout') {
        const payload = {
          checklist: checklistPayload,
          signed_name: inspectorName.trim() || 'Staff Petugas',
          notes: notes.trim() || undefined,
        };

        const res = await api.post(`/rental/contracts/${contract.id}/checkout`, payload);
        const data = res?.data || res;
        onSuccess(data);
        onClose();
      } else {
        // checkin
        const payload = {
          checklist: checklistPayload,
          signed_name: inspectorName.trim() || 'Staff Petugas',
          notes: notes.trim() || undefined,
          items_inspection: inspections.map((i) => ({
            rental_item_id: i.rental_item_id,
            condition: i.condition,
            damage_charge: Number(i.damage_charge || 0),
            damage_notes: i.damage_notes.trim() || undefined,
            needs_maintenance: i.needs_maintenance,
          })),
        };

        const res = await api.post(`/rental/contracts/${contract.id}/checkin`, payload);
        const data = res?.data || res;
        onSuccess(data);
        onClose();
      }
    } catch (err: any) {
      console.error(`Handover ${mode} failed:`, err);
      setErrorMessage(
        err?.message || `Gagal memproses inspeksi serah terima (${mode === 'checkout' ? 'Keluar' : 'Pengembalian'}).`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !contract) return null;

  const isCheckout = mode === 'checkout';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-150">
      <div 
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-xl ${
                isCheckout
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
              }`}
            >
              <ClipboardCheck size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-base">
                {isCheckout ? 'Serah Terima Keluar (Checkout Unit)' : 'Pengembalian & Inspeksi Fisik (Checkin)'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kontrak #{contract.contract_number} — {contract.customer_name}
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

        {/* Modal Form Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto max-h-[75vh]">
          {errorMessage && (
            <div className="flex items-start gap-2 p-3 text-xs rounded-xl bg-rose-50 border border-rose-200 text-rose-700 dark:bg-rose-950/40 dark:border-rose-900 dark:text-rose-300">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Banner: Mode Information */}
          <div
            className={`p-4 rounded-xl border flex items-start gap-3 ${
              isCheckout
                ? 'bg-blue-50/70 border-blue-200 dark:bg-blue-950/30 dark:border-blue-900'
                : 'bg-emerald-50/70 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900'
            }`}
          >
            <ShieldCheck
              size={20}
              className={`shrink-0 mt-0.5 ${
                isCheckout ? 'text-blue-600 dark:text-blue-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}
            />
            <div className="text-xs space-y-1">
              <p className="font-semibold text-slate-900 dark:text-white">
                {isCheckout
                  ? 'Verifikasi Kelengkapan Awal Sebelum Serah Terima'
                  : 'Inspeksi Kondisi Fisik, Perhitungan Denda & Rekonsiliasi Deposit'}
              </p>
              <p className="text-slate-600 dark:text-slate-400">
                {isCheckout
                  ? 'Pastikan semua kelengkapan aksesoris, kebersihan, dan fungsi elektronik telah dites bersama penyewa sebelum unit digunakan.'
                  : 'Periksa fisik unit dan aksesoris. Jika terdapat cacat atau kerusakan baru, masukkan nilai denda untuk otomatis memotong uang jaminan tamu.'}
              </p>
            </div>
          </div>

          {/* Checklist Section */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Checklist Fisik & Kelengkapan
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {checklist.map((item) => (
                <label
                  key={item.id}
                  className={`flex items-start gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-all select-none ${
                    item.checked
                      ? 'bg-emerald-50/50 border-emerald-300 dark:bg-emerald-950/20 dark:border-emerald-800 text-slate-900 dark:text-slate-200'
                      : 'bg-slate-50 border-slate-200 dark:bg-slate-800/40 dark:border-slate-800 text-slate-500 line-through'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() => toggleChecklist(item.id)}
                    className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                  />
                  <div>
                    <span className="font-medium block">{item.label}</span>
                    <span className="text-[10px] text-slate-400">{item.category}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Item Conditions & Damage Calculation */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {isCheckout ? '2. Status Kondisi Unit Awal' : '2. Pemeriksaan Kondisi Akhir & Kerusakan'}
            </h4>

            {inspections.map((item, idx) => (
              <div
                key={item.rental_item_id + idx}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.item_name}
                    </div>
                    {item.item_code && (
                      <span className="text-xs text-slate-400 font-mono">Kode: {item.item_code}</span>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    {(['good', 'fair', 'damaged'] as const).map((cond) => {
                      const isSelected = item.condition === cond;
                      const label = cond === 'good' ? 'Baik' : cond === 'fair' ? 'Cukup' : 'Rusak / Cacat';
                      return (
                        <button
                          key={cond}
                          type="button"
                          onClick={() => updateItemInspection(idx, 'condition', cond)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            isSelected
                              ? cond === 'good'
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : cond === 'fair'
                                ? 'bg-amber-500 border-amber-500 text-white'
                                : 'bg-rose-600 border-rose-600 text-white'
                              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Additional Damage Charge Fields for Checkin if Damaged */}
                {!isCheckout && item.condition === 'damaged' && (
                  <div className="p-3 rounded-lg bg-rose-50/60 border border-rose-200 dark:bg-rose-950/30 dark:border-rose-900 space-y-3 animate-in fade-in">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-rose-800 dark:text-rose-300 mb-1">
                          Nominal Denda Kerusakan (Rp)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="1000"
                          value={item.damage_charge}
                          onChange={(e) =>
                            updateItemInspection(idx, 'damage_charge', Math.max(0, Number(e.target.value)))
                          }
                          placeholder="0"
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-rose-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-rose-800 dark:text-rose-300 mb-1">
                          Rincian Bagian yang Rusak
                        </label>
                        <input
                          type="text"
                          value={item.damage_notes}
                          onChange={(e) => updateItemInspection(idx, 'damage_notes', e.target.value)}
                          placeholder="Misal: Mic nirkabel pecah atau kabel putus"
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-rose-500"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-rose-800 dark:text-rose-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.needs_maintenance}
                        onChange={(e) => updateItemInspection(idx, 'needs_maintenance', e.target.checked)}
                        className="rounded border-rose-300 text-rose-600 focus:ring-rose-500"
                      />
                      <span>Tandai unit ini untuk langsung dijadwalkan perbaikan (Maintenance Schedule)</span>
                    </label>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Checkin: Deposit Auto-Reconciliation Summary Card */}
          {!isCheckout && (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-white space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Rekonsiliasi Uang Jaminan (Escrow)
                </span>
                <span className="text-xs text-emerald-400 font-mono">
                  Deposit Awal: {formatRupiah(depositHeld)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-800/80">
                  <span className="text-slate-400 block text-[11px]">Total Denda Kerusakan:</span>
                  <span className="text-sm font-bold text-rose-400 font-mono mt-0.5 block">
                    {formatRupiah(totalDamageCharges)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-800/80">
                  <span className="text-slate-400 block text-[11px]">Sisa Dikembalikan ke Tamu:</span>
                  <span className="text-sm font-bold text-emerald-400 font-mono mt-0.5 block">
                    {formatRupiah(netRefundAmount)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-800/80">
                  <span className="text-slate-400 block text-[11px]">Kelebihan Denda (Kurang Bayar):</span>
                  <span
                    className={`text-sm font-bold font-mono mt-0.5 block ${
                      excessPaymentDue > 0 ? 'text-amber-400' : 'text-slate-400'
                    }`}
                  >
                    {formatRupiah(excessPaymentDue)}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                {totalDamageCharges > 0
                  ? `Sistem akan otomatis mencatat pemotongan deposit sebesar ${formatRupiah(
                      Math.min(depositHeld, totalDamageCharges)
                    )} dan mengembalikan sisa ${formatRupiah(netRefundAmount)} ke tamu.`
                  : 'Kondisi barang sempurna. Seluruh uang jaminan dapat dikembalikan 100% tanpa potongan.'}
              </p>
            </div>
          )}

          {/* Inspector PIC & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Petugas Pemeriksa (PIC) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={inspectorName}
                onChange={(e) => setInspectorName(e.target.value)}
                required
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Catatan Tambahan
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan inspeksi fisik atau nomor kunci/loker"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Modal Actions */}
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
              className={`flex items-center gap-2 px-5 py-2 text-sm font-medium text-white rounded-xl shadow-xs transition-colors ${
                isCheckout
                  ? 'bg-blue-600 hover:bg-blue-700 disabled:opacity-50'
                  : 'bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50'
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  <span>{isCheckout ? 'Konfirmasi Checkout & Serahkan Unit' : 'Selesaikan Pengembalian & Checkin'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
