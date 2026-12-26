'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  FileText, 
  Search, 
  Filter, 
  Plus, 
  PenLine, 
  ClipboardCheck, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  DollarSign, 
  User, 
  Phone, 
  ShieldCheck, 
  RefreshCw, 
  Eye, 
  X,
  FileCheck2,
  Printer,
  ChevronRight
} from 'lucide-react';
import { api, apiErrorMessage } from '@/lib/api';
import { journalNotice } from '@/lib/journalNotice';
import RentalNavTabs from '../components/RentalNavTabs';
import ReservationModal from '../components/ReservationModal';
import PayContractModal from '../components/PayContractModal';
import SignaturePadModal from '../components/SignaturePadModal';
import HandoverInspectionModal, { HandoverContract } from '../components/HandoverInspectionModal';

interface ContractItem {
  id: string;
  rental_item_id: string;
  item_name: string;
  item_code: string;
  quantity: number;
  rate: number;
  amount: number;
  checked_out_at?: string | null;
  returned_at?: string | null;
}

interface ContractRecord {
  id: string;
  contract_number: string;
  customer_name: string;
  customer_phone?: string;
  customer_id_card?: string;
  status: 'draft' | 'active' | 'ended' | 'cancelled';
  start_date: string;
  end_date: string;
  rate_period: string;
  billing_type: string;
  periods: number;
  rent_amount: number;
  discount: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  deposit_amount: number;
  payment_method?: string | null;
  paid_at?: string | null;
  signed_name?: string | null;
  signature?: string | null;
  signed_at?: string | null;
  terms?: string | null;
  notes?: string | null;
  checked_out_at?: string | null;
  returned_at?: string | null;
  ended_at?: string | null;
  items: ContractItem[];
}

export default function RentalContractsPage() {
  const [contracts, setContracts] = useState<ContractRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [paying, setPaying] = useState<ContractRecord | null>(null);
  const [cancelling, setCancelling] = useState<ContractRecord | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const [selectedDetail, setSelectedDetail] = useState<ContractRecord | null>(null);

  const [isReservationOpen, setIsReservationOpen] = useState(false);
  const [signatureModalState, setSignatureModalState] = useState<{
    isOpen: boolean;
    contractId: string;
    contractNumber: string;
    customerName: string;
  }>({
    isOpen: false,
    contractId: '',
    contractNumber: '',
    customerName: '',
  });

  const [handoverModalState, setHandoverModalState] = useState<{
    isOpen: boolean;
    contract: HandoverContract | null;
    mode: 'checkout' | 'checkin';
  }>({
    isOpen: false,
    contract: null,
    mode: 'checkout',
  });

  const fetchContracts = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get<{ data: ContractRecord[] }>('/rental/contracts');
      setContracts(res.data);
    } catch (err) {
      setNotice({ text: apiErrorMessage(err, 'Kontrak sewa gagal dimuat.'), ok: false });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContracts();
  }, [fetchContracts]);

  const cancelContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelling) return;
    try {
      const res = await api.post<{ message: string }>(`/rental/contracts/${cancelling.id}/cancel`, { reason: cancelReason.trim() });
      setNotice({ text: res.message, ok: true });
      fetchContracts();
    } catch (err) {
      setNotice({ text: apiErrorMessage(err, 'Kontrak gagal dibatalkan.'), ok: false });
    }
    setCancelling(null);
    setCancelReason('');
  };

  const formatRupiah = (val: number) => `Rp ${Math.round(val || 0).toLocaleString('id-ID')}`;

  const filteredContracts = useMemo(() => {
    return contracts.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNumber = c.contract_number.toLowerCase().includes(q);
        const matchName = c.customer_name.toLowerCase().includes(q);
        const matchCard = (c.customer_id_card || '').toLowerCase().includes(q);
        const matchItem = c.items.some((i) => i.item_name.toLowerCase().includes(q));
        if (!matchNumber && !matchName && !matchCard && !matchItem) {
          return false;
        }
      }
      return true;
    });
  }, [contracts, statusFilter, searchQuery]);

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={18} color="var(--brand, #2563eb)" />
            <span>Daftar Kontrak Sewa &amp; Perjanjian Fasilitas</span>
          </div>
          <div className="erp-topbar-sub">
            Front Desk &middot; Monitoring Kontrak, Digital Signature Penyewa, Serah Terima &amp; Jaminan Deposit
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="erp-btn erp-btn-secondary"
            onClick={() => fetchContracts()}
            disabled={isLoading}
            title="Refresh Data"
          >
            <RefreshCw size={14} className={isLoading ? 'erp-spin' : ''} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            className="erp-btn erp-btn-primary"
            onClick={() => setIsReservationOpen(true)}
          >
            <Plus size={14} />
            <span>Buat Kontrak Sewa Baru</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="erp-scroll">
        <RentalNavTabs />

        {notice && (
          <div role="status" className="erp-card" style={{ padding: '10px 14px', marginBottom: 12, display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13, color: notice.ok ? '#047857' : '#b45309' }}>
            <span>{notice.text}</span>
            <button type="button" className="erp-modal-close" aria-label="Tutup pesan" onClick={() => setNotice(null)}><X size={14} /></button>
          </div>
        )}

        {/* Toolbar: Status Filter Tabs & Search */}
        <div 
          className="erp-card" 
          style={{
            padding: '12px 16px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12
          }}
        >
          {/* Status Pills */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'Semua Status' },
              { id: 'draft', label: 'Draft (Belum TTD)' },
              { id: 'active', label: 'Aktif (Sedang Sewa)' },
              { id: 'ended', label: 'Selesai' },
              { id: 'cancelled', label: 'Dibatalkan' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`erp-btn erp-btn-sm ${statusFilter === st.id ? 'erp-btn-primary' : 'erp-btn-secondary'}`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', minWidth: 260, flex: 1, maxWidth: 360 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-faint)' }} />
            <input
              type="text"
              className="erp-input"
              style={{ paddingLeft: 34, height: 32, fontSize: 12 }}
              placeholder="Cari no. kontrak, penyewa, atau KTP..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Table Card */}
        <div className="erp-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No. Kontrak</th>
                  <th>Penyewa &amp; Identitas</th>
                  <th>Fasilitas / Unit</th>
                  <th>Periode Sewa</th>
                  <th>Biaya &amp; Deposit</th>
                  <th>Status Kontrak</th>
                  <th style={{ textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredContracts.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-faint)' }}>
                      <FileText size={28} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
                      <div style={{ fontSize: 13, fontWeight: 600 }}>Tidak ada kontrak sewa ditemukan.</div>
                    </td>
                  </tr>
                ) : (
                  filteredContracts.map((contract) => (
                    <tr key={contract.id}>
                      {/* Contract No */}
                      <td>
                        <button
                          type="button"
                          onClick={() => setSelectedDetail(contract)}
                          style={{ background: 'none', border: 'none', padding: 0, color: 'var(--brand)', fontWeight: 700, fontFamily: 'monospace', cursor: 'pointer' }}
                        >
                          {contract.contract_number}
                        </button>
                        <div>
                          {contract.signed_at ? (
                            <span className="chip chip-success" style={{ fontSize: 9, padding: '1px 5px', marginTop: 2 }}>
                              Digital Signed
                            </span>
                          ) : (
                            <span className="chip chip-warning" style={{ fontSize: 9, padding: '1px 5px', marginTop: 2 }}>
                              Belum TTD
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Customer */}
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{contract.customer_name}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-sub)' }}>
                          KTP: {contract.customer_id_card || '-'} &bull; {contract.customer_phone || '-'}
                        </div>
                      </td>

                      {/* Items */}
                      <td>
                        {contract.items.map((it) => (
                          <div key={it.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{it.item_name}</span>
                            <span style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--text-faint)' }}>({it.item_code})</span>
                          </div>
                        ))}
                      </td>

                      {/* Schedule */}
                      <td>
                        <div style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--text-main)' }}>
                          {new Date(contract.start_date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })} • {new Date(contract.start_date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div style={{ fontSize: 10, fontFamily: 'monospace', color: 'var(--text-sub)' }}>
                          s/d {new Date(contract.end_date).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })} • {new Date(contract.end_date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      {/* Financial */}
                      <td>
                        <div style={{ fontWeight: 700, fontFamily: 'monospace', color: 'var(--text-main)' }}>
                          {formatRupiah(contract.total_amount)}
                        </div>
                        <div style={{ fontSize: 10, color: '#d97706', fontWeight: 600 }}>
                          Jaminan: {formatRupiah(contract.deposit_amount)}
                        </div>
                        {contract.status !== 'cancelled' && (
                          <span className={`chip ${contract.paid_at ? 'chip-success' : 'chip-warning'}`} style={{ fontSize: 10 }}>
                            {!contract.paid_at ? 'Belum dibayar' : contract.payment_method === 'room_charge' ? 'Masuk folio kamar' : 'Lunas'}
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td>
                        <span className={`chip ${contract.status === 'active' ? 'chip-success' : contract.status === 'draft' ? 'chip-warning' : 'chip-info'}`}>
                          {contract.status === 'active' ? 'Sedang Sewa' : contract.status === 'draft' ? 'Belum diserahkan' : contract.status === 'cancelled' ? 'Dibatalkan' : 'Selesai'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          {!contract.paid_at && contract.status !== 'cancelled' && Number(contract.total_amount) > 0 && (
                            <button type="button" className="erp-btn erp-btn-sm erp-btn-secondary" onClick={() => setPaying(contract)}>
                              Bayar
                            </button>
                          )}
                          {contract.status === 'draft' && (
                            <button type="button" className="erp-btn erp-btn-sm erp-btn-secondary" onClick={() => setCancelling(contract)}>
                              Batalkan
                            </button>
                          )}
                          {!contract.signed_at && contract.status !== 'cancelled' && (
                            <button
                              type="button"
                              className="erp-btn erp-btn-sm erp-btn-secondary"
                              onClick={() =>
                                setSignatureModalState({
                                  isOpen: true,
                                  contractId: contract.id,
                                  contractNumber: contract.contract_number,
                                  customerName: contract.customer_name,
                                })
                              }
                              title="Tanda Tangan Digital"
                            >
                              <PenLine size={13} />
                              <span>TTD</span>
                            </button>
                          )}

                          {!contract.checked_out_at && contract.status !== 'cancelled' && (
                            <button
                              type="button"
                              className="erp-btn erp-btn-sm erp-btn-primary"
                              onClick={() =>
                                setHandoverModalState({
                                  isOpen: true,
                                  contract: {
                                    id: contract.id,
                                    contract_number: contract.contract_number,
                                    customer_name: contract.customer_name,
                                    customer_phone: contract.customer_phone,
                                    deposit_amount: contract.deposit_amount,
                                    items: contract.items.map((i) => ({
                                      rental_item_id: i.rental_item_id,
                                      item_name: i.item_name,
                                      item_code: i.item_code,
                                    })),
                                  },
                                  mode: 'checkout',
                                })
                              }
                            >
                              Checkout
                            </button>
                          )}

                          {contract.checked_out_at && contract.status === 'active' && (
                            <button
                              type="button"
                              className="erp-btn erp-btn-sm erp-btn-secondary"
                              onClick={() =>
                                setHandoverModalState({
                                  isOpen: true,
                                  contract: {
                                    id: contract.id,
                                    contract_number: contract.contract_number,
                                    customer_name: contract.customer_name,
                                    customer_phone: contract.customer_phone,
                                    deposit_amount: contract.deposit_amount,
                                    items: contract.items.map((i) => ({
                                      rental_item_id: i.rental_item_id,
                                      item_name: i.item_name,
                                      item_code: i.item_code,
                                    })),
                                  },
                                  mode: 'checkin',
                                })
                              }
                            >
                              Checkin
                            </button>
                          )}

                          <button
                            type="button"
                            className="erp-btn-icon erp-btn-icon-sm"
                            onClick={() => setSelectedDetail(contract)}
                            title="Rincian Dokumen"
                          >
                            <Eye size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Contract Detail Modal */}
      {selectedDetail && (
        <div className="erp-modal-overlay" onClick={() => setSelectedDetail(null)}>
          <div className="erp-modal" style={{ maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">
                Dokumen Kontrak #{selectedDetail.contract_number}
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setSelectedDetail(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
              <div style={{ padding: 12, borderRadius: 8, border: '1px solid var(--border)', background: 'var(--surface-hover)' }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{selectedDetail.customer_name}</div>
                <div style={{ color: 'var(--text-sub)', marginTop: 2 }}>
                  KTP: {selectedDetail.customer_id_card || 'Tidak dicatat'} &bull; HP: {selectedDetail.customer_phone || '-'}
                </div>
                <div style={{ marginTop: 6, color: 'var(--text-sub)' }}>
                  Waktu: {new Date(selectedDetail.start_date).toLocaleString('id-ID')} s/d {new Date(selectedDetail.end_date).toLocaleString('id-ID')}
                </div>
              </div>

              {/* Items Table */}
              <div style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                <table className="erp-table erp-table-compact">
                  <thead>
                    <tr>
                      <th>Fasilitas</th>
                      <th>Kode</th>
                      <th style={{ textAlign: 'right' }}>Tarif</th>
                      <th style={{ textAlign: 'right' }}>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedDetail.items.map((it) => (
                      <tr key={it.id}>
                        <td>{it.item_name}</td>
                        <td style={{ fontFamily: 'monospace' }}>{it.item_code}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace' }}>{formatRupiah(it.rate)}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>{formatRupiah(it.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pricing breakdown */}
              <div style={{ padding: 12, borderRadius: 8, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-sub)' }}>Biaya Sewa Pokok:</span>
                  <span style={{ fontWeight: 600 }}>{formatRupiah(selectedDetail.rent_amount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-sub)' }}>Pajak (PB1/PPN 10%):</span>
                  <span style={{ fontWeight: 600 }}>{formatRupiah(selectedDetail.tax_amount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#d97706' }}>
                  <span style={{ fontWeight: 600 }}>Uang Jaminan (Escrow Deposit):</span>
                  <span style={{ fontWeight: 700 }}>{formatRupiah(selectedDetail.deposit_amount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid var(--border)', fontWeight: 800, fontSize: 13, color: 'var(--brand)' }}>
                  <span>Total Tagihan di Muka:</span>
                  <span>{formatRupiah(selectedDetail.total_amount)}</span>
                </div>
              </div>

              {selectedDetail.signed_at && (
                <div style={{ padding: 10, borderRadius: 8, border: '1px solid #10b981', background: 'rgba(16,185,129,0.06)', color: '#10b981', fontWeight: 600 }}>
                  <CheckCircle2 size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: '-2px' }} />
                  Telah ditandatangani secara elektronik oleh {selectedDetail.signed_name || selectedDetail.customer_name} pada {new Date(selectedDetail.signed_at).toLocaleString('id-ID')}
                </div>
              )}
            </div>
            <div className="erp-modal-footer">
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={() => window.print()}
              >
                <Printer size={14} />
                <span>Cetak Perjanjian</span>
              </button>
              <button
                type="button"
                className="erp-btn erp-btn-secondary"
                onClick={() => setSelectedDetail(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reservation Modal */}
      <ReservationModal
        isOpen={isReservationOpen}
        onClose={() => setIsReservationOpen(false)}
        onSuccess={(res) => {
          setNotice({ text: `Kontrak sewa tersimpan.${journalNotice(res)}`, ok: !res?.journal_pending });
          fetchContracts();
        }}
      />

      {paying && (
        <PayContractModal
          contract={paying}
          onClose={() => setPaying(null)}
          onPaid={(text, warning) => {
            setPaying(null);
            setNotice({ text, ok: !warning });
            fetchContracts();
          }}
        />
      )}

      {cancelling && (
        <div className="erp-modal-overlay" onClick={() => setCancelling(null)}>
          <form className="erp-modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()} onSubmit={cancelContract}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Batalkan {cancelling.contract_number}</div>
              <button type="button" className="erp-modal-close" aria-label="Tutup" onClick={() => setCancelling(null)}><X size={16} /></button>
            </div>
            <div className="erp-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {cancelling.paid_at && (
                <div style={{ fontSize: 13 }}>
                  {cancelling.payment_method === 'room_charge'
                    ? `Tagihan ${formatRupiah(cancelling.total_amount)} dikeluarkan dari folio kamar.`
                    : `Jurnal pembayarannya dibalik. Kembalikan ${formatRupiah(cancelling.total_amount)} kepada penyewa.`}
                </div>
              )}
              <div className="erp-field">
                <label className="erp-label" htmlFor="cancel-reason">Alasan pembatalan</label>
                <input id="cancel-reason" className="erp-input" minLength={5} maxLength={300} required value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
              </div>
            </div>
            <div className="erp-modal-footer">
              <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setCancelling(null)}>Kembali</button>
              <button type="submit" className="erp-btn erp-btn-danger">Batalkan kontrak</button>
            </div>
          </form>
        </div>
      )}

      {/* Signature Pad Modal */}
      <SignaturePadModal
        isOpen={signatureModalState.isOpen}
        onClose={() => setSignatureModalState((prev) => ({ ...prev, isOpen: false }))}
        contractId={signatureModalState.contractId}
        contractNumber={signatureModalState.contractNumber}
        customerName={signatureModalState.customerName}
        onSuccess={() => fetchContracts()}
      />

      {/* Handover Inspection Modal */}
      <HandoverInspectionModal
        isOpen={handoverModalState.isOpen}
        onClose={() => setHandoverModalState((prev) => ({ ...prev, isOpen: false, contract: null }))}
        contract={handoverModalState.contract}
        mode={handoverModalState.mode}
        onSuccess={() => fetchContracts()}
      />
    </div>
  );
}
