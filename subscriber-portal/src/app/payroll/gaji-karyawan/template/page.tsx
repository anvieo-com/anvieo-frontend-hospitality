'use client';
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '@/lib/api';
import { Copy, Search, Loader2, Eye } from 'lucide-react';

export default function TemplateGajiKaryawan() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [detailItem, setDetailItem] = useState<any | null>(null);

  const endpoint = '/payroll/payroll-template';

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(endpoint).catch(() => []);
      setItems(data || []);
    } catch (err: any) {
      setToast({ message: err.message || 'Gagal memuat data', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const filtered = items.filter((item: any) =>
    (item.code?.toLowerCase().includes(search.toLowerCase()) ||
     item.name?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="erp-page">
      {toast && (
        <div className={`erp-toast erp-toast-${toast.type}`}>
          {toast.message}
        </div>
      )}

      <div className="erp-topbar">
        <div className="erp-topbar-left">
          <Copy size={20} />
          <h1>Template Gaji Karyawan</h1>
        </div>
        <div className="erp-topbar-right">
          <div className="erp-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Cari template..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="erp-card">
        {loading ? (
          <div className="erp-loading"><Loader2 size={24} className="erp-spin" /></div>
        ) : (
          <div className="erp-table-wrapper">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Kode</th>
                  <th>Nama</th>
                  <th>Deskripsi</th>
                  <th>Jumlah Komponen</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="erp-empty">Tidak ada data</td></tr>
                ) : (
                  filtered.map((item: any, idx: number) => (
                    <tr key={item.id}>
                      <td>{idx + 1}</td>
                      <td>{item.code}</td>
                      <td>{item.name}</td>
                      <td>{item.description || '-'}</td>
                      <td>{item.components_count ?? item.components?.length ?? 0}</td>
                      <td>
                        <span className={`erp-badge erp-badge-${item.is_active ? 'active' : 'inactive'}`}>
                          {item.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td>
                        <button
                          className="erp-btn erp-btn-sm erp-btn-ghost"
                          onClick={() => setDetailItem(item)}
                          title="Lihat Detail"
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {detailItem && (
        <>
          <div className="erp-overlay" onClick={() => setDetailItem(null)} />
          <div className="erp-modal">
            <div className="erp-modal-header">
              <h3>Detail Template: {detailItem.name}</h3>
              <button className="erp-btn erp-btn-ghost erp-btn-sm" onClick={() => setDetailItem(null)}>
                &times;
              </button>
            </div>
            <div className="erp-modal-body">
              <div className="erp-detail-grid">
                <div className="erp-detail-item">
                  <label>Kode</label>
                  <span>{detailItem.code}</span>
                </div>
                <div className="erp-detail-item">
                  <label>Nama</label>
                  <span>{detailItem.name}</span>
                </div>
                <div className="erp-detail-item">
                  <label>Deskripsi</label>
                  <span>{detailItem.description || '-'}</span>
                </div>
                <div className="erp-detail-item">
                  <label>Status</label>
                  <span className={`erp-badge erp-badge-${detailItem.is_active ? 'active' : 'inactive'}`}>
                    {detailItem.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
              </div>
              {detailItem.components && detailItem.components.length > 0 && (
                <div className="erp-detail-section">
                  <h4>Komponen Gaji</h4>
                  <table className="erp-table erp-table-sm">
                    <thead>
                      <tr>
                        <th>No</th>
                        <th>Nama Komponen</th>
                        <th>Tipe</th>
                        <th>Nominal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detailItem.components.map((comp: any, cidx: number) => (
                        <tr key={cidx}>
                          <td>{cidx + 1}</td>
                          <td>{comp.name || comp.component_name}</td>
                          <td>{comp.type || comp.component_type}</td>
                          <td>{comp.amount ? `Rp ${new Intl.NumberFormat('id-ID').format(comp.amount)}` : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
