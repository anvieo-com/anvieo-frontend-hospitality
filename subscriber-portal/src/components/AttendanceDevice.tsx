'use client';

import { Battery, Cpu, Globe, LogIn, LogOut, Navigation, RadioTower, Signal, Smartphone, Wifi, type LucideIcon } from 'lucide-react';
import { deviceGroups, deviceSummary, type AttendanceDevice, type DeviceIcon, type DeviceItem } from '@/lib/attendanceDevice';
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

/** Kaki kartu absensi: data HP saat masuk dan, bila sudah, saat pulang. */
export function DeviceSummary({ checkIn, checkOut }: { checkIn?: AttendanceDevice | null; checkOut?: AttendanceDevice | null }) {
  const sides = [
    { title: 'Perangkat saat check in', Icon: LogIn, device: checkIn },
    { title: 'Perangkat saat check out', Icon: LogOut, device: checkOut },
  ].filter(side => side.device);
  return (
    <div className={styles.summary} data-keep-color>
      {sides.length === 0 && <div className={styles.sideTitle}><Smartphone size={12} aria-hidden="true" />Belum ada data perangkat</div>}
      {sides.map(({ title, Icon, device }) => (
        <div key={title} className={styles.side}>
          <div className={styles.sideTitle}><Icon size={12} aria-hidden="true" />{title}</div>
          <Items items={deviceSummary(device!)} />
        </div>
      ))}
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
