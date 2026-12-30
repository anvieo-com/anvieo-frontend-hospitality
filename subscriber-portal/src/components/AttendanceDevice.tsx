'use client';

import { Battery, Cpu, Globe, Navigation, RadioTower, Signal, Smartphone, Wifi, type LucideIcon } from 'lucide-react';
import { deviceGroups, deviceLine, type AttendanceDevice, type DeviceIcon, type DeviceItem } from '@/lib/attendanceDevice';
import styles from './AttendanceDevice.module.css';

const ICONS: Record<DeviceIcon, LucideIcon> = {
  phone: Smartphone, system: Cpu, battery: Battery, wifi: Wifi, cellular: RadioTower, signal: Signal, ip: Globe, gps: Navigation,
};

/** Isian kosong tanpa penjelasan diringkas jadi satu baris, bukan deretan strip. */
function Items({ items }: { items: DeviceItem[] }) {
  const shown = items.filter(item => item.value || item.missing);
  const empty = items.filter(item => !item.value && !item.missing).map(item => item.label);
  return (
    <>
    {shown.length > 0 && <dl className={styles.grid}>
      {shown.map(({ label, value, icon, warn, missing }) => {
        const Icon = ICONS[icon];
        return (
          <div key={label} className={styles.item}>
            <Icon size={13} aria-hidden="true" />
            <div>
              <dt>{label}</dt>
              <dd className={value ? (warn ? styles.warn : undefined) : styles.missing}>{value ?? missing}</dd>
            </div>
          </div>
        );
      })}
    </dl>}
    {empty.length > 0 && <p className={styles.note}>Tidak tercatat: {empty.join(', ')}</p>}
    </>
  );
}

/** Kaki kartu absensi: HP saat check in dalam satu baris. Teks yang terpotong terbaca lengkap di tooltip. */
export function DeviceSummary({ device }: { device?: AttendanceDevice | null }) {
  if (!device) {
    return <div className={styles.line}><span className={styles.lineItem}><Smartphone size={12} aria-hidden="true" />Belum ada data perangkat</span></div>;
  }
  return (
    <div className={styles.line} data-keep-color>
      {deviceLine(device).map(({ label, value, icon, warn, missing }) => {
        const Icon = ICONS[icon];
        return (
          <span key={label} className={styles.lineItem} title={`${label}: ${value || missing || 'tidak tercatat'}`}>
            <Icon size={12} aria-hidden="true" />
            <span className={value ? (warn ? styles.warn : styles.lineValue) : undefined}>{value || '-'}</span>
          </span>
        );
      })}
    </div>
  );
}

export function DeviceDetails({ device }: { device: AttendanceDevice }) {
  return (
    <div data-keep-color>
      {deviceGroups(device).map(({ title, items }) => (
        <div key={title} className={styles.group}>
          <h4 className={styles.groupTitle}>{title}</h4>
          <Items items={items} />
        </div>
      ))}
    </div>
  );
}
