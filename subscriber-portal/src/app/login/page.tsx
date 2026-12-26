'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Lock,
  Mail,
  ShieldCheck,
  Loader2,
  ChevronRight,
  Eye,
  EyeOff,
  Sun,
  Moon
} from 'lucide-react';
import { api, apiErrorMessage } from "@/lib/api";
import { setAuthCookie, cookieHelper } from "@/lib/cookieHelper";
import { useToast } from "@/components/ToastProvider";
import { useTheme } from "@/components/ThemeProvider";
import styles from './login.module.css';

function LoginPageContent() {
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);
  const [pendingInfo, setPendingInfo] = useState<{ expiresIn: number; ip?: string | null; browser?: string | null; os?: string | null; deviceType?: string | null } | null>(null);
  const [pendingCountdown, setPendingCountdown] = useState<number>(0);
  const [showPassword, setShowPassword] = useState(false);
  const [otpRequired, setOtpRequired] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    try {
      sessionStorage.removeItem('is_logging_out');
    } catch {}
    const toastMsg = searchParams.get('toast');
    if (toastMsg) {
      showToast(toastMsg, 'success');
      router.replace('/login');
    }
  }, []);

  useEffect(() => {
    if (!pendingRequestId) return;
    let alive = true;
    const interval = setInterval(async () => {
      try {
        const res: any = await api.get(`/auth/login-requests/${pendingRequestId}`);
        if (!alive) return;
        if (res?.status === 'approved' || res?.status === 'auto_approved') {
          if (res?.access_token) {
            try {
              sessionStorage.removeItem('is_logging_out');
            } catch {}
            const days = rememberMe ? 30 : 1;
            setAuthCookie(res.access_token, days);
            cookieHelper.set('login_time', Date.now().toString(), days);
            window.dispatchEvent(new Event('auth-changed'));
            const redirectUrl = searchParams.get('redirect') || '/dashboard';
            router.replace(redirectUrl);
          } else {
            setError("Login disetujui, tapi token tidak tersedia.");
            setPendingRequestId(null);
            setPendingInfo(null);
          }
        } else if (res?.status === 'denied') {
          setError(res?.message || "Login ditolak oleh sesi lain.");
          setPendingRequestId(null);
          setPendingInfo(null);
        } else if (res?.status === 'expired') {
          setError(res?.message || "Permintaan login kedaluwarsa.");
          setPendingRequestId(null);
          setPendingInfo(null);
        }
      } catch (e: any) {
        setError(e.message || "Gagal mengecek status login.");
        setPendingRequestId(null);
        setPendingInfo(null);
      }
    }, 1000);

    return () => {
      alive = false;
      clearInterval(interval);
    };
  }, [pendingRequestId, rememberMe, router]);

  useEffect(() => {
    if (!pendingRequestId || !pendingInfo) {
      setPendingCountdown(0);
      return;
    }
    setPendingCountdown(pendingInfo.expiresIn);
    const interval = setInterval(() => {
      setPendingCountdown(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [pendingRequestId, pendingInfo]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const isPhone = /^[0-9+\-\s()]+$/.test(emailOrPhone);
      const payload = isPhone
        ? { phone: emailOrPhone, password }
        : { email: emailOrPhone, password };

      const res = await api.post("/auth/login", otpRequired ? { ...payload, otp_code: otpCode } : payload);
      if (res?.status === 'otp_required') {
        setOtpRequired(true);
        return;
      }
      if (res?.status === 'pending_approval' && res?.request_id) {
        setPendingRequestId(String(res.request_id));
        setPendingInfo({
          expiresIn: typeof res?.expires_in === 'number' ? res.expires_in : 60,
          ip: res?.existing_ip_address ?? null,
          browser: res?.existing_device_browser ?? null,
          os: res?.existing_device_os ?? null,
          deviceType: res?.existing_device_type ?? null
        });
        return;
      }
      if (res?.access_token) {
        try {
          sessionStorage.removeItem('is_logging_out');
        } catch {}
        const days = rememberMe ? 30 : 1;
        setAuthCookie(res.access_token, days);
        cookieHelper.set('login_time', Date.now().toString(), days);
        if (res.user) {
          cookieHelper.set('user', JSON.stringify(res.user), days);
        }
        window.dispatchEvent(new Event('auth-changed'));
        const redirectUrl = searchParams.get('redirect') || '/dashboard';
        router.replace(redirectUrl);
        return;
      }
      setError("Response login tidak valid.");
    } catch (err: any) {
      setError(apiErrorMessage(err, "Email/No HP atau password salah"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      {/* Pending Approval Modal (Concurrent Session Guard) */}
      {pendingRequestId && pendingInfo && (
        <div className={styles.pendingOverlay}>
          <div className={styles.pendingCard}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
              <div className={styles.customLoaderWrapper}>
                <div className={styles.customLoaderPulse} />
                <div className={styles.customLoaderCircle} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, fontFamily: 'var(--bx-font-mono)', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--bx-amber)' }}>
                  [SESI TERDETEKSI AKTIF]
                </div>
                <div style={{ fontSize: 13, color: 'var(--bx-text-main)', marginTop: 6, lineHeight: 1.5 }}>
                  Akun Anda sedang aktif di perangkat lain. Menunggu konfirmasi dalam{' '}
                  <span style={{ fontWeight: 800, color: 'var(--bx-amber)', fontFamily: 'var(--bx-font-mono)' }}>{pendingCountdown}s</span>.
                </div>

                {/* Structured Clean Metadata Box */}
                <div className={styles.pendingMetaBox}>
                  <div className={styles.pendingMetaHeader}>
                    <span className={styles.pendingMetaTitle}>Informasi Sesi Terkoneksi</span>
                    <span style={{ fontSize: 10.5, fontFamily: 'var(--bx-font-mono)', color: 'var(--bx-amber)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--bx-amber)', display: 'inline-block' }} />
                      ONLINE
                    </span>
                  </div>

                  <div className={styles.pendingMetaGrid}>
                    <div className={styles.pendingMetaRow}>
                      <span className={styles.pendingMetaLabel}>Alamat IP</span>
                      <span className={styles.pendingMetaValue}>{pendingInfo.ip || '127.0.0.1'}</span>
                    </div>

                    <div className={styles.pendingMetaRow}>
                      <span className={styles.pendingMetaLabel}>Peramban Web</span>
                      <span className={styles.pendingMetaValue}>{pendingInfo.browser || 'Peramban Web'}</span>
                    </div>

                    <div className={styles.pendingMetaRow}>
                      <span className={styles.pendingMetaLabel}>Sistem Operasi</span>
                      <span className={styles.pendingMetaValue}>
                        {pendingInfo.os || 'Sistem Operasi'}{pendingInfo.deviceType ? ` (${pendingInfo.deviceType})` : ''}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Cancel / Abort Button */}
                <button
                  type="button"
                  className={styles.pendingCancelBtn}
                  onClick={async () => {
                    const reqId = pendingRequestId;
                    setPendingRequestId(null);
                    setPendingInfo(null);
                    setError("Permintaan login dibatalkan.");
                    if (reqId) {
                      try { await api.post(`/auth/login-requests/${reqId}/cancel`); } catch {}
                    }
                  }}
                >
                  ✕ Batalkan Permintaan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FULL-HEIGHT ARCHITECTURAL COLUMN (Continuous Top-to-Bottom Lines, Zero Shadow) */}
      <div className={styles.layoutColumn}>
        {/* Corner Crosshair Markers (+) at column extremities */}
        <span className={`${styles.cornerMarker} ${styles.topLeft}`}>+</span>
        <span className={`${styles.cornerMarker} ${styles.topRight}`}>+</span>
        <span className={`${styles.cornerMarker} ${styles.bottomLeft}`}>+</span>
        <span className={`${styles.cornerMarker} ${styles.bottomRight}`}>+</span>

        {/* Theme Toggle Button (Clean floating top-right) */}
        <button
          type="button"
          aria-label="Toggle theme"
          className={styles.topThemeToggle}
          onClick={toggleTheme}
          title={theme === "dark" ? "Ganti ke Mode Terang (Light)" : "Ganti ke Mode Gelap (Dark)"}
        >
          {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        {/* CENTER WRAPPER: KOTAK TENGAH (BATAS ATAS & BAWAH) + PLAIN TEXT DI BAWAH KOTAK */}
        <div className={styles.centerWrapper}>
          {/* KOTAK TENGAH */}
          <div className={styles.middleBox}>
            {/* Corner Crosshair Markers (+) on Middle Box */}
            <span className={`${styles.boxMarker} ${styles.boxTopLeft}`}>+</span>
            <span className={`${styles.boxMarker} ${styles.boxTopRight}`}>+</span>
            <span className={`${styles.boxMarker} ${styles.boxBottomLeft}`}>+</span>
            <span className={`${styles.boxMarker} ${styles.boxBottomRight}`}>+</span>

            {/* LEFT COLUMN: Branding & Description */}
            <div className={styles.leftPanel}>
              <div className={styles.brandContent}>
                <div className={styles.brandHeroRow}>
                  <img
                    src={theme === "dark" ? "/anvieo-dark.png" : "/anvieo-light.png"}
                    alt="ANVIEO"
                    className={styles.brandHeroLogo}
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = '/anvieo.png';
                    }}
                  />
                  <div className={styles.brandHeroText}>
                    <h1 className={styles.brandHeroTitle}>
                      <span className={styles.brandName}>anvieo</span>
                      <span className={styles.brandDot}>•</span>
                      <span className={styles.brandHospitality}>hospitality</span>
                    </h1>
                    <span className={styles.brandHeroSubtitle}>Composite ERP &amp; AI Engine</span>
                  </div>
                </div>

                <p className={styles.brandDescription}>
                  Sistem ERP &amp; AI cerdas terpadu untuk otomasi dan pengelolaan operasional hotel, resto, villa, serta apartemen dalam satu ekosistem modern.
                </p>
              </div>
            </div>

            {/* RIGHT COLUMN: Login Form */}
            <div className={styles.rightPanel}>
              <div className={styles.formContent}>
                <div className={styles.formHeader}>
                  <div className={styles.formKicker}>
                    <span>// WORKSPACE ACCESS</span>
                  </div>
                  <h2 className={styles.formTitle}>Masuk ke Workspace</h2>
                  <p className={styles.formSubtitle}>Gunakan kredensial terverifikasi untuk melanjutkan</p>
                </div>

                <form onSubmit={handleLogin} className={styles.form}>
                  {error && (
                    <div className={styles.error}>
                      <span>!</span>
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Username / Email Input */}
                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Username / Email / No HP</label>
                    <div className={styles.inputWrapper}>
                      <Mail size={15} className={styles.inputIcon} />
                      <input
                        suppressHydrationWarning
                        type="text"
                        placeholder="admin@anvieo.com atau 08xxxxxxxxxx"
                        value={emailOrPhone}
                        onChange={(e) => setEmailOrPhone(e.target.value)}
                        required
                        disabled={!!pendingRequestId || otpRequired}
                        autoComplete="username"
                      />
                    </div>
                  </div>

                  {/* Password Input */}
                  <div className={styles.inputGroup}>
                    <label className={styles.inputLabel}>Password Kredensial</label>
                    <div className={styles.inputWrapper}>
                      <Lock size={15} className={styles.inputIcon} />
                      <input
                        suppressHydrationWarning
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={!!pendingRequestId || otpRequired}
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                        className={styles.eyeBtn}
                        onClick={() => setShowPassword(!showPassword)}
                        tabIndex={-1}
                        disabled={!!pendingRequestId}
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>

                  {otpRequired && (
                    <div className={styles.inputGroup}>
                      <label className={styles.inputLabel} htmlFor="otp-code">Kode verifikasi</label>
                      <div className={styles.inputWrapper}>
                        <ShieldCheck size={15} className={styles.inputIcon} />
                        <input
                          id="otp-code"
                          type="text"
                          autoFocus
                          required
                          minLength={6}
                          maxLength={20}
                          autoComplete="one-time-code"
                          placeholder="6 angka dari aplikasi autentikator"
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          disabled={!!pendingRequestId}
                        />
                      </div>
                      <button type="button" className={styles.forgotLink} style={{ background: 'none', border: 0, padding: 0, marginTop: 8, cursor: 'pointer', textAlign: 'left' }}
                        onClick={() => { setOtpRequired(false); setOtpCode(''); setError(''); }}>
                        Ganti akun. Ponsel hilang? Pakai kode cadangan di kolom ini.
                      </button>
                    </div>
                  )}

                  {/* Remember Me & Forgot Password */}
                  <div className={styles.rememberRow}>
                    <label className={styles.rememberLabel}>
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        disabled={!!pendingRequestId}
                      />
                      <span>Ingat sesi saya (30 hari)</span>
                    </label>
                    <Link href="/forgot-password" className={styles.forgotLink}>
                      Lupa Password?
                    </Link>
                  </div>

                  {/* Submit Button (Blackbox AI Style - 0 Radius, 0 Shadow) */}
                  <button type="submit" className={styles.loginBtn} disabled={loading}>
                    {loading ? (
                      <>
                        <Loader2 className={styles.spin} size={16} />
                        <span>Mengotentikasi...</span>
                      </>
                    ) : (
                      <>
                        <span>Masuk ke Sistem</span>
                        <ChevronRight size={16} />
                      </>
                    )}
                  </button>

                  {/* Register Row */}
                  <div className={styles.registerRow}>
                    <span className={styles.registerPrompt}>Belum memiliki organisasi?</span>
                    <Link href="/register" className={styles.registerTextLink}>
                      Daftar Baru →
                    </Link>
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* TEKS DI BAWAH KOTAK (Bentuk teks saja, bukan kotak footer) */}
          <div className={styles.bottomMetaText}>
            <span>&copy; 2026 ANVIEO &middot; PT Indonesia Teknologi Maju Bersama. All rights reserved.</span>
            <div className={styles.bottomMetaLinks}>
              <a href="#">Bantuan Teknis</a>
              <span className={styles.metaDot}>&middot;</span>
              <a href="#">Kebijakan Privasi</a>
              <span className={styles.metaDot}>&middot;</span>
              <a href="#">SLA &amp; Ketentuan</a>
              <span className={styles.metaDot}>&middot;</span>
              <a href="#">Status API</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div style={{
        display: 'flex',
        height: '100vh',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#080808',
        color: '#F2F2F0',
        fontFamily: 'ui-monospace, monospace'
      }}>
        <Loader2 size={24} className="erp-spin" />
      </div>
    }>
      <LoginPageContent />
    </Suspense>
  );
}
