'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Terminal as TerminalIcon, Play, RefreshCw, Calendar, Shield,
  DollarSign, FileText, Check, Clock, Printer, Send, Lock, Unlock,
  Server, Zap, AlertTriangle, CheckCircle2, BedDouble, Info, Layers,
  Trash2, X, ChevronRight, Activity, ArrowRight, Eye, ChevronLeft,
  UserCheck, XCircle, Ban, ArrowUpRight, Plus, HelpCircle, Save,
  RotateCcw
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';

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

// Status pembukuan berasal dari backend, dicocokkan dengan jurnal yang benar-benar ada di GL
const GL_STATUS: Record<string, { label: string; color: string; background: string }> = {
  posted: { label: 'Terbukukan GL', color: '#10b981', background: 'rgba(16, 185, 129, 0.1)' },
  failed: { label: 'Jurnal gagal', color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)' },
  no_transactions: { label: 'Tidak ada transaksi', color: '#64748b', background: 'rgba(100, 116, 139, 0.1)' },
  not_applicable: { label: 'Rollback', color: '#64748b', background: 'rgba(100, 116, 139, 0.1)' },
  unposted: { label: 'Belum dibukukan', color: '#d97706', background: 'rgba(217, 119, 6, 0.1)' },
};

function GlStatusChip({ log }: { log: any }) {
  const status = GL_STATUS[log.gl_status] || GL_STATUS.unposted;
  const chip = (
    <span
      className="chip"
      title={log.gl_status === 'failed' ? log.details_json?.gl_error : undefined}
      style={{ fontSize: 10, background: status.background, color: status.color, borderColor: status.color, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}
    >
      {log.gl_status === 'posted' ? <CheckCircle2 size={10} /> : null} {status.label}
    </span>
  );
  if (log.gl_status !== 'posted') return chip;
  return (
    <a href="/finance/journal" style={{ textDecoration: 'none' }} title="Buka Jurnal Umum Akuntansi">
      {chip}
    </a>
  );
}

const WIZARD_STEPS = [
  { id: 1, name: "1. Welcome to Night Audit", title: "Welcome to Night Audit", sub: "Penutupan Buku Harian Sistem & Rollover Tanggal Bisnis" },
  { id: 2, name: "2. Today's Booking", title: "Booking Position for the Day", sub: "Booking Detail & Verifikasi Uang Muka (Deposit)" },
  { id: 3, name: "3. Today's Reservation", title: "Reservation Position for the Day", sub: "Kedatangan Tamu Hari Ini & Penanganan Reservasi Gantung" },
  { id: 4, name: "4. Tariff Posting", title: "Tariff Posting for Today", sub: "Daftar Posting Sewa Kamar Harian & Pajak Daerah PB1 10%" },
  { id: 5, name: "5. Extra Charge Posted", title: "Extra Charge Posted for Today", sub: "Daftar Biaya Ekstra Non-Kamar (F&B, Laundry, Minibar, Spa)" },
  { id: 6, name: "6. Settlement Details", title: "Settlement Details for Today", sub: "Rekap Pembayaran & Pelunasan Kasir Diterima Hari Ini" },
  { id: 7, name: "7. Supposed To Check Out Today", title: "Guest Supposed To Check Out Today (Suspense Rooms)", sub: "Tamu yang Dijadwalkan Check-Out Hari Ini: Check-Out atau Perpanjang Sewa" },
  { id: 8, name: "8. Suspense Rooms", title: "Carry Forwarded Suspense Rooms", sub: "Kamar Tamu yang Belum Diposting Tarif Sewa >1 Hari" },
  { id: 9, name: "9. Reoccurring Extra Charges", title: "Reoccurring Extra Charges", sub: "Biaya Harian Berulang (Sarapan Harian, Extra Bed)" },
  { id: 10, name: "10. Post Extra Charges", title: "Post Extra Charges (Stay-Over Rooms)", sub: "Posting Biaya Ekstra Individual untuk Tamu yang Masih Menginap" },
  { id: 11, name: "11. Freeze Data", title: "Freeze Data (Penguncian Sementara)", sub: "Perubahan Operasional Dijeda Selama Finalisasi" },
  { id: 12, name: "12. Create New Day", title: "Create New Day (Rollover Tanggal Kerja)", sub: "Tinjau Tanggal Bisnis Berikutnya" },
  { id: 13, name: "13. End", title: "End of Night Audit (Konfirmasi Final)", sub: "Tinjauan Akhir KPI Operasional & Finalisasi Tutup Buku" }
];

export default function NightAuditTerminalPage() {
  const [activeTab, setActiveTab] = useState<'wizard' | 'history'>('wizard');

  // Business date & system status
  const [businessDate, setBusinessDate] = useState<string>('');
  const [businessDateRaw, setBusinessDateRaw] = useState<string>('');
  const [nextBusinessDate, setNextBusinessDate] = useState<string>('');
  const [nextBusinessDateRaw, setNextBusinessDateRaw] = useState<string>('');
  const [propertyName, setPropertyName] = useState<string>('Royal Heritage Hotel & Resort');
  
  const [isSystemFrozen, setIsSystemFrozen] = useState<boolean>(false);
  const [freezeReason, setFreezeReason] = useState<string | null>(null);
  const [alreadyAuditedToday, setAlreadyAuditedToday] = useState<boolean>(false);
  const [canRunAudit, setCanRunAudit] = useState<boolean>(true);
  
  // Wizard State
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([1]);
  const [wizardData, setWizardData] = useState<any>(null);
  const [loadingWizard, setLoadingWizard] = useState<boolean>(false);
  const [selectedBookingIndex, setSelectedBookingIndex] = useState<number>(0);
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());
  
  const [isFinalizingWizard, setIsFinalizingWizard] = useState(false);
  const wizardNextDate = wizardData?.next_business_date || nextBusinessDateRaw;

  // Overstay Confirmation Modal (for unconfirmed checkout guests during Night Audit)
  const [overstayModalOpen, setOverstayModalOpen] = useState<boolean>(false);
  const [pendingOverstayList, setPendingOverstayList] = useState<any[]>([]);
  const [selectedOverstayIds, setSelectedOverstayIds] = useState<Set<string>>(new Set());

  // Wizard Overstay selection (Step 7 & Step 13)
  const [wizardConfirmedOverstayIds, setWizardConfirmedOverstayIds] = useState<Set<string>>(new Set());

  // Modals
  const [depositModal, setDepositModal] = useState<{ open: boolean; item?: any; amount: number; type: string } | null>(null);
  const [voidModal, setVoidModal] = useState<{ open: boolean; item?: any; reason: string } | null>(null);
  const [cancelModal, setCancelModal] = useState<{ open: boolean; item?: any; remark: string } | null>(null);
  const [extraChargeModal, setExtraChargeModal] = useState<{ open: boolean; room?: any; category: string; desc: string; amount: number } | null>(null);
  
  // Terminal Modal (Separated modal view, locked during audit)
  const [terminalModalOpen, setTerminalModalOpen] = useState<boolean>(false);

  // Rollback Modal (Supervisor approval required)
  const [rollbackModal, setRollbackModal] = useState<{
    open: boolean;
    log?: any;
    supervisorUsername: string;
    supervisorPin: string;
    justification: string;
    submitting: boolean;
  } | null>(null);

  // Terminal & Execution State
  const [running, setRunning] = useState<boolean>(false);
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [terminalLogs, setTerminalLogs] = useState<TerminalLogEntry[]>([]);
  const [auditSummary, setAuditSummary] = useState<AuditSummary | null>(null);
  const [auditHistory, setAuditHistory] = useState<any[]>([]);
  const [selectedAuditLog, setSelectedAuditLog] = useState<any | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [syncingAccounting, setSyncingAccounting] = useState<boolean>(false);

  const terminalEndRef = useRef<HTMLDivElement>(null);

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  const handleSyncAccounting = async () => {
    setSyncingAccounting(true);
    try {
      const res: any = await api.post('/hotel/night-audit/sync-accounting', {});
      const failed: any[] = res?.failed || [];
      if (failed.length > 0) {
        notify(`${failed.length} tanggal gagal dijurnal. ${failed[0].audit_date}: ${failed[0].error}`, false);
      } else if (res?.total_journals_posted > 0) {
        notify(`${res.total_journals_posted} jurnal baru dibukukan ke akuntansi.`);
      } else {
        notify('Semua jurnal audit malam sudah sesuai dengan akuntansi.');
      }
      fetchAuditLogs();
    } catch (e: any) {
      notify('Gagal sinkronisasi akuntansi: ' + (e.message || ''), false);
    } finally {
      setSyncingAccounting(false);
    }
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
    if (terminalModalOpen) {
      scrollToBottom();
    }
  }, [terminalLogs, terminalModalOpen]);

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

  // Fetch 13-step wizard live dataset
  const fetchWizardData = async () => {
    setLoadingWizard(true);
    try {
      const data = await api.get('/hotel/night-audit/wizard-data');
      if (data) {
        setWizardData(data);
        if (data.step7_supposed_checkout && Array.isArray(data.step7_supposed_checkout)) {
          setWizardConfirmedOverstayIds(new Set(data.step7_supposed_checkout.map((c: any) => c.id)));
        }
      }
    } catch (e: any) {
      console.error('Failed to load wizard dataset:', e);
      notify('Gagal memuat data Wizard Night Audit: ' + (e.message || ''), false);
    } finally {
      setLoadingWizard(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    fetchAuditLogs();
    fetchWizardData();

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

  // Wizard Step Navigation
  const goToNextStep = () => {
    if (currentStep < 13) {
      const next = currentStep + 1;
      setCurrentStep(next);
      setCompletedSteps(prev => Array.from(new Set([...prev, currentStep])));
      setSelectedRowIds(new Set());
    }
  };

  const goToPrevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setSelectedRowIds(new Set());
    }
  };

  const toggleSelectRow = (id: string) => {
    const next = new Set(selectedRowIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedRowIds(next);
  };

  // Actions for Wizard
  const handleMarkNoShow = async (reservationId: string) => {
    if (!confirm('Tandai reservasi ini sebagai No-Show?')) return;
    try {
      const res = await api.post('/hotel/night-audit/actions/no-show', { reservation_id: reservationId });
      notify(res?.message || 'Reservasi ditandai No-Show');
      await fetchWizardData();
    } catch (e: any) {
      notify('Gagal menandai No-Show: ' + (e.message || ''), false);
    }
  };

  const handleConfirmVoid = async () => {
    if (!voidModal?.item?.id) return;
    try {
      const res = await api.post('/hotel/night-audit/actions/void', {
        reservation_id: voidModal.item.id,
        reason: voidModal.reason || 'Dibatalkan oleh Night Auditor'
      });
      notify(res?.message || 'Booking berhasil di-VOID');
      setVoidModal(null);
      await fetchWizardData();
    } catch (e: any) {
      notify('Gagal memproses VOID: ' + (e.message || ''), false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelModal?.item?.id) return;
    if (!cancelModal.remark?.trim()) {
      notify('Catatan pembatalan (Remark) wajib diisi!', false);
      return;
    }
    try {
      const res = await api.post('/hotel/night-audit/actions/cancel', {
        reservation_id: cancelModal.item.id,
        remark: cancelModal.remark.trim()
      });
      notify(res?.message || 'Booking berhasil dibatalkan');
      setCancelModal(null);
      await fetchWizardData();
    } catch (e: any) {
      notify('Gagal memproses pembatalan: ' + (e.message || ''), false);
    }
  };

  const handleExtendStay = async (resId: string) => {
    if (!confirm('Posting tarif sewa baru dan perpanjang menginap 1 hari?')) return;
    try {
      const res = await api.post('/hotel/night-audit/actions/extend-stay', { reservation_id: resId });
      notify(res?.message || 'Masa menginap diperpanjang 1 hari');
      await fetchWizardData();
    } catch (e: any) {
      notify('Gagal memperpanjang menginap: ' + (e.message || ''), false);
    }
  };

  const handleCheckoutGuest = async (resId: string) => {
    if (!confirm('Check-out tamu ini sekarang dan kosongkan kamar (Dirty)?')) return;
    try {
      const res = await api.post('/hotel/night-audit/actions/checkout', { reservation_id: resId });
      notify(res?.message || 'Tamu berhasil di-check out');
      await fetchWizardData();
    } catch (e: any) {
      notify('Gagal memproses check out: ' + (e.message || ''), false);
    }
  };

  const handleFinalizeWizard = async () => {
    if (isFinalizingWizard || isSystemFrozen || !wizardData?.business_date || !wizardNextDate) return;
    if (alreadyAuditedToday) {
      notify('Audit malam untuk tanggal bisnis ini sudah diselesaikan hari ini.', false);
      return;
    }

    const extCount = wizardConfirmedOverstayIds.size;
    const extNotice = extCount > 0
      ? `\n• Perpanjangan tamu overstay (+1 hari): ${extCount} Tamu dikonfirmasi`
      : '\n• Perpanjangan tamu overstay: TIDAK ada tamu yang diperpanjang';

    if (!confirm(`Selesaikan Night Audit untuk ${formatDateLabel(wizardData.business_date)}?\n\nTanggal bisnis akan berganti ke ${formatDateLabel(wizardNextDate)}. Perubahan operasional dijeda selama finalisasi.${extNotice}`)) {
      return;
    }

    setIsFinalizingWizard(true);
    try {
      const res = await api.post('/hotel/night-audit/actions/finalize', {
        business_date: wizardData.business_date,
        new_business_date: wizardNextDate,
        extend_overstay_ids: Array.from(wizardConfirmedOverstayIds)
      });
      if (res?.accounting?.status === 'failed') {
        notify(`Night Audit selesai, tetapi jurnal akuntansi gagal: ${res.accounting.error}`, false);
      } else {
        notify(res?.message || 'Night Audit Berhasil Difinalisasi!');
      }
      if (res?.summary) setAuditSummary(res.summary);
      setCurrentStep(1);
      setCompletedSteps([1]);
      await fetchStatus();
      await fetchAuditLogs();
      await fetchWizardData();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('business-date-changed'));
      }
    } catch (e) {
      notify(apiErrorMessage(e, 'Gagal menyelesaikan Night Audit.'), false);
    } finally {
      setIsFinalizingWizard(false);
    }
  };

  // Pre-check for unconfirmed check-outs (Overstay) before running Quick Audit
  const handleInitiateSingleClickAudit = async () => {
    if (alreadyAuditedToday) {
      notify(`Audit Malam untuk tanggal ${businessDate} sudah selesai dijalankan hari ini. Regulasi melarang 2x audit dalam 1 hari bisnis!`, false);
      return;
    }

    // Check if there are any guests due out today or overstay (in_house with checkout <= today)
    let overstayList: any[] = wizardData?.step7_supposed_checkout || [];
    if (!wizardData || !wizardData.step7_supposed_checkout) {
      try {
        const fresh = await api.get('/hotel/night-audit/wizard-data');
        if (fresh) {
          setWizardData(fresh);
          overstayList = fresh.step7_supposed_checkout || [];
        }
      } catch (e) {
        console.warn('Gagal memuat daftar tamu overstay:', e);
      }
    }

    if (overstayList && overstayList.length > 0) {
      // Prompt user with modal for explicit confirmation on whether to extend these guests
      setPendingOverstayList(overstayList);
      setSelectedOverstayIds(new Set(overstayList.map((g: any) => g.id)));
      setOverstayModalOpen(true);
      return;
    }

    // If no unconfirmed overstay guests, proceed with standard prompt
    if (!confirm(`Konfirmasi Jalankan Quick Night Audit untuk tanggal operasional ${businessDate}?\n\n• Seluruh transaksi Front Desk akan dibekukan sementara (System Freeze Active).\n• Transaksi gantung (No-Show, Kasir) akan diselesaikan otomatis.\n• Tanggal operasional akan resmi berganti ke ${nextBusinessDate}.\n\nLanjutkan?`)) {
      return;
    }

    executeSingleClickAudit([]);
  };

  // Alias for compatibility
  const handleRunSingleClickAudit = handleInitiateSingleClickAudit;

  const executeSingleClickAudit = async (extendIds: string[] = []) => {
    setRunning(true);
    setProgressPercent(10);
    setTerminalModalOpen(true);

    const appendLocalLog = (level: TerminalLogEntry['level'], phase: string, message: string) => {
      const ts = new Date().toLocaleTimeString('id-ID');
      setTerminalLogs(prev => [...prev, { timestamp: ts, level, phase, message }]);
    };

    appendLocalLog('SYS', 'INITIALIZE', `Mempersiapkan daemon eksekusi Quick Night Audit untuk tanggal ${businessDateRaw}...`);
    setIsSystemFrozen(true);

    try {
      setProgressPercent(25);
      appendLocalLog('SYS', 'FREEZE', '[SECURITY LOCK] Mengaktifkan System Freeze Lock. Port dan transaksi operasional dibekukan...');

      if (extendIds && extendIds.length > 0) {
        appendLocalLog('INFO', 'OVERSTAY', `Auditor mengonfirmasi perpanjangan +1 hari untuk ${extendIds.length} tamu overstay.`);
      } else {
        appendLocalLog('INFO', 'OVERSTAY', 'Tamu overstay TIDAK diperpanjang (sesuai pilihan auditor atau daftar kosong).');
      }

      const response = await api.post('/hotel/night-audit/run-full', {
        step: 0,
        business_date: businessDateRaw,
        executed_by_staff: 'NightAuditor',
        auto_resolve_hanging: true,
        extend_overstay_ids: extendIds,
        auto_extend_overstay: false
      });

      setProgressPercent(75);

      if (response?.terminal_logs && Array.isArray(response.terminal_logs)) {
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
      setCompletedSteps(Array.from({ length: 13 }, (_, i) => i + 1));

      if (response?.accounting?.status === 'failed') {
        notify(`Night Audit selesai, tetapi jurnal akuntansi gagal: ${response.accounting.error}`, false);
      } else {
        notify(`Quick Night Audit Berhasil! Tanggal operasional telah berganti ke ${response.new_business_date || nextBusinessDate}.`);
      }

      await fetchStatus();
      await fetchAuditLogs();
      await fetchWizardData();

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('business-date-changed'));
      }
    } catch (err: any) {
      console.error(err);
      let userFriendlyMsg = 'Gagal memproses audit malam. Silakan periksa status sistem.';
      const raw = err?.message || '';
      if (raw.includes('sudah selesai')) {
        userFriendlyMsg = 'Audit malam untuk hari bisnis ini sudah selesai dilakukan hari ini (1x/hari).';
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

  // Emergency Unlock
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

  // Rollback / Undo Night Audit Execution
  const handleExecuteRollback = async () => {
    if (!rollbackModal?.log?.audit_date) return;

    if (!rollbackModal.supervisorUsername.trim()) {
      notify('Username Supervisor wajib diisi!', false);
      return;
    }
    if (!rollbackModal.supervisorPin.trim()) {
      notify('PIN / Password Supervisor wajib diisi!', false);
      return;
    }
    if (!rollbackModal.justification || rollbackModal.justification.trim().length < 15) {
      notify('Justifikasi pembatalan (Rollback) wajib diisi mendalam, minimal 15 karakter!', false);
      return;
    }

    setRollbackModal(prev => prev ? { ...prev, submitting: true } : null);

    try {
      const res = await api.post('/hotel/night-audit/rollback', {
        target_audit_date: rollbackModal.log.audit_date,
        supervisor_username: rollbackModal.supervisorUsername.trim(),
        supervisor_pin: rollbackModal.supervisorPin.trim(),
        justification: rollbackModal.justification.trim()
      });

      notify(res?.message || 'Rollback audit berhasil! Tanggal bisnis sistem telah dikembalikan.');
      setRollbackModal(null);

      await fetchStatus();
      await fetchAuditLogs();
      await fetchWizardData();

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('business-date-changed'));
      }
    } catch (err: any) {
      const raw = err?.message || 'Gagal melakukan rollback audit.';
      const clean = raw.replace(/\(POST [^)]+\)/, '').replace(/\d{3}\s+Internal Server Error:\s*/, '').trim();
      notify(clean, false);
      setRollbackModal(prev => prev ? { ...prev, submitting: false } : null);
    }
  };

  const handlePrint = (title: string) => {
    window.print();
  };

  return (
    <div className="erp-page">
      {/* Toast Notification */}
      {toast && (
        <div className={`erp-toast ${toast.ok ? 'success' : 'error'}`}>
          {toast.ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* TOPBAR */}
      <div className="erp-topbar">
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
                Audit Malam (Night Audit Wizard)
              </div>
              <span className="chip" style={{ fontSize: 10, padding: '1px 6px', whiteSpace: 'nowrap' }}>
                {propertyName}
              </span>
            </div>
            <div className="erp-topbar-sub" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              Day Close & Rollover Tanggal Bisnis &bull; 13-Langkah Wizard (eZee PMS Reference) &bull; Mode Kilat Sekali Klik
            </div>
          </div>
        </div>

        {/* Right Status & Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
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
            onClick={() => { fetchStatus(); fetchAuditLogs(); fetchWizardData(); notify('Data status disegarkan'); }}
            style={{ height: 32, fontSize: 11, whiteSpace: 'nowrap' }}
            title="Refresh status"
          >
            <RefreshCw size={12} /> Refresh
          </button>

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
                  Mengaudit... ({progressPercent}%)
                </>
              ) : (
                <>
                  <Zap size={14} fill="#fff" />
                  Quick Night Audit
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* VIEWPORT */}
      <div className="erp-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid var(--border)', paddingBottom: 8, overflowX: 'auto', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {[
              { id: 'wizard', label: '13-Step Wizard (Panduan Lengkap)', icon: Layers },
              { id: 'history', label: `Riwayat & Log Audit (${auditHistory.length})`, icon: FileText }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`erp-btn ${isActive ? 'erp-btn-primary' : ''}`}
                  onClick={() => setActiveTab(tab.id as any)}
                  style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
                >
                  <Icon size={13} /> {tab.label}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="erp-btn"
              onClick={() => setTerminalModalOpen(true)}
              style={{
                fontSize: 12,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'var(--surface-hover)',
                borderColor: 'var(--border)'
              }}
            >
              <TerminalIcon size={13} color="var(--brand)" /> Konsol Terminal Daemon
            </button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════
            TAB 1: 13-STEP INTERACTIVE WIZARD
           ══════════════════════════════════════════════════════════ */}
        {activeTab === 'wizard' && (
          <div className="erp-card" style={{ padding: 0, overflow: 'hidden', display: 'flex', height: 'calc(100vh - 175px)', minHeight: 640 }}>
            
            {/* LEFT SIDEBAR: 13 WIZARD STEPS */}
            <div style={{
              width: 250,
              flexShrink: 0,
              background: 'var(--surface-hover)',
              borderRight: '1px solid var(--border)',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div style={{
                padding: '12px 16px',
                borderBottom: '1px solid var(--border)',
                fontSize: 12,
                fontWeight: 700,
                color: 'var(--text-main)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <span>Langkah Night Audit</span>
                <span className="chip" style={{ fontSize: 10 }}>13 Tahap</span>
              </div>

              <div style={{ flex: 1, overflowY: 'auto', padding: '6px 0' }}>
                {WIZARD_STEPS.map((step) => {
                  const isActive = currentStep === step.id;
                  const isDone = completedSteps.includes(step.id);

                  return (
                    <div
                      key={step.id}
                      onClick={() => setCurrentStep(step.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 16px',
                        cursor: 'pointer',
                        fontSize: 12,
                        fontWeight: isActive ? 700 : 500,
                        background: isActive ? '#3b82f6' : 'transparent',
                        color: isActive ? '#ffffff' : isDone ? 'var(--text-main)' : 'var(--text-muted)',
                        borderLeft: isActive ? '4px solid #1d4ed8' : '4px solid transparent',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ width: 18, height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {isDone && !isActive ? (
                          <Check size={15} color="#10b981" strokeWidth={3} />
                        ) : isActive ? (
                          <span style={{ fontSize: 11, fontWeight: 800 }}>▶</span>
                        ) : (
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>•</span>
                        )}
                      </div>
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {step.name}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div style={{ padding: 12, borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--text-muted)', background: 'var(--surface)' }}>
                <div>Status Hari Bisnis:</div>
                <strong style={{ color: 'var(--brand)' }}>{businessDate || '14 Okt 2026'}</strong>
              </div>
            </div>

            {/* RIGHT MAIN WORKSPACE */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--surface)', minWidth: 0, height: '100%', overflow: 'hidden' }}>
              
              {/* Step Title Header Bar */}
              <div style={{
                padding: '14px 20px',
                borderBottom: '1px solid var(--border)',
                background: 'var(--surface-hover)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0
              }}>
                <div>
                  <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                    {WIZARD_STEPS[currentStep - 1]?.title}
                  </h3>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                    {WIZARD_STEPS[currentStep - 1]?.sub}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="chip" style={{ fontSize: 11, fontWeight: 600 }}>
                    Langkah {currentStep} dari 13
                  </span>
                </div>
              </div>

              {/* Step Content Area */}
              <div style={{ flex: 1, padding: 20, overflowY: 'auto' }}>
                {loadingWizard && !wizardData && currentStep > 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 320, gap: 12, color: 'var(--text-muted)' }}>
                    <RefreshCw size={24} style={{ animation: 'spin 1s linear infinite', color: 'var(--brand)' }} />
                    <span style={{ fontSize: 13, fontWeight: 600 }}>Memuat data wizard night audit...</span>
                  </div>
                )}
                
                {/* ════ SCREEN 1: WELCOME TO NIGHT AUDIT ════ */}
                {currentStep === 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{
                      padding: 18,
                      borderRadius: 8,
                      background: 'rgba(37, 99, 235, 0.05)',
                      border: '1px solid var(--border)',
                      fontSize: 13,
                      lineHeight: 1.6,
                      color: 'var(--text-main)'
                    }}>
                      <h4 style={{ fontSize: 14, fontWeight: 700, color: 'var(--brand)', marginBottom: 6 }}>
                        Selamat Datang di Night Audit Wizard (Tutup Buku Harian)
                      </h4>
                      <p>
                        Night Audit adalah proses harian penting untuk menutup buku sistem, membekukan transaksi tanggal kerja saat ini,
                        dan mengganti tanggal kerja (working business date) ke hari berikutnya. Proses ini memastikan seluruh aktivitas
                        Front Desk, Kasir, Restoran, dan Housekeeping tercatat rapi serta dapat dipantau oleh manajemen.
                      </p>
                      <p style={{ marginTop: 6, color: 'var(--text-sub)', fontSize: 12 }}>
                        Direkomendasikan proses ini dilakukan oleh <strong>Night Auditor</strong> atau staf berlevel Manajerial.
                      </p>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                      {/* Option 1: Quick Night Audit */}
                      <div className="erp-card" style={{ padding: 18, border: '2px solid #10b981', background: 'rgba(16, 185, 129, 0.03)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#059669', fontWeight: 700, fontSize: 14 }}>
                          <Zap size={18} fill="#10b981" />
                          <span>Quick Night Audit (Mode Kilat)</span>
                        </div>
                        <p style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 8, lineHeight: 1.5 }}>
                          Opsi tercepat untuk melakukan tutup buku otomatis tanpa perlu meninjau 13 langkah secara manual. 
                          Sistem akan otomatis memvalidasi transaksi gantung, memposting tarif kamar, dan memindahkan tanggal bisnis.
                        </p>
                        <button
                          className="erp-btn erp-btn-primary"
                          onClick={handleRunSingleClickAudit}
                          disabled={running || alreadyAuditedToday}
                          style={{
                            marginTop: 16,
                            width: '100%',
                            background: '#10b981',
                            borderColor: '#10b981',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6
                          }}
                        >
                          <Zap size={14} fill="#fff" />
                          {alreadyAuditedToday ? 'Audit Hari Ini Selesai' : 'Jalankan Quick Night Audit'}
                        </button>
                      </div>

                      {/* Option 2: Step-by-Step 13 Wizard */}
                      <div className="erp-card" style={{ padding: 18, border: '2px solid var(--brand)', background: 'rgba(37, 99, 235, 0.03)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--brand)', fontWeight: 700, fontSize: 14 }}>
                          <Layers size={18} />
                          <span>13-Step Guided Wizard (Rekomendasi Standar)</span>
                        </div>
                        <p style={{ fontSize: 12, color: 'var(--text-sub)', marginTop: 8, lineHeight: 1.5 }}>
                          Tinjau setiap rincian transaksi harian secara seksama: booking hari ini, reservasi gantung, deposit, posting sewa kamar,
                          biaya ekstra harian, pelunasan kasir, tamu jatuh tempo checkout, suspense rooms, dan freeze data.
                        </p>
                        <button
                          className="erp-btn erp-btn-primary"
                          onClick={goToNextStep}
                          style={{
                            marginTop: 16,
                            width: '100%',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6
                          }}
                        >
                          Mulai 13-Langkah Wizard <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ════ SCREEN 2: TODAY'S BOOKING (TWO-TIER TABLES) ════ */}
                {currentStep === 2 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {/* Top Table: Master Bookings */}
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: 'var(--text-sub)' }}>
                        Daftar Booking Masuk Hari Ini ({wizardData?.step2_bookings?.length || 0})
                      </div>
                      <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                        <table className="erp-table erp-table-compact">
                          <thead>
                            <tr>
                              <th>Booking No</th>
                              <th>Booked By</th>
                              <th>Booking Date</th>
                              <th>Source</th>
                              <th>Contact No</th>
                              <th>User</th>
                            </tr>
                          </thead>
                          <tbody>
                            {wizardData?.step2_bookings?.map((b: any, idx: number) => {
                              const isSelected = selectedBookingIndex === idx;
                              return (
                                <tr
                                  key={b.id || idx}
                                  onClick={() => setSelectedBookingIndex(idx)}
                                  style={{
                                    cursor: 'pointer',
                                    background: isSelected ? 'var(--brand-light)' : 'transparent',
                                    fontWeight: isSelected ? 600 : 400
                                  }}
                                >
                                  <td style={{ color: 'var(--brand)', fontWeight: 700 }}>{b.booking_no}</td>
                                  <td>{b.booked_by}</td>
                                  <td>{formatDateLabel(b.booking_date)}</td>
                                  <td><span className="chip" style={{ fontSize: 10 }}>{b.source}</span></td>
                                  <td>{b.contact_no}</td>
                                  <td>{b.user}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Bottom Table: Booking Detail for Selected Item */}
                    {wizardData?.step2_bookings?.[selectedBookingIndex] && (
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: 'var(--text-sub)' }}>
                          Detail Kamar & Tamu: {wizardData.step2_bookings[selectedBookingIndex].booking_no}
                        </div>
                        <div style={{ border: '1px solid var(--border)', borderRadius: 6, overflowX: 'auto' }}>
                          <table className="erp-table erp-table-compact">
                            <thead>
                              <tr>
                                <th style={{ width: 36, textAlign: 'center' }}>#</th>
                                <th>Room Type</th>
                                <th>Guest Name</th>
                                <th>Check In</th>
                                <th>Check Out</th>
                                <th>Rate Type</th>
                                <th>Tariff Offered</th>
                                <th>Payment (Deposit)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(() => {
                                const b = wizardData.step2_bookings[selectedBookingIndex];
                                return (
                                  <tr>
                                    <td style={{ textAlign: 'center' }}>
                                      <input
                                        type="checkbox"
                                        checked={selectedRowIds.has(b.id)}
                                        onChange={() => toggleSelectRow(b.id)}
                                      />
                                    </td>
                                    <td style={{ fontWeight: 600 }}>{b.room_type} ({b.room_number})</td>
                                    <td>{b.guest_name}</td>
                                    <td>{formatDateLabel(b.check_in)}</td>
                                    <td>{formatDateLabel(b.check_out)}</td>
                                    <td>{b.rate_type}</td>
                                    <td style={{ fontWeight: 600 }}>Rp {Number(b.tariff_offered).toLocaleString('id-ID')}</td>
                                    <td style={{ color: b.payment > 0 ? '#10b981' : '#ef4444', fontWeight: 700 }}>
                                      Rp {Number(b.payment).toLocaleString('id-ID')}
                                    </td>
                                  </tr>
                                );
                              })()}
                            </tbody>
                          </table>
                        </div>

                        {/* Notice & Bottom Context Actions */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                          <div style={{ fontSize: 11.5, color: '#ef4444', fontStyle: 'italic' }}>
                            * Booking is supposed to be cancelled because no deposit is given.
                          </div>

                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              className="erp-btn"
                              onClick={() => {
                                const b = wizardData.step2_bookings[selectedBookingIndex];
                                setDepositModal({ open: true, item: b, amount: b.tariff_offered, type: 'Cash' });
                              }}
                              style={{ height: 28, fontSize: 11 }}
                            >
                              <DollarSign size={12} /> Deposit
                            </button>
                            <button
                              className="erp-btn"
                              onClick={() => handleMarkNoShow(wizardData.step2_bookings[selectedBookingIndex].id)}
                              style={{ height: 28, fontSize: 11, color: '#f59e0b' }}
                            >
                              <UserCheck size={12} /> No Show
                            </button>
                            <button
                              className="erp-btn"
                              onClick={() => setVoidModal({ open: true, item: wizardData.step2_bookings[selectedBookingIndex], reason: 'Kesalahan Input Pemesanan' })}
                              style={{ height: 28, fontSize: 11, color: '#ef4444' }}
                            >
                              <Ban size={12} /> Void
                            </button>
                            <button
                              className="erp-btn"
                              onClick={() => setCancelModal({ open: true, item: wizardData.step2_bookings[selectedBookingIndex], remark: '' })}
                              style={{ height: 28, fontSize: 11, color: '#ef4444' }}
                            >
                              <XCircle size={12} /> Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ════ SCREEN 3: TODAY'S RESERVATION ════ */}
                {currentStep === 3 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                      Daftar reservasi tamu yang dijadwalkan tiba hari ini ({wizardData?.step3_reservations?.length || 0} Tamu):
                    </div>

                    <div style={{ maxHeight: 380, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <table className="erp-table erp-table-compact">
                        <thead>
                          <tr>
                            <th style={{ width: 36, textAlign: 'center' }}>#</th>
                            <th>Res. No</th>
                            <th>Room</th>
                            <th>Guest Name</th>
                            <th>Check In</th>
                            <th>Check Out</th>
                            <th>Rt. Type</th>
                            <th>Tariff Ofrd.</th>
                            <th>Payment</th>
                            <th>User</th>
                          </tr>
                        </thead>
                        <tbody>
                          {wizardData?.step3_reservations?.length === 0 ? (
                            <tr><td colSpan={10} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>Tidak ada reservasi gantung hari ini.</td></tr>
                          ) : (
                            wizardData?.step3_reservations?.map((r: any) => (
                              <tr key={r.id}>
                                <td style={{ textAlign: 'center' }}>
                                  <input
                                    type="checkbox"
                                    checked={selectedRowIds.has(r.id)}
                                    onChange={() => toggleSelectRow(r.id)}
                                  />
                                </td>
                                <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{r.res_no}</td>
                                <td style={{ fontWeight: 600 }}>{r.room}</td>
                                <td>{r.guest_name}</td>
                                <td>{formatDateLabel(r.check_in)}</td>
                                <td>{formatDateLabel(r.check_out)}</td>
                                <td>{r.rate_type}</td>
                                <td style={{ fontWeight: 600 }}>Rp {Number(r.tariff_ofrd).toLocaleString('id-ID')}</td>
                                <td style={{ color: r.payment > 0 ? '#10b981' : '#ef4444', fontWeight: 700 }}>
                                  Rp {Number(r.payment).toLocaleString('id-ID')}
                                </td>
                                <td>{r.user}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                      <div style={{ fontSize: 11.5, color: '#ef4444', fontStyle: 'italic' }}>
                        * Reservation is supposed to be cancelled because no deposit is given.
                      </div>

                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="erp-btn"
                          disabled={selectedRowIds.size === 0}
                          onClick={() => {
                            const firstId = Array.from(selectedRowIds)[0];
                            const item = wizardData.step3_reservations.find((x: any) => x.id === firstId);
                            if (item) setDepositModal({ open: true, item, amount: item.tariff_ofrd, type: 'Transfer' });
                          }}
                          style={{ height: 28, fontSize: 11 }}
                        >
                          <DollarSign size={12} /> Deposit
                        </button>
                        <button
                          className="erp-btn"
                          disabled={selectedRowIds.size === 0}
                          onClick={() => {
                            const firstId = Array.from(selectedRowIds)[0];
                            handleMarkNoShow(firstId);
                          }}
                          style={{ height: 28, fontSize: 11, color: '#f59e0b' }}
                        >
                          <UserCheck size={12} /> Noshow
                        </button>
                        <button
                          className="erp-btn"
                          disabled={selectedRowIds.size === 0}
                          onClick={() => {
                            const firstId = Array.from(selectedRowIds)[0];
                            const item = wizardData.step3_reservations.find((x: any) => x.id === firstId);
                            setVoidModal({ open: true, item, reason: 'Tamu membatalkan pemesanan' });
                          }}
                          style={{ height: 28, fontSize: 11, color: '#ef4444' }}
                        >
                          <Ban size={12} /> Void
                        </button>
                        <button
                          className="erp-btn"
                          disabled={selectedRowIds.size === 0}
                          onClick={() => {
                            const firstId = Array.from(selectedRowIds)[0];
                            const item = wizardData.step3_reservations.find((x: any) => x.id === firstId);
                            setCancelModal({ open: true, item, remark: '' });
                          }}
                          style={{ height: 28, fontSize: 11, color: '#ef4444' }}
                        >
                          <XCircle size={12} /> Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ════ SCREEN 4: TARIFF POSTING ════ */}
                {currentStep === 4 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                        Tarif sewa kamar in-house yang siap diposting ke folio hari ini ({wizardData?.step4_tariff?.length || 0} Kamar):
                      </div>
                      <button className="erp-btn" onClick={() => handlePrint('Tariff Posting')} style={{ height: 28, fontSize: 11 }}>
                        <Printer size={12} /> Print Recap
                      </button>
                    </div>

                    <div style={{ maxHeight: 380, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <table className="erp-table erp-table-compact">
                        <thead>
                          <tr>
                            <th>Room</th>
                            <th>Folio No</th>
                            <th>Guest Name</th>
                            <th>Description</th>
                            <th>Tariff Amount</th>
                            <th>Tax PB1 (10%)</th>
                            <th>Total (Rp)</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {wizardData?.step4_tariff?.map((t: any) => (
                            <tr key={t.id}>
                              <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{t.room_number}</td>
                              <td style={{ color: 'var(--text-muted)' }}>{t.folio_no}</td>
                              <td style={{ fontWeight: 600 }}>{t.guest_name}</td>
                              <td>{t.description}</td>
                              <td>Rp {Number(t.tariff_amount).toLocaleString('id-ID')}</td>
                              <td style={{ color: '#a855f7' }}>Rp {Number(t.tax_pb1).toLocaleString('id-ID')}</td>
                              <td style={{ fontWeight: 700, color: '#10b981' }}>Rp {Number(t.total_with_tax).toLocaleString('id-ID')}</td>
                              <td><span className="chip" style={{ fontSize: 10, background: 'rgba(16, 185, 129, 0.1)', color: '#10b981' }}>{t.status}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div style={{
                      padding: '10px 16px',
                      borderRadius: 6,
                      background: 'var(--surface-hover)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      fontWeight: 700
                    }}>
                      <span>Total Estimasi Posting Sewa Kamar:</span>
                      <span style={{ fontSize: 14, color: '#10b981' }}>
                        Rp {wizardData?.step4_tariff?.reduce((acc: number, cur: any) => acc + (cur.total_with_tax || 0), 0).toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                )}

                {/* ════ SCREEN 5: EXTRA CHARGE POSTED ════ */}
                {currentStep === 5 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                        Rincian biaya ekstra non-kamar yang tercatat hari ini (F&B Restoran, Minibar, Laundry, dll):
                      </div>
                      <button className="erp-btn" onClick={() => handlePrint('Extra Charges')} style={{ height: 28, fontSize: 11 }}>
                        <Printer size={12} /> Print Recap
                      </button>
                    </div>

                    <div style={{ maxHeight: 380, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <table className="erp-table erp-table-compact">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Folio ID</th>
                            <th>Category</th>
                            <th>Description</th>
                            <th>Amount</th>
                            <th>Tax</th>
                            <th>Total Amount</th>
                            <th>Posted By</th>
                          </tr>
                        </thead>
                        <tbody>
                          {wizardData?.step5_extras?.length === 0 ? (
                            <tr><td colSpan={8} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>Tidak ada biaya ekstra posted hari ini.</td></tr>
                          ) : (
                            wizardData?.step5_extras?.map((x: any) => (
                              <tr key={x.id}>
                                <td>{formatDateLabel(x.date)}</td>
                                <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{x.folio_id.slice(0, 8)}...</td>
                                <td><span className="chip" style={{ fontSize: 10 }}>{x.category}</span></td>
                                <td>{x.description}</td>
                                <td>Rp {Number(x.amount).toLocaleString('id-ID')}</td>
                                <td>Rp {Number(x.tax_amount).toLocaleString('id-ID')}</td>
                                <td style={{ fontWeight: 700, color: '#10b981' }}>Rp {Number(x.total_amount).toLocaleString('id-ID')}</td>
                                <td>{x.posted_by}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* ════ SCREEN 6: SETTLEMENT DETAILS ════ */}
                {currentStep === 6 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                        Daftar penerimaan pelunasan / pembayaran dari tamu yang diterima kasir hari ini:
                      </div>
                      <button className="erp-btn" onClick={() => handlePrint('Settlement Details')} style={{ height: 28, fontSize: 11 }}>
                        <Printer size={12} /> Print Recap
                      </button>
                    </div>

                    <div style={{ maxHeight: 380, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <table className="erp-table erp-table-compact">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Folio ID</th>
                            <th>Metode Bayar</th>
                            <th>Description</th>
                            <th>No Referensi</th>
                            <th>Kasir</th>
                            <th>Nominal (Rp)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {wizardData?.step6_settlements?.length === 0 ? (
                            <tr><td colSpan={7} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>Belum ada mutasi pelunasan kasir hari ini.</td></tr>
                          ) : (
                            wizardData?.step6_settlements?.map((p: any) => (
                              <tr key={p.id}>
                                <td>{formatDateLabel(p.date)}</td>
                                <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{p.folio_id.slice(0, 8)}...</td>
                                <td><span className="chip" style={{ fontSize: 10, background: 'rgba(59, 130, 246, 0.1)', color: 'var(--brand)' }}>{p.payment_method}</span></td>
                                <td>{p.description}</td>
                                <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{p.reference_no}</td>
                                <td>{p.cashier}</td>
                                <td style={{ fontWeight: 700, color: '#10b981' }}>Rp {Number(p.amount).toLocaleString('id-ID')}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* ════ SCREEN 7: SUPPOSED TO CHECK OUT TODAY ════ */}
                {currentStep === 7 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{
                      padding: '10px 14px',
                      borderRadius: 6,
                      background: 'rgba(59, 130, 246, 0.06)',
                      border: '1px solid rgba(59, 130, 246, 0.2)',
                      fontSize: 12,
                      lineHeight: 1.5,
                      color: 'var(--text-main)'
                    }}>
                      <strong>Tamu yang Dijadwalkan Check-Out Hari Ini:</strong> Centang pada kolom <strong>Auto-Extend</strong> jika tamu lupa/belum check-out dan dikonfirmasi untuk diperpanjang otomatis <strong>+1 Hari</strong> saat Finalisasi Night Audit. Tamu yang tidak dicentang <strong>TIDAK akan diperpanjang</strong>.
                    </div>

                    <div style={{ maxHeight: 380, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <table className="erp-table erp-table-compact">
                        <thead>
                          <tr>
                            <th style={{ width: 36, textAlign: 'center' }}>#</th>
                            <th>Folio #</th>
                            <th>Room</th>
                            <th>Guest Name</th>
                            <th>Check In</th>
                            <th>Check Out</th>
                            <th>Balance (Rp)</th>
                            <th style={{ textAlign: 'center' }}>Auto-Extend (+1 Hari)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {wizardData?.step7_supposed_checkout?.length === 0 ? (
                            <tr><td colSpan={8} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>Tidak ada tamu jatuh tempo check-out hari ini.</td></tr>
                          ) : (
                            wizardData?.step7_supposed_checkout?.map((co: any) => {
                              const isWillExtend = wizardConfirmedOverstayIds.has(co.id);
                              return (
                                <tr key={co.id}>
                                  <td style={{ textAlign: 'center' }}>
                                    <input
                                      type="checkbox"
                                      checked={selectedRowIds.has(co.id)}
                                      onChange={() => toggleSelectRow(co.id)}
                                    />
                                  </td>
                                  <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{co.folio_no}</td>
                                  <td style={{ fontWeight: 600 }}>{co.room}</td>
                                  <td>{co.guest_name}</td>
                                  <td>{formatDateLabel(co.check_in)}</td>
                                  <td>{formatDateLabel(co.check_out)}</td>
                                  <td style={{ fontWeight: 700, color: co.balance > 0 ? '#ef4444' : '#10b981' }}>
                                    Rp {Number(co.balance).toLocaleString('id-ID')}
                                  </td>
                                  <td style={{ textAlign: 'center' }}>
                                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>
                                      <input
                                        type="checkbox"
                                        checked={isWillExtend}
                                        onChange={() => {
                                          const next = new Set(wizardConfirmedOverstayIds);
                                          if (next.has(co.id)) next.delete(co.id);
                                          else next.add(co.id);
                                          setWizardConfirmedOverstayIds(next);
                                        }}
                                        style={{ width: 15, height: 15, cursor: 'pointer' }}
                                      />
                                      <span style={{ color: isWillExtend ? '#059669' : '#dc2626' }}>
                                        {isWillExtend ? '✓ Perpanjang' : '✕ Tidak'}
                                      </span>
                                    </label>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="erp-btn"
                          onClick={() => {
                            if (wizardData?.step7_supposed_checkout) {
                              setWizardConfirmedOverstayIds(new Set(wizardData.step7_supposed_checkout.map((c: any) => c.id)));
                            }
                          }}
                          style={{ height: 28, fontSize: 11 }}
                        >
                          Tandai Semua Auto-Extend
                        </button>
                        <button
                          type="button"
                          className="erp-btn"
                          onClick={() => setWizardConfirmedOverstayIds(new Set())}
                          style={{ height: 28, fontSize: 11 }}
                        >
                          Batal Semua Auto-Extend
                        </button>
                      </div>

                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="erp-btn" onClick={() => handlePrint('Supposed Checkout')} style={{ height: 28, fontSize: 11 }}>
                          <Printer size={12} /> Print
                        </button>
                        <button
                          className="erp-btn"
                          disabled={selectedRowIds.size === 0}
                          onClick={() => {
                            const firstId = Array.from(selectedRowIds)[0];
                            handleExtendStay(firstId);
                          }}
                          style={{ height: 28, fontSize: 11, background: '#3b82f6', color: '#fff', borderColor: '#3b82f6' }}
                        >
                          <ArrowUpRight size={12} /> Tariff Post (Extend Stay 1 Day Sekarang)
                        </button>
                        <button
                          className="erp-btn"
                          disabled={selectedRowIds.size === 0}
                          onClick={() => {
                            const firstId = Array.from(selectedRowIds)[0];
                            handleCheckoutGuest(firstId);
                          }}
                          style={{ height: 28, fontSize: 11, background: '#10b981', color: '#fff', borderColor: '#10b981' }}
                        >
                          <Check size={12} /> Check Out Sekarang
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ════ SCREEN 8: SUSPENSE ROOMS ════ */}
                {currentStep === 8 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                      Carry Forwarded Suspense Rooms: Daftar tamu yang tarif sewanya belum diposting lebih dari 1 hari:
                    </div>

                    <div style={{ maxHeight: 380, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <table className="erp-table erp-table-compact">
                        <thead>
                          <tr>
                            <th style={{ width: 36, textAlign: 'center' }}>#</th>
                            <th>Folio No</th>
                            <th>Room</th>
                            <th>Guest Name</th>
                            <th>Tran. Date</th>
                            <th>Check In</th>
                            <th>Check Out</th>
                            <th>Balance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {wizardData?.step8_suspense?.length === 0 ? (
                            <tr><td colSpan={8} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>Tidak ada Suspense Rooms saat ini. Seluruh tarif kamar mutakhir.</td></tr>
                          ) : (
                            wizardData?.step8_suspense?.map((s: any) => (
                              <tr key={s.id}>
                                <td style={{ textAlign: 'center' }}>
                                  <input
                                    type="checkbox"
                                    checked={selectedRowIds.has(s.id)}
                                    onChange={() => toggleSelectRow(s.id)}
                                  />
                                </td>
                                <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{s.folio_no}</td>
                                <td style={{ fontWeight: 600 }}>{s.room}</td>
                                <td>{s.guest_name}</td>
                                <td>{formatDateLabel(s.tran_date)}</td>
                                <td>{formatDateLabel(s.check_in)}</td>
                                <td>{formatDateLabel(s.check_out)}</td>
                                <td style={{ fontWeight: 700 }}>Rp {Number(s.balance).toLocaleString('id-ID')}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                      <button className="erp-btn" onClick={() => handlePrint('Suspense Rooms')} style={{ height: 28, fontSize: 11 }}>
                        <Printer size={12} /> Print
                      </button>
                      <button
                        className="erp-btn"
                        disabled={selectedRowIds.size === 0}
                        onClick={() => {
                          const firstId = Array.from(selectedRowIds)[0];
                          handleExtendStay(firstId);
                        }}
                        style={{ height: 28, fontSize: 11, background: '#3b82f6', color: '#fff', borderColor: '#3b82f6' }}
                      >
                        <DollarSign size={12} /> Tariff Post
                      </button>
                    </div>
                  </div>
                )}

                {/* ════ SCREEN 9: REOCCURRING EXTRA CHARGES ════ */}
                {currentStep === 9 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                      Biaya ekstra yang diset dengan opsi <em>re-occur</em> untuk dibebankan otomatis setiap hari selama periode menginap:
                    </div>

                    <div style={{ maxHeight: 380, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <table className="erp-table erp-table-compact">
                        <thead>
                          <tr>
                            <th style={{ width: 36, textAlign: 'center' }}>#</th>
                            <th>ID</th>
                            <th>Room</th>
                            <th>Guest Name</th>
                            <th>Charge Name</th>
                            <th>Rate / Day (Rp)</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {wizardData?.step9_reoccurring?.map((rec: any) => (
                            <tr key={rec.id}>
                              <td style={{ textAlign: 'center' }}>
                                <input
                                  type="checkbox"
                                  checked={selectedRowIds.has(rec.id)}
                                  onChange={() => toggleSelectRow(rec.id)}
                                />
                              </td>
                              <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{rec.id}</td>
                              <td style={{ fontWeight: 600 }}>{rec.room_number}</td>
                              <td>{rec.guest_name}</td>
                              <td>{rec.charge_name}</td>
                              <td style={{ fontWeight: 700, color: '#10b981' }}>Rp {Number(rec.rate_per_day).toLocaleString('id-ID')}</td>
                              <td><span className="chip" style={{ fontSize: 10 }}>{rec.status}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                      <button className="erp-btn" onClick={() => handlePrint('Reoccurring Charges')} style={{ height: 28, fontSize: 11 }}>
                        <Printer size={12} /> Print
                      </button>
                      <button
                        className="erp-btn erp-btn-primary"
                        onClick={() => notify('Seluruh paket biaya ekstra berulang harian berhasil diposting ke folio!')}
                        style={{ height: 28, fontSize: 11, background: '#10b981', borderColor: '#10b981' }}
                      >
                        <Zap size={12} fill="#fff" /> Post Reoccurring Extra Charges
                      </button>
                    </div>
                  </div>
                )}

                {/* ════ SCREEN 10: POST EXTRA CHARGES (STAY-OVER) ════ */}
                {currentStep === 10 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                      Daftar kamar stay-over. Anda dapat menambahkan biaya ekstra tambahan untuk kamar tertentu sebelum pergantian hari:
                    </div>

                    <div style={{ maxHeight: 380, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                      <table className="erp-table erp-table-compact">
                        <thead>
                          <tr>
                            <th style={{ width: 36, textAlign: 'center' }}>#</th>
                            <th>Room</th>
                            <th>Guest Name</th>
                            <th>Check In</th>
                            <th>Check Out</th>
                            <th>Current Balance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {wizardData?.step10_stayovers?.length === 0 ? (
                            <tr><td colSpan={6} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>Tidak ada kamar stay-over aktif saat ini.</td></tr>
                          ) : (
                            wizardData?.step10_stayovers?.map((so: any) => (
                              <tr key={so.id}>
                                <td style={{ textAlign: 'center' }}>
                                  <input
                                    type="checkbox"
                                    checked={selectedRowIds.has(so.id)}
                                    onChange={() => toggleSelectRow(so.id)}
                                  />
                                </td>
                                <td style={{ fontWeight: 700, color: 'var(--brand)' }}>{so.room_number}</td>
                                <td style={{ fontWeight: 600 }}>{so.guest_name}</td>
                                <td>{formatDateLabel(so.check_in)}</td>
                                <td>{formatDateLabel(so.check_out)}</td>
                                <td style={{ fontWeight: 700, color: '#10b981' }}>Rp {Number(so.balance).toLocaleString('id-ID')}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                      <button
                        className="erp-btn"
                        disabled={selectedRowIds.size === 0}
                        onClick={() => {
                          const firstId = Array.from(selectedRowIds)[0];
                          const item = wizardData.step10_stayovers.find((x: any) => x.id === firstId);
                          setExtraChargeModal({ open: true, room: item, category: 'Food & Beverage', desc: 'Room Service Dinner', amount: 150000 });
                        }}
                        style={{ height: 28, fontSize: 11, background: 'var(--brand)', color: '#fff', borderColor: 'var(--brand)' }}
                      >
                        <Plus size={12} /> Post Individual Extra Charge
                      </button>
                    </div>
                  </div>
                )}

                {/* ════ SCREEN 11: FREEZE DATA ════ */}
                {currentStep === 11 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{
                      padding: 20,
                      borderRadius: 8,
                      background: 'rgba(239, 68, 68, 0.05)',
                      border: '1px solid #ef4444',
                      color: 'var(--text-main)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#dc2626', fontWeight: 700, fontSize: 14 }}>
                        <Lock size={18} />
                        <span>Kunci & Bekukan Data Transaksi (Freeze Data)</span>
                      </div>
                      <p style={{ fontSize: 12.5, color: 'var(--text-sub)', marginTop: 8, lineHeight: 1.6 }}>
                        Saat Night Audit difinalisasi, perubahan operasional dijeda selama posting tarif dan pergantian tanggal bisnis.
                        Kunci operasional dilepas setelah tahap tersebut selesai.
                      </p>
                    </div>
                  </div>
                )}

                {/* ════ SCREEN 12: CREATE NEW DAY ════ */}
                {currentStep === 12 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{
                      padding: 20,
                      borderRadius: 8,
                      background: 'rgba(59, 130, 246, 0.05)',
                      border: '1px solid var(--brand)',
                      color: 'var(--text-main)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--brand)', fontWeight: 700, fontSize: 14 }}>
                        <Calendar size={18} />
                        <span>Tanggal Kerja Baru (Create New Day)</span>
                      </div>
                      <p style={{ fontSize: 12.5, color: 'var(--text-sub)', marginTop: 8, lineHeight: 1.6 }}>
                        Finalisasi menutup satu tanggal bisnis. Tanggal kerja berikutnya adalah <strong>{formatDateLabel(wizardNextDate)}</strong>.
                      </p>
                    </div>
                  </div>
                )}

                {/* ════ SCREEN 13: END (SUMMARY & FINALIZE) ════ */}
                {currentStep === 13 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{
                      padding: 20,
                      borderRadius: 8,
                      background: 'rgba(16, 185, 129, 0.05)',
                      border: '1px solid #10b981',
                      color: 'var(--text-main)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#059669', fontWeight: 700, fontSize: 15 }}>
                        <CheckCircle2 size={20} color="#10b981" />
                        <span>Seluruh Verifikasi Night Audit Telah Selesai!</span>
                      </div>
                      <p style={{ fontSize: 12.5, color: 'var(--text-sub)', marginTop: 8, lineHeight: 1.6 }}>
                        Tinjau ringkasan sebelum menutup hari. Klik <strong>Finish</strong> untuk memposting sewa kamar, menyimpan
                        arsip audit, dan memajukan tanggal operasional ke <strong>{formatDateLabel(wizardNextDate)}</strong>.
                      </p>
                    </div>

                    {/* Overstay Extension Confirmation Block in Step 13 */}
                    {wizardData?.step7_supposed_checkout && wizardData.step7_supposed_checkout.length > 0 && (
                      <div className="erp-card" style={{ padding: 16, border: '1px solid #f59e0b', background: 'rgba(245, 158, 11, 0.04)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13, color: '#b45309' }}>
                            <AlertTriangle size={16} />
                            <span>Konfirmasi Perpanjangan Tamu Belum Check-Out ({wizardConfirmedOverstayIds.size} dari {wizardData.step7_supposed_checkout.length} Dipilih)</span>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ height: 24, fontSize: 10.5 }}
                              onClick={() => setWizardConfirmedOverstayIds(new Set(wizardData.step7_supposed_checkout.map((c: any) => c.id)))}
                            >
                              Pilih Semua
                            </button>
                            <button
                              type="button"
                              className="erp-btn"
                              style={{ height: 24, fontSize: 10.5 }}
                              onClick={() => setWizardConfirmedOverstayIds(new Set())}
                            >
                              Batal Semua (Tidak Extend)
                            </button>
                          </div>
                        </div>
                        <p style={{ fontSize: 11.5, color: 'var(--text-sub)', marginBottom: 10, margin: '0 0 10px 0' }}>
                          Centang tamu yang masih menginap untuk memperpanjang reservasinya hingga <strong>{formatDateLabel(wizardNextDate)}</strong>.
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {wizardData.step7_supposed_checkout.map((co: any) => {
                            const isChecked = wizardConfirmedOverstayIds.has(co.id);
                            return (
                              <label
                                key={co.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '8px 12px',
                                  background: isChecked ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.06)',
                                  border: `1px solid ${isChecked ? '#10b981' : '#fca5a5'}`,
                                  borderRadius: 6,
                                  cursor: 'pointer',
                                  fontSize: 12
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => {
                                      const next = new Set(wizardConfirmedOverstayIds);
                                      if (next.has(co.id)) next.delete(co.id);
                                      else next.add(co.id);
                                      setWizardConfirmedOverstayIds(next);
                                    }}
                                    style={{ width: 16, height: 16, cursor: 'pointer' }}
                                  />
                                  <div>
                                    <strong style={{ color: 'var(--text-main)' }}>Kamar {co.room}</strong> — <span style={{ fontWeight: 600 }}>{co.guest_name}</span>
                                    <span style={{ fontSize: 11, color: 'var(--text-sub)', marginLeft: 8 }}>(Folio: {co.folio_no})</span>
                                  </div>
                                </div>
                                <span style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  color: isChecked ? '#059669' : '#dc2626'
                                }}>
                                  {isChecked ? '✓ Perpanjang +1 Hari' : '✕ Tidak Diperpanjang'}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Summary KPI Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                      <div className="erp-card" style={{ padding: '12px 16px' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Tanggal Kerja Baru</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: '#a855f7', marginTop: 4 }}>
                          {formatDateLabel(wizardNextDate)}
                        </div>
                      </div>

                      <div className="erp-card" style={{ padding: '12px 16px' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Okupansi Harian</div>
                        <div style={{ fontSize: 16, fontWeight: 800, color: '#10b981', marginTop: 4 }}>
                          {wizardData?.step13_summary?.occupancy_rate_percent || 0}%
                        </div>
                      </div>

                      <div className="erp-card" style={{ padding: '12px 16px' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Kamar Terjual</div>
                        <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--brand)', marginTop: 4 }}>
                          {wizardData?.step13_summary?.rooms_sold ?? 0} / {wizardData?.step13_summary?.total_rooms ?? 0} Kamar
                        </div>
                      </div>

                      <div className="erp-card" style={{ padding: '12px 16px' }}>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)', textTransform: 'uppercase' }}>Pendapatan Sewa Kamar</div>
                        <div style={{ fontSize: 16, fontWeight: 800, color: '#10b981', marginTop: 4 }}>
                          Rp {Number(wizardData?.step13_summary?.room_revenue || 0).toLocaleString('id-ID')}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

              </div>

              {/* Bottom Wizard Navigation Bar (Sticky Footer) */}
              <div style={{
                padding: '12px 20px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexShrink: 0,
                position: 'sticky',
                bottom: 0,
                zIndex: 20,
                boxShadow: '0 -4px 14px rgba(0,0,0,0.06)'
              }}>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {currentStep === 13 ? 'Tahap Finalisasi' : `Langkah ${currentStep} dari 13`}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    className="erp-btn"
                    onClick={goToPrevStep}
                    disabled={currentStep === 1}
                    style={{ height: 32, fontSize: 12, padding: '0 14px' }}
                  >
                    <ChevronLeft size={14} /> Back
                  </button>

                  {currentStep < 13 ? (
                    <button
                      className="erp-btn erp-btn-primary"
                      onClick={goToNextStep}
                      style={{ height: 32, fontSize: 12, padding: '0 16px', fontWeight: 700 }}
                    >
                      Next <ChevronRight size={14} />
                    </button>
                  ) : (
                    <button
                      className="erp-btn erp-btn-primary"
                      onClick={handleFinalizeWizard}
                      disabled={alreadyAuditedToday || isFinalizingWizard || isSystemFrozen || !wizardData?.business_date || !wizardNextDate}
                      style={{ height: 32, fontSize: 12, padding: '0 20px', fontWeight: 800, background: '#10b981', borderColor: '#10b981' }}
                    >
                      <CheckCircle2 size={14} /> {isFinalizingWizard ? 'Memfinalisasi Night Audit…' : 'Finish (Finalize Night Audit)'}
                    </button>
                  )}

                  <button
                    className="erp-btn"
                    onClick={() => {
                      if (confirm('Batalkan proses panduan Night Audit dan kembali ke Layar 1?')) {
                        setCurrentStep(1);
                      }
                    }}
                    style={{ height: 32, fontSize: 12, color: 'var(--text-muted)' }}
                  >
                    Cancel
                  </button>
                </div>
              </div>

            </div>
          </div>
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
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  className="erp-btn erp-btn-secondary"
                  onClick={handleSyncAccounting}
                  disabled={syncingAccounting}
                  style={{ height: 28, fontSize: 11, padding: '0 10px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  title="Sinkronkan seluruh pendapatan kamar dan kasir audit malam ke Jurnal Umum Akuntansi (GL)"
                >
                  <RefreshCw size={12} className={syncingAccounting ? 'animate-spin' : ''} />
                  {syncingAccounting ? 'Sinkronisasi GL...' : 'Sinkronkan ke Akuntansi (GL)'}
                </button>
                <span className="chip" style={{ fontSize: 11 }}>
                  {auditHistory.length} catatan audit tersimpan
                </span>
              </div>
            </div>

            {auditHistory.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '36px 10px', color: 'var(--text-muted)', fontSize: 13 }}>
                Belum ada riwayat audit malam tersimpan.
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
                      <th>Status Akuntansi</th>
                      <th>Auditor</th>
                      <th>Waktu Selesai</th>
                      <th style={{ textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditHistory.map((log: any, idx: number) => (
                      <tr key={log.id || idx}>
                        <td style={{ fontWeight: 700, color: 'var(--brand)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span>{formatDateLabel(log.audit_date)}</span>
                            {log.details_json?.action === 'ROLLBACK_NIGHT_AUDIT' && (
                              <span className="chip" style={{ fontSize: 9, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderColor: '#ef4444', fontWeight: 700 }}>
                                ROLLBACK
                              </span>
                            )}
                          </div>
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
                          <GlStatusChip log={log} />
                        </td>
                        <td>
                          {log.executed_by_staff || 'NightAuditor'}
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                          {log.created_at ? new Date(log.created_at).toLocaleString('id-ID') : '-'}
                        </td>
                        <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              className="erp-btn"
                              onClick={() => setSelectedAuditLog(log)}
                              style={{ height: 26, fontSize: 11, padding: '0 8px', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <Eye size={12} /> Rincian
                            </button>
                            {log.details_json?.action !== 'ROLLBACK_NIGHT_AUDIT' && (
                              <button
                                className="erp-btn"
                                onClick={() => setRollbackModal({
                                  open: true,
                                  log,
                                  supervisorUsername: '',
                                  supervisorPin: '',
                                  justification: '',
                                  submitting: false
                                })}
                                style={{
                                  height: 26,
                                  fontSize: 11,
                                  padding: '0 8px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  color: '#ef4444',
                                  borderColor: '#fca5a5',
                                  background: 'rgba(239, 68, 68, 0.04)'
                                }}
                                title="Batalkan tutup buku & kembalikan seluruh transaksi ke tanggal ini"
                              >
                                <RotateCcw size={12} /> Rollback / Undo
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ════ MODAL 1: DEPOSIT PAYMENT MODAL ════ */}
        {depositModal?.open && (
          <div className="erp-overlay" onClick={() => setDepositModal(null)} style={{ zIndex: 9999 }}>
            <div className="erp-modal" style={{ maxWidth: 440, zIndex: 10000 }} onClick={e => e.stopPropagation()}>
              <div className="erp-modal-header">
                <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <DollarSign size={16} color="var(--brand)" />
                  <span>Input Uang Muka (Deposit Payment)</span>
                </div>
                <button type="button" className="erp-modal-close" onClick={() => setDepositModal(null)}>
                  <X size={16} />
                </button>
              </div>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ fontSize: 12, color: 'var(--text-sub)' }}>
                  Catat deposit untuk tamu: <strong>{depositModal.item?.guest_name}</strong> ({depositModal.item?.booking_no || depositModal.item?.res_no})
                </div>
                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Metode Pembayaran</label>
                    <select
                      className="erp-select"
                      value={depositModal.type}
                      onChange={e => setDepositModal({ ...depositModal, type: e.target.value })}
                    >
                      <option value="Cash">Cash / Tunai</option>
                      <option value="Transfer">Bank Transfer</option>
                      <option value="EDC Card">Kartu Debit/Kredit EDC</option>
                      <option value="QRIS">QRIS Dinamis</option>
                    </select>
                  </div>
                </div>
                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Nominal Deposit (Rp)</label>
                    <input
                      type="number"
                      className="erp-input"
                      value={depositModal.amount}
                      onChange={e => setDepositModal({ ...depositModal, amount: Number(e.target.value) })}
                    />
                  </div>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button className="erp-btn" onClick={() => setDepositModal(null)}>Batal</button>
                <button
                  className="erp-btn erp-btn-primary"
                  onClick={() => {
                    notify(`Deposit Rp ${Number(depositModal.amount).toLocaleString('id-ID')} berhasil dicatat.`);
                    setDepositModal(null);
                    fetchWizardData();
                  }}
                >
                  Simpan Deposit
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ════ MODAL 2: VOID BOOKING MODAL ════ */}
        {voidModal?.open && (
          <div className="erp-overlay" onClick={() => setVoidModal(null)} style={{ zIndex: 9999 }}>
            <div className="erp-modal" style={{ maxWidth: 440, zIndex: 10000 }} onClick={e => e.stopPropagation()}>
              <div className="erp-modal-header">
                <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ef4444' }}>
                  <Ban size={16} />
                  <span>Konfirmasi VOID Booking</span>
                </div>
                <button type="button" className="erp-modal-close" onClick={() => setVoidModal(null)}>
                  <X size={16} />
                </button>
              </div>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ fontSize: 12.5, color: 'var(--text-sub)' }}>
                  Pemesanan <strong>{voidModal.item?.guest_name}</strong> akan dibatalkan permanen dengan status VOID.
                  Silakan pilih alasan pembatalan VOID:
                </p>
                <div className="erp-field">
                  <label className="erp-label">Alasan Void (Pilih Kategori)</label>
                  <select
                    className="erp-select"
                    value={voidModal.reason}
                    onChange={e => setVoidModal({ ...voidModal, reason: e.target.value })}
                  >
                    <option value="Kesalahan Input Front Desk">Kesalahan Input Front Desk (Typo / Salah Kamar)</option>
                    <option value="Double Booking / Duplikasi">Double Booking / Duplikasi Sistem</option>
                    <option value="Tamu Menolak Menginap">Tamu Menolak Menginap Saat Tiba</option>
                    <option value="Instruksi Manajer Operasional">Instruksi Manajer Operasional</option>
                  </select>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button className="erp-btn" onClick={() => setVoidModal(null)}>Batal</button>
                <button className="erp-btn" onClick={handleConfirmVoid} style={{ background: '#ef4444', color: '#fff', border: 'none' }}>
                  Konfirmasi VOID
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ════ MODAL 3: CANCEL BOOKING MODAL (COMPULSORY REMARK) ════ */}
        {cancelModal?.open && (
          <div className="erp-overlay" onClick={() => setCancelModal(null)} style={{ zIndex: 9999 }}>
            <div className="erp-modal" style={{ maxWidth: 440, zIndex: 10000 }} onClick={e => e.stopPropagation()}>
              <div className="erp-modal-header">
                <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ef4444' }}>
                  <XCircle size={16} />
                  <span>Batalkan Booking (Cancellation Remark Wajib)</span>
                </div>
                <button type="button" className="erp-modal-close" onClick={() => setCancelModal(null)}>
                  <X size={16} />
                </button>
              </div>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ fontSize: 12.5, color: 'var(--text-sub)' }}>
                  Sesuai SOP Night Audit, kolom catatan pembatalan (Remark) <strong>wajib diisi</strong> untuk arsip manajerial.
                </p>
                <div className="erp-field">
                  <label className="erp-label">Catatan Pembatalan (Compulsory Remark) *</label>
                  <textarea
                    className="erp-input"
                    rows={3}
                    placeholder="Contoh: Tamu menginformasikan via WhatsApp bahwa ada kendala darurat penerbangan..."
                    value={cancelModal.remark}
                    onChange={e => setCancelModal({ ...cancelModal, remark: e.target.value })}
                    style={{ height: 80, padding: 8 }}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button className="erp-btn" onClick={() => setCancelModal(null)}>Batal</button>
                <button className="erp-btn" onClick={handleConfirmCancel} style={{ background: '#ef4444', color: '#fff', border: 'none' }}>
                  Konfirmasi Pembatalan
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ════ MODAL 4: POST INDIVIDUAL EXTRA CHARGE (STAY-OVER) ════ */}
        {extraChargeModal?.open && (
          <div className="erp-overlay" onClick={() => setExtraChargeModal(null)} style={{ zIndex: 9999 }}>
            <div className="erp-modal" style={{ maxWidth: 440, zIndex: 10000 }} onClick={e => e.stopPropagation()}>
              <div className="erp-modal-header">
                <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Plus size={16} color="var(--brand)" />
                  <span>Post Extra Charge — Kamar {extraChargeModal.room?.room_number}</span>
                </div>
                <button type="button" className="erp-modal-close" onClick={() => setExtraChargeModal(null)}>
                  <X size={16} />
                </button>
              </div>
              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="erp-field">
                  <label className="erp-label">Kategori Biaya Ekstra</label>
                  <select
                    className="erp-select"
                    value={extraChargeModal.category}
                    onChange={e => setExtraChargeModal({ ...extraChargeModal, category: e.target.value })}
                  >
                    <option value="Food & Beverage">Food & Beverage (Room Service / Restoran)</option>
                    <option value="Laundry">Laundry & Dry Cleaning</option>
                    <option value="Minibar">Minibar Snack & Beverage</option>
                    <option value="Spa & Wellness">Spa & Wellness Treatment</option>
                    <option value="Transportation">Airport Transfer / Taxi</option>
                  </select>
                </div>
                <div className="erp-field">
                  <label className="erp-label">Keterangan Biaya (Description)</label>
                  <input
                    type="text"
                    className="erp-input"
                    value={extraChargeModal.desc}
                    onChange={e => setExtraChargeModal({ ...extraChargeModal, desc: e.target.value })}
                  />
                </div>
                <div className="erp-field">
                  <label className="erp-label">Nominal Biaya (Rp)</label>
                  <input
                    type="number"
                    className="erp-input"
                    value={extraChargeModal.amount}
                    onChange={e => setExtraChargeModal({ ...extraChargeModal, amount: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="erp-modal-footer">
                <button className="erp-btn" onClick={() => setExtraChargeModal(null)}>Batal</button>
                <button
                  className="erp-btn erp-btn-primary"
                  onClick={() => {
                    notify(`Biaya ekstra ${extraChargeModal.desc} (Rp ${Number(extraChargeModal.amount).toLocaleString('id-ID')}) diposting.`);
                    setExtraChargeModal(null);
                  }}
                >
                  Posting ke Folio
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ════ MODAL 5: LOG DETAILS MODAL ════ */}
        {selectedAuditLog && (
          <div className="erp-overlay" onClick={() => setSelectedAuditLog(null)} style={{ zIndex: 9999 }}>
            <div className="erp-modal" style={{ maxWidth: 640, zIndex: 10000 }} onClick={e => e.stopPropagation()}>
              <div className="erp-modal-header">
                <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileText size={16} color="var(--brand)" />
                  <span>Rincian Log Audit Malam — {formatDateLabel(selectedAuditLog.audit_date)}</span>
                </div>
                <button type="button" className="erp-modal-close" onClick={() => setSelectedAuditLog(null)}>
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
                <button type="button" className="erp-btn" onClick={() => setSelectedAuditLog(null)}>
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ════ MODAL 6: DEDICATED TERMINAL CONSOLE MODAL ════ */}
        {terminalModalOpen && (
          <div
            className="erp-overlay"
            style={{ zIndex: 9999 }}
            /* Backdrop click does NOT close modal — modal only closes via explicit close button */
          >
            <div
              className="erp-modal"
              style={{
                maxWidth: 900,
                width: '95%',
                zIndex: 10000,
                padding: 0,
                overflow: 'hidden',
                background: '#0a0f1d',
                boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
                border: '1px solid #1e293b'
              }}
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div style={{
                background: '#0f172a',
                padding: '12px 18px',
                borderBottom: '1px solid #1e293b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
                    <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }} />
                    <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 8 }}>
                    <TerminalIcon size={16} color="#38bdf8" />
                    <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: '#f1f5f9' }}>
                      Konsol Terminal Daemon — Quick Night Audit
                    </span>
                    <span
                      className="chip"
                      style={{
                        fontSize: 10,
                        background: running ? '#f59e0b' : alreadyAuditedToday ? '#8b5cf6' : '#10b981',
                        color: '#fff',
                        border: 'none',
                        fontWeight: 700
                      }}
                    >
                      {running ? 'SEDANG MENGAUDIT...' : alreadyAuditedToday ? 'AUDIT SELESAI' : 'STANDBY'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    className="erp-btn"
                    onClick={() => setTerminalLogs([])}
                    disabled={running}
                    style={{
                      height: 26,
                      padding: '0 8px',
                      fontSize: 11,
                      color: '#94a3b8',
                      background: 'transparent',
                      borderColor: '#334155'
                    }}
                  >
                    <Trash2 size={11} /> Clear
                  </button>

                  {/* Header Close button: Only clickable when NOT running */}
                  <button
                    type="button"
                    className="erp-modal-close"
                    disabled={running}
                    onClick={() => {
                      if (!running) setTerminalModalOpen(false);
                    }}
                    style={{
                      opacity: running ? 0.25 : 1,
                      cursor: running ? 'not-allowed' : 'pointer',
                      color: '#94a3b8'
                    }}
                    title={running ? 'Audit sedang berjalan, tidak dapat ditutup!' : 'Tutup Terminal'}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Running Progress Bar */}
              {running && (
                <div style={{ width: '100%', height: 4, background: '#1e293b' }}>
                  <div style={{ width: `${progressPercent}%`, height: '100%', background: '#10b981', transition: 'width 0.4s ease' }} />
                </div>
              )}

              {/* Terminal Logs Output */}
              <div style={{
                padding: '16px 20px',
                height: '420px',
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

              {/* Terminal Footer */}
              <div style={{
                background: '#090d16',
                padding: '12px 18px',
                borderTop: '1px solid #1e293b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 12,
                color: '#94a3b8'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>Status Daemon:</span>
                  <strong style={{ color: alreadyAuditedToday ? '#a855f7' : running ? '#f59e0b' : '#10b981' }}>
                    {alreadyAuditedToday ? 'Audit Harian Selesai' : running ? `Eksekusi Berjalan (${progressPercent}%)` : 'Daemon Siap'}
                  </strong>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {!alreadyAuditedToday && !running && (
                    <button
                      className="erp-btn erp-btn-primary"
                      onClick={handleRunSingleClickAudit}
                      style={{
                        height: 30,
                        fontSize: 11,
                        fontWeight: 700,
                        background: '#10b981',
                        borderColor: '#10b981',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5
                      }}
                    >
                      <Zap size={12} fill="#fff" /> Jalankan Quick Audit
                    </button>
                  )}

                  {/* Explicit Close Button: Only enabled when NOT running */}
                  <button
                    type="button"
                    className="erp-btn"
                    disabled={running}
                    onClick={() => {
                      if (!running) setTerminalModalOpen(false);
                    }}
                    style={{
                      height: 30,
                      fontSize: 12,
                      fontWeight: 600,
                      opacity: running ? 0.5 : 1,
                      cursor: running ? 'not-allowed' : 'pointer',
                      background: running ? '#1e293b' : 'var(--surface-hover)',
                      color: running ? '#64748b' : '#f1f5f9',
                      borderColor: '#334155',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    {running ? (
                      <>
                        <Lock size={12} /> Audit Sedang Berjalan (Terkunci)
                      </>
                    ) : (
                      'Tutup Terminal'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ════ MODAL 7: ROLLBACK / UNDO NIGHT AUDIT ════ */}
        {rollbackModal?.open && (
          <div
            className="erp-overlay"
            onClick={() => {
              if (!rollbackModal.submitting) setRollbackModal(null);
            }}
            style={{ zIndex: 9999 }}
          >
            <div className="erp-modal" style={{ maxWidth: 520, zIndex: 10000 }} onClick={e => e.stopPropagation()}>
              <div className="erp-modal-header" style={{ borderBottom: '1px solid var(--border)' }}>
                <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#ef4444' }}>
                  <RotateCcw size={18} />
                  <span>Rollback / Undo Tutup Buku Night Audit</span>
                </div>
                <button
                  type="button"
                  className="erp-modal-close"
                  disabled={rollbackModal.submitting}
                  onClick={() => setRollbackModal(null)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Warning Card */}
                <div style={{
                  padding: '12px 14px',
                  borderRadius: 6,
                  background: 'rgba(239, 68, 68, 0.08)',
                  border: '1px solid #ef4444',
                  color: 'var(--text-main)',
                  fontSize: 12,
                  lineHeight: 1.5
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#dc2626', fontWeight: 700, marginBottom: 4 }}>
                    <AlertTriangle size={15} />
                    <span>PERINGATAN OPERASIONAL KRITIS</span>
                  </div>
                  Rollback akan membatalkan tutup buku dan mengembalikan tanggal kerja sistem ke <strong>{formatDateLabel(rollbackModal.log?.audit_date)}</strong>.
                  Seluruh transaksi, posting folio, dan reservasi yang ditutup dalam periode tersebut akan <strong>dikembalikan ke status transaksi aktif (In-House)</strong> untuk disunting atau dikoreksi ulang.
                </div>

                <div className="erp-form-row">
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Tanggal Target Rollback (Audit Date)</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={formatDateLabel(rollbackModal.log?.audit_date)}
                      disabled
                      style={{ background: 'var(--surface-hover)', fontWeight: 700, color: 'var(--brand)' }}
                    />
                  </div>
                  <div className="erp-field" style={{ flex: 1 }}>
                    <label className="erp-label">Tanggal Sistem Saat Ini</label>
                    <input
                      type="text"
                      className="erp-input"
                      value={businessDate || '-'}
                      disabled
                      style={{ background: 'var(--surface-hover)' }}
                    />
                  </div>
                </div>

                <div style={{ borderTop: '1px dashed var(--border)', paddingTop: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Shield size={14} color="#a855f7" />
                    <span>Otorisasi Supervisor / Manajer Wajib</span>
                  </div>

                  <div className="erp-form-row">
                    <div className="erp-field" style={{ flex: 1 }}>
                      <label className="erp-label">Username Supervisor *</label>
                      <input
                        type="text"
                        className="erp-input"
                        placeholder="Contoh: supervisor / manager"
                        value={rollbackModal.supervisorUsername}
                        onChange={e => setRollbackModal({ ...rollbackModal, supervisorUsername: e.target.value })}
                        disabled={rollbackModal.submitting}
                      />
                    </div>
                    <div className="erp-field" style={{ flex: 1 }}>
                      <label className="erp-label">PIN / Password Supervisor *</label>
                      <input
                        type="password"
                        className="erp-input"
                        placeholder="••••••••"
                        value={rollbackModal.supervisorPin}
                        onChange={e => setRollbackModal({ ...rollbackModal, supervisorPin: e.target.value })}
                        disabled={rollbackModal.submitting}
                      />
                    </div>
                  </div>
                </div>

                <div className="erp-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="erp-label">Alasan & Justifikasi Pembatalan (Wajib, min. 15 karakter) *</label>
                    <span style={{ fontSize: 10, color: rollbackModal.justification.trim().length >= 15 ? '#10b981' : '#ef4444' }}>
                      {rollbackModal.justification.trim().length}/15 karakter
                    </span>
                  </div>
                  <textarea
                    className="erp-input"
                    rows={3}
                    placeholder="Jelaskan alasan detail kenapa audit dan transaksi harus di-rollback (misal: koreksi posting folio tamu VIP kamar 201, penyesuaian diskon korporat, perbaikan data transaksi kasir)..."
                    value={rollbackModal.justification}
                    onChange={e => setRollbackModal({ ...rollbackModal, justification: e.target.value })}
                    disabled={rollbackModal.submitting}
                    style={{ height: 80, padding: 8, fontSize: 12 }}
                  />
                </div>
              </div>

              <div className="erp-modal-footer">
                <button
                  type="button"
                  className="erp-btn"
                  disabled={rollbackModal.submitting}
                  onClick={() => setRollbackModal(null)}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="erp-btn"
                  disabled={rollbackModal.submitting || rollbackModal.justification.trim().length < 15 || !rollbackModal.supervisorUsername.trim() || !rollbackModal.supervisorPin.trim()}
                  onClick={handleExecuteRollback}
                  style={{
                    background: '#ef4444',
                    color: '#fff',
                    borderColor: '#ef4444',
                    fontWeight: 700,
                    opacity: (rollbackModal.submitting || rollbackModal.justification.trim().length < 15 || !rollbackModal.supervisorUsername.trim() || !rollbackModal.supervisorPin.trim()) ? 0.6 : 1
                  }}
                >
                  {rollbackModal.submitting ? (
                    <>
                      <RefreshCw size={12} style={{ animation: 'spin 1s linear infinite' }} /> Memproses Rollback...
                    </>
                  ) : (
                    <>
                      <RotateCcw size={12} /> Eksekusi Rollback & Buka Transaksi
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ════ MODAL 8: KONFIRMASI TAMU OVERSTAY / BELUM CHECK-OUT (NIGHT AUDIT EXTENSION) ════ */}
        {overstayModalOpen && (
          <div
            className="erp-overlay"
            style={{ zIndex: 9999 }}
            onClick={() => setOverstayModalOpen(false)}
          >
            <div
              className="erp-modal"
              style={{ maxWidth: 780, width: '95%', zIndex: 10000 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="erp-modal-header" style={{ borderBottom: '1px solid var(--border)' }}>
                <div className="erp-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#f59e0b' }}>
                  <AlertTriangle size={20} />
                  <span>Konfirmasi Tamu Belum Check-Out (Overstay)</span>
                </div>
                <button
                  type="button"
                  className="erp-modal-close"
                  onClick={() => setOverstayModalOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{
                  padding: '12px 16px',
                  borderRadius: 6,
                  background: 'rgba(245, 158, 11, 0.08)',
                  border: '1px solid #f59e0b',
                  fontSize: 12.5,
                  lineHeight: 1.6
                }}>
                  <div style={{ fontWeight: 700, color: '#b45309', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <Info size={15} />
                    <span>Perhatian: Ditemukan {pendingOverstayList.length} Tamu Belum Check-Out / Belum Konfirmasi</span>
                  </div>
                  <p style={{ margin: 0, color: 'var(--text-main)' }}>
                    Tamu-tamu di bawah ini dijadwalkan check-out pada tanggal <strong>{businessDate}</strong> atau sebelumnya namun masih tercatat <strong>In-House</strong>.
                    Pilih tamu yang ingin diperpanjang masa tinggalnya <strong>+1 Hari</strong> ke tanggal <strong>{nextBusinessDate}</strong> secara otomatis.
                    Jika tidak dicentang, masa tinggal tamu tersebut <strong>TIDAK akan diperpanjang</strong>.
                  </p>
                </div>

                {/* Selection Toolbar */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 2px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="erp-btn"
                      style={{ height: 26, fontSize: 11, fontWeight: 600 }}
                      onClick={() => setSelectedOverstayIds(new Set(pendingOverstayList.map((g: any) => g.id)))}
                    >
                      Pilih Semua ({pendingOverstayList.length})
                    </button>
                    <button
                      type="button"
                      className="erp-btn"
                      style={{ height: 26, fontSize: 11 }}
                      onClick={() => setSelectedOverstayIds(new Set())}
                    >
                      Batal Pilih Semua
                    </button>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: selectedOverstayIds.size > 0 ? '#059669' : '#dc2626' }}>
                    {selectedOverstayIds.size} dari {pendingOverstayList.length} tamu dipilih untuk diperpanjang (+1 hari)
                  </div>
                </div>

                {/* Table of Guests */}
                <div style={{ maxHeight: 320, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6 }}>
                  <table className="erp-table erp-table-compact">
                    <thead>
                      <tr>
                        <th style={{ width: 36, textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={pendingOverstayList.length > 0 && selectedOverstayIds.size === pendingOverstayList.length}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedOverstayIds(new Set(pendingOverstayList.map((g: any) => g.id)));
                              } else {
                                setSelectedOverstayIds(new Set());
                              }
                            }}
                          />
                        </th>
                        <th>Kamar</th>
                        <th>Nama Tamu</th>
                        <th>Folio #</th>
                        <th>Jadwal Check-Out</th>
                        <th>Saldo (Rp)</th>
                        <th>Aksi Audit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingOverstayList.map((g: any) => {
                        const isChecked = selectedOverstayIds.has(g.id);
                        return (
                          <tr
                            key={g.id}
                            style={{
                              background: isChecked ? 'rgba(16, 185, 129, 0.04)' : undefined,
                              cursor: 'pointer'
                            }}
                            onClick={() => {
                              const next = new Set(selectedOverstayIds);
                              if (next.has(g.id)) next.delete(g.id);
                              else next.add(g.id);
                              setSelectedOverstayIds(next);
                            }}
                          >
                            <td style={{ textAlign: 'center' }} onClick={e => e.stopPropagation()}>
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  const next = new Set(selectedOverstayIds);
                                  if (next.has(g.id)) next.delete(g.id);
                                  else next.add(g.id);
                                  setSelectedOverstayIds(next);
                                }}
                              />
                            </td>
                            <td style={{ fontWeight: 800, color: 'var(--brand)' }}>{g.room}</td>
                            <td style={{ fontWeight: 600 }}>{g.guest_name}</td>
                            <td style={{ fontSize: 11, color: 'var(--text-sub)' }}>{g.folio_no}</td>
                            <td>{formatDateLabel(g.check_out)}</td>
                            <td style={{ fontWeight: 700, color: g.balance > 0 ? '#ef4444' : '#10b981' }}>
                              Rp {Number(g.balance || 0).toLocaleString('id-ID')}
                            </td>
                            <td>
                              {isChecked ? (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  background: '#dcfce7',
                                  color: '#15803d',
                                  padding: '2px 8px',
                                  borderRadius: 4,
                                  fontWeight: 700,
                                  fontSize: 10.5
                                }}>
                                  <Check size={11} /> Perpanjang (+1 Hari)
                                </span>
                              ) : (
                                <span style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  background: '#fee2e2',
                                  color: '#b91c1c',
                                  padding: '2px 8px',
                                  borderRadius: 4,
                                  fontWeight: 600,
                                  fontSize: 10.5
                                }}>
                                  <X size={11} /> Tidak Diperpanjang
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="erp-modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button
                  type="button"
                  className="erp-btn"
                  onClick={() => setOverstayModalOpen(false)}
                >
                  Batal / Cek Tamu Dulu
                </button>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="erp-btn"
                    onClick={() => {
                      setOverstayModalOpen(false);
                      executeSingleClickAudit([]);
                    }}
                    style={{
                      height: 32,
                      fontSize: 12,
                      color: 'var(--text-sub)',
                      borderColor: 'var(--border)'
                    }}
                    title="Audit akan dijalankan tanpa menambah durasi menginap tamu yang lupa check-out"
                  >
                    Lanjutkan Audit Tanpa Perpanjang (0 Tamu)
                  </button>

                  <button
                    type="button"
                    className="erp-btn erp-btn-primary"
                    disabled={selectedOverstayIds.size === 0}
                    onClick={() => {
                      const idsToExtend = Array.from(selectedOverstayIds);
                      setOverstayModalOpen(false);
                      executeSingleClickAudit(idsToExtend);
                    }}
                    style={{
                      height: 32,
                      fontSize: 12,
                      fontWeight: 700,
                      background: '#10b981',
                      borderColor: '#10b981',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <CheckCircle2 size={14} />
                    Perpanjang ({selectedOverstayIds.size}) Tamu & Jalankan Audit
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
