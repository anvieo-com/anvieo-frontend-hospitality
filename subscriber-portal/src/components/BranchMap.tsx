'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

// Batas zona waktu geografis Indonesia secara offline dan cepat
export function lookupTimezone(lat: number, lng: number): string {
  // Indonesia Barat (WIB): Bujur < 115.0
  // Indonesia Tengah (WITA): 115.0 <= Bujur <= 134.0
  // Indonesia Timur (WIT): Bujur > 134.0
  if (lng > 134.0) {
    return "Asia/Jayapura";
  } else if (lng >= 115.0) {
    return "Asia/Makassar";
  } else {
    return "Asia/Jakarta";
  }
}

interface BranchMapProps {
  latitude?: number;
  longitude?: number;
  timezone?: string;
  onLocationChange: (lat: number, lng: number, tz: string) => void;
}

export default function BranchMap({
  latitude,
  longitude,
  timezone,
  onLocationChange
}: BranchMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null); // bertipe 'any' agar tidak konflik dengan tipe leaflet yang diimpor secara dinamis
  const isUpdatingFromMap = useRef<boolean>(false);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Default ke Jakarta pusat jika kosong
  const defaultLat = latitude ?? -6.2088;
  const defaultLng = longitude ?? 106.8456;

  useEffect(() => {
    let isUnmounted = false;
    if (typeof window === 'undefined' || !mapContainerRef.current || mapRef.current) return;

    // Memuat modul Leaflet secara dinamis hanya pada client-side untuk mencegah "window is not defined" saat build Next.js
    Promise.all([
      import('leaflet'),
      import('leaflet/dist/leaflet.css')
    ]).then(([leafletMod]) => {
      if (isUnmounted) return;

      const L = leafletMod.default;
      const container = mapContainerRef.current;

      // Cegah inisialisasi ganda jika container sudah dipasangkan Leaflet map sebelumnya
      if (!container || (container as any)._leaflet_id) {
        return;
      }

      // Inisialisasi Map Leaflet
      const map = L.map(container, {
        center: [defaultLat, defaultLng],
        zoom: 19,
        zoomControl: true,
        attributionControl: true
      });

      mapRef.current = map;

      // Gunakan proxy tile lokal kita /api/tiles/{z}/{x}/{y} !
      L.tileLayer('/api/tiles/{z}/{x}/{y}', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);

      setMapLoaded(true);

      // Event ketika peta bergeser (pan / drag)
      map.on('move', () => {
        const center = map.getCenter();
        const tz = lookupTimezone(center.lat, center.lng);
        
        isUpdatingFromMap.current = true;
        onLocationChange(
          parseFloat(center.lat.toFixed(6)),
          parseFloat(center.lng.toFixed(6)),
          tz
        );
        
        setTimeout(() => {
          isUpdatingFromMap.current = false;
        }, 50);
      });
    }).catch(err => {
      console.error("Gagal memuat modul Leaflet secara dinamis:", err);
    });

    return () => {
      isUnmounted = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update peta jika ada perubahan koordinat dari input form manual
  useEffect(() => {
    if (typeof window === 'undefined' || !mapRef.current || isUpdatingFromMap.current) return;

    const currentCenter = mapRef.current.getCenter();
    const targetLat = latitude ?? -6.2088;
    const targetLng = longitude ?? 106.8456;

    if (Math.abs(currentCenter.lat - targetLat) > 0.0001 || Math.abs(currentCenter.lng - targetLng) > 0.0001) {
      mapRef.current.setView([targetLat, targetLng], mapRef.current.getZoom());
    }
  }, [latitude, longitude]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)' }}>
      {!mapLoaded && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          background: '#f8fafc', zIndex: 10, gap: 12
        }}>
          <Loader2 className="erp-spin" size={24} style={{ color: 'var(--brand)' }} />
          <span style={{ fontSize: 12, color: 'var(--text-sub)' }}>Inisialisasi Peta Lokasi...</span>
        </div>
      )}

      {/* Kontainer Leaflet Map */}
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

      {/* Floating Center Pin (Crosshair Style) */}
      {mapLoaded && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -100%)',
          pointerEvents: 'none',
          zIndex: 1000,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}>
          {/* Custom Pin Kepala Bulat Premium */}
          <div style={{
            width: 14,
            height: 14,
            borderRadius: '50%',
            background: 'var(--brand)',
            border: '2px solid white',
            boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
            transform: 'translateY(2px)'
          }} />
          
          {/* Garis Pin Menunjuk Pusat */}
          <div style={{
            width: 2,
            height: 20,
            background: 'var(--brand)',
            boxShadow: '1px 0 2px rgba(0,0,0,0.2)'
          }} />

          {/* Bayangan kecil di dasar pin */}
          <div style={{
            width: 6,
            height: 2,
            background: 'rgba(0,0,0,0.3)',
            borderRadius: '50%',
            transform: 'translateY(-1px)'
          }} />
        </div>
      )}
    </div>
  );
}
