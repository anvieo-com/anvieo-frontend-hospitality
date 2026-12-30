'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Map as LeafletMap, TileLayer } from 'leaflet';
import { Avatar } from '@/app/mobile-app/components/Avatar';
import styles from '@/app/hrm/absensi/absensi.module.css';
import { ATTENDANCE_MAP_TILES } from '@/lib/localAssets';

const LAYERS = { satellite: 'Satelit', normal: 'Normal' } as const;
type Layer = keyof typeof LAYERS;

export interface AttendancePoint { lat: number; lng: number; radius_meters: number }

/** Posisi karyawan (avatar) terhadap titik absen dan radiusnya. Hanya untuk dilihat. */
export default function AttendanceLocationMap({ lat, lng, point, outside, name, photo }: {
  lat: number; lng: number; point: AttendancePoint | null; outside: boolean; name: string; photo?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap>(null);
  const tilesRef = useRef<Record<Layer, TileLayer>>(null);
  const [pin, setPin] = useState<HTMLElement | null>(null);
  const [layer, setLayer] = useState<Layer>('satellite');

  const pointLat = point?.lat, pointLng = point?.lng, radius = point?.radius_meters;
  useEffect(() => {
    let cancelled = false;
    let observer: ResizeObserver | undefined;
    (async () => {
      const L = await import('leaflet');
      await import('leaflet/dist/leaflet.css');
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, { scrollWheelZoom: false });
      const { satellite, normal } = ATTENDANCE_MAP_TILES;
      tilesRef.current = { satellite: L.tileLayer(satellite.url, satellite.options), normal: L.tileLayer(normal.url, normal.options) };
      const bounds = L.latLngBounds([[lat, lng]]);

      if (pointLat !== undefined && pointLng !== undefined) {
        const color = outside ? '#ef4444' : '#22c55e';
        const area = L.latLng(pointLat, pointLng).toBounds((radius ?? 0) * 2);
        bounds.extend(area);
        L.circle([pointLat, pointLng], { radius: radius ?? 0, color, weight: 2, fillOpacity: 0.2, interactive: false }).addTo(map);
        L.polyline([[pointLat, pointLng], [lat, lng]], { color, weight: 2, dashArray: '6 6', interactive: false }).addTo(map);
        L.circleMarker([pointLat, pointLng], { radius: 6, color: '#ffffff', weight: 2, fillColor: '#2563eb', fillOpacity: 1, interactive: false }).addTo(map);
      }

      const element = document.createElement('div');
      L.marker([lat, lng], {
        icon: L.divIcon({ html: element, className: '', iconSize: [40, 40], iconAnchor: [20, 20] }), interactive: false, keyboard: false,
      }).addTo(map);
      const fit = () => { map.invalidateSize(); map.fitBounds(bounds, { padding: [36, 36], maxZoom: 18, animate: false }); };
      fit();
      // Panelnya bergeser masuk, jadi ukuran peta baru pasti setelah tata letaknya selesai.
      observer = new ResizeObserver(fit);
      observer.observe(containerRef.current);
      mapRef.current = map;
      setPin(element);
    })();
    return () => {
      cancelled = true;
      observer?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      tilesRef.current = null;
      setPin(null);
    };
  }, [lat, lng, pointLat, pointLng, radius, outside]);

  useEffect(() => {
    const map = mapRef.current, tiles = tilesRef.current;
    if (!pin || !map || !tiles) return;
    for (const key of Object.keys(LAYERS) as Layer[]) {
      if (key === layer) tiles[key].addTo(map);
      else tiles[key].remove();
    }
  }, [pin, layer]);

  return (
    <div className={styles.mapFrame} style={{ height: 300, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', isolation: 'isolate' }}>
      <div ref={containerRef} role="img" aria-label={`Peta lokasi ${name}`} style={{ width: '100%', height: '100%', zIndex: 1 }} />
      <div className={styles.mapLayers} role="group" aria-label="Jenis peta">
        {(Object.keys(LAYERS) as Layer[]).map(key => (
          <button key={key} type="button" className={styles.mapTextButton} aria-pressed={layer === key}
            data-keep-color={layer === key ? '' : undefined} onClick={() => setLayer(key)}>{LAYERS[key]}</button>
        ))}
      </div>
      {pin && createPortal(
        <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#ffffff', padding: 2, boxShadow: '0 2px 8px rgba(0,0,0,0.45)' }}>
          <Avatar name={name} photo={photo} size={36} />
        </div>, pin)}
    </div>
  );
}
