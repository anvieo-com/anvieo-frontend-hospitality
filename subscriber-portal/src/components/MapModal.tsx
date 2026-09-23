'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Smartphone, Cpu, Battery, Navigation, Signal, Wifi, MapPin, X, Clock, Calendar, CheckCircle2, AlertTriangle, ShieldAlert } from 'lucide-react';

interface LocationData {
  lat: number;
  lng: number;
  address?: string;
  time?: string;
  accuracy?: number;
  battery?: number;
  signal?: string;
  wifiName?: string;
  os?: string;
  device?: string;
  is_outside_radius?: boolean;
  is_fake_gps?: boolean;
  is_deep_fake?: boolean;
}

interface MapModalProps {
  isOpen: boolean;
  onClose: () => void;
  checkIn?: LocationData;
  checkOut?: LocationData;
  employeeName?: string;
  employeeNik?: string;
  employeeFoto?: string;
  attendanceDate?: string;
  shiftName?: string;
  status?: string;
  workDurationMin?: number;
  isLate?: boolean;
  lateLength?: number;
  isEarly?: boolean;
  earlyLength?: number;
}

const TILE_CACHE_NAME = 'osm-tiles-v1';
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

async function cachedFetch(url: string): Promise<string> {
  if (typeof caches === 'undefined') return url;
  try {
    const cache = await caches.open(TILE_CACHE_NAME);
    const cached = await cache.match(url);
    if (cached) return URL.createObjectURL(await cached.blob());
    const response = await fetch(url, { headers: { Accept: 'image/png' } });
    if (response.ok) cache.put(url, response.clone());
    return URL.createObjectURL(await response.blob());
  } catch {
    return url;
  }
}

function formatTime(iso?: string) {
  if (!iso) return '--:--';
  return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB';
}

function formatDate(iso?: string) {
  if (!iso) return '-';
  return new Date(iso).toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
}

function formatDateTime(iso?: string) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' WIB';
}

function getDuration(inTime?: string, outTime?: string, workDurationMin?: number) {
  if (workDurationMin != null && workDurationMin > 0) {
    const h = Math.floor(workDurationMin / 60);
    const m = workDurationMin % 60;
    return `${h}j ${m}m`;
  }
  if (!inTime) return '-';
  if (!outTime) {
    const diff = Date.now() - new Date(inTime).getTime();
    if (diff > 0 && diff < 24 * 3600 * 1000) {
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      return `${h}j ${m}m (Berjalan)`;
    }
    return 'Belum Check Out';
  }
  const diff = new Date(outTime).getTime() - new Date(inTime).getTime();
  if (diff <= 0) return '0j 0m';
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return `${h}j ${m}m`;
}

function Row({ label, value, color, icon }: { label: string; value: string; color?: string; icon?: React.ReactNode }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 2,
      padding: '5px 8px',
      background: 'var(--surface-hover, #f8fafc)',
      borderRadius: 6,
      border: '1px solid var(--border, #f1f5f9)',
      marginBottom: 4,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        {icon}
        <span style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-sub, #64748b)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</span>
      </div>
      <span style={{ fontSize: 11, fontWeight: 700, color: color || 'var(--text-main, #0f172a)', paddingLeft: icon ? 17 : 0, wordBreak: 'break-word' }}>{value}</span>
    </div>
  );
}

function Badge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 3,
      padding: '2px 8px', borderRadius: 4, fontSize: 9.5, fontWeight: 800,
      background: bg, color, border: `1px solid ${color}30`,
    }}>
      {label}
    </span>
  );
}

function Section({ title, color, dotColor, children }: { title: string; color: string; dotColor: string; children: React.ReactNode }) {
  return (
    <div style={{ background: 'var(--surface, #ffffff)', border: '1px solid var(--border, #e2e8f0)', borderRadius: 10, overflow: 'hidden' }}>
      <div style={{ padding: '7px 12px', borderBottom: '1px solid var(--border, #f1f5f9)', display: 'flex', alignItems: 'center', gap: 6, background: 'var(--surface-hover, #fafbfc)' }}>
        <span style={{ width: 7, height: 7, borderRadius: '50%', background: dotColor, display: 'inline-block' }} />
        <span style={{ fontSize: 11, fontWeight: 800, color, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{title}</span>
      </div>
      <div style={{ padding: '8px 10px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {children}
      </div>
    </div>
  );
}

function DeviceInfo({ data }: { data: LocationData }) {
  const hasAny = data.os || data.device || data.wifiName || data.battery != null || data.accuracy != null || data.signal;
  if (!hasAny) return null;

  const items: { label: string; value: string; color?: string; icon: React.ReactNode }[] = [];
  if (data.os) items.push({ label: 'OS', value: data.os, icon: <Cpu size={12} color="#6366f1" /> });
  if (data.device) items.push({ label: 'Device', value: data.device, icon: <Smartphone size={12} color="#3b82f6" /> });
  if (data.battery != null) items.push({ 
    label: 'Baterai', 
    value: `${data.battery}%`, 
    color: data.battery < 20 ? '#dc2626' : '#166534',
    icon: <Battery size={12} color={data.battery < 20 ? '#dc2626' : '#16a34a'} />
  });
  if (data.accuracy != null) items.push({ 
    label: 'Akurasi GPS', 
    value: `±${data.accuracy.toFixed(1)}m`, 
    color: data.accuracy > 50 ? '#dc2626' : '#166534',
    icon: <Navigation size={12} color="#0891b2" />
  });
  if (data.signal) items.push({ label: 'Sinyal', value: data.signal, icon: <Signal size={12} color="#8b5cf6" /> });
  if (data.wifiName) items.push({ label: 'WiFi / Data', value: data.wifiName, icon: <Wifi size={12} color="#0d9488" /> });

  return (
    <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid var(--border, #e2e8f0)', display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ fontSize: 9.5, fontWeight: 800, color: 'var(--text-sub, #64748b)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 2 }}>
        Detail Perangkat
      </div>
      {items.map((item, i) => (
        <div key={i} style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          padding: '5px 8px',
          background: 'var(--surface-hover, #f8fafc)',
          borderRadius: 6,
          border: '1px solid var(--border, #f1f5f9)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            {item.icon}
            <span style={{
              fontSize: 9.5,
              fontWeight: 700,
              color: 'var(--text-sub, #64748b)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}>
              {item.label}
            </span>
          </div>
          <div style={{
            fontSize: 11,
            fontWeight: 700,
            color: item.color || 'var(--text-main, #0f172a)',
            paddingLeft: 17,
            wordBreak: 'break-word',
          }}>
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function MapModal({
  isOpen,
  onClose,
  checkIn,
  checkOut,
  employeeName,
  employeeNik,
  employeeFoto,
  attendanceDate,
  shiftName,
  status,
  workDurationMin,
  isLate,
  lateLength,
  isEarly,
  earlyLength,
}: MapModalProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!isOpen || !mapRef.current || mapInstanceRef.current) return;

    const init = async () => {
      const L = (await import('leaflet')).default;
      await import('leaflet/dist/leaflet.css');

      const points: { lat: number; lng: number; label: string; color: string; time?: string }[] = [];

      if (checkIn?.lat && checkIn?.lng) {
        points.push({ lat: checkIn.lat, lng: checkIn.lng, label: 'Check In', color: '#16a34a', time: checkIn.time });
      }
      if (checkOut?.lat && checkOut?.lng) {
        points.push({ lat: checkOut.lat, lng: checkOut.lng, label: 'Check Out', color: '#dc2626', time: checkOut.time });
      }

      if (points.length === 0) return;

      const center: [number, number] = [points[0].lat, points[0].lng];
      const map = L.map(mapRef.current!, { zoomControl: true }).setView(center, 16);
      mapInstanceRef.current = map;

      const TileLayerCached = L.TileLayer.extend({
        createTile: function (coords: any, done: any) {
          const tile = document.createElement('img');
          const url = this.getTileUrl(coords);
          tile.alt = '';
          tile.setAttribute('role', 'presentation');

          cachedFetch(url).then((blobUrl) => {
            tile.onload = () => {
              if (blobUrl.startsWith('blob:')) URL.revokeObjectURL(blobUrl);
              done(null, tile);
            };
            tile.onerror = () => done(null, tile);
            tile.src = blobUrl;
          });

          return tile;
        }
      });

      new (TileLayerCached as any)(TILE_URL, {
        attribution: ATTRIBUTION,
        maxZoom: 19,
        minZoom: 5,
      }).addTo(map);

      for (const p of points) {
        const icon = L.divIcon({
          className: '',
          html: `<div style="
            background:${p.color};
            width:30px;height:30px;
            border-radius:50%;
            border:3px solid white;
            box-shadow:0 2px 8px rgba(0,0,0,0.35);
            display:flex;align-items:center;justify-content:center;
          "><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            ${p.label === 'Check In'
              ? '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/>'
              : '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>'}
          </svg></div>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        });

        L.marker([p.lat, p.lng], { icon })
          .addTo(map)
          .bindPopup(`
            <div style="font-family:Inter,sans-serif;font-size:12px;line-height:1.6;padding:4px">
              <b style="color:${p.color};font-size:13px">${p.label}</b><br/>
              ${employeeName ? `<b>${employeeName}</b><br/>` : ''}
              ${p.time ? `${new Date(p.time).toLocaleString('id-ID')} WIB<br/>` : ''}
              <span style="color:#64748b;font-size:11px">${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}</span>
            </div>
          `)
          .openPopup();
      }

      if (points.length > 1) {
        L.polyline(points.map(p => [p.lat, p.lng]), {
          color: '#2563eb', weight: 3, dashArray: '8 6', opacity: 0.7
        }).addTo(map);
        map.fitBounds(L.latLngBounds(points.map(p => [p.lat, p.lng])).pad(0.3));
      }

      setLoaded(true);
    };

    init();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        setLoaded(false);
      }
    };
  }, [isOpen, checkIn, checkOut, employeeName]);

  if (!isOpen) return null;

  const hasPoints = (checkIn?.lat && checkIn?.lng) || (checkOut?.lat && checkOut?.lng);

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
    }} onClick={onClose}>
      <div style={{
        background: 'var(--surface, #ffffff)', borderRadius: '14px', width: '96vw', maxWidth: '1440px',
        height: '88vh', maxHeight: '860px', display: 'flex', flexDirection: 'column',
        overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.4)',
        border: '1px solid var(--border, #e2e8f0)',
      }} onClick={e => e.stopPropagation()}>

        {/* ── HEADER ── */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '12px 20px', borderBottom: '1px solid var(--border, #e2e8f0)', flexShrink: 0, gap: 12,
          background: 'var(--surface, #ffffff)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {employeeFoto ? (
              <img
                src={employeeFoto}
                alt={employeeName || 'Foto'}
                style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border, #e2e8f0)', flexShrink: 0 }}
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
            ) : (
              <div style={{
                width: 42, height: 42, borderRadius: '50%', background: 'var(--surface-hover, #e2e8f0)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16, fontWeight: 800, color: 'var(--text-sub, #64748b)', flexShrink: 0,
              }}>
                {employeeName?.charAt(0)?.toUpperCase() || '?'}
              </div>
            )}
            <div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>
                {employeeName || 'Lokasi Absensi'}
              </h3>
              <div style={{ display: 'flex', gap: 10, marginTop: 2, flexWrap: 'wrap', alignItems: 'center' }}>
                {employeeNik && <span style={{ fontSize: 10.5, color: 'var(--text-sub, #64748b)', fontWeight: 600 }}>NIK: {employeeNik}</span>}
                {attendanceDate && <span style={{ fontSize: 10.5, color: 'var(--text-sub, #64748b)' }}>{formatDate(attendanceDate)}</span>}
                {shiftName && <span style={{ fontSize: 10.5, color: 'var(--brand, #2563eb)', fontWeight: 700 }}>{shiftName}</span>}
                {status && (() => {
                  const s = status.toLowerCase();
                  const isGreen = s === 'approved' || s === 'present';
                  const isYellow = s === 'pending';
                  return (
                    <Badge
                      label={status}
                      color={isGreen ? '#166534' : isYellow ? '#854d0e' : '#991b1b'}
                      bg={isGreen ? '#dcfce7' : isYellow ? '#fef9c3' : '#fee2e2'}
                    />
                  );
                })()}
              </div>
            </div>
          </div>
          <button onClick={onClose} style={{
            background: 'var(--surface-hover, #f1f5f9)', border: '1px solid var(--border, #e2e8f0)', borderRadius: '8px',
            width: 32, height: 32, cursor: 'pointer', display: 'flex',
            alignItems: 'center', justifyContent: 'center', fontSize: '18px', color: 'var(--text-sub, #64748b)', flexShrink: 0,
          }}>
            <X size={16} />
          </button>
        </div>

        {/* ── BODY: MAP + SIDEBAR ── */}
        <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

          {/* MAP */}
          <div style={{ flex: 1, position: 'relative', minWidth: 0 }}>
            {hasPoints ? (
              <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
            ) : (
              <div style={{
                width: '100%', height: '100%', display: 'flex', alignItems: 'center',
                justifyContent: 'center', color: 'var(--text-faint, #94a3b8)', fontSize: 14, fontWeight: 600,
                flexDirection: 'column', gap: 8,
              }}>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                Koordinat GPS tidak tersedia
              </div>
            )}
          </div>

          {/* SIDEBAR */}
          <div style={{
            width: 400, minWidth: 400, borderLeft: '1px solid var(--border, #e2e8f0)',
            overflowY: 'auto', padding: '14px', display: 'flex', flexDirection: 'column', gap: 10,
            background: 'var(--bg, #f8fafc)',
          }}>

            {/* CHECK IN */}
            {checkIn?.lat && checkIn?.lng ? (
              <Section title="Check In" color="#16a34a" dotColor="#16a34a">
                <Row label="Waktu" value={formatTime(checkIn.time)} icon={<Clock size={12} color="#16a34a" />} />
                <Row label="Tanggal" value={formatDateTime(checkIn.time)} icon={<Calendar size={12} color="#16a34a" />} />
                <Row label="Koordinat" value={`${checkIn.lat.toFixed(6)}, ${checkIn.lng.toFixed(6)}`} icon={<MapPin size={12} color="#16a34a" />} />
                {checkIn.address && <Row label="Lokasi / Alamat" value={checkIn.address} icon={<MapPin size={12} color="#16a34a" />} />}
                <DeviceInfo data={checkIn} />
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
                  {isLate && <Badge label={`Terlambat ${lateLength || 0}m`} color="#dc2626" bg="#fee2e2" />}
                  {checkIn.is_outside_radius && <Badge label="Di Luar Radius" color="#991b1b" bg="#fee2e2" />}
                  {checkIn.is_fake_gps && <Badge label="Fake GPS" color="#991b1b" bg="#fee2e2" />}
                  {checkIn.is_deep_fake && <Badge label="Deep Fake" color="#991b1b" bg="#fee2e2" />}
                </div>
              </Section>
            ) : (
              <Section title="Check In" color="#94a3b8" dotColor="#cbd5e1">
                <div style={{ padding: '8px 0', textAlign: 'center', fontSize: 11, color: 'var(--text-sub, #94a3b8)', fontWeight: 600 }}>Belum check in</div>
              </Section>
            )}

            {/* CHECK OUT */}
            {checkOut?.lat && checkOut?.lng ? (
              <Section title="Check Out" color="#dc2626" dotColor="#dc2626">
                <Row label="Waktu" value={formatTime(checkOut.time)} icon={<Clock size={12} color="#dc2626" />} />
                <Row label="Tanggal" value={formatDateTime(checkOut.time)} icon={<Calendar size={12} color="#dc2626" />} />
                <Row label="Koordinat" value={`${checkOut.lat.toFixed(6)}, ${checkOut.lng.toFixed(6)}`} icon={<MapPin size={12} color="#dc2626" />} />
                {checkOut.address && <Row label="Lokasi / Alamat" value={checkOut.address} icon={<MapPin size={12} color="#dc2626" />} />}
                <DeviceInfo data={checkOut} />
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
                  {isEarly && <Badge label={`Pulang Cepat ${earlyLength || 0}m`} color="#c2410c" bg="#fff7ed" />}
                  {checkOut.is_outside_radius && <Badge label="Di Luar Radius" color="#991b1b" bg="#fee2e2" />}
                  {checkOut.is_fake_gps && <Badge label="Fake GPS" color="#991b1b" bg="#fee2e2" />}
                  {checkOut.is_deep_fake && <Badge label="Deep Fake" color="#991b1b" bg="#fee2e2" />}
                </div>
              </Section>
            ) : (
              <Section title="Check Out" color="#94a3b8" dotColor="#cbd5e1">
                <div style={{ padding: '8px 0', textAlign: 'center', fontSize: 11, color: 'var(--text-sub, #94a3b8)', fontWeight: 600 }}>Belum check out</div>
              </Section>
            )}

            {/* DURATION */}
            {checkIn?.time && (
              <div style={{ background: 'var(--surface, #ffffff)', border: '1px solid var(--border, #bfdbfe)', borderRadius: 10, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--brand, #1e40af)', textTransform: 'uppercase' }}>Durasi Jam Kerja</span>
                  <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main, #1e3a8a)' }}>
                    {getDuration(checkIn.time, checkOut?.time, workDurationMin)}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {isLate && <Badge label={`Terlambat ${lateLength || 0}m`} color="#dc2626" bg="#fee2e2" />}
                  {isEarly && <Badge label={`Pulang Cepat ${earlyLength || 0}m`} color="#c2410c" bg="#fff7ed" />}
                  {!isLate && !isEarly && checkIn.time && <Badge label="Tepat Waktu" color="#166534" bg="#dcfce7" />}
                </div>
              </div>
            )}

            {/* DISTANCE */}
            {checkIn?.lat && checkOut?.lat && checkIn?.lng && checkOut?.lng && (
              <div style={{ background: 'var(--surface, #ffffff)', border: '1px solid var(--border, #e2e8f0)', borderRadius: 10, padding: '10px 12px' }}>
                <div style={{ fontSize: 9.5, fontWeight: 800, color: 'var(--text-sub, #64748b)', textTransform: 'uppercase', marginBottom: 4 }}>Jarak Check In → Check Out</div>
                {(() => {
                  const R = 6371e3;
                  const toRad = (d: number) => d * Math.PI / 180;
                  const dLat = toRad(checkOut.lat - checkIn.lat);
                  const dLng = toRad(checkOut.lng - checkIn.lng);
                  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(checkIn.lat)) * Math.cos(toRad(checkOut.lat)) * Math.sin(dLng / 2) ** 2;
                  const d = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
                  return <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main, #0f172a)' }}>{d < 1000 ? `${d.toFixed(0)}m` : `${(d / 1000).toFixed(2)}km`}</span>;
                })()}
              </div>
            )}
          </div>
        </div>

        {/* ── FOOTER ── */}
        <div style={{
          padding: '8px 20px', borderTop: '1px solid var(--border, #e2e8f0)', flexShrink: 0,
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: 'var(--surface, #ffffff)',
        }}>
          <span style={{ fontSize: 9.5, color: 'var(--text-faint, #94a3b8)' }}>
            {ATTRIBUTION.replace(/<[^>]*>/g, '')}
          </span>
        </div>
      </div>
    </div>
  );
}
