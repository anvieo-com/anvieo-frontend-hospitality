'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, Flame, Clock, Volume2, VolumeX, ChevronDown, 
  ArrowUpDown, Play, Check, CheckCircle2, User, Utensils,
  ShoppingBag, Car, Search, AlertCircle, X, ChefHat, Sun, Moon, Table, FileText, Sparkles
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { dataApi as api } from '@/lib/dataApi';
import { apiErrorMessage } from '@/lib/api';
import { formatServerTime, ORDER_TYPE_LABELS, OrderType, serverTime } from '@/lib/restaurant';
import styles from './kds.module.css';

type TicketStatus = 'new' | 'preparing' | 'ready' | 'completed';
type ItemStatus = 'pending' | 'preparing' | 'ready' | 'served';

/** Satu baris menu dari `/restaurant/kds/tickets`. */
interface KdsItem {
  id: string;
  order_id: string;
  order_number: string;
  order_type: OrderType;
  table_number: string | null;
  customer_name: string | null;
  order_notes: string | null;
  sent_at: string;
  prep_time_minutes: number | null;
  modifiers: string[];
  product_name: string;
  quantity: number;
  status: ItemStatus;
  special_notes: string | null;
  started_cooking_at: string | null;
}

interface KdsTicket {
  id: string;
  order: KdsItem;
  status: TicketStatus;
  elapsedMs: number;
  targetMinutes: number;
  isDelayed: boolean;
  items: KdsItem[];
}

const REFRESH_MS = 8000;

const duration = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  if (seconds >= 86400) return `${Math.floor(seconds / 86400)} hari`;
  return [seconds / 3600, (seconds / 60) % 60, seconds % 60].map(part => String(Math.floor(part)).padStart(2, '0')).join(':');
};

const toTickets = (rows: KdsItem[], now: number): KdsTicket[] => {
  const grouped = new Map<string, KdsItem[]>();
  rows.forEach(row => grouped.set(row.order_id, [...(grouped.get(row.order_id) || []), row]));
  return [...grouped].map(([id, items]) => {
    const all = (...statuses: ItemStatus[]) => items.every(item => statuses.includes(item.status));
    const status: TicketStatus = all('served') ? 'completed' : all('ready', 'served') ? 'ready' : all('pending') ? 'new' : 'preparing';
    const elapsedMs = now - serverTime(items[0].sent_at).getTime();
    const targetMinutes = Math.max(...items.map(item => item.prep_time_minutes || 15));
    return {
      id, order: items[0], items, status, elapsedMs, targetMinutes,
      isDelayed: (status === 'new' || status === 'preparing') && elapsedMs > targetMinutes * 60000,
    };
  });
};

export default function KitchenDisplaySystemPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [isClosing, setIsClosing] = useState(false);
  const [rows, setRows] = useState<KdsItem[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const tickets = useMemo(() => toTickets(rows, now), [rows, now]);
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'all' | OrderType>('all');
  const [activeTab, setActiveTab] = useState<'active' | 'new' | 'preparing' | 'ready' | 'delayed' | 'completed'>('active');
  
  // Audio & sorting controls
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [prioritySort, setPrioritySort] = useState('Priority first');

  // Handle Back to Overview
  const handleBack = () => {
    setIsClosing(true);
    setTimeout(() => {
      router.push('/restaurant');
    }, 280);
  };

  // Audio Beep
  const playBeep = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.3);
    } catch {}
  }, [soundEnabled]);

  const fetchTickets = useCallback(async () => {
    try {
      const res = await api.get('/restaurant/kds/tickets?station=all');
      setRows(res.data);
      setLoadError('');
    } catch (e) {
      setLoadError(apiErrorMessage(e, 'Pesanan dapur gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchTickets();
    const refresh = setInterval(fetchTickets, REFRESH_MS);
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(refresh); clearInterval(clock); };
  }, [fetchTickets]);

  /** Simpan status baru ke server, lalu tampilkan yang benar-benar tersimpan. */
  const setItems = async (items: KdsItem[], status: ItemStatus) => {
    setBusy(true);
    setError('');
    try {
      for (const item of items) await api.patch(`/restaurant/kds/items/${item.id}/status`, { status });
      playBeep();
    } catch (e) {
      setError(apiErrorMessage(e, 'Status pesanan gagal disimpan.'));
    } finally {
      await fetchTickets();
      setBusy(false);
    }
  };

  // Filter tab counts
  const counts = useMemo(() => {
    const active = tickets.filter(t => t.status !== 'completed').length;
    const newCount = tickets.filter(t => t.status === 'new').length;
    const preparing = tickets.filter(t => t.status === 'preparing').length;
    const ready = tickets.filter(t => t.status === 'ready').length;
    const delayed = tickets.filter(t => t.isDelayed).length;
    const completed = tickets.filter(t => t.status === 'completed').length;
    return { active, newCount, preparing, ready, delayed, completed };
  }, [tickets]);

  // Filtered tickets based on search query, order type, and status tab
  const filteredTickets = useMemo(() => {
    return tickets.filter(t => {
      // 1. Search filter: search by order number, code, item names, customer name
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const texts = [t.order.order_number, t.order.customer_name, t.order.table_number, ...t.items.map(it => it.product_name)];
        if (!texts.some(text => text?.toLowerCase().includes(q))) {
          return false;
        }
      }

      // 2. Order type filter: all, dine_in, takeaway, pickup
      if (selectedTypeFilter !== 'all' && t.order.order_type !== selectedTypeFilter) {
        return false;
      }

      // 3. Status tab filter
      if (activeTab === 'active') return t.status !== 'completed';
      if (activeTab === 'new') return t.status === 'new';
      if (activeTab === 'preparing') return t.status === 'preparing';
      if (activeTab === 'ready') return t.status === 'ready';
      if (activeTab === 'delayed') return t.isDelayed;
      if (activeTab === 'completed') return t.status === 'completed';
      return true;
    }).sort((a, b) => (prioritySort === 'Priority first' ? Number(b.isDelayed) - Number(a.isDelayed) : 0) || b.elapsedMs - a.elapsedMs);
  }, [tickets, searchQuery, selectedTypeFilter, activeTab, prioritySort]);

  return (
    <div data-theme={theme} className={`${styles.sliderOverlay} ${theme === 'dark' ? 'dark' : ''} ${isClosing ? styles.sliderClosing : ''}`}>
      {/* ─────────────────────────────────────────────────────────── */}
      {/* TOP SYSTEM NAVIGATION BAR */}
      {/* ─────────────────────────────────────────────────────────── */}
      <header className={styles.topNav}>
        <div className={styles.topLeft}>
          <button 
            type="button" 
            onClick={handleBack} 
            className={styles.backBtn}
            title="Tutup KDS dan Kembali ke Dashboard Resto"
          >
            <ArrowLeft size={16} />
            <span>Kembali ke Dashboard Resto</span>
          </button>

          <span className={styles.kdsTitleBadge}>
            <Flame size={14} />
            Kitchen Viewer (KDS)
          </span>

          {/* Search by Order Number or Keyword */}
          <div className={styles.searchBox}>
            <Search size={15} color="#64748b" />
            <input
              type="text"
              placeholder="Cari nomor order, menu, meja..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
            {searchQuery && (
              <button 
                type="button" 
                onClick={() => setSearchQuery('')}
                className={styles.clearSearchBtn}
                title="Hapus pencarian"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <div className={styles.topRight}>
          <div className={styles.stationPill}>
            <ChefHat size={14} color="#64748b" />
            <span>Station: Main Kitchen & Bar</span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className={styles.themeToggleBtn}
            title={theme === 'dark' ? 'Ganti ke Mode Terang (Light Mode)' : 'Ganti ke Mode Gelap (Dark Mode)'}
          >
            {theme === 'dark' ? <Sun size={17} color="#fbbf24" /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────── */}
      {/* SECONDARY FILTER & STATUS BAR (MATCHING IMAGE #2) */}
      {/* ─────────────────────────────────────────────────────────── */}
      <div className={styles.filterBar}>
        {/* Status Tabs */}
        <div className={styles.tabList}>
          {/* Active Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`${styles.tabItem} ${activeTab === 'active' ? styles.tabItemActive : ''}`}
          >
            Active <span className={styles.countPill}>{counts.active}</span>
          </button>

          {/* New Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('new')}
            className={`${styles.tabItem} ${activeTab === 'new' ? styles.tabItemActive : ''}`}
          >
            <span className={styles.dotBadge} style={{ backgroundColor: '#3b82f6' }} />
            New <span className={styles.countPill}>{counts.newCount}</span>
          </button>

          {/* Preparing Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('preparing')}
            className={`${styles.tabItem} ${activeTab === 'preparing' ? styles.tabItemActive : ''}`}
          >
            <span className={styles.dotBadge} style={{ backgroundColor: '#8b5cf6' }} />
            Preparing <span className={styles.countPill}>{counts.preparing}</span>
          </button>

          {/* Ready Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('ready')}
            className={`${styles.tabItem} ${activeTab === 'ready' ? styles.tabItemActive : ''}`}
          >
            <span className={styles.dotBadge} style={{ backgroundColor: '#10b981' }} />
            Ready <span className={styles.countPill}>{counts.ready}</span>
          </button>

          {/* Delayed Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('delayed')}
            className={`${styles.tabItem} ${activeTab === 'delayed' ? styles.tabItemActive : ''}`}
          >
            <span className={styles.dotBadge} style={{ backgroundColor: '#ef4444' }} />
            Delayed <span className={styles.countPill}>{counts.delayed}</span>
          </button>

          {/* Completed Tab */}
          <button
            type="button"
            onClick={() => setActiveTab('completed')}
            className={`${styles.tabItem} ${activeTab === 'completed' ? styles.tabItemActive : ''}`}
          >
            <span className={styles.dotBadge} style={{ backgroundColor: '#0d9488' }} />
            Completed <span className={styles.countPill}>{counts.completed}</span>
          </button>
        </div>

        {/* Right Controls: Order Type Filter, Priority Sort, Time filter, Sound toggle */}
        <div className={styles.rightControls}>
          {/* Filter by Order Type */}
          <div className={styles.typeFilterGroup}>
            <button
              type="button"
              onClick={() => setSelectedTypeFilter('all')}
              className={`${styles.typeFilterBtn} ${selectedTypeFilter === 'all' ? styles.typeFilterBtnActive : ''}`}
            >
              All Types
            </button>
            <button
              type="button"
              onClick={() => setSelectedTypeFilter('dine_in')}
              className={`${styles.typeFilterBtn} ${selectedTypeFilter === 'dine_in' ? styles.typeFilterBtnActive : ''}`}
            >
              <Utensils size={12} /> Dine-In
            </button>
            <button
              type="button"
              onClick={() => setSelectedTypeFilter('takeaway')}
              className={`${styles.typeFilterBtn} ${selectedTypeFilter === 'takeaway' ? styles.typeFilterBtnActive : ''}`}
            >
              <ShoppingBag size={12} /> Takeaway
            </button>
            <button
              type="button"
              onClick={() => setSelectedTypeFilter('pickup')}
              className={`${styles.typeFilterBtn} ${selectedTypeFilter === 'pickup' ? styles.typeFilterBtnActive : ''}`}
            >
              <Car size={12} /> Pick-up
            </button>
          </div>

          <div 
            className={styles.selectPill}
            onClick={() => setPrioritySort(v => v === 'Priority first' ? 'Oldest first' : 'Priority first')}
          >
            <ArrowUpDown size={13} color="#64748b" />
            <span>{prioritySort}</span>
            <ChevronDown size={14} color="#94a3b8" />
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled(v => !v)}
            className={styles.soundBtn}
            title={soundEnabled ? 'Matikan Suara Alert' : 'Nyalakan Suara Alert'}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className={styles.soundBtn}
            title={theme === 'dark' ? 'Ganti ke Mode Terang (Light Mode)' : 'Ganti ke Mode Gelap (Dark Mode)'}
          >
            {theme === 'dark' ? <Sun size={17} color="#fbbf24" /> : <Moon size={17} />}
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────── */}
      {/* TICKET COLUMNS GRID (EXACT MATCH IMAGE #2) */}
      {/* ─────────────────────────────────────────────────────────── */}
      {(loadError || error) && (
        <div role="alert" data-keep-color style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', background: '#fef2f2', color: '#b91c1c', fontSize: 13, fontWeight: 600 }}>
          <AlertCircle size={16} />
          <span style={{ flex: 1 }}>{loadError || error}</span>
          <button type="button" className={styles.typeFilterBtn} onClick={() => { setError(''); void fetchTickets(); }}>{loadError ? 'Coba lagi' : 'Tutup'}</button>
        </div>
      )}
      <main className={styles.ticketGrid}>
        {filteredTickets.length === 0 ? (
          <div className={styles.emptyGrid}>
            <div className={styles.emptyIcon}>
              <ChefHat size={32} />
            </div>
            <h3 className={styles.emptyTitle}>{loading ? 'Memuat pesanan...' : loadError ? 'Pesanan tidak bisa dimuat' : 'Tidak Ada Pesanan Dapur'}</h3>
            <p className={styles.emptySub}>
              {searchQuery 
                ? `Tidak ditemukan pesanan yang sesuai kata kunci "${searchQuery}". Coba bersihkan pencarian.`
                : loading || loadError ? '' : 'Tidak ada pesanan di daftar ini.'}
            </p>
          </div>
        ) : (
          filteredTickets.map(ticket => {
            const readyCount = ticket.items.filter(it => it.status === 'ready' || it.status === 'served').length;
            const totalCount = ticket.items.length;

            // Determine border top accent style
            let stripeClass = styles.ticketNewStripe;
            if (ticket.isDelayed) {
              stripeClass = styles.ticketDelayedStripe;
            } else if (ticket.status === 'preparing') {
              stripeClass = styles.ticketPreparingStripe;
            } else if (ticket.status === 'ready') {
              stripeClass = styles.ticketReadyStripe;
            }

            return (
              <div key={ticket.id} className={`${styles.ticketCard} ${stripeClass}`}>
                {/* Header: Order #, Order Type Tag, Elapsed Timer */}
                <div className={styles.ticketHeader}>
                  <div className={styles.orderHeaderLeft}>
                    <div className={styles.orderIdRow}>
                      <span className={styles.orderNumber} title={ticket.order.order_number}>#{ticket.order.order_number.split('-').pop()}</span>

                      {/* Visual Tags: Dine-In (with table #), Takeaway, Pick-up */}
                      {ticket.order.order_type === 'dine_in' && (
                        <>
                          <span className={styles.typeBadgeDineIn}>
                            <Utensils size={12} /> Dine-In
                          </span>
                          {ticket.order.table_number && (
                            <span className={styles.tableBadge}>
                              <Table size={12} /> {ticket.order.table_number}
                            </span>
                          )}
                        </>
                      )}

                      {ticket.order.order_type === 'takeaway' && (
                        <span className={styles.typeBadgeTakeaway}>
                          <ShoppingBag size={12} /> Takeaway
                        </span>
                      )}

                      {ticket.order.order_type !== 'dine_in' && ticket.order.order_type !== 'takeaway' && (
                        <span className={styles.typeBadgePickup}>
                          <Car size={12} /> {ORDER_TYPE_LABELS[ticket.order.order_type]}
                        </span>
                      )}
                    </div>

                    <div className={styles.customerText}>
                      <User size={14} color="#64748b" />
                      <span>{ticket.order.customer_name}</span>
                    </div>
                  </div>

                  {/* Elapsed Timer Box */}
                  <div className={styles.timerBox}>
                    <span className={styles.timerLabel}>
                      <Clock size={11} /> elapsed
                    </span>
                    <span className={styles.timerDigits}>
                      {duration(ticket.elapsedMs)}
                    </span>
                  </div>
                </div>

                {/* Status Pills Row */}
                <div className={styles.statusPillsRow}>
                  <div className={styles.pillsGroup}>
                    {ticket.status === 'new' && (
                      <span className={styles.badgeNew}>
                        <Sparkles size={11} /> New
                      </span>
                    )}
                    {ticket.status === 'preparing' && (
                      <span className={styles.badgePreparing}>
                        <ChefHat size={11} /> Preparing
                      </span>
                    )}
                    {ticket.status === 'ready' && (
                      <span className={styles.badgeReady}>
                        <Check size={11} strokeWidth={2.5} /> Ready
                      </span>
                    )}
                    {ticket.isDelayed && (
                      <span className={styles.badgeDelayed}>
                        <Clock size={11} /> Delayed
                      </span>
                    )}
                  </div>

                  <span className={styles.targetText}>
                    Target {ticket.targetMinutes} menit
                  </span>
                </div>

                {ticket.order.order_notes && (
                  <div className={styles.itemDetails} style={{ padding: '0 14px' }}><FileText size={11} style={{ display: 'inline' }} /> {ticket.order.order_notes}</div>
                )}
                {/* Items List */}
                <div className={styles.itemList}>
                  {ticket.items.map(item => {
                    const details = [...item.modifiers, item.special_notes].filter(Boolean).join(' · ');
                    const timeTag = item.status === 'preparing' && item.started_cooking_at
                      ? duration(now - serverTime(item.started_cooking_at).getTime())
                      : `${item.prep_time_minutes || 15} menit`;
                    return (
                    <div key={item.id} className={styles.itemRow}>
                      <div className={styles.itemLeft}>
                        <div className={styles.qtyBox}>
                          {item.quantity}
                        </div>
                        <div className={styles.itemMeta}>
                          <h4 className={styles.itemTitle}>{item.product_name}</h4>
                          {details && (
                            <span className={styles.itemDetails}>
                              <FileText size={11} style={{ display: 'inline', marginRight: 4, verticalAlign: '-1px' }} />
                              {details}
                            </span>
                          )}
                          <div className={styles.itemTags}>
                            {item.status === 'pending' ? (
                              <>
                                <span className={styles.badgeNew}><Sparkles size={10} /> New</span>
                                <span className={styles.timeTag}><Clock size={10} /> {timeTag}</span>
                              </>
                            ) : item.status === 'preparing' ? (
                              <>
                                <span className={styles.badgePreparing}><ChefHat size={10} /> Preparing</span>
                                <span className={styles.timeTagPreparing}><Clock size={10} /> {timeTag}</span>
                              </>
                            ) : (
                              <>
                                <span className={styles.badgeReady}><Check size={10} strokeWidth={2.5} /> Ready</span>
                                <span className={styles.timeTagReady}><Check size={10} strokeWidth={2.5} /> {item.status === 'served' ? 'Disajikan' : 'Siap Saji'}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Item-level action buttons */}
                      <div>
                        {item.status === 'pending' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setItems([item], 'preparing')}
                            className={styles.startBtn}
                            title="Mulai siapkan menu ini"
                          >
                            <Play size={12} fill="currentColor" /> Start
                          </button>
                        ) : item.status === 'preparing' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setItems([item], 'ready')}
                            className={styles.readyBtn}
                            title="Tandai menu ini siap"
                          >
                            <Check size={14} strokeWidth={2.5} /> Ready
                          </button>
                        ) : (
                          <span className={styles.itemCompletedTag}>
                            <CheckCircle2 size={14} /> Ready
                          </span>
                        )}
                      </div>
                    </div>
                    );
                  })}
                </div>

                {/* Footer: Order Code, Timestamp, Items ready counter, Actions: Start Order / Done Order */}
                <div className={styles.cardFooter}>
                  <div className={styles.footerMeta}>
                    <span>{ticket.order.order_number}</span>
                    <span>{formatServerTime(ticket.order.sent_at)}</span>
                  </div>

                  <div className={styles.progressText}>
                    {readyCount} / {totalCount} menu siap
                  </div>

                  {ticket.status === 'new' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setItems(ticket.items.filter(it => it.status === 'pending'), 'preparing')}
                      className={styles.btnStartAll}
                      title="Start Order – Begin preparing the order"
                    >
                      <Play size={15} fill="currentColor" />
                      <span>Start Order</span>
                    </button>
                  )}

                  {ticket.status === 'preparing' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setItems(ticket.items.filter(it => it.status === 'pending' || it.status === 'preparing'), 'ready')}
                      className={styles.btnReadyAll}
                      title="Done Order – Mark the order as ready"
                    >
                      <Check size={17} strokeWidth={2.5} />
                      <span>Done Order</span>
                    </button>
                  )}

                  {ticket.status === 'ready' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setItems(ticket.items.filter(it => it.status !== 'served'), 'served')}
                      className={styles.btnDoneOrder}
                      title="Selesaikan & Antarkan pesanan"
                    >
                      <CheckCircle2 size={16} />
                      <span>Sajikan / Selesai (Deliver)</span>
                    </button>
                  )}

                  {ticket.status === 'completed' && (
                    <div style={{ textAlign: 'center', fontSize: '12.5px', fontWeight: 700, color: '#059669', padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                      <CheckCircle2 size={14} />
                      <span>Order Completed</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}
