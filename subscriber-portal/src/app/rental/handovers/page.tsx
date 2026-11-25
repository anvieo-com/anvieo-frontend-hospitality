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
  Layers,
  ArrowUpRight,
  ArrowDownLeft,
  XCircle,
  Percent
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
      { id: 'cleanliness', label: 'Kebersihan & Kerapian Ruangan', passed: true },
      { id: 'remote_control', label: 'Remote TV, Layar & Kontroler', passed: true },
      { id: 'mic_audio', label: 'Mikrofon Nirkabel & Kabel Audio', passed: true },
      { id: 'ac_ventilation', label: 'AC & Ventilasi Optimal', passed: true },
      { id: 'lighting_power', label: 'Penerangan & Stop Kontak Normal', passed: true },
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
    customer_name: 'Ibu Sarah Paramitha',
    contract_number: 'RNT-202611-0082',
    type: 'checkout',
    happened_at: new Date(Date.now() - 1800000).toISOString(),
    signed_name: 'Staff Resepsionis - Dian',
    charges_total: 0,
    notes: 'Studio yoga diserahkan bersih, audio bluetooth terhubung lancar.',
    checklist: [
      { id: 'cleanliness', label: 'Kebersihan & Matras Olahraga', passed: true },
      { id: 'safety_body', label: 'Cermin & Dinding Studio Utuh Bebas Retak', passed: true },
      { id: 'gym_equipment', label: 'Peralatan Yoga Lengkap', passed: true },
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
              title="Perbarui Riwayat Handover"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors shadow-xs"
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
        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1 */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Inspeksi Dilakukan
              </span>
              <div className="p-2 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400">
                <ClipboardCheck size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white">
                {metrics.total} <span className="text-xs font-normal text-slate-500">kali</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Checkout & Checkin terdokumentasi
              </div>
            </div>
          </div>

          {/* Card 2 */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Kondisi Unit Bebas Rusak
              </span>
              <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                <CheckCircle2 size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                {metrics.goodRate}%
              </div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                Aset kembali dalam keadaan prima
              </div>
            </div>
          </div>

          {/* Card 3 */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total Denda Kerusakan
              </span>
              <div className="p-2 rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400">
                <ShieldAlert size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">
                {formatRupiah(metrics.totalCharges)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Dipotong dari uang jaminan deposit
              </div>
            </div>
          </div>

          {/* Card 4 */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Aset Butuh Pemeliharaan
              </span>
              <div className="p-2 rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400">
                <Wrench size={18} />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
                {metrics.maintenanceCount} <span className="text-xs font-normal text-slate-500">item</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Memerlukan servis teknisi
              </div>
            </div>
          </div>
        </div>

        {/* Filters & Search Toolbar */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Type Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {[
              { id: 'all', label: 'Semua Serah Terima' },
              { id: 'checkout', label: 'Serah Terima Keluar (Checkout)' },
              { id: 'checkin', label: 'Pengembalian (Checkin)' },
            ].map((tp) => (
              <button
                key={tp.id}
                type="button"
                onClick={() => setTypeFilter(tp.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  typeFilter === tp.id
                    ? 'bg-slate-900 text-white dark:bg-emerald-600 dark:text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tp.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Cari kontrak, tamu, atau staf..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Handover Logs Table */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">No. Kontrak</th>
                  <th className="px-4 py-3">Tamu Penyewa</th>
                  <th className="px-4 py-3">Tipe Serah Terima</th>
                  <th className="px-4 py-3">Waktu Kejadian</th>
                  <th className="px-4 py-3">Petugas Penanggungjawab</th>
                  <th className="px-4 py-3">Denda Kerusakan</th>
                  <th className="px-4 py-3 text-right">Rincian Checklist</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <ClipboardCheck size={32} className="text-slate-300 dark:text-slate-600" />
                        <span className="text-sm font-medium">Tidak ada data riwayat inspeksi.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => {
                    const isExpanded = expandedId === log.id;
                    const isCheckout = log.type === 'checkout';

                    return (
                      <React.Fragment key={log.id}>
                        <tr
                          onClick={() => toggleExpand(log.id)}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer transition-colors"
                        >
                          {/* Contract Number */}
                          <td className="px-4 py-3.5 font-mono font-bold text-slate-900 dark:text-slate-200">
                            {log.contract_number}
                          </td>

                          {/* Customer */}
                          <td className="px-4 py-3.5 font-medium text-slate-900 dark:text-white">
                            {log.customer_name}
                          </td>

                          {/* Type */}
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${
                                isCheckout
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                                  : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                              }`}
                            >
                              {isCheckout ? <ArrowUpRight size={12} /> : <ArrowDownLeft size={12} />}
                              {isCheckout ? 'Serah Terima Keluar' : 'Pengembalian'}
                            </span>
                          </td>

                          {/* Date Time */}
                          <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                            {new Date(log.happened_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })} • {new Date(log.happened_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          </td>

                          {/* Staff */}
                          <td className="px-4 py-3.5 text-slate-700 dark:text-slate-300">
                            {log.signed_name}
                          </td>

                          {/* Charges */}
                          <td className="px-4 py-3.5">
                            {log.charges_total > 0 ? (
                              <span className="font-bold text-rose-600 dark:text-rose-400 font-mono">
                                {formatRupiah(log.charges_total)}
                              </span>
                            ) : (
                              <span className="text-slate-400 font-mono">-</span>
                            )}
                          </td>

                          {/* Expand Trigger */}
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                            >
                              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                            </button>
                          </td>
                        </tr>

                        {/* Expanded Checklist Details Row */}
                        {isExpanded && (
                          <tr className="bg-slate-50/60 dark:bg-slate-800/30">
                            <td colSpan={7} className="p-4 sm:p-5">
                              <div className="space-y-4">
                                {/* Notes */}
                                {log.notes && (
                                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                                    <strong className="block text-slate-900 dark:text-white mb-0.5">Catatan Petugas:</strong>
                                    {log.notes}
                                  </div>
                                )}

                                {/* Checklist Items Grid */}
                                {log.checklist && log.checklist.length > 0 && (
                                  <div>
                                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                                      Hasil Verifikasi Checklist Fisik
                                    </h4>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                      {log.checklist.map((c) => (
                                        <div
                                          key={c.id}
                                          className={`flex items-center gap-2 p-2 rounded-lg border text-xs ${
                                            c.passed
                                              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-900 dark:text-emerald-300'
                                              : 'bg-rose-50/70 border-rose-200 text-rose-800 dark:bg-rose-950/30 dark:border-rose-900 dark:text-rose-300'
                                          }`}
                                        >
                                          {c.passed ? <CheckCircle2 size={14} className="text-emerald-600 shrink-0" /> : <XCircle size={14} className="text-rose-600 shrink-0" />}
                                          <span>{c.label}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {/* Items Inspected */}
                                <div>
                                  <h4 className="font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-2">
                                    Status Kondisi Item Fasilitas
                                  </h4>
                                  <div className="space-y-2">
                                    {log.items.map((it) => (
                                      <div
                                        key={it.id}
                                        className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                                      >
                                        <div>
                                          <span className="font-bold text-slate-900 dark:text-white">
                                            {it.item_name}
                                          </span>
                                          <span className="font-mono text-slate-400 ml-1.5">
                                            ({it.item_code})
                                          </span>
                                          {it.damage_notes && (
                                            <p className="text-rose-600 dark:text-rose-400 text-[11px] mt-0.5">
                                              Catatan Kerusakan: {it.damage_notes}
                                            </p>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-3">
                                          <span
                                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                                              it.condition === 'good'
                                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                                : it.condition === 'fair'
                                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                                : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                            }`}
                                          >
                                            Kondisi: {it.condition}
                                          </span>

                                          {it.damage_charge > 0 && (
                                            <span className="font-bold font-mono text-rose-600">
                                              Denda: {formatRupiah(it.damage_charge)}
                                            </span>
                                          )}

                                          {it.needs_maintenance && (
                                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-100 dark:bg-amber-950 dark:text-amber-300 px-2 py-0.5 rounded-full">
                                              <Wrench size={10} />
                                              Perlu Servis
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
