'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  ClipboardCheck, 
  Search, 
  Filter, 
  RefreshCw, 
  ArrowRight, 
  CheckCircle2, 
  AlertTriangle, 
  DollarSign, 
  ShieldAlert, 
  User, 
  Calendar, 
  FileText, 
  Wrench,
  ChevronDown,
  ChevronUp,
  Layers
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import RentalNavTabs from '../components/RentalNavTabs';

interface HandoverItemLog {
  id: string;
  rental_item_id: string;
  item_name: string;
  item_code: string;
  condition: 'good' | 'fair' | 'damaged';
  damage_charge: number;
  damage_notes?: string | null;
  needs_maintenance: boolean;
}

interface HandoverLogRecord {
  id: string;
  rental_contract_id: string;
  contract_number: string;
  customer_name: string;
  type: 'checkout' | 'checkin';
  happened_at: string;
  signed_name: string;
  charges_total: number;
  notes?: string | null;
  checklist?: Array<{ id: string; label: string; passed: boolean }>;
  items: HandoverItemLog[];
}

const FALLBACK_HANDOVER_LOGS: HandoverLogRecord[] = [
  {
    id: 'hnd-001',
    rental_contract_id: 'cnt-001',
    contract_number: 'RNT-202611-0081',
    customer_name: 'Bpk. Hendra Gunawan',
    type: 'checkout',
    happened_at: new Date(Date.now() - 3600000).toISOString(),
    signed_name: 'Staff Resepsionis - Dian',
    charges_total: 0,
    notes: 'Kunci ruang karaoke dan 2 mic wireless diserahkan dalam kondisi baterai penuh.',
    checklist: [
      { id: 'cleanliness', label: 'Kebersihan & Kerapian Ruangan / Unit', passed: true },
      { id: 'remote_control', label: 'Remote TV & Kontroler Sentuh', passed: true },
      { id: 'mic_audio', label: 'Mikrofon Nirkabel 2 Unit', passed: true },
      { id: 'ac_ventilation', label: 'AC & Sirkulasi Udara Optimal', passed: true },
    ],
    items: [
      {
        id: 'hi-1',
        rental_item_id: 'item-krk-01',
        item_name: 'Ruang Karaoke VIP 1 (12 Pax)',
        item_code: 'KRK-VIP-01',
        condition: 'good',
        damage_charge: 0,
        needs_maintenance: false,
      },
    ],
  },
  {
    id: 'hnd-002',
    rental_contract_id: 'cnt-002',
    contract_number: 'RNT-202611-0082',
    customer_name: 'Ibu Sarah Paramitha',
    type: 'checkout',
    happened_at: new Date(Date.now() - 1800000).toISOString(),
    signed_name: 'Staff Fitness - Rudi',
    charges_total: 0,
    notes: 'Studio yoga diserahkan bersih, matras higienis siap pakai.',
    checklist: [
      { id: 'cleanliness', label: 'Kebersihan Lantai Kayu & Matras', passed: true },
      { id: 'gym_equipment', label: 'Sound Studio & Lampu Dimmer', passed: true },
      { id: 'safety_body', label: 'Cermin Dinding Utuh Bebas Retak', passed: true },
    ],
    items: [
      {
        id: 'hi-2',
        rental_item_id: 'item-gym-01',
        item_name: 'Studio Gym & Yoga Private',
        item_code: 'GYM-STD-01',
        condition: 'good',
        damage_charge: 0,
        needs_maintenance: false,
      },
    ],
  },
  {
    id: 'hnd-003',
    rental_contract_id: 'cnt-004',
    contract_number: 'RNT-202611-0080',
    customer_name: 'Bpk. Ahmad Fauzi',
    type: 'checkin',
    happened_at: new Date(Date.now() - 79200000).toISOString(),
    signed_name: 'Staff Resepsionis - Dian',
    charges_total: 0,
    notes: 'Ruang dikembalikan tepat waktu, semua perangkat lengkap dan rapi.',
    checklist: [
      { id: 'cleanliness', label: 'Kebersihan Ruangan', passed: true },
      { id: 'remote_control', label: 'Remote TV & Kontroler', passed: true },
      { id: 'mic_audio', label: 'Mikrofon & Kabel', passed: true },
    ],
    items: [
      {
        id: 'hi-3',
        rental_item_id: 'item-krk-02',
        item_name: 'Ruang Karaoke Standar 2 (6 Pax)',
        item_code: 'KRK-STD-02',
        condition: 'good',
        damage_charge: 0,
        needs_maintenance: false,
      },
    ],
  },
  {
    id: 'hnd-004',
    rental_contract_id: 'cnt-000',
    contract_number: 'RNT-202611-0078',
    customer_name: 'Bpk. Rizal Pratama',
    type: 'checkin',
    happened_at: new Date(Date.now() - 172800000).toISOString(),
    signed_name: 'Supervisor - Anton',
    charges_total: 150000,
    notes: 'Satu unit mic wireless jatuh retak pada housing pelindung. Dikenakan denda penggantian part Rp 150.000 dari deposit.',
    checklist: [
      { id: 'cleanliness', label: 'Kebersihan Ruangan', passed: true },
      { id: 'remote_control', label: 'Remote TV & Kontroler', passed: true },
      { id: 'mic_audio', label: 'Mikrofon Nirkabel', passed: false },
    ],
    items: [
      {
        id: 'hi-4',
        rental_item_id: 'item-krk-03',
        item_name: 'Ruang Karaoke Standar 3',
        item_code: 'KRK-STD-03',
        condition: 'damaged',
        damage_charge: 150000,
        damage_notes: 'Housing mic wireless retak akibat jatuh',
        needs_maintenance: true,
      },
    ],
  },
];

export default function RentalHandoversPage() {
  const [logs, setLogs] = useState<HandoverLogRecord[]>(FALLBACK_HANDOVER_LOGS);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchHandovers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/rental/handovers');
      const list = Array.isArray(res) ? res : res?.data || [];
      if (list.length > 0) {
        setLogs(list);
      }
    } catch {
      // Keep fallback
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHandovers();
  }, [fetchHandovers]);

  const formatRupiah = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      if (typeFilter !== 'all' && l.type !== typeFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNumber = l.contract_number.toLowerCase().includes(q);
        const matchCustomer = l.customer_name.toLowerCase().includes(q);
        const matchStaff = l.signed_name.toLowerCase().includes(q);
        const matchItem = l.items.some((i) => i.item_name.toLowerCase().includes(q));
        if (!matchNumber && !matchCustomer && !matchStaff && !matchItem) {
          return false;
        }
      }
      return true;
    });
  }, [logs, typeFilter, searchQuery]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = logs.length;
    const damagedCount = logs.filter((l) => l.items.some((i) => i.condition === 'damaged')).length;
    const goodRate = total > 0 ? Math.round(((total - damagedCount) / total) * 100) : 100;
    const totalCharges = logs.reduce((acc, curr) => acc + (curr.charges_total || 0), 0);
    const maintenanceCount = logs.reduce(
      (acc, curr) => acc + curr.items.filter((i) => i.needs_maintenance).length,
      0
    );

    return { total, goodRate, totalCharges, maintenanceCount };
  }, [logs]);

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 text-slate-900 dark:text-white pb-16">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                Asset Protection & Inspection Log
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Audit Trail Serah Terima Fisik
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              Riwayat Serah Terima & Inspeksi Fisik
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Log riwayat pemeriksaan checklist saat serah terima keluar (checkout) dan pengembalian (checkin) beserta denda kerusakan.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => fetchHandovers()}
              disabled={isLoading}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
            >
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Nav Tabs Bar */}
      <RentalNavTabs />

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        {/* KPI Metrics Summary Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Log Inspeksi
            </span>
            <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1">
              {metrics.total} <span className="text-xs font-normal text-slate-500">kali</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Kondisi Unit Prima / Baik
            </span>
            <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-1">
              {metrics.goodRate}%
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Denda Kerusakan Tercatat
            </span>
            <div className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400 mt-1">
              {formatRupiah(metrics.totalCharges)}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Unit Masuk Perbaikan
            </span>
            <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-1">
              {metrics.maintenanceCount} <span className="text-xs font-normal text-slate-500">unit</span>
            </div>
          </div>
        </div>

        {/* Toolbar & Filters */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {[
              { id: 'all', label: 'Semua Inspeksi' },
              { id: 'checkout', label: 'Serah Terima Keluar (Checkout)' },
              { id: 'checkin', label: 'Pengembalian (Checkin)' },
            ].map((tp) => (
              <button
                key={tp.id}
                type="button"
                onClick={() => setTypeFilter(tp.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  typeFilter === tp.id
                    ? 'bg-slate-900 text-white dark:bg-emerald-600 dark:text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200'
                }`}
              >
                {tp.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kontrak, tamu, atau PIC..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Handover Cards List */}
        <div className="space-y-3">
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
              Tidak ada catatan serah terima yang sesuai.
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isCheckout = log.type === 'checkout';
              const isExpanded = expandedId === log.id;
              const hasDamage = (log.charges_total || 0) > 0 || log.items.some((i) => i.condition === 'damaged');

              return (
                <div
                  key={log.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-all"
                >
                  <div
                    onClick={() => toggleExpand(log.id)}
                    className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-800/30"
                  >
                    {/* Left: Type, Contract, Time */}
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`p-2.5 rounded-xl shrink-0 ${
                          isCheckout
                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                        }`}
                      >
                        <ClipboardCheck size={20} />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              isCheckout
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            }`}
                          >
                            {isCheckout ? 'Serah Terima Keluar' : 'Pengembalian Fisik'}
                          </span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white text-xs">
                            {log.contract_number}
                          </span>
                          <span className="text-slate-400 text-xs">•</span>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {log.customer_name}
                          </span>
                        </div>

                        <div className="text-xs text-slate-600 dark:text-slate-400">
                          {log.items.map((i) => i.item_name).join(', ')}
                        </div>

                        <div className="text-[11px] text-slate-400 flex items-center gap-2">
                          <span>Waktu: {new Date(log.happened_at).toLocaleString('id-ID')}</span>
                          <span>•</span>
                          <span>Petugas: {log.signed_name}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Damage charges & expand button */}
                    <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                      <div>
                        {hasDamage ? (
                          <div className="text-right">
                            <span className="text-[10px] text-rose-500 font-semibold block uppercase">
                              Denda Kerusakan
                            </span>
                            <span className="text-sm font-bold font-mono text-rose-600 dark:text-rose-400">
                              {formatRupiah(log.charges_total)}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 size={15} />
                            <span>Kondisi Sempurna</span>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                      >
                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Detail Panel */}
                  {isExpanded && (
                    <div className="px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 text-xs space-y-4">
                      {/* Checklist Breakdown */}
                      {log.checklist && log.checklist.length > 0 && (
                        <div>
                          <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-2 uppercase text-[10px] tracking-wider">
                            Hasil Pemeriksaan Checklist:
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {log.checklist.map((c) => (
                              <div
                                key={c.id}
                                className={`flex items-center gap-2 p-2 rounded-lg border text-[11px] ${
                                  c.passed
                                    ? 'bg-emerald-50/60 border-emerald-200 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-800 dark:text-emerald-300'
                                    : 'bg-rose-50/60 border-rose-200 text-rose-800 dark:bg-rose-950/20 dark:border-rose-800 dark:text-rose-300'
                                }`}
                              >
                                {c.passed ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                                <span>{c.label}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Item Conditions & Damage Notes */}
                      <div>
                        <span className="font-semibold text-slate-700 dark:text-slate-300 block mb-2 uppercase text-[10px] tracking-wider">
                          Status Per Item Fisik:
                        </span>
                        <div className="space-y-2">
                          {log.items.map((item) => (
                            <div
                              key={item.id}
                              className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div>
                                <span className="font-semibold text-slate-900 dark:text-white block">
                                  {item.item_name}
                                </span>
                                {item.damage_notes && (
                                  <p className="text-rose-600 dark:text-rose-400 text-[11px] mt-0.5">
                                    Catatan: {item.damage_notes}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                                    item.condition === 'good'
                                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                      : item.condition === 'fair'
                                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                      : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                  }`}
                                >
                                  {item.condition}
                                </span>
                                {item.needs_maintenance && (
                                  <span className="flex items-center gap-1 text-[10px] text-amber-600 bg-amber-50 dark:bg-amber-950 px-2 py-0.5 rounded-full font-medium">
                                    <Wrench size={10} />
                                    Jadwal Servis
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Handover Notes */}
                      {log.notes && (
                        <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs">
                          <strong className="block text-[11px] text-slate-500 uppercase">Catatan Petugas:</strong>
                          <span>{log.notes}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
