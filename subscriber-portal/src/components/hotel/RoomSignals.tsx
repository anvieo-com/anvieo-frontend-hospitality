'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlarmClock, AlertTriangle, Bell, BrushCleaning, CalendarClock, ClipboardCheck, Eye,
  Settings, Shirt, StickyNote, Wrench, X, type LucideIcon,
} from 'lucide-react';
import { usePermission } from '@/components/PermissionProvider';
import { roomBlockOn, type RoomBlock } from '@/lib/stayRules';
import styles from './RoomSignals.module.css';

/** Tanda dari server: `modules/hotel/room_signals.py` */
export interface RoomSignalData {
  maintenance: { number: string; status: string; priority: string; description: string; worker?: string | null; blocks_room: boolean }[];
  wake_ups: { time: string; guest_name: string; notes?: string | null }[];
  laundry_ready: { number: string; guest_name?: string | null }[];
}

export interface SignalRoom {
  room_number: string;
  room_type_name?: string;
  floor_number?: number;
  housekeeping_status: string;
  remark?: string | null;
  blocks?: RoomBlock[];
  signals?: RoomSignalData | null;
}

export interface SignalStay {
  status: string;
  guest_name: string;
  check_in_date: string;
  check_out_date: string;
  special_requests?: string | null;
}

export interface SignalMessage {
  room_number?: string;
  status: string;
  priority?: string;
  message: string;
  category?: string;
  created_by?: string;
  created_at?: string;
}

export interface SignalBlockRecord { severity: string; reason: string; start_date: string; end_date: string; reported_by?: string }

type Kind = 'blocked' | 'scheduled' | 'maintenance' | 'laundry' | 'wake' | 'note';
interface Signal { kind: Kind; icon: LucideIcon; color: string; title: string; lines: string[]; urgent?: boolean }

const COLOR = {
  red: '#dc2626', orange: '#ea580c', amber: '#d97706', green: '#16a34a',
  blue: '#2563eb', sky: '#0284c7', violet: '#7c3aed', pink: '#db2777', grey: '#94a3b8',
};

const WORK_STATUS: Record<string, string> = {
  SUBMITTED: 'belum dikerjakan', ASSIGNED: 'sudah ditugaskan', STARTED: 'sedang dikerjakan', UNCOMPLETED: 'dibuka kembali',
};
const PRIORITY: Record<string, string> = { URGENT: 'Mendesak', HIGH: 'Tinggi', NORMAL: 'Normal', LOW: 'Rendah' };

/** Empat keadaan sapu; warnanya sama dengan yang sudah dikenal petugas */
export type HkState = 'clean' | 'requested' | 'cleaning' | 'dirty';
export const hkState = (status?: string | null): HkState => {
  const value = (status || 'clean').toLowerCase();
  if (value === 'dirty') return 'dirty';
  if (value === 'cleaning' || value === 'in_progress') return 'cleaning';
  if (value === 'requested' || value === 'cleaning_requested' || value === 'touch_up') return 'requested';
  return 'clean';
};
/** Lolos pemeriksaan supervisor, termasuk "Clean and Ready for Guest" */
export const isInspectedRoom = (status?: string | null) => ['inspected', 'cr4g'].includes((status || '').toLowerCase());
/** Boleh ditempati tamu yang datang */
export const isReadyRoom = (status?: string | null) => ['clean', 'inspected', 'cr4g'].includes((status || 'clean').toLowerCase());

const HK: Record<HkState, { color: string; label: string }> = {
  clean: { color: COLOR.grey, label: 'Bersih, tidak ada pekerjaan' },
  requested: { color: COLOR.amber, label: 'Ada permintaan pembersihan' },
  cleaning: { color: COLOR.green, label: 'Sedang dibersihkan' },
  dirty: { color: COLOR.red, label: 'Kotor, perlu dibersihkan' },
};
const hkLabel = (status: string) => (status === 'touch_up' ? 'Perlu dirapikan (touch up)' : HK[hkState(status)].label);

/** Tamu yang sedang menempati kamar, atau yang datang hari ini */
export const currentStay = <T extends SignalStay>(stays: T[], today: string): T | undefined =>
  stays.find((s) => s.status === 'in_house') ||
  stays.find((s) => ['confirmed', 'reserved', 'guaranteed'].includes(s.status) &&
    s.check_in_date.slice(0, 10) <= today && s.check_out_date.slice(0, 10) > today);

/** Buang catatan yang ditulis sistem, supaya ikonnya hanya menyala untuk catatan dari orang */
const guestNote = (text?: string | null) => (text || '').replace(/\[Auto-Extended[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
const roomRemark = (text?: string | null) =>
  /^\s*\[(Buka Blokir|Auto-Unblock|Pelapor FO)/.test(text || '') ? '' : (text || '').trim();

const shortDate = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/');

export function roomSignals(room: SignalRoom, stay: SignalStay | undefined, records: SignalBlockRecord[], today: string): Signal[] {
  const out: Signal[] = [];
  const blocked = roomBlockOn(room, today);
  if (blocked) {
    const oos = blocked.severity === 'out_of_service';
    const record = records.find((r) => r.start_date.slice(0, 10) <= today);
    out.push({
      kind: 'blocked', icon: oos ? Settings : AlertTriangle, color: oos ? COLOR.orange : COLOR.red, urgent: !oos,
      title: oos ? 'Out of Service (OOS)' : 'Out of Order (OOO)',
      lines: [
        record?.reason || 'Alasannya belum dicatat.',
        record ? `Sampai ${shortDate(record.end_date)}${record.reported_by ? `, dilaporkan ${record.reported_by}` : ''}` : 'Terblokir sampai dibuka.',
      ],
    });
  }
  const coming = records.filter((r) => r.start_date.slice(0, 10) > today);
  if (coming.length) {
    out.push({
      kind: 'scheduled', icon: CalendarClock, color: COLOR.amber, title: 'Blokir terjadwal',
      lines: coming.map((r) => `${shortDate(r.start_date)} s/d ${shortDate(r.end_date)}: ${r.reason}`),
    });
  }
  const { maintenance = [], laundry_ready: laundry = [], wake_ups: calls = [] } = room.signals || {};
  if (maintenance.length) {
    const urgent = maintenance[0].priority === 'URGENT';
    out.push({
      kind: 'maintenance', icon: Wrench, color: urgent ? COLOR.red : COLOR.orange, urgent, title: 'Kerusakan (Engineering)',
      lines: maintenance.map((o) =>
        `${o.number} (${PRIORITY[o.priority] || o.priority}, ${WORK_STATUS[o.status] || o.status.toLowerCase()}${o.worker ? ` oleh ${o.worker}` : ''}): ${o.description}`),
    });
  }
  if (laundry.length) {
    out.push({
      kind: 'laundry', icon: Shirt, color: COLOR.sky, title: 'Laundry siap diantar',
      lines: laundry.map((o) => `${o.number}${o.guest_name ? `, ${o.guest_name}` : ''}`),
    });
  }
  if (calls.length) {
    out.push({
      kind: 'wake', icon: AlarmClock, color: COLOR.pink, title: 'Wake-up call hari ini',
      lines: calls.map((c) => `Pukul ${c.time}, ${c.guest_name}${c.notes ? `: ${c.notes}` : ''}`),
    });
  }
  const notes = [
    stay && guestNote(stay.special_requests) && `Permintaan ${stay.guest_name}: ${guestNote(stay.special_requests)}`,
    roomRemark(room.remark) && `Catatan kamar: ${roomRemark(room.remark)}`,
  ].filter((line): line is string => Boolean(line));
  if (notes.length) out.push({ kind: 'note', icon: StickyNote, color: COLOR.violet, title: 'Catatan tamu dan kamar', lines: notes });
  return out;
}

const isUrgentMessage = (m: SignalMessage) => m.priority === 'urgent' || m.priority === 'high';

function IconButton({ icon: Icon, color, title, urgent, onClick }: {
  icon: LucideIcon; color: string; title: string; urgent?: boolean; onClick: (e: React.MouseEvent) => void;
}) {
  return (
    <button
      type="button" data-keep-color="true" title={title} aria-label={title}
      className={`${styles.iconBtn} ${urgent ? styles.urgent : ''} ${color === COLOR.grey ? styles.quiet : ''}`} style={{ color }} onClick={onClick}
    >
      <Icon size={15} strokeWidth={2.2} />
    </button>
  );
}

/** Deretan ikon di kanan nomor kamar. Yang selalu ada (pesan, sapu, inspeksi) di ujung kanan supaya lurus antar baris. */
export function RoomSignalIcons({ room, signals, stay, messages, onInfo, onMessages, onHousekeeping, onInspect }: {
  room: SignalRoom;
  signals: Signal[];
  stay?: SignalStay;
  messages: SignalMessage[];
  onInfo: () => void;
  onMessages: () => void;
  onHousekeeping: (markDirty: boolean) => void;
  onInspect: () => void;
}) {
  const urgent = messages.some(isUrgentMessage);
  const state = hkState(room.housekeeping_status);
  const inspected = isInspectedRoom(room.housekeeping_status);
  const waiting = room.housekeeping_status === 'inspecting';
  return (
    <div className={styles.row}>
      {signals.map((s) => (
        <IconButton key={s.kind} icon={s.icon} color={s.color} urgent={s.urgent} title={`${s.title}\n${s.lines.join('\n')}`} onClick={onInfo} />
      ))}
      {(stay || messages.length > 0) && (
        <IconButton
          icon={Bell} color={messages.length ? (urgent ? COLOR.red : COLOR.blue) : COLOR.grey} urgent={urgent}
          title={messages.length
            ? `Pesan untuk resepsionis (${messages.length})\n${messages.map((m) => `${m.category || 'Pesan'}: ${m.message}`).join('\n')}`
            : `Belum ada pesan untuk ${stay?.guest_name}. Klik untuk menulis pesan.`}
          onClick={onMessages}
        />
      )}
      <IconButton
        icon={BrushCleaning} color={HK[state].color}
        title={`Housekeeping: ${hkLabel(room.housekeeping_status)}\nKlik: ubah ke tahap berikutnya (permintaan, dibersihkan, bersih)\nShift+Klik: tandai kotor`}
        onClick={(e) => onHousekeeping(e.shiftKey)}
      />
      <IconButton
        icon={inspected ? ClipboardCheck : Eye} color={inspected ? COLOR.green : waiting ? COLOR.amber : COLOR.grey}
        title={inspected ? 'Sudah diperiksa supervisor, siap ditempati' : waiting ? 'Menunggu pemeriksaan supervisor' : 'Belum diperiksa supervisor'}
        onClick={onInspect}
      />
    </div>
  );
}

const PAGES: Partial<Record<Kind, { href: string; label: string }>> = {
  maintenance: { href: '/hotel/maintenance/work-orders', label: 'Buka Work Order' },
  laundry: { href: '/hotel/laundry/undelivered', label: 'Buka daftar laundry' },
  wake: { href: '/hotel/utilities/wake-up-calls', label: 'Buka Wake-Up Call' },
};

/** Semua tanda satu kamar dengan keterangannya */
export function RoomInfoModal({ room, signals, stay, messages, onBlocks, onMessages, onClose }: {
  room: SignalRoom;
  signals: Signal[];
  stay?: SignalStay;
  messages: SignalMessage[];
  onBlocks: () => void;
  onMessages: () => void;
  onClose: () => void;
}) {
  const { isMenuVisible } = usePermission();
  const inspected = isInspectedRoom(room.housekeeping_status);
  const urgent = messages.some(isUrgentMessage);
  const rows: (Omit<Signal, 'kind'> & { key: string; action?: React.ReactNode })[] = [
    ...signals.map((s) => {
      const page = PAGES[s.kind];
      return {
        ...s, key: s.kind,
        action: s.kind === 'blocked' || s.kind === 'scheduled'
          ? <button type="button" className="erp-btn erp-btn-sm" onClick={onBlocks}>Kelola blokir</button>
          : page && isMenuVisible(page.href)
            ? <Link href={page.href} className="erp-btn erp-btn-sm">{page.label}</Link>
            : undefined,
      };
    }),
    {
      key: 'message', icon: Bell, color: urgent ? COLOR.red : messages.length ? COLOR.blue : COLOR.grey, title: 'Pesan untuk resepsionis',
      lines: messages.length
        ? messages.map((m) => `${m.category || 'Pesan'}: ${m.message}${m.created_by ? ` (${m.created_by}${m.created_at ? `, ${m.created_at}` : ''})` : ''}`)
        : ['Tidak ada pesan aktif.'],
      action: <button type="button" className="erp-btn erp-btn-sm" onClick={onMessages}>Tulis atau selesaikan</button>,
    },
    {
      key: 'hk', icon: BrushCleaning, color: HK[hkState(room.housekeeping_status)].color, title: 'Housekeeping',
      lines: [`${hkLabel(room.housekeeping_status)}. ${inspected ? 'Sudah diperiksa supervisor.' : 'Belum diperiksa supervisor.'}`],
    },
  ];
  return (
    <div className="erp-overlay" onClick={onClose}>
      <div className="erp-modal" style={{ maxWidth: 560 }} role="dialog" aria-label={`Info kamar ${room.room_number}`} onClick={(e) => e.stopPropagation()}>
        <div className="erp-modal-header">
          <div>
            <div className="erp-modal-title">Info Kamar {room.room_number}</div>
            <div className={styles.sub}>
              {room.room_type_name}, lantai {room.floor_number || 1}. {stay ? `${stay.status === 'in_house' ? 'Tamu' : 'Datang hari ini'}: ${stay.guest_name}` : 'Tidak ada tamu.'}
            </div>
          </div>
          <button type="button" className="erp-modal-close" onClick={onClose} title="Tutup"><X size={16} /></button>
        </div>
        <div className={`erp-modal-body ${styles.list}`}>
          {rows.map(({ key, icon: Icon, color, title, lines, action }) => (
            <div key={key} className={styles.item}>
              <Icon size={18} color={color} data-keep-color="true" className={styles.itemIcon} />
              <div className={styles.itemText}>
                <strong>{title}</strong>
                {lines.map((line, i) => <span key={i}>{line}</span>)}
              </div>
              {action}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Isi legenda "Ikon di Kolom Daftar Kamar" */
export const ROOM_SIGNAL_LEGEND: { icon: LucideIcon; color: string; title: string; description: string }[] = [
  { icon: AlertTriangle, color: COLOR.red, title: 'Out of Order', description: 'Rusak, tidak bisa dijual' },
  { icon: Settings, color: COLOR.orange, title: 'Out of Service', description: 'Ditutup sementara' },
  { icon: CalendarClock, color: COLOR.amber, title: 'Blokir terjadwal', description: 'Akan ditutup pada tanggal nanti' },
  { icon: Wrench, color: COLOR.orange, title: 'Kerusakan', description: 'Ada tiket engineering terbuka' },
  { icon: Wrench, color: COLOR.red, title: 'Kerusakan mendesak', description: 'Tiket engineering prioritas Urgent' },
  { icon: Shirt, color: COLOR.sky, title: 'Laundry siap', description: 'Cucian tamu tinggal diantar' },
  { icon: AlarmClock, color: COLOR.pink, title: 'Wake-up call', description: 'Tamu minta dibangunkan hari ini' },
  { icon: StickyNote, color: COLOR.violet, title: 'Catatan tamu', description: 'Permintaan khusus atau catatan kamar' },
  { icon: Bell, color: COLOR.blue, title: 'Pesan resepsionis', description: 'Ada pesan yang belum selesai' },
  { icon: Bell, color: COLOR.red, title: 'Pesan penting', description: 'Prioritas tinggi atau mendesak' },
  { icon: Bell, color: COLOR.grey, title: 'Belum ada pesan', description: 'Ada tamu, klik untuk menulis pesan' },
  { icon: BrushCleaning, color: COLOR.grey, title: 'Bersih', description: 'Tidak ada pekerjaan housekeeping' },
  { icon: BrushCleaning, color: COLOR.amber, title: 'Permintaan', description: 'Minta dibersihkan atau dirapikan' },
  { icon: BrushCleaning, color: COLOR.green, title: 'Sedang dibersihkan', description: 'Petugas sedang bekerja' },
  { icon: BrushCleaning, color: COLOR.red, title: 'Kotor', description: 'Perlu dibersihkan' },
  { icon: ClipboardCheck, color: COLOR.green, title: 'Lolos inspeksi', description: 'Siap ditempati' },
  { icon: Eye, color: COLOR.amber, title: 'Menunggu inspeksi', description: 'Selesai dibersihkan, belum diperiksa' },
  { icon: Eye, color: COLOR.grey, title: 'Belum diperiksa', description: 'Klik bila supervisor sudah memeriksa' },
];
