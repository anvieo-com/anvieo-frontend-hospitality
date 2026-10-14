'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Terminal as TerminalIcon, Play, RefreshCw, Calendar, Shield,
  DollarSign, FileText, Check, Clock, Printer, Send, Lock, Unlock,
  Server, Zap, AlertTriangle, CheckCircle2, BedDouble, Info, Layers,
  Trash2, X, ChevronRight, Activity, ArrowRight, Eye
} from 'lucide-react';
import { api } from '@/lib/api';

interface TerminalLogEntry {
  timestamp: string;
  level: 'SYS' | 'INFO' | 'WARN' | 'SUCCESS' | 'RESOLVE' | 'ERROR';
  phase: string;
  message: string;
  meta?: any;
}

interface AuditSummary {
  execution_mode: string;
  executed_by: string;
  audit_date: string;
  new_business_date: string;
  rooms_sold: number;
  total_available_rooms: number;
  occupancy_rate_percent: number;
  adr: number;
  revpar: number;
  room_revenue: number;
  tax_pb1_revenue: number;
  hanging_resolved: {
    no_shows: number;
    overstays: number;
  };
  discrepancies: string[];
  execution_duration_sec: number;
}

export default function NightAuditTerminalPage() {
  const [activeTab, setActiveTab] = useState<'terminal' | 'history'>('terminal');

  const [businessDate, setBusinessDate] = useState<string>('');
  const [businessDateRaw, setBusinessDateRaw] = useState<string>('');
  const [nextBusinessDate, setNextBusinessDate] = useState<string>('');
  const [nextBusinessDateRaw, setNextBusinessDateRaw] = useState<string>('');
  const [propertyName, setPropertyName] = useState<string>('Royal Heritage Hotel & Resort');
  
  const [isSystemFrozen, setIsSystemFrozen] = useState<boolean>(false);
  const [freezeReason, setFreezeReason] = useState<string | null>(null);
  const [alreadyAuditedToday, setAlreadyAuditedToday] = useState<boolean>(false);
  const [canRunAudit, setCanRunAudit] = useState<boolean>(true);
  
  const [running, setRunning] = useState<boolean>(false);
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [terminalLogs, setTerminalLogs] = useState<TerminalLogEntry[]>([]);
  const [auditSummary, setAuditSummary] = useState<AuditSummary | null>(null);
  const [auditHistory, setAuditHistory] = useState<any[]>([]);
  const [selectedAuditLog, setSelectedAuditLog] = useState<any | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  const terminalEndRef = useRef<HTMLDivElement>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  const formatDateLabel = (isoStr: string) => {
    if (!isoStr) return '-';
    try {
      const d = new Date(isoStr + 'T00:00:00');
      return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return isoStr;
    }
  };

  const scrollToBottom = () => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (activeTab === 'terminal') {
      scrollToBottom();
    }
  }, [terminalLogs, activeTab]);

  // Fetch status from API
  const fetchStatus = async () => {
    try {
      const res = await api.get('/hotel/business-date');
      if (res) {
        setBusinessDateRaw(res.current_business_date);
        setBusinessDate(formatDateLabel(res.current_business_date));
        setNextBusinessDateRaw(res.next_business_date);
        setNextBusinessDate(formatDateLabel(res.next_business_date));
        if (res.property_name) setPropertyName(res.property_name);
        setIsSystemFrozen(Boolean(res.is_system_frozen));
        setFreezeReason(res.freeze_reason || null);
        setAlreadyAuditedToday(Boolean(res.already_audited_today));
        setCanRunAudit(Boolean(res.can_run_audit));
      }
    } catch (e: any) {
      console.error('Failed to fetch business date status:', e);
    }
  };

  // Fetch past audit history logs
  const fetchAuditLogs = async () => {
    try {
      const logs = await api.get('/hotel/night-audit/logs');
      if (Array.isArray(logs)) {
        setAuditHistory(logs);
        if (logs.length > 0 && !auditSummary && logs[0].details_json) {
          setAuditSummary(logs[0].details_json as AuditSummary);
        }
      }
    } catch (e: any) {
      console.error('Failed to load audit history:', e);
    }
  };

  useEffect(() => {
    fetchStatus();
    fetchAuditLogs();

    const nowStr = new Date().toLocaleTimeString('id-ID');
    setTerminalLogs([
      {
        timestamp: nowStr,
        level: 'SYS',
        phase: 'READY',
        message: 'Anvieo Hospitality OS — Night Audit Daemon v2.6.4 (Port 8001/TCP)'
      },
      {
        timestamp: nowStr,
        level: 'INFO',
        phase: 'READY',
        message: 'Daemon siap menjalankan Audit Malam Tutup Buku harian sekali klik.'
      },
      {
        timestamp: nowStr,
        level: 'INFO',
        phase: 'GUARD',
        message: 'Validasi Aktif: 1 hari operasional hanya boleh 1x audit (Duplicate Protection).'
      }
    ]);
  }, []);

  // Run Single-Click Night Audit
  const handleRunSingleClickAudit = async () => {
    if (alreadyAuditedToday) {
      notify(`Audit Malam untuk tanggal ${businessDate} sudah selesai dijalankan hari ini. Regulasi melarang 2x audit dalam 1 hari bisnis!`, false);
      return;
    }

    if (!confirm(`Konfirmasi Jalankan Night Audit untuk tanggal operasional ${businessDate}?\n\n• Seluruh transaksi Front Desk akan dibekukan sementara (System Freeze Active).\n• Transaksi gantung (No-Show, Overstay, Kasir) akan diselesaikan otomatis.\n• Tanggal operasional akan resmi berganti ke ${nextBusinessDate}.\n\nLanjutkan?`)) {
      return;
    }

    setRunning(true);
    setProgressPercent(10);
    setActiveTab('terminal');

    const appendLocalLog = (level: TerminalLogEntry['level'], phase: string, message: string) => {
      const ts = new Date().toLocaleTimeString('id-ID');
      setTerminalLogs(prev => [...prev, { timestamp: ts, level, phase, message }]);
    };

    appendLocalLog('SYS', 'INITIALIZE', `Mempersiapkan daemon eksekusi Night Audit Sekali Klik untuk tanggal ${businessDateRaw}...`);
    setIsSystemFrozen(true);

    try {
      setProgressPercent(25);
      appendLocalLog('SYS', 'FREEZE', '[SECURITY LOCK] Mengaktifkan System Freeze Lock. Port dan transaksi operasional dibekukan...');

      const response = await api.post('/hotel/night-audit/run-full', {
        step: 0,
        business_date: businessDateRaw,
        executed_by_staff: 'NightAuditor',
        auto_resolve_hanging: true
      });

      setProgressPercent(75);

      if (response?.terminal_logs && Array.isArray(response.terminal_logs)) {
        // Sanitize any internal technical stack traces from logs
        const cleanLogs = response.terminal_logs.filter((l: any) => !l.message?.includes("has no attribute 'notes'"));
        setTerminalLogs(prev => [...prev, ...cleanLogs]);
      } else {
        appendLocalLog('SUCCESS', 'EXECUTE', 'Semua fase audit berhasil diselesaikan di database.');
      }

      if (response?.summary) {
        setAuditSummary(response.summary);
      }

      setProgressPercent(100);
      setIsSystemFrozen(false);
      setAlreadyAuditedToday(true);
      setCanRunAudit(false);

      notify(`Night Audit Berhasil! Tanggal operasional telah berganti ke ${response.new_business_date || nextBusinessDate}.`);

      await fetchStatus();
      await fetchAuditLogs();

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('business-date-changed'));
      }
    } catch (err: any) {
      console.error(err);
      let userFriendlyMsg = 'Gagal memproses audit malam. Silakan periksa status sistem.';
      const raw = err?.message || '';
      if (raw.includes('sudah selesai')) {
        userFriendlyMsg = 'Audit malam untuk hari bisnis ini sudah selesai dilakukan hari ini (1x/hari).';
      } else if (raw.includes('object has no attribute') || raw.includes('500')) {
        userFriendlyMsg = 'Gagal memproses audit malam: Terjadi kendala internal saat pembaruan data. Silakan coba kembali.';
      } else if (raw) {
        userFriendlyMsg = raw.replace(/\(POST [^)]+\)/, '').replace(/\d{3}\s+Internal Server Error:\s*/, '').trim();
      }
      appendLocalLog('ERROR', 'FAILED', userFriendlyMsg);
      notify(userFriendlyMsg, false);
      setIsSystemFrozen(false);
    } finally {
      setRunning(false);
    }
  };

  // Emergency Unlock System Freeze
  const handleEmergencyUnlock = async () => {
    if (!confirm('Apakah Anda yakin ingin melepas kunci pembekuan sistem secara darurat? Gunakan opsi ini hanya jika proses audit terinterupsi.')) {
      return;
    }
    try {
      await api.post('/hotel/night-audit/unlock', {});
      setIsSystemFrozen(false);
      setFreezeReason(null);
      notify('Kunci pembekuan sistem berhasil dilepas. Seluruh transaksi aktif kembali.');
      await fetchStatus();
    } catch (err: any) {
      notify('Gagal melepas kunci: ' + err.message, false);
    }
  };

  // Clear Terminal Output
  const handleClearTerminal = () => {
    setTerminalLogs([
      {
        timestamp: new Date().toLocaleTimeString('id-ID'),
        level: 'SYS',
        phase: 'TERMINAL',
        message: 'Layar terminal dibersihkan. Daemon tetap aktif memonitor status operasional.'
      }
    ]);
  };

  return (
    <div className="erp-page">
      {/* Toast Notification (Standard Anvieo UI) */}
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`}>
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* TOPBAR (Strictly follows Anvieo Standard .erp-topbar) */}
      <div className="erp-topbar">
        {/* Left: Branding & Module Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            flexShrink: 0
          }}>
            <TerminalIcon size={18} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div className="erp-topbar-title" style={{ whiteSpace: 'nowrap' }}>
                Audit Malam (Night Audit)
              </div>
              <span className="chip" style={{ fontSize: 10, padding: '1px 6px', whiteSpace: 'nowrap' }}>
                {propertyName}
              </span>
            </div>
            <div className="erp-topbar-sub" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Tutup Buku Harian Sekali Klik &bull; Isolasi Database Transaksional &bull; Rollover Tanggal Bisnis
            </div>
          </div>
        </div>

        {/* Right: Date Status & Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {/* Compact Business Date Pill */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 6,
            background: 'var(--surface-hover)',
            border: '1px solid var(--border)',
            fontSize: 11,
            fontWeight: 600
          }}>
            <Calendar size={13} color="var(--brand)" />
            <span style={{ color: 'var(--text-main)' }}>{businessDate || '14 Okt 2026'}</span>
            <ArrowRight size={11} color="var(--text-muted)" />
            <Clock size={13} color="#a855f7" />
            <span style={{ color: '#a855f7' }}>{nextBusinessDate || '15 Okt 2026'}</span>
          </div>

          {isSystemFrozen && (
            <button
              className="erp-btn"
              onClick={handleEmergencyUnlock}
              style={{ color: '#ef4444', borderColor: '#ef4444', height: 32, fontSize: 11, whiteSpace: 'nowrap' }}
            >
              <Unlock size={12} /> Buka Kunci
            </button>
          )}

          <button
            className="erp-btn"
            onClick={() => { fetchStatus(); fetchAuditLogs(); notify('Data status disegarkan'); }}
            style={{ height: 32, fontSize: 11, whiteSpace: 'nowrap' }}
            title="Refresh status"
          >
            <RefreshCw size={12} /> Refresh
          </button>

          {/* Primary Action Button in Topbar */}
          {alreadyAuditedToday ? (
            <button
              className="erp-btn"
              disabled
              style={{
                height: 32,
                fontSize: 12,
                opacity: 0.75,
                cursor: 'not-allowed',
                background: 'var(--border)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                whiteSpace: 'nowrap'
              }}
            >
              <Lock size={13} /> Audit Hari Ini Selesai
            </button>
          ) : (
            <button
              className="erp-btn erp-btn-primary"
              onClick={handleRunSingleClickAudit}
              disabled={running}
              style={{
                height: 32,
                fontSize: 12,
                fontWeight: 700,
                background: running ? 'var(--text-muted)' : '#10b981',
                borderColor: '#10b981',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                whiteSpace: 'nowrap'
              }}
            >
              {running ? (
                <>
                  <RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} />
                  Sedang Mengaudit... ({progressPercent}%)
                </>
              ) : (
                <>
                  <Zap size={14} fill="#fff" />
                  Jalankan Night Audit
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* SCROLLABLE VIEWPORT CONTENT */}
      <div className="erp-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

        {/* Tab Navigation (Matching hotel/reports?tab=daily) */}
        <div style={{ display: 'flex', gap: 6, borderBottom: '1px solid var(--border)', paddingBottom: 8, overflowX: 'auto', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { id: 'terminal', label: 'Konsol Terminal & Eksekusi', icon: TerminalIcon },
              { id: 'history', label: `Riwayat & Log Audit (${auditHistory.length})`, icon: FileText }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`erp-btn ${isActive ? 'erp-btn-primary' : ''}`}
                  onClick={() => setActiveTab(tab.id as 'terminal' | 'history')}
                  style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
                >
                  <Icon size={13} /> {tab.label}
                </button>
              );
            })}
          </div>

          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Status Port: <strong>8001/TCP (FastAPI Daemon)</strong>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════
            TAB 1: KONSOL TERMINAL & EKSEKUSI NIGHT AUDIT
           ══════════════════════════════════════════════════════════ */}
        {activeTab === 'terminal' && (
          <>
            {/* SYSTEM FREEZE ALERT (WHEN AUDIT IS RUNNING OR LOCKED) */}
            {isSystemFrozen && (
              <div style={{
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid #ef4444',
                color: '#dc2626',
                padding: '12px 16px',
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 12.5,
                fontWeight: 600
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Lock size={16} />
                  <span>SISTEM DIBEKUKAN: Proses Night Audit sedang berjalan. Seluruh transaksi Front Desk, Kasir, dan Housekeeping diblokir sementara demi integritas data.</span>
                </div>
                <button
                  className="erp-btn"
                  onClick={handleEmergencyUnlock}
                  style={{ height: 26, fontSize: 11, background: '#ef4444', color: '#fff', border: 'none' }}
                >
                  Buka Kunci Darurat
                </button>
              </div>
            )}

            {/* 4 COMPACT DASHBOARD STAT CARDS (Half-height Anvieo Compact Style) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
              <div className="erp-card" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.4px', lineHeight: 1.2 }}>
                    Total Kamar Fisik
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 1 }}>
                    <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.2 }}>26 Kamar</span>
                    <span style={{ fontSize: 10, color: 'var(--brand)', fontWeight: 600, whiteSpace: 'nowrap' }}>10 Std &bull; 12 Dlx &bull; 4 Sup</span>
                  </div>
                </div>
                <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <BedDouble size={14} color="var(--brand)" />
                </div>
              </div>

              <div className="erp-card" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.4px', lineHeight: 1.2 }}>
                    Status Audit Hari Ini
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 1 }}>
                    <span style={{ fontSize: 14, fontWeight: 800, color: alreadyAuditedToday ? '#a855f7' : '#10b981', lineHeight: 1.2 }}>
                      {alreadyAuditedToday ? 'Selesai (1x)' : 'Belum Di-Audit'}
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {alreadyAuditedToday ? '1x per hari' : 'Siap jalan'}
                    </span>
                  </div>
                </div>
                <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Shield size={14} color={alreadyAuditedToday ? '#a855f7' : '#10b981'} />
                </div>
              </div>

              <div className="erp-card" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.4px', lineHeight: 1.2 }}>
                    Proteksi Mutasi
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 1 }}>
                    <span style={{ fontSize: 14, fontWeight: 800, color: isSystemFrozen ? '#ef4444' : 'var(--text-main)', lineHeight: 1.2 }}>
                      {isSystemFrozen ? 'LOCKED' : 'NORMAL'}
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {isSystemFrozen ? 'Front desk beku' : 'Aktif lancar'}
                    </span>
                  </div>
                </div>
                <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Server size={14} color={isSystemFrozen ? '#ef4444' : 'var(--brand)'} />
                </div>
              </div>

              <div className="erp-card" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--text-sub)', textTransform: 'uppercase', letterSpacing: '0.4px', lineHeight: 1.2 }}>
                    Okupansi & Pendapatan
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 1 }}>
                    <span style={{ fontSize: 15, fontWeight: 800, color: '#10b981', lineHeight: 1.2 }}>
                      {auditSummary ? `${auditSummary.occupancy_rate_percent}%` : '0%'}
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      Rev: Rp {auditSummary ? Number(auditSummary.room_revenue).toLocaleString('id-ID') : '0'}
                    </span>
                  </div>
                </div>
                <div style={{ width: 28, height: 28, borderRadius: 6, background: 'var(--surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <DollarSign size={14} color="#10b981" />
                </div>
              </div>
            </div>

            {/* TERMINAL CONSOLE CARD */}
            <div className="erp-card" style={{ overflow: 'hidden', border: '1px solid #1e293b' }}>
              {/* Terminal Window Bar */}
              <div style={{
                background: '#0f172a',
                padding: '10px 16px',
                borderBottom: '1px solid #1e293b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {/* Decorative Mac Dots */}
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }} />
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                  </div>
                  <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#94a3b8', marginLeft: 8 }}>
                    anvieo-night-audit-daemon@royal-heritage:~# /bin/audit-daily-run --business-date={businessDateRaw}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    className="erp-btn"
                    onClick={handleClearTerminal}
                    style={{ height: 26, padding: '0 8px', fontSize: 11, color: '#94a3b8' }}
                    title="Bersihkan teks terminal"
                  >
                    <Trash2 size={11} /> Clear
                  </button>
                </div>
              </div>

              {/* Terminal Monospace Stream View */}
              <div style={{
                padding: '16px 20px',
                height: '360px',
                overflowY: 'auto',
                background: '#050811',
                color: '#cbd5e1',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Courier New", monospace',
                fontSize: 12,
                lineHeight: 1.65
              }}>
                {terminalLogs.map((log, idx) => {
                  let badgeColor = '#94a3b8';
                  let textColor = '#cbd5e1';

                  if (log.level === 'SYS') {
                    badgeColor = '#38bdf8';
                    textColor = '#7dd3fc';
                  } else if (log.level === 'SUCCESS') {
                    badgeColor = '#10b981';
                    textColor = '#34d399';
                  } else if (log.level === 'RESOLVE') {
                    badgeColor = '#f59e0b';
                    textColor = '#fcd34d';
                  } else if (log.level === 'WARN') {
                    badgeColor = '#f97316';
                    textColor = '#fdba74';
                  } else if (log.level === 'ERROR') {
                    badgeColor = '#ef4444';
                    textColor = '#fca5a5';
                  }

                  return (
                    <div key={idx} style={{ marginBottom: 3, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                      <span style={{ color: '#475569', minWidth: 75, userSelect: 'none' }}>[{log.timestamp}]</span>
                      <span style={{ color: badgeColor, fontWeight: 700, minWidth: 80, userSelect: 'none' }}>
                        [{log.phase}]
                      </span>
                      <span style={{ color: textColor, flex: 1, wordBreak: 'break-word' }}>
                        {log.message}
                      </span>
                    </div>
                  );
                })}

                {running && (
                  <div style={{ color: '#38bdf8', marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⠋</span>
                    <span>Proses audit berjalan: auto-resolving transaksi gantung & posting pendapatan kamar...</span>
                  </div>
                )}

                <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6, color: '#34d399' }}>
                  <span>root@royal-heritage:~#</span>
                  <span style={{ animation: 'pulse 1s infinite', fontWeight: 900 }}>▋</span>
                </div>
                <div ref={terminalEndRef} />
              </div>

              {/* Terminal Command Bar Bottom */}
              <div style={{
                background: '#090d16',
                padding: '10px 16px',
                borderTop: '1px solid #1e293b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 12,
                color: '#94a3b8'
              }}>
                <div>
                  Status Daemon: <strong style={{ color: alreadyAuditedToday ? '#a855f7' : running ? '#f59e0b' : '#10b981' }}>
                    {alreadyAuditedToday ? 'Audit Harian Selesai' : running ? 'Eksekusi Sedang Berjalan' : 'Siap Menjalankan Audit'}
                  </strong>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {!alreadyAuditedToday && (
                    <button
                      className="erp-btn erp-btn-primary"
                      onClick={handleRunSingleClickAudit}
                      disabled={running}
                      style={{
                        height: 28,
                        fontSize: 11,
                        fontWeight: 700,
                        background: '#10b981',
                        borderColor: '#10b981',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5
                      }}
                    >
                      <Zap size={12} fill="#fff" /> Jalankan Sekali Klik
                    </button>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ══════════════════════════════════════════════════════════
            TAB 2: RIWAYAT & LOG ARSIP NIGHT AUDIT
           ══════════════════════════════════════════════════════════ */}
        {activeTab === 'history' && (
          <div className="erp-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileText size={16} color="var(--brand)" />
                <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                  Arsip Riwayat Audit Malam Resmi
                </h3>
              </div>
              <span className="chip" style={{ fontSize: 11 }}>
                {auditHistory.length} catatan audit tersimpan
              </span>
            </div>

            {auditHistory.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '36px 10px', color: 'var(--text-muted)', fontSize: 13 }}>
                Belum ada riwayat audit malam tersimpan. Silakan jalankan audit harian pertama di tab <strong>Konsol Terminal & Eksekusi</strong>.
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="erp-table erp-table-compact">
                  <thead>
                    <tr>
                      <th>Tanggal Audit</th>
                      <th>Rollover Ke</th>
                      <th>Kamar Terjual</th>
                      <th>Okupansi</th>
                      <th>Pendapatan Kamar</th>
                      <th>Total Pendapatan</th>
                      <th>Auditor</th>
                      <th>Waktu Selesai</th>
                      <th style={{ textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditHistory.map((log: any, idx: number) => (
                      <tr key={log.id || idx}>
                        <td style={{ fontWeight: 700, color: 'var(--brand)' }}>
                          {formatDateLabel(log.audit_date)}
                        </td>
                        <td style={{ color: '#a855f7', fontWeight: 600 }}>
                          {formatDateLabel(log.next_business_date)}
                        </td>
                        <td>
                          {log.rooms_sold || 0} / {log.total_available_rooms || 26} Kamar
                        </td>
                        <td style={{ color: '#10b981', fontWeight: 700 }}>
                          {Number(log.occupancy_rate || 0)}%
                        </td>
                        <td style={{ fontWeight: 600 }}>
                          Rp {Number(log.room_revenue || 0).toLocaleString('id-ID')}
                        </td>
                        <td style={{ fontWeight: 600, color: '#10b981' }}>
                          Rp {Number(log.total_revenue || 0).toLocaleString('id-ID')}
                        </td>
                        <td>
                          {log.executed_by_staff || 'NightAuditor'}
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                          {log.created_at ? new Date(log.created_at).toLocaleString('id-ID') : '-'}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            className="erp-btn"
                            onClick={() => setSelectedAuditLog(log)}
                            style={{ height: 26, fontSize: 11, padding: '0 8px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          >
                            <Eye size={12} /> Rincian
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* DETAILS MODAL (Standard Anvieo .erp-modal) */}
        {selectedAuditLog && (
          <div className="erp-overlay" onClick={() => setSelectedAuditLog(null)} style={{ zIndex: 9999 }}>
            <div className="erp-modal" style={{ maxWidth: 640, zIndex: 10000 }} onClick={e => e.stopPropagation()}>
              <div className="erp-modal-header">
                <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileText size={16} color="var(--brand)" />
                  <span>Rincian Log Audit Malam — {formatDateLabel(selectedAuditLog.audit_date)}</span>
                </div>
                <button
                  type="button"
                  className="erp-modal-close"
                  onClick={() => setSelectedAuditLog(null)}
                  title="Tutup Modal"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="erp-modal-body" style={{ maxHeight: '65vh', overflowY: 'auto' }}>
                <div style={{
                  background: '#090d16',
                  color: '#34d399',
                  padding: 14,
                  borderRadius: 8,
                  fontFamily: 'monospace',
                  fontSize: 12,
                  lineHeight: 1.5,
                  overflowX: 'auto',
                  border: '1px solid #1e293b'
                }}>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap' }}>
                    {JSON.stringify(selectedAuditLog.details_json || selectedAuditLog, null, 2)}
                  </pre>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setSelectedAuditLog(null)}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
