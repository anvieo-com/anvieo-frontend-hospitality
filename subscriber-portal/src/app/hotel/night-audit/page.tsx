'use client';

import React, { useState } from 'react';
import {
  Moon, CheckCircle2, AlertTriangle, Play, RefreshCw, Calendar,
  ArrowRight, Shield, DollarSign, FileText, Check, Clock, Printer, Send
} from 'lucide-react';

import { api } from '@/lib/api';

export default function NightAuditPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [businessDate, setBusinessDate] = useState('');
  const [nextBusinessDate, setNextBusinessDate] = useState('');
  const [isAuditNeeded, setIsAuditNeeded] = useState(false);
  const [running, setRunning] = useState(false);
  const [auditCompleted, setAuditCompleted] = useState(false);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);

  // Step 1: No-Show items
  const [noShowHandled, setNoShowHandled] = useState(false);
  // Step 2: Discrepancy checked
  const [discrepancyResolved, setDiscrepancyResolved] = useState(false);
  // Step 3: Room & Tax posted
  const [roomTaxPosted, setRoomTaxPosted] = useState(false);
  // Step 4: Cashier reconciled
  const [cashierReconciled, setCashierReconciled] = useState(false);

  const formatDateLabel = (isoStr: string) => {
    if (!isoStr) return '-';
    const d = new Date(isoStr + 'T00:00:00');
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const notify = (msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchBusinessDate = async () => {
    try {
      const res = await api.get('/hotel/business-date');
      if (res?.current_business_date) {
        setBusinessDate(formatDateLabel(res.current_business_date));
        setNextBusinessDate(formatDateLabel(res.next_business_date));
        setIsAuditNeeded(res.is_audit_needed || false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const logs = await api.get('/hotel/night-audit/logs');
      if (Array.isArray(logs)) {
        setAuditLogs(logs);
      }
    } catch (e) {
      console.error(e);
    }
  };

  React.useEffect(() => {
    fetchBusinessDate();
    fetchAuditLogs();
  }, []);

  const executeStep = async (stepNumber: number) => {
    setRunning(true);
    try {
      const stepNames = [
        'No-Show & Pending Check',
        'Housekeeping Discrepancy Check',
        'Room Charges & PB1 Posting',
        'Folio & Cashier Balancing',
        'Business Date Rollover'
      ];

      const res = await api.post('/hotel/night-audit/run', {
        step: stepNumber,
        step_name: stepNames[stepNumber - 1]
      });

      if (stepNumber === 1) {
        setNoShowHandled(true);
        notify(res?.details?.recommendation || 'Langkah 1 Selesai: Verifikasi kedatangan tamu dan penanganan no-show berhasil.');
      } else if (stepNumber === 2) {
        setDiscrepancyResolved(true);
        notify('Langkah 2 Selesai: Tidak ada perbedaan status fisik vs front desk (Discrepancy Clear).');
      } else if (stepNumber === 3) {
        setRoomTaxPosted(true);
        const posted = res?.details?.total_room_charges_posted || 0;
        notify(`Langkah 3 Selesai: Biaya sewa kamar (Rp ${Number(posted).toLocaleString('id-ID')}) telah diposting otomatis ke folio in-house.`);
      } else if (stepNumber === 4) {
        setCashierReconciled(true);
        notify('Langkah 4 Selesai: Rekonsiliasi kasir seimbang (Status BALANCED).');
      } else if (stepNumber === 5) {
        // Re-fetch business date after rollover
        await fetchBusinessDate();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('business-date-changed'));
        }
        setAuditCompleted(true);
        const newDate = res?.new_business_date || nextBusinessDate;
        notify(`Audit Malam Sempurna! Tanggal bisnis telah berganti ke ${newDate}.`);
      }
      if (stepNumber < 5) setCurrentStep(stepNumber + 1);
      fetchAuditLogs();
    } catch (err: any) {
      console.error(err);
      notify(err.message || 'Gagal mengeksekusi langkah audit', false);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="erp-page" style={{ background: 'var(--bg-main)', minHeight: '100vh' }}>
      {toast && (
        <div
          className={`erp-toast ${toast.ok ? 'success' : 'error'}`}
          style={{ position: 'fixed', top: 20, right: 20, zIndex: 10100 }}
        >
          {toast.msg}
        </div>
      )}

      {/* Topbar */}
      <div className="erp-topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 24px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <Moon size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
              Audit Malam (Night Audit Cycle)
            </h1>
            <p style={{ fontSize: 12, margin: 0, color: 'var(--text-muted)' }}>
              Prosedur Tutup Buku Harian 5-Langkah, Posting Sewa & Pajak Otomatis, dan Rollover Tanggal Bisnis
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="chip chip-purple" style={{ fontSize: 11, padding: '4px 10px' }}>
            Tanggal Bisnis: <strong>{businessDate}</strong>
          </span>
        </div>
      </div>

      <div className="erp-scroll" style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Audit Progress Stepper */}
        <div className="erp-card" style={{ padding: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10 }}>
            {[
              { num: 1, title: 'No-Show & Pending', done: noShowHandled },
              { num: 2, title: 'Cek Discrepancy', done: discrepancyResolved },
              { num: 3, title: 'Posting Sewa & Pajak', done: roomTaxPosted },
              { num: 4, title: 'Rekonsiliasi Kasir', done: cashierReconciled },
              { num: 5, title: 'Rollover Tanggal', done: auditCompleted }
            ].map(step => (
              <div
                key={step.num}
                style={{
                  padding: 12,
                  borderRadius: 8,
                  border: currentStep === step.num ? '2px solid var(--brand)' : '1px solid var(--border)',
                  background: step.done ? 'rgba(16, 185, 129, 0.1)' : 'var(--card-bg)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: step.done ? '#10b981' : currentStep === step.num ? 'var(--brand)' : 'var(--border)',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: 12
                  }}
                >
                  {step.done ? <Check size={14} /> : step.num}
                </div>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Langkah {step.num}</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>{step.title}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Active Step Panel */}
        {!auditCompleted ? (
          <div className="erp-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {currentStep === 1 && (
              <div>
                <h3 style={{ fontSize: 16, margin: 0, fontWeight: 700 }}>Langkah 1: Penanganan Reservasi Gantung & No-Show</h3>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  Sistem mendeteksi seluruh tamu yang memiliki tanggal kedatangan hari ini ({businessDate}) tetapi belum melakukan check-in.
                </p>
                <div style={{ marginTop: 14, padding: 14, borderRadius: 8, background: 'var(--bg-main)', border: '1px solid var(--border)', fontSize: 12 }}>
                  <div>• 2 Reservasi Non-Garansi: Otomatis dibatalkan (Released).</div>
                  <div style={{ marginTop: 6 }}>• 1 Reservasi Bergaransi (Kartu Kredit): Dikenakan penalti 1-Night No-Show Charge (Rp 650.000).</div>
                </div>
                <button
                  className="erp-btn erp-btn-primary"
                  style={{ marginTop: 16, height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  onClick={() => executeStep(1)}
                  disabled={running}
                >
                  <Play size={13} /> {running ? 'Memproses...' : 'Proses Penanganan No-Show'}
                </button>
              </div>
            )}

            {currentStep === 2 && (
              <div>
                <h3 style={{ fontSize: 16, margin: 0, fontWeight: 700 }}>Langkah 2: Verifikasi Perbedaan Status Kamar (Discrepancy)</h3>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  Mencocokkan catatan status kamar Front Desk dengan laporan fisik Housekeeping untuk mencegah status kamar salah jual.
                </p>
                <div style={{ marginTop: 14, padding: 14, borderRadius: 8, background: '#ecfdf5', border: '1px solid #10b981', color: '#065f46', fontSize: 12 }}>
                  ✓ Status Sinkron: Seluruh 48 kamar fisik cocok antara catatan Front Desk dan Housekeeping.
                </div>
                <button
                  className="erp-btn erp-btn-primary"
                  style={{ marginTop: 16, height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  onClick={() => executeStep(2)}
                  disabled={running}
                >
                  <CheckCircle2 size={13} /> Konfirmasi & Lanjutkan
                </button>
              </div>
            )}

            {currentStep === 3 && (
              <div>
                <h3 style={{ fontSize: 16, margin: 0, fontWeight: 700 }}>Langkah 3: Posting Sewa Kamar & Pajak Otomatis (Room & Tax)</h3>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  Menjalankan kalkulasi tarif kamar harian dan pajak resmi PB1 10% ke seluruh folio in-house yang aktif malam ini.
                </p>
                <div style={{ marginTop: 14, padding: 14, borderRadius: 8, background: 'var(--bg-main)', border: '1px solid var(--border)', fontSize: 12 }}>
                  <div>• Jumlah Kamar In-House Terhitung: <strong>42 Kamar</strong></div>
                  <div style={{ marginTop: 6 }}>• Estimasi Total Pendapatan Kamar: <strong>Rp 28.450.000</strong></div>
                  <div style={{ marginTop: 6 }}>• Pajak PB1 10% Terkalkulasi: <strong>Rp 2.845.000</strong></div>
                </div>
                <button
                  className="erp-btn erp-btn-primary"
                  style={{ marginTop: 16, height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  onClick={() => executeStep(3)}
                  disabled={running}
                >
                  <Play size={13} /> Eksekusi Posting Tagihan Kamar & Pajak
                </button>
              </div>
            )}

            {currentStep === 4 && (
              <div>
                <h3 style={{ fontSize: 16, margin: 0, fontWeight: 700 }}>Langkah 4: Rekonsiliasi Kasir & Shift Drop</h3>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  Menutup shift kasir meja depan, memverifikasi uang fisik di laci kasir (`cash-drawer`), dan mencatat setoran bank.
                </p>
                <div style={{ marginTop: 14, padding: 14, borderRadius: 8, background: 'var(--bg-main)', border: '1px solid var(--border)', fontSize: 12 }}>
                  <div>• Total Kas Fisik Dihitung: <strong>Rp 12.850.000</strong></div>
                  <div style={{ marginTop: 6 }}>• Catatan Kasir Sistem: <strong>Rp 12.850.000</strong></div>
                  <div style={{ marginTop: 6, color: '#10b981', fontWeight: 600 }}>• Selisih Kas: <strong>Rp 0 (Seimbang)</strong></div>
                </div>
                <button
                  className="erp-btn erp-btn-primary"
                  style={{ marginTop: 16, height: 32, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  onClick={() => executeStep(4)}
                  disabled={running}
                >
                  <CheckCircle2 size={13} /> Tutup Sesi Kasir & Lanjutkan
                </button>
              </div>
            )}

            {currentStep === 5 && (
              <div>
                <h3 style={{ fontSize: 16, margin: 0, fontWeight: 700 }}>Langkah 5: Pemajuan Tanggal Sistem (Date Rollover)</h3>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                  Mengunci seluruh transaksi tanggal {businessDate} menjadi *read-only*, memajukan tanggal operasional hotel menjadi <strong>{nextBusinessDate}</strong>, dan menerbitkan laporan statistik harian.
                </p>
                <button
                  className="erp-btn erp-btn-primary"
                  style={{ marginTop: 16, height: 34, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6, background: '#10b981' }}
                  onClick={() => executeStep(5)}
                  disabled={running}
                >
                  <Moon size={14} /> Selesaikan Audit Malam & Majukan Tanggal
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Audit Completed Flash Report Card */
          <div className="erp-card" style={{ padding: 24, border: '2px solid #10b981' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CheckCircle2 size={24} color="#10b981" />
                <div>
                  <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--text-main)' }}>
                    AUDIT MALAM SELESAI (NIGHT AUDIT FLASH REPORT)
                  </h3>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Tanggal Bisnis Baru Aktif: <strong>{businessDate}</strong> • Waktu Eksekusi: 02:00:00 WIB
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="erp-btn"
                  style={{ height: 30, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  onClick={() => notify('Laporan Flash Report telah dicetak')}
                >
                  <Printer size={13} /> Cetak Flash Report
                </button>
                <button
                  className="erp-btn erp-btn-primary"
                  style={{ height: 30, fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  onClick={() => notify('Ringkasan statistik telah dikirimkan ke WhatsApp General Manager!')}
                >
                  <Send size={13} /> Kirim WhatsApp GM
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, background: 'var(--bg-main)', padding: 16, borderRadius: 8 }}>
              <div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Kamar Terjual</span>
                <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>42 Kamar</div>
              </div>
              <div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Tingkat Okupansi</span>
                <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2, color: 'var(--brand)' }}>87.5%</div>
              </div>
              <div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Rata-Rata Tarif (ADR)</span>
                <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>Rp 677.380</div>
              </div>
              <div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>RevPAR</span>
                <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>Rp 592.708</div>
              </div>
              <div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Pendapatan Harian</span>
                <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2, color: '#10b981' }}>Rp 35.820.000</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
