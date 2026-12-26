"use client";

import FinanceGrid from "../FinanceGrid";
import React, { useState, useEffect, useMemo } from "react";
import {
  Folder, FileText, Plus, Settings2, Search,
  ChevronRight, ChevronDown, RefreshCw, X
} from "lucide-react";
import { api } from "@/lib/accountingApi";
import { Select2, Select2Option } from "@/components/Select2";

interface AccountNode {
  id: string;
  account_code: string;
  account_name: string;
  classification: string;
  parent_id: string | null;
  is_header: boolean;
  normal_balance: string;
  currency: string;
  is_active: boolean;
  children: AccountNode[];
}

export default function CoaPage() {
  const [treeData, setTreeData] = useState<AccountNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState<string>("ALL");
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});

  // Modal State: Add Account
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [allAccounts, setAllAccounts] = useState<any[]>([]);
  const [newAccForm, setNewAccForm] = useState({
    account_code: "",
    account_name: "",
    classification: "ASSET",
    parent_id: "",
    is_header: false,
    normal_balance: "DEBIT",
    currency: "IDR",
  });

  // Modal State: Linked Accounts
  const [isLinkedModalOpen, setIsLinkedModalOpen] = useState(false);
  const [linkedAccounts, setLinkedAccounts] = useState<any[]>([]);

  const parentAccountOptions: Select2Option[] = useMemo(() => {
    return allAccounts
      .filter((a) => a.is_header)
      .map((a) => ({
        value: a.id,
        label: `${a.account_code} - ${a.account_name}`,
        subLabel: a.classification,
        badge: "HEADER",
        badgeClass: "chip chip-info"
      }));
  }, [allAccounts]);

  const postableAccountOptions: Select2Option[] = useMemo(() => {
    return allAccounts
      .filter((a) => !a.is_header)
      .map((a) => ({
        value: a.id,
        label: `${a.account_code} - ${a.account_name}`,
        subLabel: a.classification,
        badge: a.normal_balance,
        badgeClass: (a.normal_balance || "").toUpperCase() === "CREDIT" ? "chip chip-purple" : "chip chip-info"
      }));
  }, [allAccounts]);

  useEffect(() => {
    loadTree();
  }, []);

  async function loadTree() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getCoaTree();
      setTreeData(data);
      // Auto expand root headers
      const initialExpanded: Record<string, boolean> = {};
      data.forEach((node: AccountNode) => {
        initialExpanded[node.id] = true;
        node.children?.forEach((c: AccountNode) => {
          initialExpanded[c.id] = true;
        });
      });
      setExpandedNodes(initialExpanded);

      const flat = await api.listAccounts();
      setAllAccounts(flat);
    } catch (err: any) {
      setError(err.message || "Gagal memuat bagan akun.");
    } finally {
      setLoading(false);
    }
  }

  async function openLinkedModal() {
    try {
      const list = await api.getLinkedAccounts();
      setLinkedAccounts(list);
      setIsLinkedModalOpen(true);
    } catch (err: any) {
      alert("Gagal memuat linked accounts: " + err.message);
    }
  }

  async function handleSaveLinked() {
    try {
      await api.updateLinkedAccounts(
        linkedAccounts.map((l) => ({ module_key: l.module_key, account_id: l.account_id }))
      );
      alert("Pengaturan Akun Terhubung berhasil disimpan!");
      setIsLinkedModalOpen(false);
    } catch (err: any) {
      alert("Gagal menyimpan linked accounts: " + err.message);
    }
  }

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.createAccount({
        account_code: newAccForm.account_code,
        account_name: newAccForm.account_name,
        classification: newAccForm.classification,
        parent_id: newAccForm.parent_id || undefined,
        is_header: newAccForm.is_header,
        normal_balance: newAccForm.normal_balance,
        currency: newAccForm.currency,
      });
      alert("Akun baru berhasil didaftarkan!");
      setIsAddModalOpen(false);
      setNewAccForm({
        account_code: "",
        account_name: "",
        classification: "ASSET",
        parent_id: "",
        is_header: false,
        normal_balance: "DEBIT",
        currency: "IDR",
      });
      loadTree();
    } catch (err: any) {
      alert("Gagal membuat akun: " + err.message);
    }
  }

  function toggleNode(nodeId: string) {
    setExpandedNodes((prev) => ({ ...prev, [nodeId]: !prev[nodeId] }));
  }

  const classifications = [
    { key: "ALL", label: "Semua Akun" },
    { key: "ASSET", label: "1. Aset" },
    { key: "LIABILITY", label: "2. Kewajiban" },
    { key: "EQUITY", label: "3. Ekuitas" },
    { key: "REVENUE", label: "4. Pendapatan" },
    { key: "COGS", label: "5. HPP" },
    { key: "EXPENSE", label: "6. Beban" },
    { key: "OTHER", label: "7. Lain-lain" },
  ];

  const query = searchQuery.trim().toLowerCase();

  function matches(node: AccountNode): boolean {
    return (selectedFilter === "ALL" || node.classification === selectedFilter) &&
      (!query || node.account_code.toLowerCase().includes(query) ||
        node.account_name.toLowerCase().includes(query) || node.children?.some(matches) === true);
  }

  function visibleAccounts(nodes: AccountNode[], depth = 0): {node: AccountNode; depth: number}[] {
    return nodes.filter(matches).flatMap(node => [
      { node, depth },
      ...(node.children && (query || expandedNodes[node.id]) ? visibleAccounts(node.children, depth + 1) : []),
    ]);
  }

  function renderNode(node: AccountNode, depth: number) {
    const isExpanded = Boolean(query || expandedNodes[node.id]);
    const hasChildren = Boolean(node.children?.length);

    return (
      <div key={node.id} style={{ userSelect: "none" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "8px 16px",
            paddingLeft: `${depth * 20 + 16}px`,
            borderBottom: "1px solid var(--border)",
            background: node.is_header ? "var(--surface-hover)" : "transparent",
            fontWeight: node.is_header ? 700 : 400,
            transition: "background 0.15s"
          }}
          className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, flex: 1 }}>
            {hasChildren ? (
              <button
                type="button"
                aria-expanded={isExpanded}
                aria-label={`${isExpanded ? "Tutup" : "Buka"} ${node.account_code}`}
                disabled={Boolean(query)}
                onClick={() => toggleNode(node.id)}
                className="erp-btn-icon erp-btn-icon-sm"
                style={{ border: "none", background: "transparent" }}
              >
                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            ) : (
              <span style={{ width: 28, height: 28, display: "inline-block" }} />
            )}

            {node.is_header ? (
              <Folder size={16} style={{ color: "#d97706", flexShrink: 0 }} />
            ) : (
              <FileText size={16} style={{ color: "var(--text-faint)", flexShrink: 0 }} />
            )}

            <span style={{ fontFamily: "monospace", fontSize: 12, fontWeight: 700, color: "var(--brand)" }}>
              {node.account_code}
            </span>
            <span style={{ fontSize: 13, color: "var(--text-main)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {node.account_name}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className={`chip ${node.normal_balance === "DEBIT" ? "chip-info" : "chip-purple"}`}>
              {node.normal_balance}
            </span>

            {node.is_header ? (
              <span className="chip chip-warning">HEADER</span>
            ) : (
              <span className="chip chip-success">DETAIL</span>
            )}
          </div>
        </div>

      </div>
    );
  }

  return (
    <div className="erp-page">
      {/* Topbar */}
      <div className="erp-topbar">
        <div>
          <div className="erp-topbar-title">Bagan Akun (Chart of Accounts - COA)</div>
          <div className="erp-topbar-sub">Hierarki Akun 3-Level SAK Indonesia & Pemetaan Posting Otomatis</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="erp-btn erp-btn-secondary" onClick={openLinkedModal}>
            <Settings2 size={13} />
            <span>Akun Terhubung (Linked)</span>
          </button>
          <button className="erp-btn erp-btn-primary" onClick={() => setIsAddModalOpen(true)}>
            <Plus size={13} />
            <span>Tambah Akun Baru</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="erp-scroll">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {error && (
            <div className="erp-card" style={{ padding: "12px 16px", borderLeft: "4px solid #ef4444", color: "#dc2626", fontSize: 13 }}>
              {error}
            </div>
          )}

          {/* Filter Bar */}
          <div className="erp-card" style={{ padding: 14 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ position: "relative", minWidth: 260, flex: 1 }}>
                <Search size={14} style={{ position: "absolute", left: 10, top: 10, color: "var(--text-faint)" }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kode akun atau nama akun..."
                  className="erp-input"
                  style={{ paddingLeft: 32 }}
                />
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {classifications.map((c) => (
                  <button
                    key={c.key}
                    onClick={() => setSelectedFilter(c.key)}
                    className={`erp-btn erp-btn-sm ${selectedFilter === c.key ? "erp-btn-primary" : "erp-btn-secondary"}`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Tree View Table Card */}
          <div className="erp-card" style={{ overflow: "hidden" }}>
            <FinanceGrid rows={visibleAccounts(treeData)} label="Bagan Akun" filterKey={JSON.stringify([query, selectedFilter, expandedNodes])}>
              {rows => (
                <>
                  <div className="erp-finance-tree-header"><span>Kode dan Nama Akun</span><span>Saldo Normal / Jenis</span></div>
                  {loading && <p className="p-4" role="status">Memuat bagan akun…</p>}
                  {!loading && !rows.length && <p className="p-4">Tidak ada akun yang sesuai.</p>}
                  {rows.map(({node, depth}) => renderNode(node, depth))}
                </>
              )}
            </FinanceGrid>
          </div>
        </div>
      </div>

      {/* MODAL: Tambah Akun Baru */}
      {isAddModalOpen && (
        <div className="erp-modal-overlay" onClick={() => setIsAddModalOpen(false)}>
          <div className="erp-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="erp-modal-header">
              <div className="erp-modal-title">Tambah Akun Buku Besar Baru</div>
              <button className="erp-btn-icon" onClick={() => setIsAddModalOpen(false)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleCreateAccount}>
              <div className="erp-modal-body" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div className="erp-field">
                  <label className="erp-label">Kode Akun *</label>
                  <input
                    type="text"
                    required
                    placeholder="cth. 6-10050"
                    value={newAccForm.account_code}
                    onChange={(e) => setNewAccForm({ ...newAccForm, account_code: e.target.value })}
                    className="erp-input font-mono"
                  />
                </div>

                <div className="erp-field">
                  <label className="erp-label">Nama Akun *</label>
                  <input
                    type="text"
                    required
                    placeholder="cth. Beban Perjalanan Dinas"
                    value={newAccForm.account_name}
                    onChange={(e) => setNewAccForm({ ...newAccForm, account_name: e.target.value })}
                    className="erp-input"
                  />
                </div>

                <div className="erp-form-row">
                  <div className="erp-field">
                    <label className="erp-label">Klasifikasi Akun</label>
                    <select
                      value={newAccForm.classification}
                      onChange={(e) => setNewAccForm({ ...newAccForm, classification: e.target.value })}
                      className="erp-select"
                    >
                      <option value="ASSET">ASSET (Aset)</option>
                      <option value="LIABILITY">LIABILITY (Kewajiban)</option>
                      <option value="EQUITY">EQUITY (Ekuitas)</option>
                      <option value="REVENUE">REVENUE (Pendapatan)</option>
                      <option value="COGS">COGS (Beban Pokok Penjualan)</option>
                      <option value="EXPENSE">EXPENSE (Beban Operasional)</option>
                      <option value="OTHER">OTHER (Lain-lain)</option>
                    </select>
                  </div>

                  <div className="erp-field">
                    <label className="erp-label">Saldo Normal</label>
                    <select
                      value={newAccForm.normal_balance}
                      onChange={(e) => setNewAccForm({ ...newAccForm, normal_balance: e.target.value })}
                      className="erp-select font-mono"
                    >
                      <option value="DEBIT">DEBIT</option>
                      <option value="CREDIT">CREDIT</option>
                    </select>
                  </div>

                  <label className="erp-field">
                    <span className="erp-label">Mata uang</span>
                    <input required pattern="[A-Z]{3}" title="Kode tiga huruf, misalnya IDR atau USD" maxLength={3} className="erp-input font-mono"
                      value={newAccForm.currency} onChange={(e) => setNewAccForm({ ...newAccForm, currency: e.target.value.toUpperCase() })} />
                  </label>
                </div>

                <div className="erp-field">
                  <label className="erp-label">Akun Induk (Parent Header)</label>
                  <Select2
                    value={newAccForm.parent_id}
                    onChange={(val) => setNewAccForm({ ...newAccForm, parent_id: val })}
                    options={parentAccountOptions}
                    placeholder="-- Tanpa Induk (Root Level) --"
                    searchPlaceholder="Cari akun induk header..."
                    allowClear
                  />
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8, paddingTop: 4 }}>
                  <input
                    type="checkbox"
                    id="is_header"
                    checked={newAccForm.is_header}
                    onChange={(e) => setNewAccForm({ ...newAccForm, is_header: e.target.checked })}
                    style={{ width: 16, height: 16, accentColor: "var(--brand)" }}
                  />
                  <label htmlFor="is_header" style={{ fontSize: 12, color: "var(--text-sub)", cursor: "pointer" }}>
                    Jadikan sebagai Akun Header (Hanya untuk grup/kategori, tidak dapat diposting transaksi)
                  </label>
                </div>
              </div>

              <div className="erp-modal-footer">
                <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setIsAddModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="erp-btn erp-btn-primary">
                  Simpan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Linked Accounts Configuration */}
      {isLinkedModalOpen && (
        <div className="erp-modal-overlay" onClick={() => setIsLinkedModalOpen(false)}>
          <div className="erp-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640 }}>
            <div className="erp-modal-header">
              <div>
                <div className="erp-modal-title">Pemetaan Akun Terhubung (Linked Accounts)</div>
                <div style={{ fontSize: 11, color: "var(--text-sub)" }}>
                  Akun default sistem untuk otomatisasi pencatatan jurnal transaksi operasional
                </div>
              </div>
              <button className="erp-btn-icon" onClick={() => setIsLinkedModalOpen(false)}>
                <X size={15} />
              </button>
            </div>

            <div className="erp-modal-body" style={{ maxHeight: "60vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
              {linkedAccounts.map((item, idx) => (
                <div
                  key={item.module_key}
                  className="erp-card"
                  style={{ padding: 12, display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, background: "var(--surface)" }}
                >
                  <div style={{ flex: 1, minWidth: 160 }}>
                    <p style={{ fontFamily: "monospace", fontSize: 12, fontWeight: 700, margin: 0, color: "var(--text-main)" }}>
                      {item.module_key}
                    </p>
                    <p style={{ fontSize: 11, color: "var(--text-sub)", margin: "2px 0 0" }}>Akun buku besar modul ini</p>
                  </div>
                  <div style={{ flex: 1.5 }}>
                    <Select2
                      value={item.account_id}
                      onChange={(val) => {
                        const updated = [...linkedAccounts];
                        updated[idx].account_id = val;
                        setLinkedAccounts(updated);
                      }}
                      options={postableAccountOptions}
                      placeholder="-- Pilih Akun COA --"
                      searchPlaceholder="Cari kode atau nama akun..."
                      size="sm"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="erp-modal-footer">
              <button type="button" className="erp-btn erp-btn-secondary" onClick={() => setIsLinkedModalOpen(false)}>
                Batal
              </button>
              <button onClick={handleSaveLinked} className="erp-btn erp-btn-primary">
                Simpan Pemetaan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
