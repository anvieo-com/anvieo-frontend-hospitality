'use client';

import React, { useState } from 'react';
import { Camera, Fingerprint, IdCard, Pencil, PenTool, ScanFace, Trash2, type LucideIcon } from 'lucide-react';
import { isVvipGuest, vipTierLabel, type GuestTierFields } from '@/lib/guestVip';

export interface GuestRow extends GuestTierFields {
  id: string;
  full_name?: string;
  salutation?: string;
  first_name?: string;
  last_name?: string;
  photo_url?: string;
  identity_type?: string;
  identity_type_code?: string;
  identity_number?: string;
  identity_photo_url?: string;
  phone?: string;
  whatsapp_number?: string;
  email?: string;
  is_blacklisted?: boolean;
  is_dnr?: boolean;
  lifetime_nights?: number;
  total_stays?: number;
  guest_signature?: string;
  print_finger?: string;
  face_template?: string;
  room_location_preference?: string;
  bed_preference?: string;
  preferences?: { room_location?: string; bed?: string };
  notes?: string;
}

export interface GuestImage { title: string; subtitle: string; src: string }

const nameOf = (g: GuestRow) =>
  g.full_name || [g.salutation, g.first_name, g.last_name].filter(Boolean).join(' ').trim() || 'Tamu Tanpa Nama';
const initials = (name: string) => name.replace(/^(Mr|Mrs|Ms|Bpk|Ibu|Sdr|Sdri)\.?\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const filled = (value?: string) => (value && value !== '-' ? value : '');

const sub: React.CSSProperties = { fontSize: 11.5, color: 'var(--text-sub)', marginTop: 2 };

/** Foto yang gagal dimuat diganti inisial, bukan kotak kosong */
function Avatar({ guest, name, onView }: { guest: GuestRow; name: string; onView: (image: GuestImage) => void }) {
  const [broken, setBroken] = useState(false);
  const box: React.CSSProperties = {
    width: 36, height: 36, borderRadius: 8, flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'center',
    justifyContent: 'center', border: '1px solid var(--border)', background: 'var(--surface-hover)',
    color: 'var(--text-sub)', fontSize: 12, fontWeight: 700,
  };
  const src = guest.photo_url;
  if (!src || broken) return <span style={box}>{initials(name)}</span>;
  return (
    <button
      type="button" style={{ ...box, cursor: 'zoom-in' }} title="Perbesar foto"
      onClick={() => onView({ title: 'Foto Profil Wajah Tamu', subtitle: `${name}, ${filled(guest.phone) || 'tanpa nomor HP'}`, src })}
    >
      <img src={src} alt={name} draggable={false} onError={() => setBroken(true)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </button>
  );
}

const RECORDS: { key: 'photo_url' | 'guest_signature' | 'print_finger' | 'face_template'; icon: LucideIcon; label: string }[] = [
  { key: 'photo_url', icon: Camera, label: 'Foto wajah tersimpan' },
  { key: 'guest_signature', icon: PenTool, label: 'Tanda tangan tersimpan' },
  { key: 'print_finger', icon: Fingerprint, label: 'Sidik jari tersimpan' },
  { key: 'face_template', icon: ScanFace, label: 'Pengenalan wajah tersimpan' },
];

export default function GuestTable({ guests, onView, onEdit, onDelete }: {
  guests: GuestRow[];
  onView: (image: GuestImage) => void;
  onEdit: (guest: GuestRow) => void;
  onDelete: (guest: GuestRow, name: string) => void;
}) {
  return (
    <table className="erp-table" style={{ width: '100%' }}>
      <thead>
        <tr>
          <th>Tamu</th>
          <th>Identitas</th>
          <th>Kontak</th>
          <th style={{ textAlign: 'right' }}>Menginap</th>
          <th>Preferensi dan Catatan</th>
          <th style={{ textAlign: 'right' }}>Aksi</th>
        </tr>
      </thead>
      <tbody>
        {guests.map((g) => {
          const name = nameOf(g);
          const banned = Boolean(g.is_blacklisted || g.is_dnr);
          const tier = vipTierLabel(g);
          const wa = filled(g.whatsapp_number);
          const phone = filled(g.phone);
          const wishes = [g.preferences?.room_location || g.room_location_preference, g.preferences?.bed || g.bed_preference].filter(Boolean).join(', ');
          const idType = g.identity_type || g.identity_type_code || 'KTP';
          const idPhoto = g.identity_photo_url;
          return (
            <tr key={g.id}>
              <td>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar guest={g} name={name} onView={onView} />
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{name}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                      {banned && <span className="chip chip-danger">Daftar Hitam</span>}
                      {isVvipGuest(g) ? <span className="chip chip-warning">VVIP</span> : tier && <span className="chip chip-info">{tier}</span>}
                      {RECORDS.filter(({ key }) => g[key]).map(({ key, icon: Icon, label }) => (
                        <span key={key} title={label} style={{ display: 'inline-flex', color: 'var(--text-sub)' }}><Icon size={13} /></span>
                      ))}
                    </div>
                  </div>
                </div>
              </td>
              <td>
                {g.identity_number ? <><div>{g.identity_number}</div><div style={sub}>{idType}</div></> : <span style={sub}>Belum diisi</span>}
                {idPhoto && (
                  <button
                    type="button" className="erp-btn erp-btn-sm" style={{ marginTop: 4 }}
                    onClick={() => onView({ title: `Dokumen Identitas (${idType})`, subtitle: `${name}, ${g.identity_number || 'tanpa nomor'}`, src: idPhoto })}
                  >
                    <IdCard size={13} /> Lihat
                  </button>
                )}
              </td>
              <td>
                <div>{phone || <span style={sub}>Belum ada nomor HP</span>}</div>
                {wa && wa !== phone && <div style={sub}>WA {wa}</div>}
                {g.email && <div style={sub}>{g.email}</div>}
              </td>
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>{g.lifetime_nights || g.total_stays || 0} malam</td>
              <td style={{ maxWidth: 280, whiteSpace: 'normal' }}>
                {wishes && <div>{wishes}</div>}
                {g.notes && <div style={sub}>{g.notes}</div>}
              </td>
              <td>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                  <button type="button" className="erp-btn erp-btn-sm" onClick={() => onEdit(g)}><Pencil size={12} /> Edit</button>
                  <button type="button" className="erp-btn erp-btn-sm" style={{ color: '#dc2626' }} onClick={() => onDelete(g, name)} title={`Hapus ${name}`} aria-label={`Hapus ${name}`}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
