'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Phone, KeyRound, Lock, Loader2, ChevronRight, ArrowLeft, Eye, EyeOff, AlertCircle, X } from 'lucide-react';
import { api } from "@/lib/api";
import styles from './forgot-password.module.css';

function CanvasWave() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };
    window.addEventListener('resize', resize);

    const spacing = 22;
    const rows = 60;
    const cols = 80;
    let time = 0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      time += 0.003;
      const offsetX = width / 2;
      const offsetY = height * 0.4;
      const pitch = 1.1;
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = (i - cols / 2) * spacing;
          const z = (j - rows / 2) * spacing;
          const dist = Math.sqrt(x * x + z * z) * 0.01;
          const y = (
            Math.sin(dist - time * 2) * 40 +
            Math.cos(x * 0.015 + time) * 25 +
            Math.sin(z * 0.01 - time) * 20
          );
          const rotatedY = y * cosP - z * sinP;
          const rotatedZ = y * sinP + z * cosP;
          const fov = 800;
          const zOffset = 1000;
          const zDepth = rotatedZ + zOffset;
          if (zDepth > 0) {
            const scale = fov / zDepth;
            const screenX = offsetX + x * scale;
            const screenY = offsetY + rotatedY * scale;
            const r = Math.max(1, 2.5 * scale);
            const alpha = Math.max(0.1, 1 - (zDepth / 2000));
            ctx.beginPath();
            ctx.arc(screenX, screenY, r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(100, 116, 139, ${alpha * 0.8})`;
            ctx.fill();
          }
        }
      }
      animationFrameId = requestAnimationFrame(render);
    };

    render();
    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.canvas} />;
}

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showNotFoundModal, setShowNotFoundModal] = useState(false);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setShowNotFoundModal(false);
    try {
      await api.post("/auth/forgot-password", { phone });
      setStep(2);
    } catch (err: any) {
      const msg = err.message || "";
      if (msg.includes("404") || msg.includes("tidak terdaftar")) {
        setShowNotFoundModal(true);
      } else {
        setError(msg || "Terjadi kesalahan");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post("/auth/verify-otp", { phone, otp });
      setStep(3);
    } catch (err: any) {
      setError(err.message || "OTP salah atau kedaluwarsa");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError("Password tidak cocok");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password minimal 6 karakter");
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post("/auth/reset-password", { phone, otp, new_password: newPassword });
      router.push("/login?toast=Password berhasil diupdate");
    } catch (err: any) {
      setError(err.message || "Gagal mengubah password");
    } finally {
      setLoading(false);
    }
  };

  const stepConfig = [
    { icon: <Phone size={28} />, title: 'Lupa Password', subtitle: 'Masukkan nomor HP terdaftar Anda' },
    { icon: <KeyRound size={28} />, title: 'Verifikasi OTP', subtitle: `Masukkan kode OTP yang dikirim ke WhatsApp ${phone}` },
    { icon: <Lock size={28} />, title: 'Password Baru', subtitle: 'Buat password baru untuk akun Anda' },
  ];

  const current = stepConfig[step - 1];

  return (
    <>
      <CanvasWave />

      {showNotFoundModal && (
        <div className={styles.modalOverlay} onClick={() => setShowNotFoundModal(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <button className={styles.modalClose} onClick={() => setShowNotFoundModal(false)}>
              <X size={18} />
            </button>
            <div className={styles.modalIcon}>
              <AlertCircle size={36} />
            </div>
            <h3 className={styles.modalTitle}>Nomor HP Tidak Terdaftar</h3>
            <p className={styles.modalMessage}>
              Nomor HP <strong>{phone}</strong> tidak ditemukan di sistem. Pastikan nomor yang Anda masukkan sudah terdaftar.
            </p>
            <button className={styles.modalBtn} onClick={() => setShowNotFoundModal(false)}>
              Coba Lagi
            </button>
          </div>
        </div>
      )}

      <div className={styles.page}>
        <div className={styles.topBar}>
          <div className={styles.topLogoRow}>
            <img src="/anvieo.png" alt="ANVIEO" className={styles.topLogoImg} />
            <span className={styles.topLogoText}>ANVIEO <span style={{ fontWeight: 700 }}>ERP</span></span>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.header}>
            <h2 className={styles.title}>{current.title}</h2>
            <p className={styles.subtitle}>{current.subtitle}</p>
          </div>

          <div className={styles.stepIndicator}>
            {[1, 2, 3].map((s) => (
              <div key={s} className={`${styles.stepDot} ${s <= step ? styles.stepDotActive : ''}`} />
            ))}
          </div>

          {error && <div className={styles.error}>{error}</div>}

          {step === 1 && (
            <form onSubmit={handleSendOtp} className={styles.form}>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Nomor HP</label>
                <div className={styles.inputWrapper}>
                  <Phone size={16} className={styles.inputIcon} />
                  <input
                    type="tel"
                    placeholder="08xxxxxxxxxx"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>
              </div>
              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? <Loader2 className={styles.spin} size={18} /> : (<>Kirim OTP <ChevronRight size={18} /></>)}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className={styles.form}>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Kode OTP</label>
                <div className={styles.inputWrapper}>
                  <KeyRound size={16} className={styles.inputIcon} />
                  <input
                    type="text"
                    placeholder="Masukkan 6 digit kode OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                    maxLength={6}
                    disabled={loading}
                  />
                </div>
              </div>
              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? <Loader2 className={styles.spin} size={18} /> : (<>Verifikasi <ChevronRight size={18} /></>)}
              </button>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleResetPassword} className={styles.form}>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Password Baru</label>
                <div className={styles.inputWrapper}>
                  <Lock size={16} className={styles.inputIcon} />
                  <input
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Minimal 6 karakter"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    disabled={loading}
                  />
                  <button type="button" className={styles.eyeBtn} onClick={() => setShowNewPassword(!showNewPassword)} tabIndex={-1}>
                    {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Ulangi Password</label>
                <div className={styles.inputWrapper}>
                  <Lock size={16} className={styles.inputIcon} />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Ketik ulang password baru"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    disabled={loading}
                  />
                  <button type="button" className={styles.eyeBtn} onClick={() => setShowConfirmPassword(!showConfirmPassword)} tabIndex={-1}>
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? <Loader2 className={styles.spin} size={18} /> : (<>Simpan Password <ChevronRight size={18} /></>)}
              </button>
            </form>
          )}

          <button className={styles.backLink} onClick={() => step > 1 ? setStep(step - 1) : router.push('/login')}>
            <ArrowLeft size={14} />
            {step > 1 ? 'Kembali' : 'Kembali ke Login'}
          </button>
        </div>
      </div>
    </>
  );
}
