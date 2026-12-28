'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MAP_TILE_URL, MAP_ATTRIBUTION, MAP_MARKER_ASSETS } from '@/lib/localAssets';

interface MapViewProps {
  latitude?: number;
  longitude?: number;
  address?: string;
  name?: string;
  height?: number;
}

export default function MapView({ latitude, longitude, address, name, height = 400 }: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !mapRef.current) return;

    let cancelled = false;
    const initMap = async () => {
      const [L] = await Promise.all([
        import('leaflet'),
        import('leaflet/dist/leaflet.css'),
      ]);
      if (cancelled || !mapRef.current) return;

      // Remove existing map
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      // Ensure container has dimensions
      const container = mapRef.current!;
      container.style.width = '100%';
      container.style.height = `${height}px`;

      // Determine center
      const hasCoords = latitude && longitude && !isNaN(latitude) && !isNaN(longitude);
      const center: [number, number] = hasCoords ? [latitude, longitude] : [-2.5, 118]; // Center of Indonesia
      const zoom = hasCoords ? 16 : 5;

      // Create map
      const map = L.map(container, {
        center,
        zoom,
        minZoom: 3,
        maxZoom: 19,
        zoomControl: true,
        scrollWheelZoom: true,
        dragging: true,
        touchZoom: true,
        doubleClickZoom: true,
        boxZoom: true,
        keyboard: true,
        attributionControl: true,
      });

      // Add tile layer
      L.tileLayer(MAP_TILE_URL, {
        attribution: MAP_ATTRIBUTION,
        maxZoom: 19,
      }).addTo(map);

      // Add marker if coordinates exist
      if (hasCoords) {
        // Use standard Leaflet icon
        const icon = L.icon({
          ...MAP_MARKER_ASSETS,
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41]
        });

        const marker = L.marker(center, { icon }).addTo(map);
        
        // Popup content
        const popupHtml = `
          <div style="min-width: 180px; padding: 4px;">
            <div style="font-weight: 700; font-size: 14px; color: #0f172a; margin-bottom: 6px;">
              ${name || 'Lokasi'}
            </div>
            ${address ? `<div style="font-size: 12px; color: #475569; margin-bottom: 6px; line-height: 1.4;">${address}</div>` : ''}
            <div style="font-size: 11px; color: #94a3b8; font-family: monospace; padding-top: 6px; border-top: 1px solid #e2e8f0;">
              ${latitude!.toFixed(6)}, ${longitude!.toFixed(6)}
            </div>
          </div>
        `;
        
        marker.bindPopup(popupHtml).openPopup();
        
        // Keep marker centered when popup opens
        map.on('popupopen', () => {
          map.panTo(center, { animate: false });
        });
      }

      // Force map to recalculate size
      setTimeout(() => {
        if (!cancelled) map.invalidateSize({ animate: false });
      }, 200);

      mapInstanceRef.current = map;
    };

    initMap();

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [mounted, latitude, longitude, address, name, height]);

  return (
    <div style={{ position: 'relative', width: '100%', height }}>
      <div 
        ref={mapRef} 
        style={{ 
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: '#e2e8f0'
        }} 
      />
      {!mounted && (
        <div style={{ 
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          background: '#e2e8f0'
        }}>
          <span style={{ color: '#94a3b8', fontSize: 13 }}>Memuat peta...</span>
        </div>
      )}
    </div>
  );
}
