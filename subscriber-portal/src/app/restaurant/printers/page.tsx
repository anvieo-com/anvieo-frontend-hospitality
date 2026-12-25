'use client';

import React, { useState } from 'react';
import {
  Printer, Plus, Server, Wifi, CheckCircle2,
  AlertTriangle, RefreshCw, XCircle, Sliders,
  Play, Settings, Check, X, ShieldAlert, Cpu
} from 'lucide-react';
import RestaurantNavTabs from '@/components/restaurant/RestaurantNavTabs';

interface PrinterDevice {
  id: string;
  name: string;
  station: 'cashier' | 'kitchen_hot' | 'kitchen_cold' | 'bar' | 'checker';
  connection_type: 'network' | 'usb' | 'bluetooth';
  ip_address?: string;
  port?: number;
  paper_width: '58mm' | '80mm';
  auto_cut: boolean;
  open_cash_drawer: boolean;
  is_online: boolean;
  last_ping?: string;
}

const MOCK_PRINTERS: PrinterDevice[] = [
  {
    id: 'prn-1',
    name: 'Printer Struk Kasir Utama',
    station: 'cashier',
    connection_type: 'network',
    ip_address: '192.168.1.200',
    port: 9100,
    paper_width: '80mm',
    auto_cut: true,
    open_cash_drawer: true,
    is_online: true,
    last_ping: '2 detik lalu'
  },
  {
    id: 'prn-2',
    name: 'Printer Dapur Panas (Kitchen Hot)',
    station: 'kitchen_hot',
    connection_type: 'network',
    ip_address: '192.168.1.201',
    port: 9100,
    paper_width: '80mm',
    auto_cut: true,
    open_cash_drawer: false,
    is_online: true,
    last_ping: '5 detik lalu'
  },
  {
    id: 'prn-3',
    name: 'Printer Dapur Dingin & Salad (Cold Station)',
    station: 'kitchen_cold',
    connection_type: 'network',
    ip_address: '192.168.1.202',
    port: 9100,
    paper_width: '80mm',
    auto_cut: true,
    open_cash_drawer: false,
    is_online: true,
    last_ping: '8 detik lalu'
  },
  {
    id: 'prn-4',
    name: 'Printer Bar & Minuman',
    station: 'bar',
    connection_type: 'network',
    ip_address: '192.168.1.203',
    port: 9100,
    paper_width: '80mm',
    auto_cut: true,
    open_cash_drawer: false,
    is_online: true,
    last_ping: '3 detik lalu'
  },
  {
    id: 'prn-5',
    name: 'Printer Expediter / Checker Struk Meja',
    station: 'checker',
    connection_type: 'network',
    ip_address: '192.168.1.204',
    port: 9100,
    paper_width: '80mm',
    auto_cut: true,
    open_cash_drawer: false,
    is_online: false,
    last_ping: '15 menit lalu'
  }
];

export default function PrintersPage() {
  const [printers, setPrinters] = useState<PrinterDevice[]>(MOCK_PRINTERS);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // New printer form
  const [newName, setNewName] = useState('');
  const [newStation, setNewStation] = useState<PrinterDevice['station']>('cashier');
  const [newIp, setNewIp] = useState('192.168.1.205');
  const [newPort, setNewPort] = useState(9100);
  const [newWidth, setNewWidth] = useState<'58mm' | '80mm'>('80mm');
  const [newAutoCut, setNewAutoCut] = useState(true);
  const [newOpenDrawer, setNewOpenDrawer] = useState(false);

  const handleTestPrint = (id: string, name: string) => {
    setTestingId(id);
    setTimeout(() => {
      setTestingId(null);
      alert(`[ESC/POS Print Test Berhasil] Perintah pencetakan dikirim ke ${name}`);
    }, 900);
  };

  const handleAddPrinter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName) return;

    const p: PrinterDevice = {
      id: `prn-${Date.now()}`,
      name: newName,
      station: newStation,
      connection_type: 'network',
      ip_address: newIp,
      port: Number(newPort),
      paper_width: newWidth,
      auto_cut: newAutoCut,
      open_cash_drawer: newOpenDrawer,
      is_online: true,
      last_ping: 'Baru saja'
    };

    setPrinters([...printers, p]);
    setShowAddModal(false);
    setNewName('');
  };

  const stationLabels: Record<PrinterDevice['station'], string> = {
    cashier: 'Kasir Utama (Struk Billing)',
    kitchen_hot: 'Kitchen Station (Hot Food)',
    kitchen_cold: 'Kitchen Station (Cold/Dessert)',
    bar: 'Bar Station (Beverages)',
    checker: 'Expediter & Checker'
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-app, #f8fafc)', display: 'flex', flexDirection: 'column' }}>
      <RestaurantNavTabs />

      <main style={{ padding: '24px', maxWidth: 1400, margin: '0 auto', width: '100%', flex: 1 }}>
        {/* Header Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(2, 132, 199, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284c7' }}>
                <Printer size={22} />
              </div>
              <div>
                <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Manajemen Printer Thermal ESC/POS &amp; Print Agent
                </h1>
                <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--text-sub, #64748b)' }}>
                  Konfigurasi rute cetak tiket dapur (Kitchen Tiket), bar, expediter, dan struk kasir via protokol jaringan TCP/IP.
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={() => setShowAddModal(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 16px',
                borderRadius: 8,
                border: 'none',
                background: '#0284c7',
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 2px 4px rgba(2, 132, 199, 0.2)'
              }}
            >
              <Plus size={16} />
              <span>Tambah Printer Jaringan</span>
            </button>
          </div>
        </div>

        {/* Print Agent Info Box */}
        <div style={{
          background: 'var(--surface, #ffffff)',
          borderRadius: 12,
          border: '1px solid var(--border, #e2e8f0)',
          padding: '16px 20px',
          marginBottom: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }}>
              <Cpu size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: 14, color: 'var(--text-main, #0f172a)' }}>Local Hardware Print Agent</strong>
                <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: 'rgba(16, 185, 129, 0.1)', color: '#059669' }}>
                  CONNECTED (v2.4.1)
                </span>
              </div>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-sub, #64748b)' }}>
                Host IP: 192.168.1.50 (Anvieo Hardware Daemon). Mendukung raw binary ESC/POS, auto cutter, dan laci kasir RJ11.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={() => alert('Print Agent sedang berjalan normal. Latensi: 12ms.')}
              style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border, #e2e8f0)', background: 'transparent', fontSize: 12, fontWeight: 600, color: 'var(--text-sub, #64748b)', cursor: 'pointer' }}
            >
              Cek Status Daemon
            </button>
          </div>
        </div>

        {/* Printers Table */}
        <div style={{ background: 'var(--surface, #ffffff)', borderRadius: 12, border: '1px solid var(--border, #e2e8f0)', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: 'var(--bg-app, #f8fafc)', borderBottom: '1px solid var(--border, #e2e8f0)', textAlign: 'left' }}>
                <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Nama Printer &amp; Station</th>
                <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Koneksi &amp; Alamat IP</th>
                <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Lebar Kertas</th>
                <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)' }}>Fitur Otomatis</th>
                <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'center' }}>Status Jaringan</th>
                <th style={{ padding: '12px 20px', fontWeight: 600, color: 'var(--text-sub, #64748b)', textAlign: 'center' }}>Aksi Uji Coba</th>
              </tr>
            </thead>
            <tbody>
              {printers.map(p => (
                <tr key={p.id} style={{ borderBottom: '1px solid var(--border, #e2e8f0)' }}>
                  <td style={{ padding: '14px 20px' }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: '#0284c7', marginTop: 2, fontWeight: 600 }}>
                      {stationLabels[p.station]}
                    </div>
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Wifi size={14} color="#64748b" />
                      <span style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>
                        {p.ip_address}:{p.port}
                      </span>
                    </div>
                  </td>
                  <td style={{ padding: '14px 20px', fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>
                    {p.paper_width}
                  </td>
                  <td style={{ padding: '14px 20px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11, color: 'var(--text-sub, #64748b)' }}>
                      {p.auto_cut && <span>✓ Auto Cutter aktif</span>}
                      {p.open_cash_drawer && <span>✓ Buka Laci Kasir (RJ11)</span>}
                    </div>
                  </td>
                  <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '3px 8px',
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 600,
                      background: p.is_online ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                      color: p.is_online ? '#059669' : '#dc2626'
                    }}>
                      {p.is_online ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                      {p.is_online ? 'Online' : 'Offline'}
                    </span>
                  </td>
                  <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                    <button
                      disabled={testingId === p.id || !p.is_online}
                      onClick={() => handleTestPrint(p.id, p.name)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 6,
                        border: '1px solid var(--border, #e2e8f0)',
                        background: 'var(--surface, #ffffff)',
                        fontSize: 12,
                        fontWeight: 600,
                        color: p.is_online ? '#0284c7' : '#94a3b8',
                        cursor: p.is_online ? 'pointer' : 'not-allowed',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <Play size={12} />
                      <span>{testingId === p.id ? 'Mengirim...' : 'Uji Cetak'}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Modal: Tambah Printer Baru */}
        {showAddModal && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(15, 23, 42, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '16px'
          }}>
            <div style={{
              background: 'var(--surface, #ffffff)',
              borderRadius: 14,
              padding: '24px',
              maxWidth: 480,
              width: '100%',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Tambah Konfigurasi Printer ESC/POS
                </h3>
                <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleAddPrinter} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main, #0f172a)', display: 'block', marginBottom: 4 }}>
                    Nama Printer
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Printer Bar Mocktail"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main, #0f172a)', display: 'block', marginBottom: 4 }}>
                    Alokasi Stasiun (Routing Struk)
                  </label>
                  <select
                    value={newStation}
                    onChange={e => setNewStation(e.target.value as any)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', fontSize: 13 }}
                  >
                    <option value="cashier">Kasir Utama (Struk Pembayaran Tamu)</option>
                    <option value="kitchen_hot">Dapur Panas (Makanan Utama)</option>
                    <option value="kitchen_cold">Dapur Dingin (Appetizer &amp; Dessert)</option>
                    <option value="bar">Bar &amp; Lounge (Minuman)</option>
                    <option value="checker">Expediter &amp; Meja Penyerahan</option>
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main, #0f172a)', display: 'block', marginBottom: 4 }}>
                      IP Address Jaringan
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="192.168.1.xxx"
                      value={newIp}
                      onChange={e => setNewIp(e.target.value)}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', fontSize: 13, fontFamily: 'monospace' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-main, #0f172a)', display: 'block', marginBottom: 4 }}>
                      Port
                    </label>
                    <input
                      type="number"
                      required
                      value={newPort}
                      onChange={e => setNewPort(Number(e.target.value))}
                      style={{ width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', fontSize: 13, fontFamily: 'monospace' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 16 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={newAutoCut}
                      onChange={e => setNewAutoCut(e.target.checked)}
                      style={{ accentColor: '#0284c7' }}
                    />
                    <span>Potong Otomatis (Auto Cut)</span>
                  </label>

                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={newOpenDrawer}
                      onChange={e => setNewOpenDrawer(e.target.checked)}
                      style={{ accentColor: '#0284c7' }}
                    />
                    <span>Buka Laci Kasir RJ11</span>
                  </label>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    style={{ padding: '8px 14px', borderRadius: 8, border: '1px solid var(--border, #cbd5e1)', background: 'transparent', fontSize: 13, cursor: 'pointer' }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    style={{ padding: '8px 18px', borderRadius: 8, border: 'none', background: '#0284c7', color: '#ffffff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
                  >
                    Simpan Printer
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
