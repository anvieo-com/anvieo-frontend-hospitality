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
  const [inspectorName, setInspectorName] = useState('Staff Resepsionis - Dian');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && contract) {
      setErrorMessage(null);
      setChecklist(
        DEFAULT_CHECKLIST_ITEMS.map((item) => ({
          ...item,
          checked: true,
        }))
      );

      const initialItems: ItemInspectionState[] = (contract.items || []).map((it) => ({
        rental_item_id: it.rental_item_id,
        item_name: it.item_name,
        item_code: it.item_code,
        condition: 'good',
        damage_charge: 0,
        damage_notes: '',
        needs_maintenance: false,
      }));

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
      if (field === 'condition' && value !== 'damaged') {
        copy[index].damage_charge = 0;
      }
      return copy;
    });
  };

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
        onSuccess(res?.data || res);
        onClose();
      } else {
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
        onSuccess(res?.data || res);
        onClose();
      }
    } catch (err: any) {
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
    <div className="erp-modal-overlay" onClick={onClose}>
      <div 
        className="erp-modal" 
        style={{ maxWidth: 700 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="erp-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: isCheckout ? 'rgba(37,99,235,0.1)' : 'rgba(16,185,129,0.1)', color: isCheckout ? '#2563eb' : '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ClipboardCheck size={18} />
            </div>
            <div>
              <div className="erp-modal-title" style={{ fontSize: 15 }}>
                {isCheckout ? 'Serah Terima Keluar (Checkout Unit)' : 'Pengembalian & Inspeksi Fisik (Checkin)'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                Kontrak #{contract.contract_number} — {contract.customer_name}
              </div>
            </div>
          </div>
          <button type="button" className="erp-modal-close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Modal Form Content */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {errorMessage && (
              <div className="chip chip-danger" style={{ padding: '8px 12px', borderRadius: 8, fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={14} />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Info Banner */}
            <div style={{ padding: 12, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-hover)', display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 12 }}>
              <ShieldCheck size={18} color="var(--brand)" style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <strong style={{ display: 'block', marginBottom: 2 }}>
                  {isCheckout ? 'Instruksi Checkout Keluar:' : 'Instruksi Pengembalian Fisik:'}
                </strong>
                <p style={{ margin: 0, color: 'var(--text-sub)', lineHeight: 1.4 }}>
                  {isCheckout
                    ? 'Periksa kesiapan ruangan/unit bersama tamu sebelum kunci & peralatan diserahkan. Pastikan seluruh butir checklist berfungsi sempurna.'
                    : 'Verifikasi keutuhan fasilitas, kebersihan, dan perlengkapan. Jika terdapat cacat fisik/kehilangan, tentukan denda perbaikan dari saldo deposit jaminan.'}
                </p>
              </div>
            </div>

            {/* Checklist Section */}
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                Daftar Checklist Fasilitas
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 8 }}>
                {checklist.map((item) => (
                  <label
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: item.checked ? '1px solid var(--border)' : '1px solid #ef4444',
                      background: item.checked ? 'var(--surface)' : 'rgba(239, 68, 68, 0.05)',
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={() => toggleChecklist(item.id)}
                      style={{ width: 15, height: 15, accentColor: 'var(--brand)' }}
                    />
                    <span style={{ color: item.checked ? 'var(--text-main)' : '#ef4444', fontWeight: item.checked ? 500 : 600 }}>
                      {item.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Checkin Items Inspection */}
            {!isCheckout && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 }}>
                  Status Kondisi Item & Fasilitas
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {inspections.map((item, idx) => (
                    <div
                      key={item.rental_item_id}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        background: 'var(--surface)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <strong style={{ fontSize: 13, color: 'var(--text-main)' }}>{item.item_name}</strong>
                          <span style={{ fontSize: 11, color: 'var(--text-faint)', marginLeft: 6 }}>({item.item_code})</span>
                        </div>
                        <select
                          className="erp-select"
                          style={{ width: 140, height: 30, fontSize: 11 }}
                          value={item.condition}
                          onChange={(e) => updateItemInspection(idx, 'condition', e.target.value)}
                        >
                          <option value="good">Kondisi Baik</option>
                          <option value="fair">Wajar / Aus Ringan</option>
                          <option value="damaged">Ada Kerusakan</option>
                        </select>
                      </div>

                      {item.condition === 'damaged' && (
                        <div className="erp-two-col-grid" style={{ paddingTop: 8, borderTop: '1px dashed var(--border)' }}>
                          <div className="erp-field">
                            <label className="erp-label">Keterangan Kerusakan</label>
                            <input
                              type="text"
                              className="erp-input"
                              placeholder="Misal: housing retak, remote pecah..."
                              value={item.damage_notes}
                              onChange={(e) => updateItemInspection(idx, 'damage_notes', e.target.value)}
                            />
                          </div>

                          <div className="erp-field">
                            <label className="erp-label">Denda Kerusakan (Rp)</label>
                            <input
                              type="number"
                              min="0"
                              step="10000"
                              className="erp-input font-mono"
                              value={item.damage_charge}
                              onChange={(e) => updateItemInspection(idx, 'damage_charge', Number(e.target.value))}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Deposit Settlement Summary */}
                <div style={{ marginTop: 12, padding: 12, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-hover)', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-sub)' }}>Saldo Deposit Awal Tamu:</span>
                    <span style={{ fontWeight: 600 }}>{formatRupiah(depositHeld)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: totalDamageCharges > 0 ? '#ef4444' : 'var(--text-sub)' }}>
                    <span>Potongan Denda Kerusakan:</span>
                    <span style={{ fontWeight: 600 }}>- {formatRupiah(totalDamageCharges)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid var(--border)', fontWeight: 800, color: '#10b981' }}>
                    <span>Sisa Jaminan Dikembalikan ke Tamu:</span>
                    <span>{formatRupiah(netRefundAmount)}</span>
                  </div>
                  {excessPaymentDue > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#ef4444', fontWeight: 700 }}>
                      <span>Kurang Bayar Kerusakan (Tagihkan ke Tamu):</span>
                      <span>{formatRupiah(excessPaymentDue)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="erp-two-col-grid">
              <div className="erp-field">
                <label className="erp-label">Nama Petugas Penanggung Jawab</label>
                <input
                  type="text"
                  required
                  className="erp-input"
                  value={inspectorName}
                  onChange={(e) => setInspectorName(e.target.value)}
                />
              </div>

              <div className="erp-field">
                <label className="erp-label">Catatan Serah Terima</label>
                <input
                  type="text"
                  className="erp-input"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Keterangan tambahan..."
                />
              </div>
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
              {isSubmitting ? <Loader2 size={14} className="erp-spin" /> : <ClipboardCheck size={14} />}
              <span>{isCheckout ? 'Konfirmasi Checkout Keluar' : 'Simpan Selesai Checkin'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
