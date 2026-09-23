'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  User, Mail, Phone, Building2, ShieldCheck, MapPin, 
  Camera, Trash2, X, Check, Loader2, Lock, Sparkles
} from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { useLayout } from '@/components/LayoutProvider';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: {
    id?: string;
    full_name?: string;
    email?: string;
    phone?: string;
    avatar_url?: string;
    roles?: string[];
    is_super_admin?: boolean;
    is_admin?: boolean;
    active_branch_id?: string;
    is_ho?: boolean;
  };
  tenant?: {
    name?: string;
    slug?: string;
  } | null;
  activeBranchName?: string;
  onUserUpdated: (updatedUser: any) => void;
}

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
];

export default function UserProfileModal({
  isOpen,
  onClose,
  user,
  tenant,
  activeBranchName,
  onUserUpdated
}: UserProfileModalProps) {
  const [mounted, setMounted] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useLayout();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setFullName(user.full_name || '');
      setPhone(user.phone || '');
      setAvatarUrl(user.avatar_url || '');
      setErrorMsg(null);
    }
  }, [isOpen, user]);

  if (!mounted || !isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Format file harus berupa gambar (JPG, PNG, atau WEBP)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ukuran file maksimal 5 MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Compress / resize image to max 256x256 px to optimize payload
        const canvas = document.createElement('canvas');
        const maxDim = 256;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDim) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          }
        } else {
          if (height > maxDim) {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          setAvatarUrl(dataUrl);
          setErrorMsg(null);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMsg('Nama lengkap tidak boleh kosong');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const payload = {
        full_name: fullName.trim(),
        phone: phone.trim() || null,
        avatar_url: avatarUrl.trim() || null
      };

      const res = await api.put('/auth/me/profile', payload);
      
      showToast('Profil pengguna berhasil diperbarui', 'success');
      if (res?.user) {
        onUserUpdated(res.user);
      } else {
        onUserUpdated(payload);
      }
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.detail || err?.message || 'Gagal memperbarui profil pengguna';
      setErrorMsg(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setIsSubmitting(false);
    }
  };

  const getInitial = (name?: string) => {
    return name ? name.charAt(0).toUpperCase() : 'U';
  };

  const userRole = user.roles && user.roles.length > 0 
    ? user.roles[0] 
    : user.is_super_admin 
      ? 'Super Admin' 
      : user.is_admin 
        ? 'Administrator Utama' 
        : 'Pengguna Sistem';

  return createPortal(
    <div 
      className="erp-overlay"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.2s ease-out'
      }}
      onClick={onClose}
    >
      <div 
        className="erp-modal"
        style={{
          width: '100%',
          maxWidth: '560px',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '90vh'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div 
          className="erp-modal-header"
          style={{
            padding: '18px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--border)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 4px 10px rgba(59, 130, 246, 0.3)'
            }}>
              <User size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>Profil Saya</h3>
              <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                Kelola informasi akun dan foto profil Anda
              </p>
            </div>
          </div>
          <button 
            type="button" 
            className="erp-btn-icon"
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-muted)',
              padding: '6px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            onClick={onClose}
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div 
          className="erp-modal-body"
          style={{
            padding: '24px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px'
          }}
        >
          {errorMsg && (
            <div style={{
              padding: '12px 16px',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '8px',
              color: '#dc2626',
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Avatar Header Showcase */}
          <div style={{
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.05), rgba(99, 102, 241, 0.08))',
            border: '1px solid var(--border)',
            borderRadius: '12px',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: '18px'
          }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <div style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                overflow: 'hidden',
                background: '#e2e8f0',
                border: '3px solid #ffffff',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                {avatarUrl ? (
                  <img 
                    src={avatarUrl} 
                    alt="Preview Avatar" 
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                  />
                ) : (
                  <span style={{ fontSize: '26px', fontWeight: 700, color: '#3b82f6' }}>
                    {getInitial(fullName || user.full_name)}
                  </span>
                )}
              </div>

              {/* Quick file upload icon button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Ganti Foto"
                style={{
                  position: 'absolute',
                  bottom: '-2px',
                  right: '-2px',
                  width: '26px',
                  height: '26px',
                  borderRadius: '50%',
                  background: '#2563eb',
                  color: '#ffffff',
                  border: '2px solid #ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                }}
              >
                <Camera size={13} />
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="image/*" 
                style={{ display: 'none' }} 
              />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-main)' }}>
                  {fullName || user.full_name || 'Administrator'}
                </span>
                <span style={{
                  backgroundColor: '#eff6ff',
                  color: '#2563eb',
                  border: '1px solid #bfdbfe',
                  borderRadius: '12px',
                  padding: '2px 8px',
                  fontSize: '11px',
                  fontWeight: 600
                }}>
                  {userRole}
                </span>
              </div>
              <span style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
                {user.email || 'user@example.com'}
              </span>

              <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: '6px',
                    border: '1px solid var(--border)',
                    background: 'var(--surface)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Camera size={12} /> Upload Foto
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl('')}
                    style={{
                      fontSize: '12px',
                      fontWeight: 600,
                      padding: '4px 10px',
                      borderRadius: '6px',
                      border: '1px solid #fecaca',
                      background: '#fff1f2',
                      color: '#e11d48',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <Trash2 size={12} /> Hapus
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Preset Avatar Selection */}
          <div>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '6px', 
              fontSize: '12px', 
              fontWeight: 600, 
              color: 'var(--text-muted)', 
              marginBottom: '8px' 
            }}>
              <Sparkles size={13} color="#f59e0b" /> Pilihan Avatar Cepat
            </label>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              {PRESET_AVATARS.map((url, idx) => {
                const isSelected = avatarUrl === url;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAvatarUrl(url)}
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      padding: 0,
                      overflow: 'hidden',
                      border: isSelected ? '2px solid #2563eb' : '2px solid transparent',
                      outline: isSelected ? '2px solid #bfdbfe' : 'none',
                      cursor: 'pointer',
                      background: 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <img 
                      src={url} 
                      alt={`Preset ${idx + 1}`} 
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form Inputs */}
          <form id="profile-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Nama Lengkap */}
            <div className="erp-form-group">
              <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <User size={14} /> Nama Lengkap <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="text"
                className="erp-input"
                placeholder="Masukkan nama lengkap"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                maxLength={100}
                style={{ height: '40px', width: '100%', borderRadius: '8px' }}
              />
            </div>

            {/* Nomor Telepon / WhatsApp */}
            <div className="erp-form-group">
              <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Phone size={14} /> Nomor Telepon / WhatsApp
              </label>
              <input
                type="tel"
                className="erp-input"
                placeholder="Contoh: 081234567890"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={20}
                style={{ height: '40px', width: '100%', borderRadius: '8px' }}
              />
            </div>

            {/* Email (Read-only) */}
            <div className="erp-form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <label className="erp-label" style={{ display: 'flex', alignItems: 'center', gap: '6px', margin: 0 }}>
                  <Mail size={14} /> Alamat Email
                </label>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Lock size={10} /> Akun Login
                </span>
              </div>
              <input
                type="email"
                className="erp-input"
                value={user.email || ''}
                disabled
                style={{ 
                  height: '40px', 
                  width: '100%', 
                  borderRadius: '8px', 
                  backgroundColor: 'rgba(148, 163, 184, 0.1)', 
                  cursor: 'not-allowed' 
                }}
              />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                Email digunakan untuk verifikasi login dan tidak dapat diubah secara mandiri.
              </span>
            </div>

            {/* Organization Context Card */}
            <div style={{
              marginTop: '4px',
              padding: '14px 16px',
              backgroundColor: 'var(--surface-muted, #f8fafc)',
              border: '1px solid var(--border)',
              borderRadius: '10px',
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '12px'
            }}>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Building2 size={12} /> Perusahaan
                </span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px', display: 'block' }}>
                  {tenant?.name || 'ANVIEO ERP'}
                </span>
              </div>

              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <ShieldCheck size={12} /> Hak Akses
                </span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px', display: 'block' }}>
                  {userRole}
                </span>
              </div>

              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={12} /> Wilayah / Cabang
                </span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px', display: 'block' }}>
                  {activeBranchName || 'Kantor Pusat'}
                </span>
              </div>

              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Check size={12} color="#16a34a" /> Status Akun
                </span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#16a34a', marginTop: '2px', display: 'block' }}>
                  Aktif
                </span>
              </div>
            </div>
          </form>
        </div>

        {/* Modal Footer */}
        <div 
          className="erp-modal-footer"
          style={{
            padding: '16px 24px',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px'
          }}
        >
          <button
            type="button"
            className="erp-btn"
            onClick={onClose}
            disabled={isSubmitting}
            style={{
              padding: '8px 16px',
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            Batal
          </button>
          <button
            type="submit"
            form="profile-form"
            className="erp-btn erp-btn-primary"
            disabled={isSubmitting}
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              border: 'none',
              fontWeight: 600
            }}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Menyimpan...
              </>
            ) : (
              <>
                <Check size={15} /> Simpan Perubahan
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
