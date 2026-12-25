'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, CalendarCheck, CheckCircle2, Clock, Plus, Receipt, Save, ShieldCheck, UserX, XCircle } from 'lucide-react';
import { dataApi as api } from '@/lib/dataApi';
import { SpaShell, useSpaOutlets } from '../components/SpaShell';
import {
  EmptyState,
  ErpField,
  FeedbackBanner,
  KpiCard,
  KpiGrid,
  SearchFilterBar,
  SectionCard,
  SimpleModal,
  StatusBadge,
  TherapistAvatar,
  btnPrimaryCls,
  btnSecondaryCls,
  btnSmDangerCls,
  btnSmPrimaryCls,
  btnSmSecondaryCls,
  inputCls,
  selectCls,
} from '../components/SpaPrimitives';
import {
  InHouseHotelFolio,
  SpaBooking,
  SpaCustomer,
  SpaRoom,
  SpaService,
  SpaTherapist,
  extractErrorMessage,
  formatDateTime,
  formatIdr,
} from '../components/spaTypes';

export default function SpaBookingsPage() {
  const { outlets, selectedOutletId, selectOutlet, refreshOutlets } = useSpaOutlets();
  const [bookings, setBookings] = useState<SpaBooking[]>([]);
  const [customers, setCustomers] = useState<SpaCustomer[]>([]);
  const [inHouseFolios, setInHouseFolios] = useState<InHouseHotelFolio[]>([]);
  const [services, setServices] = useState<SpaService[]>([]);
  const [therapists, setTherapists] = useState<SpaTherapist[]>([]);
  const [rooms, setRooms] = useState<SpaRoom[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [guestMode, setGuestMode] = useState<'hotel' | 'walkin'>('hotel');
  const [checkinTarget, setCheckinTarget] = useState<SpaBooking | null>(null);
  const [checkinSize, setCheckinSize] = useState('M');
  const [checkinRoomId, setCheckinRoomId] = useState('');
  const [checkinTherapistId, setCheckinTherapistId] = useState('');
  const [pkgConfirmed, setPkgConfirmed] = useState(true);

  const [folioTarget, setFolioTarget] = useState<SpaBooking | null>(null);
  const [selectedFolioId, setSelectedFolioId] = useState('');
  const [folioTip, setFolioTip] = useState('0');
  const [folioNotes, setFolioNotes] = useState('');

  const [form, setForm] = useState({
    customer_id: '',
    hotel_folio_id: '',
    service_id: '',
    therapist_id: '',
    room_id: '',
    scheduled_start: new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 16),
    channel: 'WALK_IN',
    session_type: 'REGULER',
    promo_code: '',
    cutoff_override_reason: '',
    confirm_immediately: true,
    charge_to_room_now: false,
  });

  const loadData = useCallback(async () => {
    if (!selectedOutletId) return;
    setLoading(true);
    setError(null);
    try {
      const qs = statusFilter ? `&service_status=${encodeURIComponent(statusFilter)}` : '';
      const [b, c, fd, s, t, r] = await Promise.all([
        api.get<SpaBooking[]>(`/spa-wellness/bookings?outlet_id=${selectedOutletId}${qs}`),
        api.get<SpaCustomer[]>(`/spa-wellness/customers?outlet_id=${selectedOutletId}`),
        api.get<InHouseHotelFolio[]>(`/spa-wellness/front-desk/in-house`).catch(() => []),
        api.get<SpaService[]>(`/spa-wellness/services`),
        api.get<SpaTherapist[]>(`/spa-wellness/therapists?outlet_id=${selectedOutletId}`),
        api.get<SpaRoom[]>(`/spa-wellness/rooms?outlet_id=${selectedOutletId}`),
      ]);
      setBookings(b || []);
      setCustomers(c || []);
      setInHouseFolios(fd || []);
      setServices(s || []);
      setTherapists(t || []);
      setRooms(r || []);
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [selectedOutletId, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const mapName = useCallback((list: { id: string; name?: string; full_name?: string }[], id?: string | null) => {
    if (!id) return '-';
    const found = list.find((x) => x.id === id);
    return found?.full_name || found?.name || id.slice(0, 8);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return bookings;
    return bookings.filter((b) => {
      const cname = mapName(customers, b.customer_id).toLowerCase();
      const sname = mapName(services, b.service_id).toLowerCase();
      const rm = (b.hotel_room_number || '').toLowerCase();
      return b.booking_number.toLowerCase().includes(q) || cname.includes(q) || sname.includes(q) || rm.includes(q);
    });
  }, [bookings, search, customers, services, mapName]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const pickedFolio = guestMode === 'hotel' ? inHouseFolios.find((f) => f.folio_id === form.hotel_folio_id) : undefined;
      const created = await api.post<{ id: string; booking_number: string }>('/spa-wellness/bookings', {
        outlet_id: selectedOutletId,
        customer_id: guestMode === 'walkin' ? form.customer_id || null : null,
        hotel_folio_id: pickedFolio ? pickedFolio.folio_id : null,
        hotel_reservation_id: pickedFolio ? pickedFolio.reservation_id : null,
        hotel_room_number: pickedFolio ? pickedFolio.room_number : null,
        service_id: form.service_id,
        therapist_id: form.therapist_id || null,
        room_id: form.room_id || null,
        scheduled_start: new Date(form.scheduled_start).toISOString(),
        channel: form.channel,
        session_type: form.session_type,
        promo_code: form.promo_code.trim() || null,
        cutoff_override_reason: form.cutoff_override_reason.trim() || null,
        confirm_immediately: form.confirm_immediately,
      });

      let extraMsg = '';
      if (form.charge_to_room_now && pickedFolio && created?.id) {
        const postRes = await api.post<{ folio_no: string; room_number: string }>(
          `/spa-wellness/bookings/${created.id}/post-to-room`,
          { hotel_folio_id: pickedFolio.folio_id, notes: 'Charge to Room saat reservasi Spa' }
        );
        extraMsg = ` & ditagihkan ke Folio ${postRes.folio_no} (Kamar ${postRes.room_number})`;
      }

      setCreateOpen(false);
      setSuccess(`Booking ${created.booking_number} berhasil dibuat${extraMsg}.`);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (path: string, body: Record<string, unknown>, msg: string) => {
    setError(null);
    try {
      await api.post(path, body);
      setSuccess(msg);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkinTarget) return;
    await runAction(
      `/spa-wellness/bookings/${checkinTarget.id}/checkin`,
      {
        size_code: checkinSize,
        room_id: checkinRoomId || checkinTarget.room_id || null,
        therapist_id: checkinTherapistId || checkinTarget.therapist_id || null,
        package_customer_confirmed: pkgConfirmed,
      },
      `Check-in CS berhasil untuk ${checkinTarget.booking_number} (Size ${checkinSize}).`
    );
    setCheckinTarget(null);
  };

  const handlePostToRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folioTarget) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.post<{ folio_no: string; room_number: string; charge_total: number }>(
        `/spa-wellness/bookings/${folioTarget.id}/post-to-room`,
        {
          hotel_folio_id: selectedFolioId || folioTarget.hotel_folio_id || null,
          tip_amount: Number(folioTip || 0),
          notes: folioNotes.trim() || null,
        }
      );
      setFolioTarget(null);
      setSuccess(`Tagihan ${formatIdr(res.charge_total)} berhasil diposting ke Folio Kamar ${res.room_number} (${res.folio_no}).`);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SpaShell
      title="Reservasi Spa & Integrasi Folio Kamar"
      subtitle="Pilih Ruangan Spa & Terapis · Tamu Hotel In-House · Charge to Room Folio Front Desk"
      loading={loading}
      outlets={outlets}
      selectedOutletId={selectedOutletId}
      onSelectOutlet={selectOutlet}
      onRefreshOutlets={refreshOutlets}
      onRefreshPage={loadData}
      actions={
        <button
          type="button"
          onClick={() => {
            if (inHouseFolios.length === 0) setGuestMode('walkin');
            setCreateOpen(true);
          }}
          className={btnPrimaryCls}
        >
          <Plus size={14} /> Tambah Booking Baru
        </button>
      }
    >
      <FeedbackBanner error={error} success={success} onClear={() => { setError(null); setSuccess(null); }} />

      <KpiGrid>
        <KpiCard label="Total Booking" value={bookings.length} icon={<CalendarCheck size={16} />} />
        <KpiCard
          label="Confirmed / Checked In"
          value={bookings.filter((b) => ['CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS'].includes(b.service_status)).length}
          icon={<CheckCircle2 size={16} />}
        />
        <KpiCard
          label="Tamu Hotel In-House (Open Folio)"
          value={inHouseFolios.length}
          hint="Siap ditagihkan ke folio kamar"
          icon={<Building2 size={16} />}
        />
        <KpiCard
          label="Ditagih ke Folio Kamar"
          value={bookings.filter((b) => Boolean(b.folio_transaction_id)).length}
          hint="Terintegrasi Front Desk"
          icon={<Receipt size={16} />}
        />
      </KpiGrid>

      <SearchFilterBar search={search} onSearchChange={setSearch} placeholder="Cari kode booking, customer, kamar hotel, atau layanan...">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={selectCls}
          style={{ width: 200 }}
        >
          <option value="">Semua Status Layanan</option>
          {['DRAFT', 'CONFIRMED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'ABORTED', 'CANCELLED', 'NO_SHOW', 'ABANDONED'].map(
            (s) => (
              <option key={s} value={s}>{s}</option>
            )
          )}
        </select>
      </SearchFilterBar>

      <SectionCard
        title={`Daftar Booking Spa & Wellnes (${filtered.length})`}
        subtitle="Mendukung pembayaran kasir maupun penagihan langsung ke Folio Kamar Hotel Front Desk"
        icon={<CalendarCheck size={14} />}
        flushTable
        footer={<span style={{ fontSize: 11 }}>Total: {filtered.length} booking</span>}
      >
        {filtered.length === 0 ? (
          <EmptyState message="Belum ada booking pada outlet & filter ini." />
        ) : (
          <table className="erp-table">
            <thead>
              <tr>
                <th style={{ minWidth: 160 }}>Kode & Integrasi Kamar</th>
                <th style={{ minWidth: 210 }}>Customer & Layanan</th>
                <th style={{ minWidth: 200 }}>Ruangan Spa, Terapis & Jadwal</th>
                <th style={{ width: 130, textAlign: 'center' }}>Status</th>
                <th style={{ width: 150, textAlign: 'right' }}>Tagihan & Terbayar</th>
                <th style={{ width: 250, textAlign: 'right' }}>Aksi CS & Folio</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => (
                <tr key={b.id}>
                  <td>
                    <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--brand)' }}>{b.booking_number}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{b.session_type}</div>
                    {b.hotel_room_number && (
                      <div style={{ marginTop: 4, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        <span className="chip chip-info">Kamar {b.hotel_room_number}</span>
                        {b.folio_transaction_id && <span className="chip chip-success">Folio Posted</span>}
                      </div>
                    )}
                    {b.needs_replan && <span className="chip chip-warning" style={{ marginTop: 4 }}>REPLAN</span>}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{mapName(customers, b.customer_id)}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>{mapName(services, b.service_id)}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <TherapistAvatar
                        name={mapName(therapists, b.therapist_id)}
                        avatarUrl={therapists.find((t) => t.id === b.therapist_id)?.avatar_url}
                        size={28}
                      />
                      <div>
                        <div style={{ fontWeight: 600 }}>{mapName(therapists, b.therapist_id)} · {mapName(rooms, b.room_id)}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          {formatDateTime(b.scheduled_start)} {b.size_code ? `· Size ${b.size_code}` : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
                      <StatusBadge status={b.service_status} />
                      <StatusBadge status={b.payment_status} />
                    </div>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700 }}>{formatIdr(b.snapshot_total_payable)}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>Net: {formatIdr(b.net_service_paid)}</div>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' }}>
                      {b.payment_status !== 'PAID' && !b.folio_transaction_id && inHouseFolios.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setFolioTarget(b);
                            setSelectedFolioId(b.hotel_folio_id || inHouseFolios[0]?.folio_id || '');
                            setFolioTip('0');
                            setFolioNotes('');
                          }}
                          className={btnSmSecondaryCls}
                          title="Tagihkan ke Folio Kamar Hotel (Front Desk)"
                        >
                          <Building2 size={12} /> Tagih Folio
                        </button>
                      )}
                      {b.service_status === 'DRAFT' && (
                        <button
                          type="button"
                          onClick={() => runAction(`/spa-wellness/bookings/${b.id}/confirm`, {}, 'Booking dikonfirmasi.')}
                          className={btnSmSecondaryCls}
                        >
                          Confirm
                        </button>
                      )}
                      {['DRAFT', 'CONFIRMED'].includes(b.service_status) && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setCheckinTarget(b);
                              setCheckinSize(b.size_code || 'M');
                              setCheckinRoomId(b.room_id || '');
                              setCheckinTherapistId(b.therapist_id || '');
                            }}
                            className={btnSmPrimaryCls}
                          >
                            <ShieldCheck size={12} /> Check-In
                          </button>
                          <button
                            type="button"
                            onClick={() => runAction(`/spa-wellness/bookings/${b.id}/noshow`, {}, 'Booking ditandai NO_SHOW.')}
                            className={btnSmSecondaryCls}
                          >
                            No-Show
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              runAction(
                                `/spa-wellness/bookings/${b.id}/cancel`,
                                { reason: 'Dibatalkan oleh CS/Customer' },
                                'Booking dibatalkan.'
                              )
                            }
                            className={btnSmDangerCls}
                          >
                            <XCircle size={12} /> Batal
                          </button>
                        </>
                      )}
                      {b.service_status === 'CHECKED_IN' && (
                        <button
                          type="button"
                          onClick={() =>
                            runAction(
                              `/spa-wellness/bookings/${b.id}/leave-after-checkin`,
                              { reason: 'Customer meninggalkan outlet sebelum treatment dimulai' },
                              'K12 Leave-after-checkin dicatat.'
                            )
                          }
                          className={btnSmDangerCls}
                        >
                          Abandon (K12)
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionCard>

      {/* Drawer Slider Kanan untuk Reservasi Spa + Pilihan Ruangan Spa, Terapis & Kamar Hotel */}
      <SimpleModal open={createOpen} title="Tambah Booking Spa & Wellnes" onClose={() => setCreateOpen(false)} variant="drawer">
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Tipe Tamu *">
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                onClick={() => setGuestMode('hotel')}
                className={guestMode === 'hotel' ? btnPrimaryCls : btnSecondaryCls}
                style={{ flex: 1 }}
                disabled={inHouseFolios.length === 0}
              >
                <Building2 size={14} /> Tamu Hotel In-House ({inHouseFolios.length})
              </button>
              <button
                type="button"
                onClick={() => setGuestMode('walkin')}
                className={guestMode === 'walkin' ? btnPrimaryCls : btnSecondaryCls}
                style={{ flex: 1 }}
              >
                Customer Umum / Walk-In
              </button>
            </div>
          </ErpField>

          {guestMode === 'hotel' ? (
            <ErpField
              label="Pilih Kamar & Folio Tamu Hotel (Front Desk) *"
              hint="Tamu in-house otomatis ditautkan dengan folio kamar hotel agar bisa di-Charge to Room."
            >
              <select
                required
                value={form.hotel_folio_id}
                onChange={(e) => setForm({ ...form, hotel_folio_id: e.target.value })}
                className={selectCls}
              >
                <option value="">-- Pilih Kamar Hotel & Folio --</option>
                {inHouseFolios.map((f, idx) => (
                  <option key={`spa-booking-folio-${f.folio_id || f.room_number}-${idx}`} value={f.folio_id}>
                    Kamar {f.room_number} — {f.guest_name} ({f.folio_no} · Saldo: {formatIdr(f.current_balance)})
                  </option>
                ))}
              </select>
            </ErpField>
          ) : (
            <ErpField label="Customer Spa *">
              <select required value={form.customer_id} onChange={(e) => setForm({ ...form, customer_id: e.target.value })} className={selectCls}>
                <option value="">-- Pilih Customer --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.customer_code} — {c.full_name} ({c.phone})</option>
                ))}
              </select>
            </ErpField>
          )}

          <ErpField label="Layanan Treatment *">
            <select required value={form.service_id} onChange={(e) => setForm({ ...form, service_id: e.target.value })} className={selectCls}>
              <option value="">-- Pilih Layanan --</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.duration_minutes}m) — {formatIdr(s.base_price)}</option>
              ))}
            </select>
          </ErpField>

          <div className="erp-form-row">
            <ErpField label="Ruangan Spa (Treatment Room) *">
              <select required value={form.room_id} onChange={(e) => setForm({ ...form, room_id: e.target.value })} className={selectCls}>
                <option value="">-- Pilih Ruangan Spa --</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>{r.code} — {r.name} ({r.room_type}, {r.bed_count} bed)</option>
                ))}
              </select>
            </ErpField>
            <ErpField label="Terapis *">
              <select required value={form.therapist_id} onChange={(e) => setForm({ ...form, therapist_id: e.target.value })} className={selectCls}>
                <option value="">-- Pilih Terapis --</option>
                {therapists.map((t) => (
                  <option key={t.id} value={t.id}>{t.full_name} ({t.employment_status})</option>
                ))}
              </select>
            </ErpField>
          </div>

          <div className="erp-form-row">
            <ErpField label="Jadwal Mulai *">
              <input type="datetime-local" required value={form.scheduled_start} onChange={(e) => setForm({ ...form, scheduled_start: e.target.value })} className={inputCls} />
            </ErpField>
            <ErpField label="Jenis Sesi (K14)">
              <select value={form.session_type} onChange={(e) => setForm({ ...form, session_type: e.target.value })} className={selectCls}>
                <option value="REGULER">REGULER</option>
                <option value="KOMPENSASI">KOMPENSASI</option>
                <option value="TRAINING">TRAINING</option>
                <option value="FOLLOW_UP">FOLLOW_UP</option>
              </select>
            </ErpField>
          </div>

          <div className="erp-form-row">
            <ErpField label="Kode Promo (Opsional)">
              <input placeholder="Misal PUSAT20" value={form.promo_code} onChange={(e) => setForm({ ...form, promo_code: e.target.value })} className={inputCls} />
            </ErpField>
            <ErpField label="Override Cut-Off (< 120m)">
              <input placeholder="Alasan wajib jika mendadak" value={form.cutoff_override_reason} onChange={(e) => setForm({ ...form, cutoff_override_reason: e.target.value })} className={inputCls} />
            </ErpField>
          </div>

          {guestMode === 'hotel' && form.hotel_folio_id && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
              <input
                type="checkbox"
                checked={form.charge_to_room_now}
                onChange={(e) => setForm({ ...form, charge_to_room_now: e.target.checked })}
              />
              <span>Langsung tagihkan ke Folio Kamar Hotel (Post to Room Front Desk sekarang)</span>
            </label>
          )}

          <div className="erp-drawer-footer" style={{ margin: '12px -24px -24px', padding: '16px 24px' }}>
            <button type="button" onClick={() => setCreateOpen(false)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Booking Baru'}
            </button>
          </div>
        </form>
      </SimpleModal>

      {/* Modal Tagihkan ke Folio Kamar Hotel (Charge to Room) */}
      <SimpleModal
        open={Boolean(folioTarget)}
        title={`Tagih ke Folio Kamar: ${folioTarget?.booking_number || ''}`}
        onClose={() => setFolioTarget(null)}
      >
        <form onSubmit={handlePostToRoom} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="erp-card" style={{ padding: '10px 14px', fontSize: 12.5, display: 'flex', justifyContent: 'space-between' }}>
            <span>Total Tagihan Layanan + Pajak/SC</span>
            <strong style={{ color: 'var(--brand)' }}>{formatIdr(folioTarget?.snapshot_total_payable)}</strong>
          </div>
          <ErpField label="Pilih Folio Kamar Hotel Aktif (Front Desk) *">
            <select required value={selectedFolioId} onChange={(e) => setSelectedFolioId(e.target.value)} className={selectCls}>
              <option value="">-- Pilih Kamar Hotel --</option>
              {inHouseFolios.map((f, idx) => (
                <option key={`spa-post-folio-${f.folio_id || f.room_number}-${idx}`} value={f.folio_id}>
                  Kamar {f.room_number} — {f.guest_name} ({f.folio_no})
                </option>
              ))}
            </select>
          </ErpField>
          <ErpField label="Tambahan Tip Terapis (Rp)" hint="100% tip masuk ke terapis & ditambahkan ke folio kamar.">
            <input type="number" min="0" value={folioTip} onChange={(e) => setFolioTip(e.target.value)} className={inputCls} />
          </ErpField>
          <ErpField label="Catatan Folio">
            <input placeholder="Opsional" value={folioNotes} onChange={(e) => setFolioNotes(e.target.value)} className={inputCls} />
          </ErpField>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setFolioTarget(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              <Building2 size={14} /> {saving ? 'Memposting...' : 'Post ke Folio Kamar'}
            </button>
          </div>
        </form>
      </SimpleModal>

      {/* Modal Check-In CS */}
      <SimpleModal open={Boolean(checkinTarget)} title={`CS Check-In: ${checkinTarget?.booking_number || ''}`} onClose={() => setCheckinTarget(null)}>
        <form onSubmit={handleCheckin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <ErpField label="Faktor Ukuran BOM (Hanya CS yang Menetapkan)">
            <select value={checkinSize} onChange={(e) => setCheckinSize(e.target.value)} className={selectCls}>
              <option value="S">S — Kecil (0.8x)</option>
              <option value="M">M — Standar (1.0x)</option>
              <option value="L">L — Besar (1.3x)</option>
              <option value="XL">XL — Ekstra (1.6x)</option>
            </select>
          </ErpField>
          <div className="erp-form-row">
            <ErpField label="Terapis">
              <select value={checkinTherapistId} onChange={(e) => setCheckinTherapistId(e.target.value)} className={selectCls}>
                <option value="">-- Gunakan terapis booking --</option>
                {therapists.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}
              </select>
            </ErpField>
            <ErpField label="Ruangan Spa">
              <select value={checkinRoomId} onChange={(e) => setCheckinRoomId(e.target.value)} className={selectCls}>
                <option value="">-- Gunakan room booking --</option>
                {rooms.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.room_type})</option>)}
              </select>
            </ErpField>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
            <input type="checkbox" checked={pkgConfirmed} onChange={(e) => setPkgConfirmed(e.target.checked)} />
            <span>Customer mengkonfirmasi penggunaan paket (jika bayar dengan paket)</span>
          </label>
          <div className="erp-modal-footer" style={{ margin: '8px -24px -24px', padding: '14px 24px' }}>
            <button type="button" onClick={() => setCheckinTarget(null)} className={btnSecondaryCls}>Batal</button>
            <button type="submit" className={btnPrimaryCls}><ShieldCheck size={14} /> Konfirmasi Check-In</button>
          </div>
        </form>
      </SimpleModal>
    </SpaShell>
  );
}
