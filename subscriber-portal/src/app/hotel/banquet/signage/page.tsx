'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Calendar, Clock, Building, ArrowLeft, RefreshCw,
  Maximize2, Volume2, ShieldCheck, Sparkles, MapPin
} from 'lucide-react';
import { api } from '@/lib/api';

interface SignageEvent {
  id: string;
  board_to_read: string;
  event_name: string;
  company_name?: string;
  venue_name: string;
  floor_level: string;
  start_time: string;
  end_time: string;
  status: string;
}

export default function BanquetSignagePage() {
  const [events, setEvents] = useState<SignageEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');

  const loadSignage = async () => {
    try {
      const res = await api.get('/hotel/banquet/signage');
      setEvents(res?.events || []);
    } catch (err) {
      console.error('Failed to load signage feed', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSignage();
    const interval = setInterval(loadSignage, 30000); // 30s auto refresh
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })
      );
      setCurrentDate(
        now.toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#090d16',
        color: '#f8fafc',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        display: 'flex',
        flexDirection: 'column',
        padding: '30px 48px',
        boxSizing: 'border-box'
      }}
    >
      {/* HEADER SECTION */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          paddingBottom: 24,
          marginBottom: 36
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <Link
            href="/hotel/banquet/bookings"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'rgba(255,255,255,0.06)',
              color: '#94a3b8',
              padding: '10px 16px',
              borderRadius: 10,
              textDecoration: 'none',
              fontSize: 13,
              fontWeight: 600,
              border: '1px solid rgba(255,255,255,0.08)'
            }}
          >
            <ArrowLeft size={16} />
            <span>Kembali ke Portal</span>
          </Link>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: '#10b981',
                  boxShadow: '0 0 12px #10b981'
                }}
              />
              <span
                style={{
                  fontSize: 12,
                  letterSpacing: '0.15em',
                  textTransform: 'uppercase',
                  color: '#38bdf8',
                  fontWeight: 700
                }}
              >
                LIVE HOTEL LOBBY SIGNAGE
              </span>
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 900, margin: '4px 0 0', letterSpacing: '-0.02em' }}>
              TODAY&apos;S EVENTS &amp; FUNCTION DIRECTORY
            </h1>
          </div>
        </div>

        {/* CLOCK & DATE */}
        <div style={{ textAlign: 'right' }}>
          <div
            style={{
              fontSize: 38,
              fontWeight: 900,
              letterSpacing: '0.04em',
              fontVariantNumeric: 'tabular-nums',
              color: '#f8fafc'
            }}
          >
            {currentTime}
          </div>
          <div style={{ fontSize: 14, color: '#94a3b8', fontWeight: 500 }}>
            {currentDate}
          </div>
        </div>
      </div>

      {/* EVENT SCHEDULE LIST */}
      <div style={{ flex: 1 }}>
        {events.length === 0 ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '50vh',
              color: '#64748b'
            }}
          >
            <Building size={48} style={{ opacity: 0.3, marginBottom: 16 }} />
            <div style={{ fontSize: 20, fontWeight: 700, color: '#94a3b8' }}>
              Tidak Ada Jadwal Acara Terdaftar Hari Ini
            </div>
            <div style={{ fontSize: 13, marginTop: 4 }}>
              Pemesanan baru akan otomatis muncul pada papan digital signage ini.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {events.map((ev, idx) => (
              <div
                key={ev.id || idx}
                style={{
                  background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.9) 100%)',
                  borderRadius: 16,
                  border: '1px solid rgba(255,255,255,0.08)',
                  padding: '24px 32px',
                  display: 'grid',
                  gridTemplateColumns: '1.8fr 1fr 1fr',
                  alignItems: 'center',
                  gap: 24,
                  boxShadow: '0 8px 30px rgba(0,0,0,0.3)',
                  transition: 'transform 0.2s ease',
                }}
              >
                {/* Event Name & Board */}
                <div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#38bdf8',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      marginBottom: 4
                    }}
                  >
                    {ev.company_name || 'PRIVATE EVENT'}
                  </div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: '#ffffff', letterSpacing: '-0.01em' }}>
                    {ev.board_to_read || ev.event_name}
                  </div>
                  {ev.board_to_read && ev.board_to_read !== ev.event_name && (
                    <div style={{ fontSize: 13, color: '#94a3b8', marginTop: 2 }}>
                      {ev.event_name}
                    </div>
                  )}
                </div>

                {/* Venue & Floor */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: 'rgba(56, 189, 248, 0.1)',
                      color: '#38bdf8'
                    }}
                  >
                    <MapPin size={24} />
                  </div>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: '#f8fafc' }}>
                      {ev.venue_name}
                    </div>
                    <div style={{ fontSize: 13, color: '#94a3b8' }}>
                      {ev.floor_level}
                    </div>
                  </div>
                </div>

                {/* Timings */}
                <div style={{ textAlign: 'right' }}>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      background: 'rgba(16, 185, 129, 0.1)',
                      border: '1px solid rgba(16, 185, 129, 0.25)',
                      color: '#34d399',
                      padding: '8px 18px',
                      borderRadius: 100,
                      fontSize: 18,
                      fontWeight: 800,
                      fontVariantNumeric: 'tabular-nums'
                    }}
                  >
                    <Clock size={18} />
                    <span>
                      {ev.start_time.slice(0, 5)} - {ev.end_time.slice(0, 5)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FOOTER TICKER */}
      <div
        style={{
          borderTop: '1px solid rgba(255,255,255,0.08)',
          paddingTop: 18,
          marginTop: 24,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 12,
          color: '#64748b'
        }}
      >
        <div>HOTEL LOBBY INFORMATION SCREEN &bull; POWERED BY ANVIEO HOSPITALITY PMS</div>
        <div>AUTO REFRESH: 30 SECONDS &bull; STATUS: CONNECTED</div>
      </div>
    </div>
  );
}
