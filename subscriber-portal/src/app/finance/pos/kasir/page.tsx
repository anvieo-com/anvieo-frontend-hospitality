"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Store, ShoppingBag, Receipt, CheckCircle2, AlertCircle, RefreshCw, Printer, ArrowLeft, Plus, Minus, Trash2 } from "lucide-react";
import { api } from "@/lib/accountingApi";
import Select2 from "@/components/Select2";

export default function POSKasirPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Cashier State
  const [cart, setCart] = useState<{ product: any; qty: number }[]>([]);
  const [selectedStoreWh, setSelectedStoreWh] = useState("");
  const [cashierName, setCashierName] = useState("Kasir Utama");
  const [amountTendered, setAmountTendered] = useState("500000");
  const [lastReceipt, setLastReceipt] = useState<any | null>(null);
  const [searchProductCode, setSearchProductCode] = useState("");

  useEffect(() => {
    loadMasterData();
  }, []);

  async function loadMasterData() {
    setLoading(true);
    try {
      const [pList, wList] = await Promise.all([
        api.listProducts(),
        api.listWarehouses(),
      ]);
      setProducts(pList);
      setWarehouses(wList);

      if (wList.length > 0) {
        setSelectedStoreWh(wList.find((w) => w.code.includes("TOKO") || w.code.includes("STORE"))?.id || wList[0].id);
      }
    } catch (e: any) {
      setAlert({ type: "error", message: e.message || "Gagal memuat master data" });
    } finally {
      setLoading(false);
    }
  }

  function addToCart(prod: any) {
    const existing = cart.find((item) => item.product.id === prod.id);
    if (existing) {
      setCart(cart.map((item) => (item.product.id === prod.id ? { ...item, qty: item.qty + 1 } : item)));
    } else {
      setCart([...cart, { product: prod, qty: 1 }]);
    }
  }

  function updateQty(prodId: string, delta: number) {
    setCart(
      cart
        .map((item) => {
          if (item.product.id === prodId) {
            const newQty = item.qty + delta;
            return newQty > 0 ? { ...item, qty: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as { product: any; qty: number }[]
    );
  }

  function removeFromCart(prodId: string) {
    setCart(cart.filter(item => item.product.id !== prodId));
  }

  const subtotalEstimate = cart.reduce((acc, c) => acc + Number(c.product.sale_price) * c.qty, 0);
  const changeDue = Math.max(0, Number(amountTendered || 0) - subtotalEstimate);

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) {
      setAlert({ type: "error", message: "Keranjang kasir masih kosong!" });
      return;
    }
    if (Number(amountTendered || 0) < subtotalEstimate) {
      setAlert({ type: "error", message: "Uang pembayaran kurang dari total belanja!" });
      return;
    }
    try {
      const payload = {
        store_warehouse_id: selectedStoreWh,
        cashier_name: cashierName,
        payment_method: "CASH",
        amount_tendered: amountTendered,
        items: cart.map((c) => ({
          product_id: c.product.id,
          qty: c.qty,
          unit_price: c.product.sale_price,
        })),
      };
      const res = await api.posCheckout(payload);
      setLastReceipt(res);
      setCart([]);
      setAlert({
        type: "success",
        message: `Transaksi Kasir #${res.pos_number} Berhasil! Kembalian: Rp ${Number(res.change_due).toLocaleString("id-ID")}`,
      });
    } catch (err: any) {
      setAlert({ type: "error", message: err.message || "Gagal menyelesaikan transaksi kasir" });
    }
  }

  const filteredProducts = products.filter(p => 
    !searchProductCode || 
    p.sku.toLowerCase().includes(searchProductCode.toLowerCase()) || 
    p.name.toLowerCase().includes(searchProductCode.toLowerCase())
  );

  return (
    <div className="erp-page">
      <div className="erp-topbar">
        <div>
          <h1 className="text-sm font-bold text-[var(--text-main)] flex items-center gap-2">
            <Link href="/finance/pos" className="text-[var(--text-muted)] hover:text-primary transition">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
            <span>Terminal Kasir POS (Point of Sale)</span>
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Mesin kasir penjualan ritel langsung dengan integrasi stok gudang toko dan jurnal otomatis
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadMasterData} className="erp-btn erp-btn-secondary text-xs" title="Refresh">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="erp-scroll p-6 space-y-6">
        {alert && (
          <div className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
            alert.type === "success" 
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400" 
              : "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400"
          }`}>
            {alert.type === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{alert.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Product Catalog Picker (2 Cols) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="erp-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex-1 min-w-[200px]">
                <label className="erp-label text-xs mb-1">Gudang / Gerai Ritel:</label>
                <Select2
                  value={selectedStoreWh}
                  onChange={setSelectedStoreWh}
                  options={warehouses.map(w => ({
                    value: w.id,
                    label: `${w.code} - ${w.name}`,
                    description: `Lokasi: ${w.location || "Pusat"}`
                  }))}
                  placeholder="Pilih gerai ritel..."
                />
              </div>
              <div className="w-36">
                <label className="erp-label text-xs mb-1">Petugas Kasir:</label>
                <input
                  type="text"
                  value={cashierName}
                  onChange={(e) => setCashierName(e.target.value)}
                  className="erp-input text-xs"
                />
              </div>
              <div className="flex-1 min-w-[180px]">
                <label className="erp-label text-xs mb-1">Cari Produk / SKU:</label>
                <input
                  type="text"
                  placeholder="Ketik SKU atau nama..."
                  value={searchProductCode}
                  onChange={(e) => setSearchProductCode(e.target.value)}
                  className="erp-input text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredProducts.length === 0 ? (
                <div className="col-span-3 text-center py-10 erp-card text-xs text-[var(--text-muted)]">
                  Tidak ada produk ditemukan sesuai filter.
                </div>
              ) : (
                filteredProducts.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => addToCart(p)}
                    className="erp-card p-3 cursor-pointer hover:border-primary transition group select-none flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] text-primary font-mono block font-medium">{p.sku}</span>
                      <h4 className="font-bold text-xs text-[var(--text-main)] mt-1 truncate group-hover:text-primary">
                        {p.name}
                      </h4>
                    </div>
                    <div className="mt-3 flex items-center justify-between pt-2 border-t border-[var(--border)]">
                      <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        Rp {Number(p.sale_price).toLocaleString("id-ID")}
                      </span>
                      <span className="chip chip-default text-[10px] py-0.5">
                        + Tambah
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Cart & Checkout Panel (1 Col) */}
          <div className="erp-card p-5 flex flex-col justify-between space-y-4 h-fit">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                <h3 className="text-xs font-bold text-[var(--text-main)] uppercase tracking-wider flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-primary" />
                  <span>Keranjang Belanja POS</span>
                </h3>
                <span className="chip chip-info font-mono text-[10px]">
                  {cart.length} Item
                </span>
              </div>

              <div className="divide-y divide-[var(--border)] max-h-72 overflow-y-auto my-3 text-xs">
                {cart.length === 0 ? (
                  <p className="py-12 text-center text-[var(--text-muted)] text-xs">
                    Pilih produk di sebelah kiri untuk menambah item ke struk.
                  </p>
                ) : (
                  cart.map((item) => (
                    <div key={item.product.id} className="py-2.5 flex items-center justify-between">
                      <div className="max-w-[130px] truncate">
                        <p className="font-semibold text-[var(--text-main)] truncate">{item.product.name}</p>
                        <span className="text-[10px] text-[var(--text-muted)] font-mono">
                          Rp {Number(item.product.sale_price).toLocaleString("id-ID")}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => updateQty(item.product.id, -1)}
                          className="w-6 h-6 rounded bg-[var(--surface-sunken)] border border-[var(--border)] text-[var(--text-main)] font-bold hover:bg-[var(--surface-hover)] flex items-center justify-center"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center font-mono font-bold text-[var(--text-main)]">{item.qty}</span>
                        <button
                          onClick={() => updateQty(item.product.id, 1)}
                          className="w-6 h-6 rounded bg-[var(--surface-sunken)] border border-[var(--border)] text-[var(--text-main)] font-bold hover:bg-[var(--surface-hover)] flex items-center justify-center"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-red-500 hover:text-red-700 ml-1"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <form onSubmit={handleCheckout} className="pt-3 border-t border-[var(--border)] space-y-3 text-xs">
              <div className="flex items-center justify-between text-[var(--text-muted)]">
                <span>Total Tagihan:</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold text-base">
                  Rp {subtotalEstimate.toLocaleString("id-ID")}
                </span>
              </div>
              <div>
                <label className="erp-label">Uang Tunai Diterima (Rp)</label>
                <input
                  type="number"
                  step="any"
                  value={amountTendered}
                  onChange={(e) => setAmountTendered(e.target.value)}
                  className="erp-input font-mono font-bold"
                  placeholder="0"
                />
              </div>
              <div className="flex items-center justify-between text-xs font-semibold pt-1">
                <span className="text-[var(--text-muted)]">Kembalian:</span>
                <span className={`font-mono text-sm ${changeDue >= 0 ? "text-primary" : "text-red-500"}`}>
                  Rp {changeDue.toLocaleString("id-ID")}
                </span>
              </div>
              <button
                type="submit"
                disabled={cart.length === 0}
                className="erp-btn erp-btn-primary w-full justify-center py-2 text-xs"
              >
                Bayar & Terbitkan Struk POS
              </button>
            </form>
          </div>
        </div>

        {/* Modal Struk POS */}
        {lastReceipt && (
          <div className="erp-modal-overlay">
            <div className="erp-modal" style={{ width: "min(400px, 94vw)" }}>
              <div className="erp-modal-header">
                <div className="flex items-center gap-2">
                  <Printer className="w-4 h-4 text-primary" />
                  <span className="font-bold text-xs uppercase tracking-wider text-[var(--text-main)]">
                    Struk Penjualan Kasir
                  </span>
                </div>
                <button onClick={() => setLastReceipt(null)} className="text-[var(--text-muted)] hover:text-[var(--text-main)] text-sm">
                  ✕
                </button>
              </div>
              <div className="p-4 space-y-3 font-mono text-xs">
                <div className="text-center pb-2 border-b border-dashed border-[var(--border)]">
                  <h4 className="font-bold text-sm">ANVIEO RETAIL STORE</h4>
                  <p className="text-[10px] text-[var(--text-muted)]">No. Struk: {lastReceipt.pos_number}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">Waktu: {new Date().toLocaleString("id-ID")}</p>
                </div>
                <div className="space-y-1.5 py-2 border-b border-dashed border-[var(--border)]">
                  {lastReceipt.items?.map((item: any, idx: number) => (
                    <div key={idx} className="flex justify-between text-[11px]">
                      <span>{item.qty}x {item.product_name || "Produk"}</span>
                      <span>Rp {Number(item.subtotal || item.total).toLocaleString("id-ID")}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span>Total:</span>
                    <span className="font-bold">Rp {Number(lastReceipt.total_amount).toLocaleString("id-ID")}</span>
                  </div>
                  <div className="flex justify-between text-[var(--text-muted)]">
                    <span>Dibayar:</span>
                    <span>Rp {Number(lastReceipt.amount_tendered).toLocaleString("id-ID")}</span>
                  </div>
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                    <span>Kembalian:</span>
                    <span>Rp {Number(lastReceipt.change_due).toLocaleString("id-ID")}</span>
                  </div>
                </div>
                <div className="pt-3">
                  <button onClick={() => window.print()} className="erp-btn erp-btn-secondary w-full justify-center text-xs">
                    <Printer className="w-3.5 h-3.5 mr-1" />
                    Cetak Struk Thermal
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
