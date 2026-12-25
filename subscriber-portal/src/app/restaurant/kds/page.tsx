'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, Flame, Clock, Volume2, VolumeX, ChevronDown, 
  ArrowUpDown, Play, Check, CheckCircle2, User, Utensils,
  ShoppingBag, Car, Search, X, ChefHat, Sun, Moon, Table, FileText, Sparkles
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { dataApi as api } from '@/lib/dataApi';
import styles from './kds.module.css';

export type OrderType = 'dine_in' | 'takeaway' | 'pickup';
export type OrderStatus = 'new' | 'preparing' | 'ready' | 'delayed' | 'completed';

export interface KdsOrderItem {
  id: string;
  name: string;
  quantity: number;
  status: 'new' | 'preparing' | 'ready';
  time_tag: string;
  details?: string;
}

export interface KdsTicket {
  id: string;
  order_number: string;
  order_type: OrderType;
  table_number?: string;
  customer_name: string;
  elapsed_time: string;
  status: OrderStatus;
  is_delayed: boolean;
  target_time_str: string;
  order_code: string;
  created_time_str: string;
  items: KdsOrderItem[];
}

// Initial demo tickets matching Image #2 and User Specifications
const INITIAL_DEMO_TICKETS: KdsTicket[] = [
  {
    id: 'kds-ticket-413',
    order_number: '#413',
    order_type: 'pickup',
    customer_name: 'Hettie Wyman',
    elapsed_time: '04:15:22',
    status: 'new',
    is_delayed: true,
    target_time_str: 'Target 29 min',
    order_code: 'ORD-20261123-0413',
    created_time_str: '2026-11-23 · 04:20 PM',
    items: [
      {
        id: 'it-413-1',
        name: 'Spicy Lentil Soup',
        quantity: 2,
        status: 'new',
        time_tag: '29 min',
        details: 'Extra spicy, serve hot with crispy crackers'
      },
      {
        id: 'it-413-2',
        name: 'Grilled Chicken Burger',
        quantity: 2,
        status: 'new',
        time_tag: '26 min',
        details: 'Well done chicken breast, no pickles, extra cheese'
      }
    ]
  },
  {
    id: 'kds-ticket-409',
    order_number: '#409',
    order_type: 'dine_in',
    table_number: 'T02',
    customer_name: 'Hettie Wyman',
    elapsed_time: '04:07:22',
    status: 'preparing',
    is_delayed: true,
    target_time_str: 'Target 47 min',
    order_code: 'ORD-20261123-0409',
    created_time_str: '2026-11-23 · 04:28 PM',
    items: [
      {
        id: 'it-409-1',
        name: 'Caesar Salad',
        quantity: 1,
        status: 'preparing',
        time_tag: '+03:18:22',
        details: 'Dressing on the side, extra croutons'
      },
      {
        id: 'it-409-2',
        name: 'Beef Stew',
        quantity: 1,
        status: 'preparing',
        time_tag: '+03:31:22',
        details: 'Tender cut, extra rosemary broth'
      },
      {
        id: 'it-409-3',
        name: 'Shrimp Tacos',
        quantity: 1,
        status: 'preparing',
        time_tag: '+03:47:22',
        details: 'Spicy mayo sauce, double lime wedges'
      }
    ]
  },
  {
    id: 'kds-ticket-415',
    order_number: '#415',
    order_type: 'takeaway',
    customer_name: 'Sarah Jenkins',
    elapsed_time: '00:08:14',
    status: 'new',
    is_delayed: false,
    target_time_str: 'Target 15 min',
    order_code: 'ORD-20261123-0415',
    created_time_str: '2026-11-23 · 04:45 PM',
    items: [
      {
        id: 'it-415-1',
        name: 'Vanilla Berries Cake',
        quantity: 1,
        status: 'new',
        time_tag: '10 min',
        details: 'Pack in takeaway bakery box with ribbon'
      },
      {
        id: 'it-415-2',
        name: 'Strawberry Milkshake',
        quantity: 2,
        status: 'new',
        time_tag: '8 min',
        details: 'Less sugar, seal cup with tamper-proof sticker'
      }
    ]
  }
];

export default function KitchenDisplaySystemPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [isClosing, setIsClosing] = useState(false);
  const [tickets, setTickets] = useState<KdsTicket[]>(INITIAL_DEMO_TICKETS);
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'all' | OrderType>('all');
  const [activeTab, setActiveTab] = useState<'active' | 'new' | 'preparing' | 'ready' | 'delayed' | 'completed'>('active');
  
  // Audio & sorting controls
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [prioritySort, setPrioritySort] = useState('Priority first');
  const [timeFilter, setTimeFilter] = useState('15 min');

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

  // Load from backend API if available
  const fetchLiveTickets = useCallback(async () => {
    try {
      const res = await api.get('/restaurant/kds/tickets');
      if (res?.success && Array.isArray(res.data) && res.data.length > 0) {
        // Group raw items into tickets
        const groupedMap = new Map<string, any[]>();
        res.data.forEach((raw: any) => {
          const ordId = raw.order_id || 'general';
          if (!groupedMap.has(ordId)) groupedMap.set(ordId, []);
          groupedMap.get(ordId)!.push(raw);
        });

        const liveTickets: KdsTicket[] = [];
        groupedMap.forEach((rawItems, ordId) => {
          const first = rawItems[0];
          liveTickets.push({
            id: ordId,
            order_number: `#${ordId.slice(0, 4)}`,
            order_type: 'dine_in',
            table_number: 'T01',
            customer_name: 'Guest Diner',
            elapsed_time: '00:12:45',
            status: first.status === 'ready' ? 'ready' : first.status === 'preparing' ? 'preparing' : 'new',
            is_delayed: false,
            target_time_str: 'Target 25 min',
            order_code: `ORD-${ordId.slice(0, 8)}`,
            created_time_str: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
            items: rawItems.map((it: any) => ({
              id: it.id,
              name: it.product_name,
              quantity: Number(it.quantity) || 1,
              status: it.status || 'new',
              time_tag: '12 min',
              details: it.notes || undefined
            }))
          });
        });

        if (liveTickets.length > 0) {
          setTickets([...liveTickets, ...INITIAL_DEMO_TICKETS]);
        }
      }
    } catch (e) {
      console.error('Failed to load KDS tickets', e);
    }
  }, []);

  useEffect(() => {
    fetchLiveTickets();
    const interval = setInterval(fetchLiveTickets, 8000);
    return () => clearInterval(interval);
  }, [fetchLiveTickets]);

  // Actions: Start single item
  const handleStartItem = async (ticketId: string, itemId: string) => {
    playBeep();
    setTickets(prev => prev.map(t => {
      if (t.id !== ticketId) return t;
      return {
        ...t,
        status: 'preparing',
        items: t.items.map(it => it.id === itemId ? { ...it, status: 'preparing', time_tag: '+00:01:00' } : it)
      };
    }));

    try {
      await api.patch(`/restaurant/kds/items/${itemId}/status`, { status: 'preparing' });
    } catch {}
  };

  // Actions: Done single item
  const handleReadyItem = async (ticketId: string, itemId: string) => {
    playBeep();
    setTickets(prev => prev.map(t => {
      if (t.id !== ticketId) return t;
      const updatedItems = t.items.map(it => it.id === itemId ? { ...it, status: 'ready' as const } : it);
      const allReady = updatedItems.every(it => it.status === 'ready');
      return {
        ...t,
        status: allReady ? 'ready' : t.status,
        items: updatedItems
      };
    }));

    try {
      await api.patch(`/restaurant/kds/items/${itemId}/status`, { status: 'ready' });
    } catch {}
  };

  // Actions: Start Order (Marks whole order as preparing)
  const handleStartOrder = (ticketId: string) => {
    playBeep();
    setTickets(prev => prev.map(t => {
      if (t.id !== ticketId) return t;
      return {
        ...t,
        status: 'preparing',
        items: t.items.map(it => it.status === 'new' ? { ...it, status: 'preparing', time_tag: '+00:01:00' } : it)
      };
    }));
  };

  // Actions: Done Order (Marks order as ready for serving or pickup)
  const handleDoneOrder = (ticketId: string) => {
    playBeep();
    setTickets(prev => prev.map(t => {
      if (t.id !== ticketId) return t;
      return {
        ...t,
        status: 'ready',
        items: t.items.map(it => ({ ...it, status: 'ready' as const }))
      };
    }));
  };

  // Actions: Complete / Deliver Order
  const handleCompleteOrder = (ticketId: string) => {
    playBeep();
    setTickets(prev => prev.map(t => {
      if (t.id !== ticketId) return t;
      return {
        ...t,
        status: 'completed'
      };
    }));
  };

  // Filter tab counts
  const counts = useMemo(() => {
    const active = tickets.filter(t => t.status !== 'completed').length;
    const newCount = tickets.filter(t => t.status === 'new').length;
    const preparing = tickets.filter(t => t.status === 'preparing').length;
    const ready = tickets.filter(t => t.status === 'ready').length;
    const delayed = tickets.filter(t => t.is_delayed).length;
    const completed = tickets.filter(t => t.status === 'completed').length;
    return { active, newCount, preparing, ready, delayed, completed };
  }, [tickets]);

  // Filtered tickets based on search query, order type, and status tab
  const filteredTickets = useMemo(() => {
    return tickets.filter(t => {
      // 1. Search filter: search by order number, code, item names, customer name
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchNumber = t.order_number.toLowerCase().includes(q);
        const matchCode = t.order_code.toLowerCase().includes(q);
        const matchCustomer = t.customer_name.toLowerCase().includes(q);
        const matchTable = t.table_number ? t.table_number.toLowerCase().includes(q) : false;
        const matchItem = t.items.some(it => it.name.toLowerCase().includes(q));
        if (!matchNumber && !matchCode && !matchCustomer && !matchTable && !matchItem) {
          return false;
        }
      }

      // 2. Order type filter: all, dine_in, takeaway, pickup
      if (selectedTypeFilter !== 'all' && t.order_type !== selectedTypeFilter) {
        return false;
      }

      // 3. Status tab filter
      if (activeTab === 'active') return t.status !== 'completed';
      if (activeTab === 'new') return t.status === 'new';
      if (activeTab === 'preparing') return t.status === 'preparing';
      if (activeTab === 'ready') return t.status === 'ready';
      if (activeTab === 'delayed') return t.is_delayed;
      if (activeTab === 'completed') return t.status === 'completed';
      return true;
    });
  }, [tickets, searchQuery, selectedTypeFilter, activeTab]);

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
              placeholder="Search by order # (e.g. #409), item, table..."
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

          <div 
            className={styles.selectPill}
            onClick={() => setTimeFilter(v => v === '15 min' ? '30 min' : '15 min')}
          >
            <Clock size={13} color="#64748b" />
            <span>{timeFilter}</span>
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
      <main className={styles.ticketGrid}>
        {filteredTickets.length === 0 ? (
          <div className={styles.emptyGrid}>
            <div className={styles.emptyIcon}>
              <ChefHat size={32} />
            </div>
            <h3 className={styles.emptyTitle}>Tidak Ada Pesanan Dapur</h3>
            <p className={styles.emptySub}>
              {searchQuery 
                ? `Tidak ditemukan pesanan yang sesuai kata kunci "${searchQuery}". Coba bersihkan pencarian.`
                : 'Semua pesanan di stasiun dapur sudah selesai diproses.'}
            </p>
          </div>
        ) : (
          filteredTickets.map(ticket => {
            const readyCount = ticket.items.filter(it => it.status === 'ready').length;
            const totalCount = ticket.items.reduce((acc, it) => acc + it.quantity, 0);

            // Determine border top accent style
            let stripeClass = styles.ticketNewStripe;
            if (ticket.is_delayed) {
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
                      <span className={styles.orderNumber}>{ticket.order_number}</span>

                      {/* Visual Tags: Dine-In (with table #), Takeaway, Pick-up */}
                      {ticket.order_type === 'dine_in' && (
                        <>
                          <span className={styles.typeBadgeDineIn}>
                            <Utensils size={12} /> Dine-In
                          </span>
                          {ticket.table_number && (
                            <span className={styles.tableBadge}>
                              <Table size={12} /> {ticket.table_number}
                            </span>
                          )}
                        </>
                      )}

                      {ticket.order_type === 'takeaway' && (
                        <span className={styles.typeBadgeTakeaway}>
                          <ShoppingBag size={12} /> Takeaway
                        </span>
                      )}

                      {ticket.order_type === 'pickup' && (
                        <span className={styles.typeBadgePickup}>
                          <Car size={12} /> Pick-up
                        </span>
                      )}
                    </div>

                    <div className={styles.customerText}>
                      <User size={14} color="#64748b" />
                      <span>{ticket.customer_name}</span>
                    </div>
                  </div>

                  {/* Elapsed Timer Box */}
                  <div className={styles.timerBox}>
                    <span className={styles.timerLabel}>
                      <Clock size={11} /> elapsed
                    </span>
                    <span className={styles.timerDigits}>
                      {ticket.elapsed_time}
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
                    {ticket.is_delayed && (
                      <span className={styles.badgeDelayed}>
                        <Clock size={11} /> Delayed
                      </span>
                    )}
                  </div>

                  <span className={styles.targetText}>
                    {ticket.target_time_str}
                  </span>
                </div>

                {/* Items List */}
                <div className={styles.itemList}>
                  {ticket.items.map(item => (
                    <div key={item.id} className={styles.itemRow}>
                      <div className={styles.itemLeft}>
                        <div className={styles.qtyBox}>
                          {item.quantity}
                        </div>
                        <div className={styles.itemMeta}>
                          <h4 className={styles.itemTitle}>{item.name}</h4>
                          {item.details && (
                            <span className={styles.itemDetails}>
                              <FileText size={11} style={{ display: 'inline', marginRight: 4, verticalAlign: '-1px' }} />
                              {item.details}
                            </span>
                          )}
                          <div className={styles.itemTags}>
                            {item.status === 'new' ? (
                              <>
                                <span className={styles.badgeNew}><Sparkles size={10} /> New</span>
                                <span className={styles.timeTag}><Clock size={10} /> {item.time_tag}</span>
                              </>
                            ) : item.status === 'preparing' ? (
                              <>
                                <span className={styles.badgePreparing}><ChefHat size={10} /> Preparing</span>
                                <span className={styles.timeTagPreparing}><Clock size={10} /> {item.time_tag}</span>
                              </>
                            ) : (
                              <>
                                <span className={styles.badgeReady}><Check size={10} strokeWidth={2.5} /> Ready</span>
                                <span className={styles.timeTagReady}><Check size={10} strokeWidth={2.5} /> Siap Saji</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Item-level action buttons */}
                      <div>
                        {item.status === 'new' ? (
                          <button
                            type="button"
                            onClick={() => handleStartItem(ticket.id, item.id)}
                            className={styles.startBtn}
                            title="Mulai siapkan menu ini"
                          >
                            <Play size={12} fill="currentColor" /> Start
                          </button>
                        ) : item.status === 'preparing' ? (
                          <button
                            type="button"
                            onClick={() => handleReadyItem(ticket.id, item.id)}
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
                  ))}
                </div>

                {/* Footer: Order Code, Timestamp, Items ready counter, Actions: Start Order / Done Order */}
                <div className={styles.cardFooter}>
                  <div className={styles.footerMeta}>
                    <span>{ticket.order_code}</span>
                    <span>{ticket.created_time_str}</span>
                  </div>

                  <div className={styles.progressText}>
                    {readyCount} / {totalCount} items ready
                  </div>

                  {ticket.status === 'new' && (
                    <button
                      type="button"
                      onClick={() => handleStartOrder(ticket.id)}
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
                      onClick={() => handleDoneOrder(ticket.id)}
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
                      onClick={() => handleCompleteOrder(ticket.id)}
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
