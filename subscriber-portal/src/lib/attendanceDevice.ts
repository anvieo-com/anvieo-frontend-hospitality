/** Data HP saat absen (`clock_in_device` / `clock_out_device` dari backend) menjadi label yang bisa dibaca. */
export interface AttendanceDevice {
  device?: string;
  device_name?: string;
  device_id?: string;
  os?: string;
  os_version?: string;
  app_version?: string;
  battery?: number;
  gps_accuracy?: number;
  network_type?: string;
  wifi_ssid?: string;
  wifi_bssid?: string;
  ip_address?: string;
  signal_name?: string;
  signal_strength?: number;
  device_diagnostics?: {
    captured_at?: string;
    physical_device?: boolean;
    battery_state?: string;
    battery_temperature_celsius?: number;
    power_save_mode?: boolean;
    transports?: string[];
    internet_validated?: boolean;
    captive_portal?: boolean;
    metered?: boolean;
    downstream_kbps?: number;
    upstream_kbps?: number;
    wifi_link_speed_mbps?: number;
    wifi_frequency_mhz?: number;
    cellular_operator?: string;
    cellular_network_type?: string;
    signal_source?: string;
    signal_level?: number;
    location_enabled?: boolean;
    location_permission?: string;
    location_precision?: string;
  };
}

export type DeviceIcon = 'phone' | 'system' | 'battery' | 'wifi' | 'cellular' | 'signal' | 'ip' | 'gps';
export interface DeviceItem { label: string; value?: string; icon: DeviceIcon; warn?: boolean; missing?: string }
export interface DeviceGroup { title: string; items: DeviceItem[] }

const BATTERY_STATES: Record<string, string> = { charging: 'mengisi daya', full: 'penuh', discharging: 'tidak diisi', not_charging: 'tidak diisi' };
const LOCATION_PERMISSIONS: Record<string, string> = { always: 'Selalu', whileInUse: 'Saat aplikasi dipakai', denied: 'Ditolak', deniedForever: 'Ditolak permanen' };
const SIGNAL_LEVELS = ['Sangat lemah', 'Lemah', 'Sedang', 'Kuat', 'Sangat kuat'];
const WEAK = 1;

const number = (value: number, digits = 0) => value.toLocaleString('id-ID', { maximumFractionDigits: digits });
const yesNo = (value?: boolean) => value === undefined ? undefined : value ? 'Ya' : 'Tidak';
const speed = (kbps?: number) => kbps === undefined ? undefined : kbps >= 1000 ? `${number(kbps / 1000, 1)} Mbps` : `${number(kbps)} kbps`;

function signalLevel(device: AttendanceDevice, onWifi: boolean): number | undefined {
  const level = device.device_diagnostics?.signal_level;
  if (level !== undefined) return level;
  const dbm = device.signal_strength;
  // Ambang ini hanya berlaku untuk WiFi; dBm seluler berbeda artinya di tiap jenis jaringan.
  if (dbm === undefined || !onWifi) return undefined;
  return dbm >= -55 ? 4 : dbm >= -67 ? 3 : dbm >= -75 ? 2 : dbm >= -85 ? 1 : 0;
}

function parts(device: AttendanceDevice) {
  const more = device.device_diagnostics ?? {};
  const onWifi = !!device.wifi_ssid || /wi-?fi/i.test(device.network_type ?? device.signal_name ?? '');
  const isIphone = /ios/i.test(device.os ?? '');
  const level = signalLevel(device, onWifi);
  const signal = [device.signal_strength !== undefined && `${device.signal_strength} dBm`, level !== undefined && SIGNAL_LEVELS[level]].filter(Boolean).join(' · ');
  const unread = isIphone ? 'Tidak terbaca di iPhone' : undefined;

  const items = {
    phone: { label: 'HP', value: device.device_name && device.device && !device.device_name.includes(device.device) ? `${device.device_name} (${device.device})` : device.device_name || device.device, icon: 'phone' },
    system: { label: 'Sistem', value: device.os_version || device.os, icon: 'system' },
    app: { label: 'Versi aplikasi', value: device.app_version, icon: 'system' },
    battery: {
      label: 'Baterai', icon: 'battery', warn: device.battery !== undefined && device.battery < 20,
      value: [device.battery !== undefined && `${device.battery}%`, BATTERY_STATES[more.battery_state ?? '']].filter(Boolean).join(' · ') || undefined,
    },
    network: { label: 'Jaringan', value: device.network_type || device.signal_name, icon: onWifi ? 'wifi' : 'cellular' },
    name: onWifi
      ? { label: 'Nama WiFi / hotspot', value: device.wifi_ssid, icon: 'wifi', missing: unread }
      : { label: 'Operator', value: more.cellular_operator, icon: 'cellular', missing: unread },
    signal: { label: 'Sinyal', value: signal || undefined, icon: 'signal', warn: level !== undefined && level <= WEAK, missing: unread },
    ip: { label: 'Alamat IP lokal', value: device.ip_address, icon: 'ip' },
    gps: { label: 'Akurasi GPS', value: device.gps_accuracy === undefined ? undefined : `± ${number(device.gps_accuracy, 1)} m`, icon: 'gps', warn: (device.gps_accuracy ?? 0) > 50 },
  } satisfies Record<string, DeviceItem>;
  return { items, more, onWifi };
}

/** Satu baris di kartu absensi; rincian lengkapnya ada di slider peta. */
export function deviceLine(device: AttendanceDevice): DeviceItem[] {
  const { items, onWifi } = parts(device);
  const { os = '', os_version: version = '' } = device;
  const system = version.toLowerCase().includes(os.toLowerCase()) ? version : `${os} ${version}`.trim();
  return [
    items.phone,
    { ...items.system, value: system && system[0].toUpperCase() + system.slice(1) },
    items.gps,
    items.battery,
    onWifi && device.wifi_ssid ? items.name : items.network,
    { ...items.signal, value: device.signal_strength === undefined ? items.signal.value : `${device.signal_strength} dBm` },
  ];
}

/** Semua yang tercatat, untuk slider peta. */
export function deviceGroups(device: AttendanceDevice): DeviceGroup[] {
  const { items, more, onWifi } = parts(device);
  const frequency = more.wifi_frequency_mhz;
  const extra = (label: string, value: string | undefined, icon: DeviceIcon, warn = false): DeviceItem => ({ label, value, icon, warn });
  const recorded = (list: DeviceItem[]) => list.filter(item => item.value);
  return [
    { title: 'Perangkat', items: [items.phone, items.system, items.app, ...recorded([
      extra('HP asli', more.physical_device === false ? 'Bukan, emulator' : yesNo(more.physical_device), 'phone', more.physical_device === false),
    ])] },
    { title: 'Baterai', items: [items.battery, ...recorded([
      extra('Suhu baterai', more.battery_temperature_celsius === undefined ? undefined : `${number(more.battery_temperature_celsius, 1)} °C`, 'battery', (more.battery_temperature_celsius ?? 0) >= 45),
      extra('Mode hemat daya', yesNo(more.power_save_mode), 'battery'),
    ])] },
    { title: 'Jaringan', items: [items.network, items.name, items.signal, items.ip, ...recorded([
      extra('Alamat router WiFi (BSSID)', device.wifi_bssid, 'wifi'),
      extra('Frekuensi WiFi', frequency === undefined ? undefined : `${frequency < 3000 ? '2,4' : frequency < 5925 ? '5' : '6'} GHz (${frequency} MHz)`, 'wifi'),
      extra('Kecepatan sambungan WiFi', more.wifi_link_speed_mbps === undefined ? undefined : `${number(more.wifi_link_speed_mbps)} Mbps`, 'wifi'),
      extra('Jaringan seluler', onWifi ? undefined : more.cellular_network_type, 'cellular'),
      extra('Perkiraan unduh', speed(more.downstream_kbps), 'signal'),
      extra('Perkiraan unggah', speed(more.upstream_kbps), 'signal'),
      extra('Internet tersambung', yesNo(more.internet_validated), 'signal', more.internet_validated === false),
      extra('Perlu login jaringan', yesNo(more.captive_portal), 'wifi'),
      extra('Kuota terbatas', yesNo(more.metered), 'signal'),
      extra('VPN', more.transports ? yesNo(more.transports.includes('vpn')) : undefined, 'ip', !!more.transports?.includes('vpn')),
    ])] },
    { title: 'Lokasi', items: [items.gps, ...recorded([
      extra('GPS menyala', yesNo(more.location_enabled), 'gps', more.location_enabled === false),
      extra('Izin lokasi', more.location_permission && (LOCATION_PERMISSIONS[more.location_permission] ?? more.location_permission), 'gps'),
      extra('Ketelitian lokasi', more.location_precision && ({ precise: 'Tepat', reduced: 'Perkiraan' }[more.location_precision] ?? more.location_precision), 'gps', more.location_precision === 'reduced'),
    ])] },
  ];
}
