'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, Search, Plus, Minus, Trash2, Clock, ShoppingBag, 
  Package, Calendar, User, ChevronDown, ChevronUp, ChevronLeft, MoreVertical, 
  Utensils, ChefHat, Flame, LayoutGrid, CheckSquare, 
  Table, Users, Banknote, Printer, X, Check,
  AlertTriangle, CheckCircle2, Sliders, Eye, RefreshCw, Send,
  FileText, Receipt, ArrowRightLeft, DollarSign, Sparkles,
  Sun, Moon, Car, CalendarClock, ListFilter, Grid, List,
  Monitor, Tag, Ticket, AlertCircle, Zap, ShoppingCart,
  Truck, RotateCcw, ArrowUp, ArrowDown, ArrowUpDown,
  Landmark, Pencil, SlidersHorizontal, ClipboardList, UserCheck,
  Wallet, MapPin, Pizza, Coffee, Soup, Salad, Cake, IceCream, Sandwich, Beef, Fish, Cookie,
  Store
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { dataApi as api } from '@/lib/dataApi';
import { cookieHelper } from '@/lib/cookieHelper';
import { resolveWilayah, resolveCabang, BranchLike } from '@/lib/branchHierarchy';
import styles from './pos.module.css';

interface TenantInfo {
  name: string;
  logo_url?: string;
  logo_base64?: string;
}

interface UserInfo {
  allowed_branches?: BranchLike[];
  active_branch_id?: string;
}

/* ─────────────────────────────────────────────────────────── */
/* FLAT ICON HELPERS (NO EMOJIS) */
/* ─────────────────────────────────────────────────────────── */
function FlatCategoryIcon({ categoryId, size = 18 }: { categoryId: string; size?: number }) {
  switch (categoryId) {
    case 'all': return <LayoutGrid size={size} />;
    case 'appetizers': return <Cookie size={size} />;
    case 'main_courses': return <Beef size={size} />;
    case 'seafood': return <Fish size={size} />;
    case 'soups': return <Soup size={size} />;
    case 'salads': return <Salad size={size} />;
    case 'desserts': return <Cake size={size} />;
    case 'beverages': return <Coffee size={size} />;
    default: return <Utensils size={size} />;
  }
}

function FlatProductIcon({ icon, categoryId, size = 17 }: { icon?: string; categoryId?: string; size?: number }) {
  if (icon === 'pizza') return <Pizza size={size} />;
  if (icon === 'cake') return <Cake size={size} />;
  if (icon === 'cookie') return <Cookie size={size} />;
  if (icon === 'ice-cream') return <IceCream size={size} />;
  if (icon === 'coffee') return <Coffee size={size} />;
  if (icon === 'salad') return <Salad size={size} />;
  if (icon === 'sandwich' || icon === 'burger') return <Sandwich size={size} />;
  if (icon === 'soup') return <Soup size={size} />;
  if (icon === 'fish') return <Fish size={size} />;
  if (icon === 'beef') return <Beef size={size} />;
  return <FlatCategoryIcon categoryId={categoryId || ''} size={size} />;
}

/* ─────────────────────────────────────────────────────────── */
/* TYPES & INTERFACES */
/* ─────────────────────────────────────────────────────────── */
export interface ProductCustomizationConfig {
  dressings?: string[];
  cooking_levels?: string[];
  sauces?: { name: string; price: number }[];
  cheese_types?: string[];
  bread_types?: string[];
  sugar_levels?: string[];
  ice_levels?: string[];
  spice_levels?: string[];
  side_choices?: string[];
  pizza_cuts?: string[];
  toppings?: string[];
  name_on_item?: boolean;
  pickup_time?: boolean;
}

interface ProductItem {
  id: string;
  name: string;
  base_price: number;
  original_price?: number;
  category_id: string;
  category_name: string;
  image_url: string;
  icon?: string;
  modifiers?: string[];
  customization?: ProductCustomizationConfig;
}

interface CustomModalFormState {
  product: ProductItem | null;
  dressing: string;
  cooking_level: string;
  selected_sauces: string[];
  cheese_type: string;
  bread_type: string;
  sugar_level: string;
  ice_level: string;
  spice_level: string;
  side_choice: string;
  pizza_cut: string;
  toppings: string[];
  name_on_item: string;
  pickup_time: string;
}

interface CartItem {
  product_id: string;
  name: string;
  unit_price: number;
  original_price?: number;
  quantity: number;
  total: number;
  selected_modifiers?: string[];
  notes?: string;
}

interface TableRecord {
  id: string;
  table_number: string;
  capacity: number;
  floor: string;
  zone: string;
  status: 'available' | 'occupied' | 'reserved' | 'cleaning' | 'merged';
  waiter_name?: string;
  merged_with?: string[];
  merge_type?: 'billing' | 'capacity';
  current_order?: {
    order_number: string;
    items_count: number;
    total: number;
    time: string;
    order_status: string;
    payment_status: 'paid' | 'unpaid';
  };
}

interface CashMovementRecord {
  id: string;
  type: 'in' | 'out';
  amount: number;
  reference?: string;
  notes?: string;
  timestamp: string;
}

interface ActiveOrderRecord {
  id: string;
  order_number: string;
  order_type: 'takeaway' | 'pickup' | 'drive_thru' | 'pre_order' | 'dine_in' | 'delivery' | 'catering';
  customer_name: string;
  time: string;
  total: number;
  order_status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed';
  payment_status: 'paid' | 'unpaid';
  items_summary: string;
}

/* ─────────────────────────────────────────────────────────── */
/* INITIAL DEMO DATA */
/* ─────────────────────────────────────────────────────────── */
const POS_REGISTERS = ['Bakery Counter', 'Main Bar & Cashier', 'Terrace Station', 'Outdoor Booth'];

const CATEGORIES = [
  { id: 'all', name: 'All Categories' },
  { id: 'appetizers', name: 'Appetizers' },
  { id: 'main_courses', name: 'Main Courses' },
  { id: 'seafood', name: 'Seafood' },
  { id: 'soups', name: 'Soups' },
  { id: 'salads', name: 'Salads' },
  { id: 'desserts', name: 'Desserts' },
  { id: 'beverages', name: 'Drinks' }
];

const INITIAL_PRODUCTS: ProductItem[] = [
  {
    id: 'p-1',
    name: 'Muhammara Manakish',
    base_price: 6.701,
    category_id: 'appetizers',
    category_name: 'Appetizers',
    image_url: '/images/dishes/muhammara-manakish.jpg',
    customization: {
      dressings: ['Tahini Dressing', 'Garlic Mayo', 'House Special Sauce', 'Chili Oil'],
      cooking_levels: ['Rare', 'Medium Rare', 'Medium', 'Well Done'],
      pickup_time: true
    }
  },
  {
    id: 'p-2',
    name: 'Vanilla Berries Cake',
    base_price: 91.234,
    category_id: 'desserts',
    category_name: 'Desserts',
    image_url: '/images/dishes/vanilla-berries-cake.jpg',
    customization: {
      sauces: [
        { name: 'Ketchup', price: 0 },
        { name: 'Mayo', price: 0 },
        { name: 'BBQ', price: 0.500 },
        { name: 'Garlic', price: 0.500 }
      ],
      cheese_types: ['Cheddar Slice', 'Mozzarella Melt', 'Cream Cheese', 'Parmesan'],
      bread_types: ['Sourdough', 'Brioche', 'Whole Wheat', 'Soft Bun'],
      sugar_levels: ['No sugar', 'Less', 'Normal', 'Extra'],
      ice_levels: ['No Ice', 'Light', 'Normal', 'Extra']
    }
  },
  {
    id: 'p-3',
    name: 'Vanilla Caramel Cake',
    base_price: 46.969,
    original_price: 79.804,
    category_id: 'desserts',
    category_name: 'Desserts',
    image_url: '/images/dishes/vanilla-caramel-cake.jpg',
    customization: {
      name_on_item: true,
      sugar_levels: ['No sugar', 'Less', 'Normal', 'Extra'],
      sauces: [
        { name: 'Caramel Drizzle', price: 0.500 },
        { name: 'Dark Choco Melt', price: 0.500 },
        { name: 'Vanilla Glaze', price: 0.300 }
      ]
    }
  },
  {
    id: 'p-4',
    name: 'Vanilla Almond Cake',
    base_price: 54.461,
    category_id: 'desserts',
    category_name: 'Desserts',
    image_url: '/images/dishes/vanilla-almond-cake.jpg',
    customization: {
      spice_levels: ['Mild', 'Medium', 'Hot', 'Extra Hot'],
      side_choices: ['French Fries', 'Truffle Fries (+JOD 1.000)', 'Potato Wedges', 'Side Salad'],
      pizza_cuts: ['4 Slices', '6 Slices', '8 Slices', 'Square Cut'],
      toppings: ['Toasted Almonds', 'Honey Glaze', 'Extra Berries (+JOD 1.000)', 'Whipped Cream'],
      sugar_levels: ['No sugar', 'Less', 'Normal', 'Extra']
    }
  },
  {
    id: 'p-5',
    name: 'Vanilla Cupcakes',
    base_price: 78.965,
    category_id: 'desserts',
    category_name: 'Desserts',
    image_url: '/images/dishes/vanilla-cupcakes.jpg',
    customization: {
      sugar_levels: ['No sugar', 'Less', 'Normal', 'Extra'],
      toppings: ['Sprinkles', 'Buttercream', 'Choco Chips (+JOD 0.500)', 'Caramel Drizzle (+JOD 0.500)'],
      name_on_item: true
    }
  },
  {
    id: 'p-6',
    name: 'Strawberry Scoop',
    base_price: 61.821,
    category_id: 'desserts',
    category_name: 'Desserts',
    image_url: '/images/dishes/strawberry-scoop.jpg',
    customization: {
      bread_types: ['Waffle Cone', 'Paper Cup', 'Crispy Bowl'],
      toppings: ['Choco Chips', 'Rainbow Sprinkles', 'Almond Flakes (+JOD 0.500)', 'Cherry on Top'],
      sugar_levels: ['Less', 'Normal', 'Extra']
    }
  },
  {
    id: 'p-7',
    name: 'Double Strawberry',
    base_price: 6.701,
    category_id: 'desserts',
    category_name: 'Desserts',
    image_url: '/images/dishes/double-strawberry.jpg',
    customization: {
      sugar_levels: ['No sugar', 'Less', 'Normal', 'Extra'],
      ice_levels: ['No Ice', 'Light', 'Normal', 'Extra'],
      toppings: ['Fresh Strawberry', 'Whipping Cream', 'Strawberry Puree']
    }
  },
  {
    id: 'p-8',
    name: 'Strawberry Sundae',
    base_price: 90.034,
    category_id: 'desserts',
    category_name: 'Desserts',
    image_url: '/images/dishes/strawberry-sundae.jpg',
    customization: {
      sauces: [
        { name: 'Strawberry Glaze', price: 0 },
        { name: 'Hot Fudge Choco', price: 0.500 },
        { name: 'Salted Caramel', price: 0.500 }
      ],
      toppings: ['Cherry on Top', 'Roasted Peanuts', 'Whipped Cream', 'Wafer Stick'],
      sugar_levels: ['Less', 'Normal', 'Extra']
    }
  },
  {
    id: 'p-9',
    name: 'Strawberry Milkshake',
    base_price: 71.845,
    category_id: 'beverages',
    category_name: 'Drinks',
    image_url: '/images/dishes/strawberry-milkshake.jpg',
    customization: {
      sugar_levels: ['No sugar', 'Less', 'Normal', 'Extra'],
      ice_levels: ['No Ice', 'Light', 'Normal', 'Extra'],
      dressings: ['Fresh Milk', 'Oat Milk (+JOD 1.000)', 'Almond Milk (+JOD 1.000)', 'Soy Milk (+JOD 0.800)'],
      toppings: ['Whipped Cream', 'Strawberry Drizzle', 'Vanilla Ice Cream (+JOD 1.000)'],
      name_on_item: true
    }
  },
  {
    id: 'p-10',
    name: 'Strawberry Waffle',
    base_price: 77.857,
    category_id: 'desserts',
    category_name: 'Desserts',
    image_url: '/images/dishes/strawberry-waffle.jpg',
    customization: {
      sauces: [
        { name: 'Maple Syrup', price: 0 },
        { name: 'Honey', price: 0 },
        { name: 'Chocolate Sauce', price: 0.500 },
        { name: 'Berry Compote', price: 0.700 }
      ],
      toppings: ['Butter Slice', 'Powdered Sugar', 'Vanilla Ice Cream (+JOD 1.200)', 'Whipped Cream'],
      cooking_levels: ['Soft & Fluffy', 'Crispy Gold', 'Extra Crispy']
    }
  },
  {
    id: 'p-11',
    name: 'Strawberry Parfait',
    base_price: 27.529,
    category_id: 'desserts',
    category_name: 'Desserts',
    image_url: '/images/dishes/strawberry-parfait.jpg',
    customization: {
      sugar_levels: ['No sugar', 'Less', 'Normal'],
      toppings: ['Granola Crunch', 'Greek Yogurt', 'Chia Seeds', 'Honey Drizzle']
    }
  },
  {
    id: 'p-12',
    name: 'Mango Scoop',
    base_price: 27.529,
    category_id: 'desserts',
    category_name: 'Desserts',
    image_url: '/images/dishes/mango-scoop.jpg',
    customization: {
      bread_types: ['Waffle Cone', 'Paper Cup'],
      toppings: ['Fresh Mango Dice', 'Mint Leaves', 'Chia Seeds', 'Coconut Flakes'],
      sugar_levels: ['Less', 'Normal', 'Extra']
    }
  },
  {
    id: 'p-13',
    name: 'Caesar Salad',
    base_price: 34.200,
    category_id: 'salads',
    category_name: 'Salads',
    image_url: '/images/dishes/caesar-salad.jpg',
    customization: {
      dressings: ['Classic Caesar Dressing', 'Extra Caesar Dressing', 'Dressing on the Side', 'Italian Vinaigrette'],
      toppings: ['Garlic Croutons', 'Parmesan Shavings', 'Smoked Beef (+JOD 1.200)', 'Boiled Egg (+JOD 0.800)'],
      cooking_levels: ['Chilled Fresh', 'Room Temperature']
    }
  },
  {
    id: 'p-14',
    name: 'Grilled Chicken Burger',
    base_price: 54.000,
    category_id: 'main_courses',
    category_name: 'Main Courses',
    image_url: '/images/dishes/grilled-chicken-burger.jpg',
    customization: {
      cooking_levels: ['Well Done Chicken', 'Juicy Medium'],
      sauces: [
        { name: 'Mayo', price: 0 },
        { name: 'BBQ', price: 0.500 },
        { name: 'Spicy Sambal', price: 0.400 },
        { name: 'Honey Mustard', price: 0.500 }
      ],
      cheese_types: ['Cheddar Slice', 'Mozzarella Melt', 'No Cheese'],
      side_choices: ['French Fries', 'Potato Wedges', 'Onion Rings (+JOD 0.800)', 'Side Salad'],
      bread_types: ['Brioche Bun', 'Sesame Bun', 'Whole Wheat Bun']
    }
  },
  {
    id: 'p-15',
    name: 'Spicy Lentil Soup',
    base_price: 28.500,
    category_id: 'soups',
    category_name: 'Soups',
    image_url: '/images/dishes/spicy-lentil-soup.jpg',
    customization: {
      spice_levels: ['Mild', 'Medium', 'Hot', 'Extra Hot'],
      dressings: ['Lemon & Lime Slice', 'Emping Crackers', 'Garlic Bread (+JOD 0.700)', 'Fried Shallots'],
      pickup_time: true
    }
  }
];

const INITIAL_TABLES: TableRecord[] = [
  { id: 't-1', table_number: 'T01', capacity: 2, floor: 'Floor 1', zone: 'Indoor Main', status: 'available', waiter_name: 'Dewi Ayu' },
  { id: 't-2', table_number: 'T02', capacity: 4, floor: 'Floor 1', zone: 'Indoor Main', status: 'occupied', waiter_name: 'Budi Santoso', current_order: { order_number: '#409', items_count: 2, total: 61.821, time: '12:30', order_status: 'preparing', payment_status: 'paid' } },
  { id: 't-3', table_number: 'T03', capacity: 4, floor: 'Floor 1', zone: 'Terrace', status: 'reserved', waiter_name: 'Siti Rahma' },
  { id: 't-4', table_number: 'T04', capacity: 6, floor: 'Floor 1', zone: 'Outdoor Garden', status: 'cleaning' },
  { id: 't-5', table_number: 'T05', capacity: 8, floor: 'Floor 2', zone: 'VIP Lounge', status: 'merged', merged_with: ['T06'], merge_type: 'billing', waiter_name: 'Ahmad Yani' },
  { id: 't-6', table_number: 'T06', capacity: 4, floor: 'Floor 2', zone: 'VIP Lounge', status: 'merged', merged_with: ['T05'], merge_type: 'billing', waiter_name: 'Ahmad Yani' }
];

const INITIAL_CASH_MOVEMENTS: CashMovementRecord[] = [
  { id: 'cm-1', type: 'in', amount: 500.000, reference: 'OPENING-FLOAT', notes: 'Modal awal kasir pagi', timestamp: '08:00 AM' },
  { id: 'cm-2', type: 'out', amount: 35.000, reference: 'PETTY-01', notes: 'Beli galon air mineral & es batu', timestamp: '10:15 AM' },
  { id: 'cm-3', type: 'in', amount: 150.000, reference: 'DEP-CATERING', notes: 'Deposit tunai event ultah', timestamp: '11:45 AM' }
];

const INITIAL_ACTIVE_ORDERS: ActiveOrderRecord[] = [
  { id: 'ao-1', order_number: '#412', order_type: 'takeaway', customer_name: 'Hettie Wyman', time: '04:36 PM', total: 79.200, order_status: 'confirmed', payment_status: 'paid', items_summary: '2 Items: Fried Cauliflower,Harissa Beef' },
  { id: 'ao-2', order_number: '#413', order_type: 'delivery', customer_name: 'Hettie Wyman', time: '04:20 PM', total: 79.200, order_status: 'confirmed', payment_status: 'paid', items_summary: '2 Items: Spicy Lentil Soup,Grilled Chicken Burger' },
  { id: 'ao-3', order_number: '#409', order_type: 'pickup', customer_name: 'Sarah Jenkins', time: '03:45 PM', total: 61.821, order_status: 'preparing', payment_status: 'paid', items_summary: '2x Spicy Lentil Soup, 2x Chicken Burger' }
];

/* ─────────────────────────────────────────────────────────── */
/* DISCOUNT & VOUCHER CONFIGURATION (Images #2, #3, #4)       */
/* ─────────────────────────────────────────────────────────── */
interface DiscountOption {
  id: string;
  name: string;
  type: 'percent' | 'fixed';
  value: number;
  label: string;
}

const AVAILABLE_DISCOUNTS: DiscountOption[] = [
  { id: 'disc-1', name: 'Promo Resto Gajian', type: 'percent', value: 10, label: 'Promo Resto Gajian (10%)' },
  { id: 'disc-2', name: 'Diskon Spesial Member', type: 'percent', value: 15, label: 'Diskon Spesial Member (15%)' },
  { id: 'disc-3', name: 'Potongan Belanja Kasir', type: 'fixed', value: 5.000, label: 'Potongan Belanja Kasir (JOD 5.000)' },
  { id: 'disc-4', name: 'Promo Weekend Resto', type: 'percent', value: 20, label: 'Promo Weekend Resto (20%)' },
  { id: 'disc-5', name: "Diskon Chef's Special", type: 'fixed', value: 3.500, label: "Diskon Chef's Special (JOD 3.500)" },
  { id: 'disc-6', name: 'VIP Corporate Discount', type: 'percent', value: 25, label: 'VIP Corporate Discount (25%)' },
  { id: 'disc-7', name: 'Diskon Mahasiswa & Pelajar', type: 'percent', value: 12, label: 'Diskon Mahasiswa & Pelajar (12%)' },
  { id: 'disc-8', name: 'Tanpa Diskon', type: 'percent', value: 0, label: 'Tanpa Diskon (Reset 0%)' },
];

const VOUCHER_CODES: Record<string, DiscountOption> = {
  'FORKIVA10': { id: 'vouch-1', name: 'Voucher Forkiva 10%', type: 'percent', value: 10, label: 'Voucher Forkiva (10%)' },
  'ANVIEO25': { id: 'vouch-2', name: 'Voucher Anvieo JOD 5.000', type: 'fixed', value: 5.000, label: 'Voucher Anvieo (JOD 5.000)' },
  'HEMAT50': { id: 'vouch-3', name: 'Voucher Super Hemat JOD 10.000', type: 'fixed', value: 10.000, label: 'Voucher Super Hemat (JOD 10.000)' },
  'WELCOME': { id: 'vouch-4', name: 'Voucher New Customer 15%', type: 'percent', value: 15, label: 'Voucher New Customer (15%)' },
  'MEMBERVIP': { id: 'vouch-5', name: 'Voucher Member VIP 20%', type: 'percent', value: 20, label: 'Voucher Member VIP (20%)' }
};

const POS_CUSTOMERS: string[] = [
  'Hettie Wyman (0793699773)',
  'Sarah Jenkins (08123456789)',
  'Ahmad Fadhil (08567890123)',
  'Budi Santoso (08139876543)',
  'Guest Customer (Tamu Reguler)'
];

const POS_BRANCHES: PosSelect2Option[] = [
  { value: 'Forkiva', label: 'Forkiva', icon: <Store size={14} color="#ea580c" /> },
  { value: 'Forkiva Resto & Cafe', label: 'Forkiva Resto & Cafe', icon: <Store size={14} color="#ea580c" /> },
  { value: 'Anvieo Central Resto', label: 'Anvieo Central Resto', icon: <Store size={14} color="#ea580c" /> },
  { value: 'Forkiva Express Stasiun', label: 'Forkiva Express Stasiun', icon: <Store size={14} color="#ea580c" /> },
];

const POS_CATALOGS: PosSelect2Option[] = [
  { value: "Chef's Specials", label: "Chef's Specials", icon: <LayoutGrid size={14} color="#ea580c" /> },
  { value: 'All Day Dining', label: 'All Day Dining', icon: <LayoutGrid size={14} color="#ea580c" /> },
  { value: 'Breakfast & Brunch', label: 'Breakfast & Brunch', icon: <LayoutGrid size={14} color="#ea580c" /> },
  { value: 'Beverages & Bar', label: 'Beverages & Bar', icon: <LayoutGrid size={14} color="#ea580c" /> },
  { value: 'Weekend Promo', label: 'Weekend Promo', icon: <LayoutGrid size={14} color="#ea580c" /> },
];

/* ─────────────────────────────────────────────────────────── */
/* REUSABLE POS SELECT2 COMPONENT (Unified Searchable Dropdown)*/
/* ─────────────────────────────────────────────────────────── */
interface PosSelect2Option {
  value: string;
  label: string;
  subLabel?: string;
  icon?: React.ReactNode;
}

function PosSelect2({
  value,
  onChange,
  options,
  icon,
  placeholder = 'Pilih...',
  searchPlaceholder = 'Cari pilihan...',
  className = '',
  style,
  minWidth = 140,
  fullWidth = false
}: {
  value: string;
  onChange: (val: string) => void;
  options: PosSelect2Option[];
  icon?: React.ReactNode;
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
  style?: React.CSSProperties;
  minWidth?: number | string;
  fullWidth?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const selectedOption = options.find(o => o.value === value);

  const filteredOptions = options.filter(o => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q);
  });

  return (
    <div
      ref={containerRef}
      className={`${styles.posSelect2Container} ${fullWidth ? styles.posSelect2FullWidth : ''} ${className}`}
      style={{ minWidth: fullWidth ? '100%' : minWidth, width: fullWidth ? '100%' : undefined, ...style }}
    >
      <div
        className={`${styles.posSelect2Trigger} ${isOpen ? styles.posSelect2TriggerOpen : ''}`}
        onClick={() => {
          setIsOpen(prev => !prev);
          setSearchQuery('');
        }}
      >
        <div className={styles.posSelect2TriggerLeft}>
          {icon && <span className={styles.posSelect2TriggerIcon}>{icon}</span>}
          {selectedOption?.icon && (
            <span className={styles.posSelect2TriggerIcon}>{selectedOption.icon}</span>
          )}
          <span className={styles.posSelect2TriggerText}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <span className={styles.posSelect2TriggerChevron}>
          {isOpen ? <ChevronUp size={14} color="#ea580c" /> : <ChevronDown size={14} />}
        </span>
      </div>

      {isOpen && (
        <div className={styles.posSelect2Menu}>
          {/* Select2 Search Filter Input */}
          <div className={styles.posSelect2SearchWrap}>
            <Search size={14} color="#94a3b8" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className={styles.posSelect2SearchInput}
              onClick={e => e.stopPropagation()}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8', display: 'flex' }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Options List */}
          <div className={styles.posSelect2List}>
            {filteredOptions.length === 0 ? (
              <div className={styles.posSelect2Empty}>
                Tidak ada data yang cocok
              </div>
            ) : (
              filteredOptions.map(opt => {
                const isSelected = opt.value === value;
                return (
                  <div
                    key={opt.value}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setSearchQuery('');
                    }}
                    className={`${styles.posSelect2Option} ${isSelected ? styles.posSelect2OptionActive : ''}`}
                  >
                    <div className={styles.posSelect2OptionLeft}>
                      {opt.icon && <span>{opt.icon}</span>}
                      <span>{opt.label}</span>
                    </div>
                    {isSelected && (
                      <Check size={14} color="#ea580c" strokeWidth={2.5} />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PosTerminalPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [isClosing, setIsClosing] = useState(false);
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [user, setUser] = useState<UserInfo>({});
  const [mounted, setMounted] = useState<boolean>(false);

  // Top Bar State
  const [availableBranches, setAvailableBranches] = useState<any[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>('');
  const [selectedCatalog, setSelectedCatalog] = useState<string>(POS_CATALOGS[0].value);
  const [selectedRegister, setSelectedRegister] = useState<string>(POS_REGISTERS[0]);

  // App Currency State (Default JOD 3-decimals matching Forkiva POS Spec)
  const [currency, setCurrency] = useState<string>('JOD');

  // Sync workspace tenant, active branch & all organizational branches
  useEffect(() => {
    try {
      const cachedTenant = localStorage.getItem('anvieo_cached_tenant');
      if (cachedTenant) setTenant(JSON.parse(cachedTenant));
    } catch {}
    try {
      const cachedUser = cookieHelper.get('user');
      if (cachedUser) setUser(JSON.parse(cachedUser));
    } catch {}
    setMounted(true);

    api.get('/organization/branches')
      .then((res: any) => {
        const branchList = Array.isArray(res) ? res : (res?.items || []);
        if (Array.isArray(branchList) && branchList.length > 0) {
          setAvailableBranches(branchList);
        }
      })
      .catch(() => {});

    api.get('/workspace/config')
      .then((config: any) => {
        if (config?.tenant) {
          setTenant(config.tenant);
          try {
            localStorage.setItem('anvieo_cached_tenant', JSON.stringify(config.tenant));
          } catch {}
        }
        if (config?.user) {
          setUser(config.user);
          cookieHelper.set('user', JSON.stringify(config.user), 7);
          if (config.user?.allowed_branches?.length > 0) {
            setAvailableBranches(prev => prev.length === 0 ? config.user.allowed_branches : prev);
          }
        }
      })
      .catch(() => {});

    api.get('/organization/profile')
      .then((res: any) => {
        if (res?.currency) {
          setCurrency(res.currency);
        }
        if (res?.name && !tenant?.name) {
          setTenant(prev => ({ ...(prev || { name: '' }), name: res.name, logo_url: res.logo_url || prev?.logo_url }));
        }
      })
      .catch(() => {});
  }, []);

  const activeBranch = user.allowed_branches?.find(b => b.id === user.active_branch_id) || user.allowed_branches?.[0];
  const activeWilayah = activeBranch ? resolveWilayah(activeBranch as any).name : '';
  const activeCabang = activeBranch ? resolveCabang(activeBranch as any).name : '';

  const branchOptions = useMemo<PosSelect2Option[]>(() => {
    const list: PosSelect2Option[] = [];
    const seen = new Set<string>();

    const addBranchOption = (val: string, lbl: string, sub?: string) => {
      const v = (val || lbl || '').trim();
      if (!v || seen.has(v.toLowerCase())) return;
      seen.add(v.toLowerCase());
      list.push({
        value: v,
        label: lbl.trim(),
        subLabel: sub || undefined,
        icon: <Store size={14} color="#ea580c" />
      });
    };

    // 1. All real branches fetched from /organization/branches
    if (availableBranches && availableBranches.length > 0) {
      availableBranches.forEach((b: any) => {
        const sub = [
          b.jenis_bisnis || (b.is_main_branch ? 'Cabang Utama' : ''),
          b.code
        ].filter(Boolean).join(' • ');
        addBranchOption(b.name, b.name, sub);
      });
    }

    // 2. All branches from user.allowed_branches
    if (user?.allowed_branches && user.allowed_branches.length > 0) {
      user.allowed_branches.forEach((b: any) => {
        const sub = [b.jenis_bisnis, b.code].filter(Boolean).join(' • ');
        addBranchOption(b.name, b.name, sub);
      });
    }

    // 3. Fallback if still empty
    if (list.length === 0) {
      const orgName = tenant?.name || 'Forkiva';
      addBranchOption(orgName, orgName, 'Cabang Utama');
      addBranchOption(`${orgName} Resto & Cafe`, `${orgName} Resto & Cafe`, 'Restoran & Cafe');
      addBranchOption(`${orgName} Central Resto`, `${orgName} Central Resto`, 'Cabang Pusat');
      addBranchOption(`${orgName} Express`, `${orgName} Express`, 'Express Outlet');
    }

    return list;
  }, [availableBranches, user, tenant]);

  // Sync selected branch with available branches, saved preferences or active branch cookie
  useEffect(() => {
    // 1. Saved branch in localStorage
    const savedBranch = typeof window !== 'undefined' ? localStorage.getItem('pos_selected_branch') : null;
    if (savedBranch && branchOptions.some(b => b.value === savedBranch)) {
      if (selectedBranch !== savedBranch) setSelectedBranch(savedBranch);
      return;
    }

    // 2. Active branch from cookies or user
    const activeId = cookieHelper.get('active_branch_id') || user?.active_branch_id;
    if (activeId && availableBranches.length > 0) {
      const match = availableBranches.find((b: any) => String(b.id) === String(activeId));
      if (match?.name) {
        if (selectedBranch !== match.name) setSelectedBranch(match.name);
        return;
      }
    }

    // 3. If selectedBranch is empty or invalid, pick best default
    if (!selectedBranch || !branchOptions.some(b => b.value === selectedBranch)) {
      const restoBranch = availableBranches.find((b: any) =>
        (b.jenis_bisnis && /resto|cafe|bistro|bar|food/i.test(b.jenis_bisnis)) ||
        /resto|cafe|bistro|bar/i.test(b.name)
      );
      const defaultBranch = restoBranch?.name || activeBranch?.name || branchOptions[0]?.value;
      if (defaultBranch && selectedBranch !== defaultBranch) {
        setSelectedBranch(defaultBranch);
      }
    }
  }, [availableBranches, branchOptions, activeBranch, user, selectedBranch]);

  const handleBranchSelect = (branchName: string) => {
    setSelectedBranch(branchName);
    try {
      localStorage.setItem('pos_selected_branch', branchName);
      const match = availableBranches.find((b: any) => b.name === branchName)
        || user?.allowed_branches?.find((b: any) => b.name === branchName);
      if (match?.id) {
        cookieHelper.set('active_branch_id', String(match.id), 7);
      }
    } catch {}
  };

  const formatPrice = useCallback((val?: number | null) => {
    if (val === undefined || val === null || isNaN(val)) return '-';
    if (currency === 'IDR' || currency === 'Rp') {
      return `Rp ${Math.round(val).toLocaleString('id-ID')}`;
    }
    if (currency === 'USD') {
      return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    return `${currency} ${val.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}`;
  }, [currency]);

  // Column 1 (Left - Menu) State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [products] = useState<ProductItem[]>(INITIAL_PRODUCTS);

  // Column 2 (Center - Pembayaran) State
  const [orderType, setOrderType] = useState<'takeaway' | 'pickup' | 'drive_thru' | 'pre_order' | 'catering'>('takeaway');
  const [selectedCustomer, setSelectedCustomer] = useState('Hettie Wyman (0793699773)');
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false);
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([
    {
      product_id: 'p-3',
      name: 'Vanilla Caramel Cake',
      unit_price: 46.969,
      original_price: 79.804,
      quantity: 1,
      total: 46.969
    }
  ]);
  const [guestCount, setGuestCount] = useState<number>(1);
  const [orderNotes, setOrderNotes] = useState<string>('');
  const [taxExpanded, setTaxExpanded] = useState<boolean>(true);
  const [orderDetailsModalOpen, setOrderDetailsModalOpen] = useState<boolean>(false);
  const [carPlate, setCarPlate] = useState<string>('');
  const [carDescription, setCarDescription] = useState<string>('');
  const [scheduledAt, setScheduledAt] = useState<string>('2026-11-25 01:19 AM');

  // Discount & Voucher Modal State (Images #2, #3, #4)
  const [discountModalOpen, setDiscountModalOpen] = useState<boolean>(false);
  const [discountActiveTab, setDiscountActiveTab] = useState<'discount' | 'voucher'>('discount');
  const [selectedDiscountId, setSelectedDiscountId] = useState<string>('disc-1');
  const [isDiscountDropdownOpen, setIsDiscountDropdownOpen] = useState<boolean>(false);
  const [discountSearchQuery, setDiscountSearchQuery] = useState<string>('');
  const [voucherCodeInput, setVoucherCodeInput] = useState<string>('');
  const [appliedDiscount, setAppliedDiscount] = useState<DiscountOption | null>(null);

  // Searchable filters for Customer and Discount (Select2 style)
  const filteredCustomers = useMemo(() => {
    if (!customerSearchQuery.trim()) return POS_CUSTOMERS;
    const q = customerSearchQuery.toLowerCase().trim();
    return POS_CUSTOMERS.filter(c => c.toLowerCase().includes(q));
  }, [customerSearchQuery]);

  const filteredDiscounts = useMemo(() => {
    if (!discountSearchQuery.trim()) return AVAILABLE_DISCOUNTS;
    const q = discountSearchQuery.toLowerCase().trim();
    return AVAILABLE_DISCOUNTS.filter(d => d.label.toLowerCase().includes(q));
  }, [discountSearchQuery]);

  // Column 3 (Right - Tabel) State
  const [rightActiveTab, setRightActiveTab] = useState<'tables' | 'orders' | 'cash'>('tables');
  const [selectedZone, setSelectedZone] = useState('All Zones');
  const [tablesList, setTablesList] = useState<TableRecord[]>(INITIAL_TABLES);
  const [selectedTableForDetail, setSelectedTableForDetail] = useState<TableRecord | null>(null);
  const [showEmptyTableArea, setShowEmptyTableArea] = useState(false);
  const [tableViewMode, setTableViewMode] = useState<'grid' | 'list'>('grid');

  // Cash Movements State
  const [cashMovements, setCashMovements] = useState<CashMovementRecord[]>(INITIAL_CASH_MOVEMENTS);
  const [cashFormType, setCashFormType] = useState<'in' | 'out'>('out');
  const [selectedCashReason, setSelectedCashReason] = useState<string>('Pay-Out');
  const [cashFormAmount, setCashFormAmount] = useState('');
  const [cashFormRef, setCashFormRef] = useState('');
  const [cashFormNotes, setCashFormNotes] = useState('');

  // Active Orders State
  const [activeOrders, setActiveOrders] = useState<ActiveOrderRecord[]>(INITIAL_ACTIVE_ORDERS);
  const [ordersSubTab, setOrdersSubTab] = useState<'active' | 'upcoming'>('active');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  // Product Customization Modal State (Matching User Images 1-4)
  const [customModalState, setCustomModalState] = useState<CustomModalFormState>({
    product: null,
    dressing: '',
    cooking_level: '',
    selected_sauces: [],
    cheese_type: '',
    bread_type: '',
    sugar_level: '',
    ice_level: '',
    spice_level: '',
    side_choice: '',
    pizza_cut: '',
    toppings: [],
    name_on_item: '',
    pickup_time: ''
  });

  const openProductCustomModal = (product: ProductItem) => {
    const cfg = product.customization || {};
    setCustomModalState({
      product,
      dressing: cfg.dressings?.[0] || '',
      cooking_level: cfg.cooking_levels?.[cfg.cooking_levels.length - 1] || cfg.cooking_levels?.[0] || '',
      selected_sauces: [],
      cheese_type: cfg.cheese_types?.[0] || '',
      bread_type: cfg.bread_types?.[0] || '',
      sugar_level: cfg.sugar_levels?.includes('Normal') ? 'Normal' : (cfg.sugar_levels?.[0] || ''),
      ice_level: cfg.ice_levels?.includes('Normal') ? 'Normal' : (cfg.ice_levels?.[0] || ''),
      spice_level: cfg.spice_levels?.includes('Medium') ? 'Medium' : (cfg.spice_levels?.[0] || ''),
      side_choice: cfg.side_choices?.[0] || '',
      pizza_cut: cfg.pizza_cuts?.[0] || '',
      toppings: [],
      name_on_item: '',
      pickup_time: ''
    });
  };

  const handleConfirmCustomModal = () => {
    if (!customModalState.product) return;
    const p = customModalState.product;
    const cfg = p.customization || {};

    let extraCost = 0;
    const modifiersList: string[] = [];

    if (customModalState.dressing) {
      modifiersList.push(customModalState.dressing);
    }
    if (customModalState.cooking_level) {
      modifiersList.push(customModalState.cooking_level);
    }
    if (customModalState.selected_sauces.length > 0) {
      customModalState.selected_sauces.forEach(sauceName => {
        const found = cfg.sauces?.find(s => s.name === sauceName);
        if (found && found.price > 0) {
          extraCost += found.price;
          modifiersList.push(`${found.name} (+${formatPrice(found.price)})`);
        } else {
          modifiersList.push(sauceName);
        }
      });
    }
    if (customModalState.cheese_type) {
      modifiersList.push(customModalState.cheese_type);
    }
    if (customModalState.bread_type) {
      modifiersList.push(customModalState.bread_type);
    }
    if (customModalState.sugar_level) {
      modifiersList.push(`Sugar: ${customModalState.sugar_level}`);
    }
    if (customModalState.ice_level) {
      modifiersList.push(`Ice: ${customModalState.ice_level}`);
    }
    if (customModalState.spice_level) {
      modifiersList.push(`Spice: ${customModalState.spice_level}`);
    }
    if (customModalState.side_choice) {
      modifiersList.push(`Side: ${customModalState.side_choice}`);
    }
    if (customModalState.pizza_cut) {
      modifiersList.push(`Cut: ${customModalState.pizza_cut}`);
    }
    if (customModalState.toppings.length > 0) {
      customModalState.toppings.forEach(top => modifiersList.push(top));
    }
    if (customModalState.name_on_item.trim()) {
      modifiersList.push(`Name: "${customModalState.name_on_item.trim()}"`);
    }
    if (customModalState.pickup_time) {
      modifiersList.push(`Pickup: ${customModalState.pickup_time}`);
    }

    const finalUnitPrice = p.base_price + extraCost;

    setCart(prev => [
      ...prev,
      {
        product_id: p.id,
        name: p.name,
        unit_price: finalUnitPrice,
        original_price: p.original_price,
        quantity: 1,
        total: finalUnitPrice,
        selected_modifiers: modifiersList.length > 0 ? modifiersList : undefined,
        notes: customModalState.name_on_item.trim() || undefined
      }
    ]);

    showToast(`Ditambahkan ke Pesanan: ${p.name}`);
    setCustomModalState(prev => ({ ...prev, product: null }));
  };

  // Print Dialog State
  const [orderPrintDialogOpen, setOrderPrintDialogOpen] = useState(false);
  const [currentPrintOrder, setCurrentPrintOrder] = useState<any>(null);
  const [printDocSelection, setPrintDocSelection] = useState<'bill' | 'invoice' | 'waiter' | 'kitchen'>('bill');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Back to Dashboard
  const handleBack = () => {
    setIsClosing(true);
    setTimeout(() => {
      router.push('/restaurant');
    }, 280);
  };

  // Handle Order Type Selection (Opens dialog for Drive-Thru, Pre-Order, Catering)
  const handleSelectOrderType = (type: 'takeaway' | 'pickup' | 'drive_thru' | 'pre_order' | 'catering') => {
    setOrderType(type);
    if (type === 'drive_thru' || type === 'pre_order' || type === 'catering') {
      setOrderDetailsModalOpen(true);
    }
  };

  // Cart operations
  const handleAddToCart = (product: ProductItem, modifiers: string[] = []) => {
    setCart(prev => {
      const existingIndex = prev.findIndex(item => 
        item.product_id === product.id && 
        JSON.stringify(item.selected_modifiers?.sort()) === JSON.stringify(modifiers.sort())
      );
      if (existingIndex >= 0) {
        const next = [...prev];
        next[existingIndex].quantity += 1;
        next[existingIndex].total = next[existingIndex].quantity * next[existingIndex].unit_price;
        return next;
      }
      return [...prev, {
        product_id: product.id,
        name: product.name,
        unit_price: product.base_price,
        original_price: product.original_price,
        quantity: 1,
        total: product.base_price,
        selected_modifiers: modifiers.length > 0 ? modifiers : undefined
      }];
    });
    showToast(`Ditambahkan: ${product.name}`);
  };

  const handleUpdateQty = (index: number, delta: number) => {
    setCart(prev => {
      const next = [...prev];
      const newQty = next[index].quantity + delta;
      if (newQty <= 0) {
        return next.filter((_, i) => i !== index);
      }
      next[index].quantity = newQty;
      next[index].total = newQty * next[index].unit_price;
      return next;
    });
  };

  const handleRemoveFromCart = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const handleClearCart = () => {
    setCart([]);
  };

  // Calculations (Exact JOD 3-decimals matching Screenshot VAT 15%)
  const subtotal = useMemo(() => {
    const raw = cart.reduce((acc, it) => acc + it.total, 0);
    return Number(raw.toFixed(3));
  }, [cart]);

  const discountAmount = useMemo(() => {
    if (!appliedDiscount || appliedDiscount.value <= 0) return 0;
    if (appliedDiscount.type === 'percent') {
      return Number((subtotal * (appliedDiscount.value / 100)).toFixed(3));
    }
    return Math.min(subtotal, appliedDiscount.value);
  }, [subtotal, appliedDiscount]);

  const subtotalAfterDiscount = useMemo(() => Number(Math.max(0, subtotal - discountAmount).toFixed(3)), [subtotal, discountAmount]);
  const vatTax = useMemo(() => Number((subtotalAfterDiscount * 0.15).toFixed(3)), [subtotalAfterDiscount]);
  const grandTotal = useMemo(() => Number((subtotalAfterDiscount + vatTax).toFixed(3)), [subtotalAfterDiscount, vatTax]);

  const handleApplyDiscountOrVoucher = () => {
    if (discountActiveTab === 'discount') {
      const found = AVAILABLE_DISCOUNTS.find(d => d.id === selectedDiscountId);
      if (found) {
        if (found.value === 0) {
          setAppliedDiscount(null);
          showToast('Diskon telah direset.');
        } else {
          setAppliedDiscount(found);
          showToast(`Diskon "${found.label}" berhasil diterapkan!`);
        }
      }
      setDiscountModalOpen(false);
      setIsDiscountDropdownOpen(false);
    } else {
      const code = voucherCodeInput.trim().toUpperCase();
      if (!code) {
        showToast('Masukkan kode voucher terlebih dahulu!');
        return;
      }
      const foundVoucher = VOUCHER_CODES[code];
      if (foundVoucher) {
        setAppliedDiscount(foundVoucher);
        showToast(`Voucher "${foundVoucher.name}" berhasil diterapkan!`);
        setDiscountModalOpen(false);
      } else {
        showToast(`Kode voucher "${code}" tidak ditemukan. Contoh: FORKIVA10, ANVIEO25, HEMAT50`);
      }
    }
  };

  const handleRemoveDiscount = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setAppliedDiscount(null);
    showToast('Diskon telah dihapus.');
  };

  // Filtered Products for Column 1
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      if (selectedCategoryId !== 'all' && p.category_id !== selectedCategoryId) return false;
      if (searchQuery.trim() && !p.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [products, selectedCategoryId, searchQuery]);

  // Filtered Tables for Column 3
  const filteredTables = useMemo(() => {
    return tablesList.filter(t => {
      if (selectedZone !== 'All Zones' && !t.zone.toLowerCase().includes(selectedZone.toLowerCase())) return false;
      return true;
    });
  }, [tablesList, selectedZone]);

  // Filtered Orders for Column 3 Tab 2
  const filteredOrders = useMemo(() => {
    return activeOrders.filter(ord => {
      if (ordersSubTab === 'upcoming') {
        return ord.order_status === 'pending';
      }
      if (orderSearchQuery.trim()) {
        const q = orderSearchQuery.toLowerCase();
        return (
          ord.order_number.toLowerCase().includes(q) ||
          ord.customer_name.toLowerCase().includes(q) ||
          ord.items_summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeOrders, ordersSubTab, orderSearchQuery]);

  // Real-time synchronization with Customer Facing Display (cross-tab via BroadcastChannel & localStorage)
  useEffect(() => {
    const payload = {
      cart: cart.map(item => {
        const prod = products.find(p => p.id === item.product_id);
        return {
          ...item,
          image_url: prod?.image_url || '/images/dishes/vanilla-caramel-cake.jpg'
        };
      }),
      orderType,
      subtotal,
      discountAmount,
      appliedDiscount,
      pb1Tax: vatTax,
      grandTotal,
      selectedCustomer,
      tenant: tenant ? { name: tenant.name, logo_url: tenant.logo_url, logo_base64: tenant.logo_base64 } : null,
      branch: selectedBranch || activeCabang,
      currency,
      timestamp: Date.now()
    };
    try {
      localStorage.setItem('pos_customer_display_payload', JSON.stringify(payload));
      if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
        const bc = new BroadcastChannel('pos_customer_display');
        bc.postMessage(payload);
        bc.close();
      }
    } catch {
      // ignore
    }
  }, [cart, orderType, subtotal, discountAmount, appliedDiscount, vatTax, grandTotal, selectedCustomer, products, selectedBranch, tenant, currency, activeCabang]);

  // Save Cash Movement
  const handleSaveCashMovement = () => {
    const amt = parseFloat(cashFormAmount);
    if (!amt || amt <= 0) {
      alert('Masukkan nominal kas yang valid.');
      return;
    }
    const newRecord: CashMovementRecord = {
      id: `cm-${Date.now()}`,
      type: cashFormType,
      amount: amt,
      reference: cashFormRef || selectedCashReason || (cashFormType === 'in' ? 'MANUAL-IN' : 'MANUAL-OUT'),
      notes: cashFormNotes || undefined,
      timestamp: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    };
    setCashMovements(prev => [newRecord, ...prev]);
    setCashFormAmount('');
    setCashFormRef('');
    setCashFormNotes('');
    showToast(`Kas ${cashFormType === 'in' ? 'Masuk' : 'Keluar'} ${formatPrice(amt)} tersimpan!`);
  };

  // Place Order / Pay & Fire
  const handlePayAndFire = () => {
    if (cart.length === 0) {
      alert('Keranjang masih kosong. Pilih menu makanan terlebih dahulu.');
      return;
    }
    const ordNum = `#${Math.floor(100 + Math.random() * 900)}`;
    const newOrd: ActiveOrderRecord = {
      id: `ord-${Date.now()}`,
      order_number: ordNum,
      order_type: orderType,
      customer_name: selectedCustomer === 'Select Customer' ? 'Guest Customer' : selectedCustomer,
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      total: grandTotal,
      order_status: 'confirmed',
      payment_status: 'paid',
      items_summary: cart.map(c => `${c.quantity}x ${c.name}`).join(', ')
    };

    setActiveOrders(prev => [newOrd, ...prev]);
    setCurrentPrintOrder({ ...newOrd, isPaid: true, items: cart, grandTotal });
    setOrderPrintDialogOpen(true);
    setCart([]);
    showToast(`Order ${ordNum} berhasil dibuat & dibayar!`);
  };

  return (
    <div data-theme={theme} className={`${styles.sliderOverlay} ${theme === 'dark' ? 'dark' : ''} ${isClosing ? styles.sliderClosing : ''}`}>
      {/* ─────────────────────────────────────────────────────────── */}
      {/* TOP SYSTEM BAR */}
      {/* ─────────────────────────────────────────────────────────── */}
      <header className={styles.topNav}>
        <div className={styles.topLeft}>
          <button 
            type="button" 
            onClick={handleBack} 
            className={styles.backBtnIconOnly}
            title="Kembali ke Dashboard Resto"
          >
            <ChevronLeft size={20} strokeWidth={2.5} />
          </button>

          <div className={styles.brandingWrap}>
            {/* Organization / Brand Logo matching main header */}
            {tenant?.logo_base64 ? (
              <img src={tenant.logo_base64} alt="Logo" className={styles.tenantLogo} />
            ) : tenant?.logo_url ? (
              <img src={tenant.logo_url} alt="Logo" className={styles.tenantLogo} />
            ) : (
              <img 
                src={theme === 'dark' ? '/anvieo-dark.png' : '/anvieo-light.png'} 
                alt="Logo" 
                onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/anvieo.png'; }}
                className={styles.tenantLogo} 
              />
            )}

            {/* Organization Name + Wilayah • Cabang */}
            <div className={styles.tenantBranding}>
              <span className={styles.tenantName} suppressHydrationWarning>
                {mounted ? (tenant?.name || 'Grand Anvieo') : 'Grand Anvieo'}
              </span>
              <div className={styles.brandSubRow}>
                <span className={styles.brandSubText} style={{ fontWeight: 700 }} suppressHydrationWarning>
                  {mounted ? (activeWilayah || 'Wilayah Utama') : 'Wilayah Utama'}
                </span>
                {mounted && activeCabang ? (
                  <>
                    <span className={styles.brandSubDot}>•</span>
                    <span className={styles.brandSubText} style={{ fontWeight: 500 }} suppressHydrationWarning>
                      {activeCabang}
                    </span>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          <div className={styles.brandDivider} />

          {/* Header Dropdowns Group (Select2 searchable) */}
          <div className={styles.headerDropdownGroup}>
            <PosSelect2
              value={selectedBranch}
              onChange={handleBranchSelect}
              options={branchOptions}
              placeholder="Branch..."
              searchPlaceholder="Cari Cabang Resto..."
              minWidth={160}
            />

            <PosSelect2
              value={selectedCatalog}
              onChange={setSelectedCatalog}
              options={POS_CATALOGS}
              placeholder="Catalog..."
              searchPlaceholder="Cari Katalog Menu..."
              minWidth={160}
            />

            <PosSelect2
              value={selectedRegister}
              onChange={setSelectedRegister}
              options={POS_REGISTERS.map(reg => ({
                value: reg,
                label: reg,
                icon: <Monitor size={14} color="#ea580c" />
              }))}
              placeholder="Register..."
              searchPlaceholder="Cari Mesin Kasir..."
              minWidth={180}
            />
          </div>
        </div>

        <div className={styles.topRight}>
          {toastMessage && (
            <div className={styles.toastSuccess}>
              <CheckCircle2 size={13} />
              {toastMessage}
            </div>
          )}

          {/* Cart & Items Counter */}
          <div className={styles.cartCounterPill}>
            <span>
              <ShoppingBag size={13} style={{ display: 'inline', marginRight: 4, verticalAlign: '-2px' }} />
              {cart.reduce((a, b) => a + b.quantity, 0)} Items
            </span>
            {cart.length > 0 && (
              <button 
                type="button" 
                onClick={handleClearCart} 
                className={styles.cartClearBtn}
                title="Kosongkan seluruh keranjang"
              >
                Clear
              </button>
            )}
          </div>

          {/* Theme Toggle Button (Light/Dark Mode) */}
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
      {/* 3-COLUMN MAIN LAYOUT */}
      {/* ─────────────────────────────────────────────────────────── */}
      <div className={styles.contentMainThreeCols}>
        {/* ═══════════════════════════════════════════════════════════ */}
        {/* COLUMN 1: LEFT SIDE (MENU & CATEGORIES) */}
        {/* ═══════════════════════════════════════════════════════════ */}
        <section className={styles.colLeft}>
          {/* Search by Product Name */}
          <div className={styles.menuSearchBox}>
            <Search size={16} color="#94a3b8" />
            <input
              type="text"
              placeholder="Search Products..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className={styles.menuSearchInput}
            />
            {searchQuery && (
              <button 
                type="button" 
                onClick={() => setSearchQuery('')}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2 }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Categories Tab Row (Horizontal scrollable if many) */}
          <div className={styles.categoryScroll}>
            {CATEGORIES.map(cat => {
              const isActive = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`${styles.categoryCardBtn} ${isActive ? styles.categoryCardBtnActive : ''}`}
                >
                  <FlatCategoryIcon categoryId={cat.id} size={18} />
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>

          {/* Products List Grid (3 columns, vertical scroll only) */}
          <div className={styles.productGrid}>
            {filteredProducts.map(product => (
              <div 
                key={product.id} 
                className={styles.productCard}
                onClick={() => openProductCustomModal(product)}
              >
                <div className={styles.cardTopRow}>
                  <div className={styles.cardImgThumb}>
                    <img 
                      src={product.image_url} 
                      alt={product.name} 
                      className={styles.cardImgPhoto} 
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/dishes/muhammara-manakish.jpg';
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openProductCustomModal(product);
                    }}
                    className={styles.optionsBtn}
                    title="Atur Topping & Modifiers Tambahan"
                  >
                    <span>Options</span>
                    <Sliders size={11} />
                  </button>
                </div>

                <h4 className={styles.productTitle}>{product.name}</h4>

                <div className={styles.cardBottomRow}>
                  <div className={styles.priceCol}>
                    {product.original_price && (
                      <span className={styles.originalPrice}>
                        {formatPrice(product.original_price)}
                      </span>
                    )}
                    <span className={styles.currentPrice}>
                      {formatPrice(product.base_price)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openProductCustomModal(product);
                    }}
                    className={styles.addBtnCircle}
                    title="Kustomisasi & Tambah ke Keranjang"
                  >
                    <Plus size={16} strokeWidth={3} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════ */}
        {/* COLUMN 2: CENTER (PEMBAYARAN / CART & ORDERS) */}
        {/* ═══════════════════════════════════════════════════════════ */}
        <section className={styles.colCenter}>
          {/* Top Order Type Tabs: Takeaway, Pick-up, Drive-Thru, Pre-Order, Catering */}
          <div className={styles.centerOrderTypeTabs}>
            <button
              type="button"
              onClick={() => handleSelectOrderType('takeaway')}
              className={`${styles.centerTypeTabBtn} ${orderType === 'takeaway' ? styles.centerTypeTabBtnActive : ''}`}
            >
              <ShoppingBag size={14} />
              <span>Takeaway</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectOrderType('pickup')}
              className={`${styles.centerTypeTabBtn} ${orderType === 'pickup' ? styles.centerTypeTabBtnActive : ''}`}
            >
              <Package size={14} />
              <span>Pick-up</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectOrderType('drive_thru')}
              className={`${styles.centerTypeTabBtn} ${orderType === 'drive_thru' ? styles.centerTypeTabBtnActive : ''}`}
            >
              <Store size={14} />
              <span>Drive-Thru</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectOrderType('pre_order')}
              className={`${styles.centerTypeTabBtn} ${orderType === 'pre_order' ? styles.centerTypeTabBtnActive : ''}`}
            >
              <CalendarClock size={14} />
              <span>Pre-Order</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectOrderType('catering')}
              className={`${styles.centerTypeTabBtn} ${orderType === 'catering' ? styles.centerTypeTabBtnActive : ''}`}
            >
              <Users size={14} />
              <span>Catering</span>
            </button>
          </div>

          {/* Customer Selection Row (Matching Uploaded Image) */}
          <div className={styles.customerSelectContainer}>
            <div 
              className={styles.customerSelectRow}
              onClick={() => setIsCustomerDropdownOpen(prev => !prev)}
            >
              <div className={styles.customerSelectLeft}>
                <div className={styles.customerAvatarCircle}>
                  <User size={18} />
                </div>
                <div className={styles.customerSelectInfo}>
                  <span className={styles.customerLabel}>Customer</span>
                  <span className={styles.customerName}>{selectedCustomer}</span>
                </div>
              </div>
              <div className={styles.customerSelectRight}>
                <ChevronDown size={17} />
                <MoreVertical 
                  size={17} 
                  onClick={(e) => {
                    e.stopPropagation();
                    const cust = prompt('Ubah Nama / Nomor Pelanggan:', selectedCustomer);
                    if (cust && cust.trim()) setSelectedCustomer(cust.trim());
                  }} 
                />
              </div>
            </div>

            {/* Customer Dropdown Popover (Select2 searchable filter) */}
            {isCustomerDropdownOpen && (
              <div className={styles.customerDropdownMenu}>
                <div className={styles.posSelect2SearchWrap}>
                  <Search size={14} color="#94a3b8" />
                  <input
                    type="text"
                    placeholder="Cari pelanggan..."
                    value={customerSearchQuery}
                    onChange={e => setCustomerSearchQuery(e.target.value)}
                    className={styles.posSelect2SearchInput}
                    onClick={e => e.stopPropagation()}
                    autoFocus
                  />
                  {customerSearchQuery && (
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        setCustomerSearchQuery('');
                      }}
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8', display: 'flex' }}
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                <div style={{ maxHeight: 180, overflowY: 'auto' }}>
                  {filteredCustomers.map(cust => (
                    <div
                      key={cust}
                      onClick={() => {
                        setSelectedCustomer(cust);
                        setIsCustomerDropdownOpen(false);
                        setCustomerSearchQuery('');
                        showToast(`Pelanggan dipilih: ${cust}`);
                      }}
                      className={`${styles.customerDropdownItem} ${selectedCustomer === cust ? styles.customerDropdownItemActive : ''}`}
                    >
                      <span>{cust}</span>
                      {selectedCustomer === cust && <Check size={14} color="#ea580c" />}
                    </div>
                  ))}
                  {filteredCustomers.length === 0 && (
                    <div className={styles.posSelect2Empty}>
                      Pelanggan tidak ditemukan
                    </div>
                  )}
                </div>

                <div
                  onClick={() => {
                    setIsCustomerDropdownOpen(false);
                    setCustomerSearchQuery('');
                    const cust = prompt('Masukkan Nama & No Telp Pelanggan Baru:');
                    if (cust && cust.trim()) {
                      setSelectedCustomer(cust.trim());
                      showToast(`Pelanggan baru: ${cust.trim()}`);
                    }
                  }}
                  className={styles.customerDropdownItem}
                  style={{ borderTop: '1px solid #f1f5f9', color: '#ea580c', fontWeight: 700 }}
                >
                  <span>+ Tambah Pelanggan Baru</span>
                </div>
              </div>
            )}
          </div>

          {/* Cart Items List or Empty State (Scrollable) */}
          <div className={styles.centerCartList}>
            {cart.length === 0 ? (
              <div className={styles.emptyCartContainer}>
                <div className={styles.emptyBowlIcon}>
                  <Utensils size={26} />
                </div>
                <h4 className={styles.emptyCartTitle}>No Items in the Order</h4>
                <p className={styles.emptyCartSub}>Select dishes from the menu to start your order</p>
              </div>
            ) : (
              cart.map((item, idx) => {
                const prod = products.find(p => p.id === item.product_id);
                return (
                  <div key={`${item.product_id}-${idx}`} className={styles.cartCardItem}>
                    <div className={styles.cartProductThumbWrap}>
                      {prod?.image_url ? (
                        <img src={prod.image_url} alt={item.name} />
                      ) : (
                        <Cake size={24} color="#ea580c" />
                      )}
                    </div>

                    <div className={styles.cartCardCenter}>
                      <h4 className={styles.cartCardName}>{item.name}</h4>
                      
                      <button
                        type="button"
                        className={styles.btnEditOptions}
                        onClick={() => {
                          if (prod) openProductCustomModal(prod);
                        }}
                      >
                        <SlidersHorizontal size={12} color="#ea580c" />
                        <span>Edit options</span>
                      </button>

                      {item.selected_modifiers && item.selected_modifiers.length > 0 && (
                        <div className={styles.cartItemModifiers}>
                          {item.selected_modifiers.join(' · ')}
                        </div>
                      )}

                      <div className={styles.cartCardPriceUnit}>
                        {formatPrice(item.unit_price)} × {item.quantity}
                      </div>
                    </div>

                    <div className={styles.cartCardRight}>
                      <div className={styles.cartCardTotal}>
                        {formatPrice(item.total)}
                      </div>
                      <div className={styles.cartCardActionsRow}>
                        <div className={styles.cartStepperPill}>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(idx, -1)}
                            className={styles.cartStepperBtn}
                            title="Kurangi Qty"
                          >
                            <Minus size={13} strokeWidth={2.5} />
                          </button>
                          <span className={styles.cartStepperValue}>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(idx, 1)}
                            className={styles.cartStepperBtnPlus}
                            title="Tambah Qty"
                          >
                            <Plus size={13} strokeWidth={2.5} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveFromCart(idx)}
                          className={styles.cartTrashBtn}
                          title="Hapus Produk"
                        >
                          <Trash2 size={16} strokeWidth={1.8} />
                        </button>
                      </div>
                    </div>
                  </div>
              );
            })
            )}
          </div>

          {/* ═══════════════════════════════════════════════════════════ */}
          {/* STICKY BOTTOM SECTION FOR COLUMN 2 (Anchored at Bottom)   */}
          {/* ═══════════════════════════════════════════════════════════ */}
          <div className={styles.centerStickyBottomArea}>
            {/* Middle Buttons: Order Details & Discount/Voucher */}
            <div className={styles.centerMiddleActionRow}>
              <button 
                type="button" 
                className={styles.btnOrderDetails}
                onClick={() => setOrderDetailsModalOpen(true)}
              >
                <LayoutGrid size={15} />
                <span>Order Details</span>
              </button>

              <button 
                type="button" 
                className={`${styles.btnDiscountVoucher} ${appliedDiscount ? styles.btnDiscountVoucherActive : ''}`}
                onClick={() => {
                  setDiscountModalOpen(true);
                  setIsDiscountDropdownOpen(false);
                }}
              >
                <Ticket size={15} />
                <span>
                  {appliedDiscount ? `Diskon: ${appliedDiscount.name}` : 'Discount / Voucher'}
                </span>
                {appliedDiscount && (
                  <span className={styles.activeDiscountBadgeDot}>✓</span>
                )}
              </button>
            </div>

            {/* Summary Box */}
            <div className={styles.centerSummaryBox}>
              <div 
                className={styles.centerSubtotalRow} 
                onClick={() => setTaxExpanded(v => !v)}
                title="Klik untuk tampilkan / sembunyikan rincian pajak"
              >
                <span>
                  <FileText size={15} color="#64748b" /> Subtotal
                </span>
                <span>
                  {formatPrice(subtotal)}
                  {taxExpanded ? <ChevronUp size={15} color="#64748b" /> : <ChevronDown size={15} color="#64748b" />}
                </span>
              </div>

              {/* Applied Discount Row */}
              {appliedDiscount && discountAmount > 0 && (
                <div className={styles.summaryDiscountRow}>
                  <div className={styles.summaryDiscountLeft}>
                    <Tag size={14} color="#ea580c" />
                    <span>Diskon ({appliedDiscount.name})</span>
                    <button
                      type="button"
                      onClick={handleRemoveDiscount}
                      className={styles.btnRemoveDiscountSummary}
                      title="Hapus diskon"
                    >
                      <X size={12} />
                    </button>
                  </div>
                  <div className={styles.summaryDiscountAmount}>
                    -{formatPrice(discountAmount)}
                  </div>
                </div>
              )}

              {taxExpanded && (
                <div className={styles.summaryTaxRow}>
                  <div>
                    <div className={styles.taxTitle}>VAT 15%</div>
                    <div className={styles.taxSub}>Global tax · Added to price · 15%</div>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '13px' }}>
                    {formatPrice(vatTax)}
                  </div>
                </div>
              )}

              <hr className={styles.summaryDottedLine} />

              <div className={styles.centerTotalRow}>
                <span className={styles.centerTotalText}>Total</span>
                <span className={styles.centerTotalAmount}>{formatPrice(grandTotal)}</span>
              </div>
            </div>

            {/* Bottom Actions: Cancel/Hold, Send to Kitchen, Pay & Fire */}
            <div className={styles.centerBottomActionGrid}>
              <div className={styles.cancelHoldCol}>
                <button 
                  type="button" 
                  onClick={handleClearCart} 
                  className={styles.btnCancelOrder}
                  title="Batalkan seluruh pesanan saat ini"
                >
                  <Trash2 size={14} strokeWidth={1.8} />
                  <span>Cancel Order</span>
                </button>

                <button 
                  type="button" 
                  onClick={() => alert('Pesanan disimpan sementara dalam daftar antrean (Hold).')} 
                  className={styles.btnHoldOrder}
                  title="Tahan pesanan sementara"
                >
                  <Clock size={14} strokeWidth={1.8} />
                  <span>Hold Order</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (cart.length === 0) return alert('Keranjang masih kosong!');
                  alert('Pesanan dikirimkan langsung ke Kitchen Display System (KDS)!');
                  showToast('Dikirim ke Kitchen!');
                }}
                className={styles.btnSendToKitchen}
                title="Kirim pesanan ke KDS dapur tanpa pembayaran langsung"
              >
                <div className={styles.chefHatBadge}>
                  <ChefHat size={18} color="#f97316" strokeWidth={1.8} />
                </div>
                <span>Send to Kitchen</span>
              </button>

              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handlePayAndFire}
                className={styles.btnPayAndFire}
                title="Bayar dan proses pesanan langsung"
              >
                <div className={styles.flameBadge}>
                  <Flame size={20} color="#ffffff" fill="rgba(255,255,255,0.2)" strokeWidth={2} />
                </div>
                <span>Pay & Fire</span>
              </button>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════════════════ */}
        {/* COLUMN 3: RIGHT SIDE (TABEL / TABLES, ORDERS, CASH MOVEMENT) */}
        {/* ═══════════════════════════════════════════════════════════ */}
        <section className={styles.colRight}>
          {/* Top Tabs: Tables, Orders, Cash Movement */}
          <div className={styles.rightTabsRow}>
            <button
              type="button"
              onClick={() => setRightActiveTab('tables')}
              className={`${styles.rightTabBtn} ${rightActiveTab === 'tables' ? styles.rightTabBtnActive : ''}`}
            >
              <Table size={14} />
              <span>Tables</span>
            </button>

            <button
              type="button"
              onClick={() => setRightActiveTab('orders')}
              className={`${styles.rightTabBtn} ${rightActiveTab === 'orders' ? styles.rightTabBtnActive : ''}`}
            >
              <ClipboardList size={14} />
              <span>Orders</span>
            </button>

            <button
              type="button"
              onClick={() => setRightActiveTab('cash')}
              className={`${styles.rightTabBtn} ${rightActiveTab === 'cash' ? styles.rightTabBtnActive : ''}`}
            >
              <Wallet size={14} />
              <span>Cash Movement</span>
            </button>
          </div>

          {/* Middle Scrollable Content Container */}
          <div className={styles.rightScrollableContent}>
            {/* TAB 1: TABLES (Matching Image #1) */}
            {rightActiveTab === 'tables' && (
              <>
                {/* Toolbar: Zones, Filters, Layout toggle */}
                <div className={styles.tablesToolbar}>
                  <PosSelect2
                    value={selectedZone}
                    onChange={setSelectedZone}
                    options={[
                      { value: 'All Zones', label: 'All Zones' },
                      { value: 'Indoor Main', label: 'Indoor Main' },
                      { value: 'Terrace', label: 'Terrace' },
                      { value: 'Outdoor Garden', label: 'Outdoor Garden' },
                      { value: 'VIP Lounge', label: 'VIP Lounge' }
                    ]}
                    icon={<MapPin size={13} color="#ea580c" />}
                    placeholder="Zones..."
                    searchPlaceholder="Cari zona meja..."
                    minWidth={135}
                  />

                  <button 
                    type="button" 
                    className={styles.filterBtnPill}
                    onClick={() => setShowEmptyTableArea(v => !v)}
                    title="Toggle Tampilan Meja Kosong / Terisi"
                  >
                    <SlidersHorizontal size={13} />
                    <span>Filters</span>
                  </button>

                  <div className={styles.layoutTogglePill}>
                    <button 
                      type="button" 
                      onClick={() => setTableViewMode('grid')}
                      className={`${styles.layoutToggleBtn} ${tableViewMode === 'grid' ? styles.layoutToggleBtnActive : ''}`}
                      title="Grid View"
                    >
                      <Grid size={13} />
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setTableViewMode('list')}
                      className={`${styles.layoutToggleBtn} ${tableViewMode === 'list' ? styles.layoutToggleBtnActive : ''}`}
                      title="List View"
                    >
                      <List size={13} />
                    </button>
                  </div>
                </div>

                {/* Tables Display Area */}
                <div className={styles.tablesMainArea}>
                  {showEmptyTableArea ? (
                    <div className={styles.tableEmptyArea}>
                      <div className={styles.tableAlertCircleIcon}>
                        <AlertCircle size={28} strokeWidth={2} />
                      </div>
                      <h4 className={styles.tableEmptyTitle}>Your Table Area Is Empty</h4>
                      <p className={styles.tableEmptySub}>
                        You don't have any tables created yet. Start by adding tables so you can manage seating and dine-in service.
                      </p>
                    </div>
                  ) : (
                    <div className={tableViewMode === 'grid' ? styles.tablesGridDisplay : styles.ordersCardsList}>
                      {filteredTables.map(tbl => {
                        const statusClass = 
                          tbl.status === 'available' ? styles.tableStatusAvailable :
                          tbl.status === 'occupied' ? styles.tableStatusOccupied :
                          tbl.status === 'reserved' ? styles.tableStatusReserved :
                          tbl.status === 'cleaning' ? styles.tableStatusCleaning :
                          styles.tableStatusMerged;

                        return (
                          <div
                            key={tbl.id}
                            className={`${styles.tableMiniCard} ${statusClass}`}
                            onClick={() => setSelectedTableForDetail(tbl)}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontWeight: 900, fontSize: '15px' }}>{tbl.table_number}</span>
                              <span style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase' }}>
                                {tbl.status}
                              </span>
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748b', margin: '4px 0' }}>
                              <div>{tbl.zone}</div>
                              <div>{tbl.capacity} Pax · {tbl.waiter_name || 'No Waiter'}</div>
                              {tbl.current_order && (
                                <div style={{ fontWeight: 700, color: '#ea580c', marginTop: '2px' }}>
                                  {tbl.current_order.order_number} · {formatPrice(tbl.current_order.total)}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* TAB 2: ORDERS (Matching Image #2) */}
            {rightActiveTab === 'orders' && (
              <>
                {/* Sub-tabs: Active Orders vs Upcoming Orders */}
                <div className={styles.ordersSubTabsRow}>
                  <button
                    type="button"
                    onClick={() => setOrdersSubTab('active')}
                    className={`${styles.ordersSubTabBtn} ${ordersSubTab === 'active' ? styles.ordersSubTabBtnActive : ''}`}
                  >
                    <FileText size={15} color={ordersSubTab === 'active' ? '#ea580c' : '#64748b'} />
                    <span>Active Orders</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setOrdersSubTab('upcoming')}
                    className={`${styles.ordersSubTabBtn} ${ordersSubTab === 'upcoming' ? styles.ordersSubTabBtnActive : ''}`}
                  >
                    <Calendar size={15} color={ordersSubTab === 'upcoming' ? '#ea580c' : '#64748b'} />
                    <span>Upcoming Orders</span>
                  </button>
                </div>

                {/* Search & Filters Row */}
                <div className={styles.ordersSearchFilterRow}>
                  <div className={styles.ordersSearchInputWrap}>
                    <Search size={14} color="#94a3b8" />
                    <input
                      type="text"
                      placeholder="Search by order number.."
                      value={orderSearchQuery}
                      onChange={e => setOrderSearchQuery(e.target.value)}
                      className={styles.ordersSearchInput}
                    />
                  </div>

                  <button
                    type="button"
                    className={styles.filterBtnPill}
                    onClick={() => alert('Filter pesanan berdasarkan status & metode pembayaran')}
                  >
                    <SlidersHorizontal size={13} />
                    <span>Filters</span>
                  </button>
                </div>

                {/* Orders Cards List */}
                <div className={styles.ordersCardsList}>
                  {filteredOrders.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px 10px', color: '#94a3b8', fontSize: '13px' }}>
                      Tidak ada pesanan aktif saat ini.
                    </div>
                  ) : (
                    filteredOrders.map(ord => {
                      const isDelivery = ord.order_type === 'delivery';
                      const isTakeaway = ord.order_type === 'takeaway';

                      return (
                        <div key={ord.id} className={styles.orderCardItem}>
                          {/* Top Row: Type Box, Details (Time/Price, Title/Badges, Items) */}
                          <div className={styles.orderCardTopRow}>
                            <div className={styles.orderTypeBadgeBox}>
                              <div className={`${styles.orderTypeIconWrap} ${isDelivery ? styles.orderTypeDelivery : styles.orderTypeTakeaway}`}>
                                {isDelivery ? <Truck size={20} /> : <ShoppingBag size={20} />}
                              </div>
                              <span className={styles.orderTypeLabel}>
                                {isDelivery ? 'Delivery' : isTakeaway ? 'Takeaway' : ord.order_type === 'pickup' ? 'Pick-up' : 'Dine-In'}
                              </span>
                            </div>

                            <div className={styles.orderCardDetailsBlock}>
                              <div className={styles.orderCardRowOne}>
                                <span className={styles.orderCardTime}>{ord.time}</span>
                                <span className={styles.orderCardPrice}>{formatPrice(ord.total)}</span>
                              </div>
                              <div className={styles.orderCardRowTwo}>
                                <span className={styles.orderCardTitle}>
                                  {ord.order_number} - {ord.customer_name}
                                </span>
                                <div className={styles.orderCardBadges}>
                                  <span className={styles.badgeConfirmed}>
                                    <Check size={11} strokeWidth={3} /> Confirmed
                                  </span>
                                  <span className={ord.payment_status === 'paid' ? styles.badgePaid : styles.badgeUnpaid}>
                                    {ord.payment_status === 'paid' ? 'Paid' : 'Unpaid'}
                                  </span>
                                </div>
                              </div>
                              <div className={styles.orderCardItems}>{ord.items_summary}</div>
                            </div>
                          </div>

                          <hr className={styles.orderCardDivider} />

                          {/* Actions Row: Eye, Undo, Print, Prepare */}
                          <div className={styles.orderCardActionsRow}>
                            <div className={styles.orderCardLeftActions}>
                              <button
                                type="button"
                                className={styles.orderSquareBtn}
                                title="Detail Pesanan"
                                onClick={() => alert(`Detail Pesanan ${ord.order_number}:\nCustomer: ${ord.customer_name}\nItem: ${ord.items_summary}\nTotal: ${formatPrice(ord.total)}`)}
                              >
                                <Eye size={14} />
                              </button>
                              <button
                                type="button"
                                className={styles.orderSquareBtn}
                                title="Undo / Revert Pesanan"
                                onClick={() => alert(`Pengembalian/Undo pesanan ${ord.order_number}`)}
                              >
                                <RotateCcw size={14} />
                              </button>
                              <button
                                type="button"
                                className={styles.orderPrintBtn}
                                title="Cetak Dokumen Pesanan"
                                onClick={() => {
                                  setCurrentPrintOrder({ ...ord, isPaid: ord.payment_status === 'paid' });
                                  setOrderPrintDialogOpen(true);
                                }}
                              >
                                <Printer size={13} />
                                <span>Print</span>
                              </button>
                            </div>

                            <button
                              type="button"
                              className={styles.orderPrepareBtn}
                              onClick={() => {
                                showToast(`Pesanan ${ord.order_number} sedang disiapkan di dapur!`);
                              }}
                            >
                              <ChefHat size={14} />
                              <span>Prepare</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}

            {/* TAB 3: CASH MOVEMENT (Matching Image #3) */}
            {rightActiveTab === 'cash' && (
              <div className={styles.cashFormCard}>
                {/* Direction: In vs Out */}
                <div className={styles.cashFormRow}>
                  <label className={styles.cashFormLabel}>Direction</label>
                  <div className={styles.cashDirectionToggle}>
                    <button
                      type="button"
                      onClick={() => setCashFormType('in')}
                      className={`${styles.cashDirBtn} ${cashFormType === 'in' ? styles.cashDirBtnActive : ''}`}
                    >
                      <ArrowUp size={13} />
                      <span>In</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCashFormType('out')}
                      className={`${styles.cashDirBtn} ${cashFormType === 'out' ? styles.cashDirBtnActive : ''}`}
                    >
                      <ArrowDown size={13} />
                      <span>Out</span>
                    </button>
                  </div>
                </div>

                {/* Reason Quick Chips */}
                <div className={styles.cashFormRow}>
                  <label className={styles.cashFormLabel}>Reason</label>
                  <div className={styles.cashReasonsGrid}>
                    {[
                      { id: 'Pay-Out', label: 'Pay-Out', icon: ArrowUpDown },
                      { id: 'Tip-Out', label: 'Tip-Out', icon: UserCheck },
                      { id: 'Refund', label: 'Refund', icon: RotateCcw },
                      { id: 'Cash Drop', label: 'Cash Drop', icon: Landmark },
                      { id: 'Correction', label: 'Correction', icon: Pencil }
                    ].map(r => {
                      const IconComponent = r.icon;
                      const isSelected = selectedCashReason === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setSelectedCashReason(r.id)}
                          className={`${styles.cashReasonChip} ${isSelected ? styles.cashReasonChipActive : ''}`}
                        >
                          <IconComponent size={12} />
                          <span>{r.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Amount with Currency Suffix */}
                <div className={styles.cashFormRow}>
                  <label className={styles.cashFormLabel}>Amount ({currency === 'IDR' ? 'Rp' : currency})</label>
                  <div className={styles.cashAmountInputWrap}>
                    <input
                      type="number"
                      placeholder="0"
                      value={cashFormAmount}
                      onChange={e => setCashFormAmount(e.target.value)}
                      className={styles.cashAmountInput}
                    />
                    <span className={styles.cashAmountSuffix}>{currency === 'IDR' ? 'Rp' : currency}</span>
                  </div>
                </div>

                {/* Reference */}
                <div className={styles.cashFormRow}>
                  <label className={styles.cashFormLabel}>Reference</label>
                  <input
                    type="text"
                    placeholder=""
                    value={cashFormRef}
                    onChange={e => setCashFormRef(e.target.value)}
                    className={styles.cashTextInput}
                  />
                </div>

                {/* Notes */}
                <div className={styles.cashFormRow}>
                  <label className={styles.cashFormLabel}>Notes</label>
                  <textarea
                    rows={3}
                    placeholder=""
                    value={cashFormNotes}
                    onChange={e => setCashFormNotes(e.target.value)}
                    className={styles.cashTextarea}
                  />
                </div>

                <hr className={styles.cashFormDivider} />

                {/* Action Buttons: Cancel & Submit */}
                <div className={styles.cashFormActionsRow}>
                  <button
                    type="button"
                    onClick={() => {
                      setCashFormAmount('');
                      setCashFormRef('');
                      setCashFormNotes('');
                    }}
                    className={styles.cashCancelBtn}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveCashMovement}
                    className={styles.cashSubmitBtn}
                  >
                    <Check size={14} strokeWidth={2.5} />
                    <span>Submit</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ═══════════════════════════════════════════════════════════ */}
          {/* STICKY BOTTOM 2x2 ACTION CARDS (Anchored for ALL 3 Tabs)   */}
          {/* ═══════════════════════════════════════════════════════════ */}
          <div className={styles.tablesBottomCardsGrid}>
            <button 
              type="button"
              className={`${styles.bottomActionCard} ${styles.cardTableDetails}`}
              onClick={() => {
                if (filteredTables[0]) setSelectedTableForDetail(filteredTables[0]);
              }}
              title="Table Details"
            >
              <ClipboardList size={18} strokeWidth={1.8} />
              <span>Table details</span>
            </button>

            <button 
              type="button"
              className={`${styles.bottomActionCard} ${styles.cardAssignWaiter}`}
              onClick={() => {
                showToast('Buka penetapan pramusaji (Assign Waiter)');
              }}
              title="Assign Waiter"
            >
              <UserCheck size={18} strokeWidth={1.8} />
              <span>Assign Waiter</span>
            </button>

            <button 
              type="button"
              className={`${styles.bottomActionCard} ${styles.cardCashMovement}`}
              onClick={() => setRightActiveTab('cash')}
              title="Cash Movement"
            >
              <Wallet size={18} strokeWidth={1.8} />
              <span>Cash Movement</span>
            </button>

            <button 
              type="button"
              className={`${styles.bottomActionCard} ${styles.cardCustomerViewer}`}
              onClick={() => {
                window.open('/restaurant/customer-display', '_blank');
                showToast('Customer Display dibuka di tab baru!');
              }}
              title="Customer Viewer (Layar Pelanggan)"
            >
              <Monitor size={18} strokeWidth={1.8} />
              <span>Customer Viewer</span>
            </button>
          </div>
        </section>
      </div>

      {/* ─────────────────────────────────────────────────────────── */}
      {/* MODAL 1: TABLE DETAILS */}
      {/* ─────────────────────────────────────────────────────────── */}
      {selectedTableForDetail && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalDialog}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                <Table size={18} color="#ea580c" />
                Table Details — {selectedTableForDetail.table_number} ({selectedTableForDetail.status.toUpperCase()})
              </h3>
              <button 
                type="button" 
                onClick={() => setSelectedTableForDetail(null)}
                className={styles.modalCloseBtn}
              >
                &times;
              </button>
            </div>

            <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px', flex: 1, overflowY: 'auto' }}>
              <div className={styles.tableDetailGrid}>
                <div>
                  <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 600 }}>Floor</span>
                  <div style={{ fontWeight: 700 }}>{selectedTableForDetail.floor}</div>
                </div>
                <div>
                  <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 600 }}>Zone</span>
                  <div style={{ fontWeight: 700 }}>{selectedTableForDetail.zone}</div>
                </div>
                <div>
                  <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 600 }}>Capacity</span>
                  <div style={{ fontWeight: 700 }}>{selectedTableForDetail.capacity} Pax</div>
                </div>
                <div>
                  <span style={{ fontSize: '10.5px', color: '#64748b', fontWeight: 600 }}>Waiter</span>
                  <div style={{ fontWeight: 700 }}>{selectedTableForDetail.waiter_name || '-'}</div>
                </div>
              </div>

              {selectedTableForDetail.current_order ? (
                <div className={styles.tableDetailOrderBox}>
                  <div>
                    <div style={{ fontWeight: 800 }}>{selectedTableForDetail.current_order.order_number}</div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Time: {selectedTableForDetail.current_order.time}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, color: '#f97316' }}>{formatPrice(selectedTableForDetail.current_order.total)}</div>
                    <span style={{ fontSize: '10px', fontWeight: 700, color: '#dc2626' }}>
                      {selectedTableForDetail.current_order.payment_status.toUpperCase()}
                    </span>
                  </div>
                </div>
              ) : (
                <div style={{ padding: '14px', textAlign: 'center', color: '#94a3b8', fontSize: '12px' }}>
                  Tidak ada pesanan aktif pada meja ini saat ini.
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCustomer(`Table ${selectedTableForDetail.table_number}`);
                    setSelectedTableForDetail(null);
                    showToast(`Meja ${selectedTableForDetail.table_number} dipilih untuk order`);
                  }}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '6px',
                    border: 'none',
                    background: '#10b981',
                    color: '#ffffff',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Create Order for Table
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────── */}
      {/* MODAL 2: OPTIONS & MODIFIERS CUSTOMIZATION */}
      {/* ─────────────────────────────────────────────────────────── */}
      {/* ─────────────────────────────────────────────────────────── */}
      {/* MODAL 2: PRODUCT CUSTOMIZATION SPLIT MODAL (Images 1-4)     */}
      {/* ─────────────────────────────────────────────────────────── */}
      {customModalState.product && (
        <div 
          className={styles.productCustomModalOverlay} 
          onClick={() => setCustomModalState(prev => ({ ...prev, product: null }))}
        >
          <div className={styles.productCustomModalDialog} onClick={e => e.stopPropagation()}>
            {/* Left Photo Column */}
            <div className={styles.productCustomModalLeft}>
              <img 
                src={customModalState.product.image_url} 
                alt={customModalState.product.name} 
                className={styles.productCustomModalImg}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/images/dishes/muhammara-manakish.jpg';
                }}
              />
            </div>

            {/* Right Options Column */}
            <div className={styles.productCustomModalRight}>
              <div className={styles.productCustomHeader}>
                <div>
                  <h3 className={styles.productCustomTitle}>{customModalState.product.name}</h3>
                  <div className={styles.productCustomPriceRow}>
                    <span className={styles.productCustomPrice}>
                      {formatPrice(customModalState.product.base_price)}
                    </span>
                    {customModalState.product.original_price && (
                      <span className={styles.productCustomOriginalPrice}>
                        {formatPrice(customModalState.product.original_price)}
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setCustomModalState(prev => ({ ...prev, product: null }))}
                  className={styles.productCustomCloseBtn}
                  title="Tutup Modal"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Form Body */}
              <div className={styles.productCustomForm}>
                {/* 1. Dressing (Dropdown) - Image #1 */}
                {customModalState.product.customization?.dressings && (
                  <div className={styles.productCustomSection}>
                    <div className={styles.productCustomSectionHeader}>
                      <span className={styles.productCustomSectionLabel}>Dressing</span>
                      <span className={styles.productCustomSectionBadge}>Optional</span>
                    </div>
                    <PosSelect2
                      value={customModalState.dressing}
                      onChange={val => setCustomModalState(prev => ({ ...prev, dressing: val }))}
                      options={[
                        { value: '', label: 'Pilih Dressing (None)' },
                        ...customModalState.product.customization.dressings.map(d => ({ value: d, label: d }))
                      ]}
                      placeholder="Pilih Dressing..."
                      searchPlaceholder="Cari dressing..."
                      fullWidth
                    />
                  </div>
                )}

                {/* 2. Cooking Level (Radio Buttons / Pills) - Image #1 */}
                {customModalState.product.customization?.cooking_levels && (
                  <div className={styles.productCustomSection}>
                    <div className={styles.productCustomSectionHeader}>
                      <span className={styles.productCustomSectionLabel}>Cooking Level</span>
                      <span className={styles.productCustomSectionBadge}>Optional</span>
                    </div>
                    <div className={styles.productCustomRadioGrid}>
                      {customModalState.product.customization.cooking_levels.map(lvl => {
                        const isSelected = customModalState.cooking_level === lvl;
                        return (
                          <div
                            key={lvl}
                            onClick={() => setCustomModalState(prev => ({ ...prev, cooking_level: lvl }))}
                            className={`${styles.productCustomRadioPill} ${isSelected ? styles.productCustomRadioPillActive : ''}`}
                          >
                            <div className={`${styles.radioCircle} ${isSelected ? styles.radioCircleActive : ''}`}>
                              {isSelected && <div className={styles.radioDot} />}
                            </div>
                            <span>{lvl}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. Sauces (Checkboxes with optional price) - Image #2 */}
                {customModalState.product.customization?.sauces && (
                  <div className={styles.productCustomSection}>
                    <div className={styles.productCustomSectionHeader}>
                      <span className={styles.productCustomSectionLabel}>Sauce</span>
                      <span className={styles.productCustomSectionBadge}>Optional</span>
                    </div>
                    <div className={styles.productCustomCheckboxGrid}>
                      {customModalState.product.customization.sauces.map(s => {
                        const isChecked = customModalState.selected_sauces.includes(s.name);
                        return (
                          <div
                            key={s.name}
                            onClick={() => {
                              setCustomModalState(prev => ({
                                ...prev,
                                selected_sauces: isChecked
                                  ? prev.selected_sauces.filter(x => x !== s.name)
                                  : [...prev.selected_sauces, s.name]
                              }));
                            }}
                            className={`${styles.productCustomCheckboxCard} ${isChecked ? styles.productCustomCheckboxCardActive : ''}`}
                          >
                            <div className={`${styles.checkboxBox} ${isChecked ? styles.checkboxBoxActive : ''}`}>
                              {isChecked && <Check size={12} strokeWidth={3} />}
                            </div>
                            <span>
                              {s.name} {s.price > 0 && `(+${formatPrice(s.price)})`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 4. Cheese Type & Bread Type (Dropdowns side by side) - Image #2 */}
                {(customModalState.product.customization?.cheese_types || customModalState.product.customization?.bread_types) && (
                  <div className={styles.productCustomRow2Cols}>
                    {customModalState.product.customization?.cheese_types && (
                      <div className={styles.productCustomSection}>
                        <div className={styles.productCustomSectionHeader}>
                          <span className={styles.productCustomSectionLabel}>Cheese Type</span>
                          <span className={styles.productCustomSectionBadge}>Optional</span>
                        </div>
                        <PosSelect2
                          value={customModalState.cheese_type}
                          onChange={val => setCustomModalState(prev => ({ ...prev, cheese_type: val }))}
                          options={[
                            { value: '', label: 'Pilih Keju (None)' },
                            ...customModalState.product.customization.cheese_types.map(c => ({ value: c, label: c }))
                          ]}
                          placeholder="Pilih Keju..."
                          searchPlaceholder="Cari keju..."
                          fullWidth
                        />
                      </div>
                    )}

                    {customModalState.product.customization?.bread_types && (
                      <div className={styles.productCustomSection}>
                        <div className={styles.productCustomSectionHeader}>
                          <span className={styles.productCustomSectionLabel}>Bread Type</span>
                          <span className={`${styles.productCustomSectionBadge} ${styles.productCustomSectionBadgeRequired}`}>Required</span>
                        </div>
                        <PosSelect2
                          value={customModalState.bread_type}
                          onChange={val => setCustomModalState(prev => ({ ...prev, bread_type: val }))}
                          options={[
                            { value: '', label: 'Pilih Roti...' },
                            ...customModalState.product.customization.bread_types.map(b => ({ value: b, label: b }))
                          ]}
                          placeholder="Pilih Roti..."
                          searchPlaceholder="Cari jenis roti..."
                          fullWidth
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* 5. Sugar Level (Radio Buttons) - Image #2 */}
                {customModalState.product.customization?.sugar_levels && (
                  <div className={styles.productCustomSection}>
                    <div className={styles.productCustomSectionHeader}>
                      <span className={styles.productCustomSectionLabel}>Sugar Level</span>
                      <span className={styles.productCustomSectionBadge}>Optional</span>
                    </div>
                    <div className={styles.productCustomRadioGrid}>
                      {customModalState.product.customization.sugar_levels.map(s => {
                        const isSelected = customModalState.sugar_level === s;
                        return (
                          <div
                            key={s}
                            onClick={() => setCustomModalState(prev => ({ ...prev, sugar_level: s }))}
                            className={`${styles.productCustomRadioPill} ${isSelected ? styles.productCustomRadioPillActive : ''}`}
                          >
                            <div className={`${styles.radioCircle} ${isSelected ? styles.radioCircleActive : ''}`}>
                              {isSelected && <div className={styles.radioDot} />}
                            </div>
                            <span>{s}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 6. Ice Level (Radio Buttons) - Image #2 */}
                {customModalState.product.customization?.ice_levels && (
                  <div className={styles.productCustomSection}>
                    <div className={styles.productCustomSectionHeader}>
                      <span className={styles.productCustomSectionLabel}>Ice Level</span>
                      <span className={styles.productCustomSectionBadge}>Optional</span>
                    </div>
                    <div className={styles.productCustomRadioGrid}>
                      {customModalState.product.customization.ice_levels.map(i => {
                        const isSelected = customModalState.ice_level === i;
                        return (
                          <div
                            key={i}
                            onClick={() => setCustomModalState(prev => ({ ...prev, ice_level: i }))}
                            className={`${styles.productCustomRadioPill} ${isSelected ? styles.productCustomRadioPillActive : ''}`}
                          >
                            <div className={`${styles.radioCircle} ${isSelected ? styles.radioCircleActive : ''}`}>
                              {isSelected && <div className={styles.radioDot} />}
                            </div>
                            <span>{i}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 7. Spice Level (Radio Buttons) - Image #4 */}
                {customModalState.product.customization?.spice_levels && (
                  <div className={styles.productCustomSection}>
                    <div className={styles.productCustomSectionHeader}>
                      <span className={styles.productCustomSectionLabel}>Spice Level</span>
                      <span className={`${styles.productCustomSectionBadge} ${styles.productCustomSectionBadgeRequired}`}>Required</span>
                    </div>
                    <div className={styles.productCustomRadioGrid}>
                      {customModalState.product.customization.spice_levels.map(sp => {
                        const isSelected = customModalState.spice_level === sp;
                        return (
                          <div
                            key={sp}
                            onClick={() => setCustomModalState(prev => ({ ...prev, spice_level: sp }))}
                            className={`${styles.productCustomRadioPill} ${isSelected ? styles.productCustomRadioPillActive : ''}`}
                          >
                            <div className={`${styles.radioCircle} ${isSelected ? styles.radioCircleActive : ''}`}>
                              {isSelected && <div className={styles.radioDot} />}
                            </div>
                            <span>{sp}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 8. Side Choice & Pizza Cut (Dropdowns) - Image #4 */}
                {(customModalState.product.customization?.side_choices || customModalState.product.customization?.pizza_cuts) && (
                  <div className={styles.productCustomRow2Cols}>
                    {customModalState.product.customization?.side_choices && (
                      <div className={styles.productCustomSection}>
                        <div className={styles.productCustomSectionHeader}>
                          <span className={styles.productCustomSectionLabel}>Side Choice</span>
                          <span className={styles.productCustomSectionBadge}>Optional</span>
                        </div>
                        <PosSelect2
                          value={customModalState.side_choice}
                          onChange={val => setCustomModalState(prev => ({ ...prev, side_choice: val }))}
                          options={[
                            { value: '', label: 'Pilih Side (None)' },
                            ...customModalState.product.customization.side_choices.map(sc => ({ value: sc, label: sc }))
                          ]}
                          placeholder="Pilih Side..."
                          searchPlaceholder="Cari side dish..."
                          fullWidth
                        />
                      </div>
                    )}

                    {customModalState.product.customization?.pizza_cuts && (
                      <div className={styles.productCustomSection}>
                        <div className={styles.productCustomSectionHeader}>
                          <span className={styles.productCustomSectionLabel}>Pizza Cut</span>
                          <span className={styles.productCustomSectionBadge}>Optional</span>
                        </div>
                        <PosSelect2
                          value={customModalState.pizza_cut}
                          onChange={val => setCustomModalState(prev => ({ ...prev, pizza_cut: val }))}
                          options={[
                            { value: '', label: 'Pilih Potongan...' },
                            ...customModalState.product.customization.pizza_cuts.map(pc => ({ value: pc, label: pc }))
                          ]}
                          placeholder="Pilih Potongan..."
                          searchPlaceholder="Cari potongan pizza..."
                          fullWidth
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* 9. Toppings (Dropdown) - Image #4 */}
                {customModalState.product.customization?.toppings && (
                  <div className={styles.productCustomSection}>
                    <div className={styles.productCustomSectionHeader}>
                      <span className={styles.productCustomSectionLabel}>Toppings</span>
                      <span className={styles.productCustomSectionBadge}>Optional</span>
                    </div>
                    <PosSelect2
                      value={customModalState.toppings[0] || ''}
                      onChange={val => {
                        setCustomModalState(prev => ({
                          ...prev,
                          toppings: val ? [val] : []
                        }));
                      }}
                      options={[
                        { value: '', label: 'Pilih Topping (None)' },
                        ...customModalState.product.customization.toppings.map(t => ({ value: t, label: t }))
                      ]}
                      placeholder="Pilih Topping..."
                      searchPlaceholder="Cari topping..."
                      fullWidth
                    />
                  </div>
                )}

                {/* 10. Name on Cup / Cake (Text Input) - Image #3 */}
                {customModalState.product.customization?.name_on_item && (
                  <div className={styles.productCustomSection}>
                    <div className={styles.productCustomSectionHeader}>
                      <span className={styles.productCustomSectionLabel}>Name on Cup / Cake</span>
                      <span className={styles.productCustomSectionBadge}>Optional</span>
                    </div>
                    <input
                      type="text"
                      placeholder="e.g. Sarah / Special Note"
                      value={customModalState.name_on_item}
                      onChange={e => setCustomModalState(prev => ({ ...prev, name_on_item: e.target.value }))}
                      className={styles.productCustomInput}
                    />
                  </div>
                )}

                {/* 11. Pickup Time (Time Input) - Image #1 */}
                {customModalState.product.customization?.pickup_time && (
                  <div className={styles.productCustomSection}>
                    <div className={styles.productCustomSectionHeader}>
                      <span className={styles.productCustomSectionLabel}>Pickup Time</span>
                      <span className={styles.productCustomSectionBadge}>Optional</span>
                    </div>
                    <div className={styles.pickupTimeInputWrapper}>
                      <Clock size={16} className={styles.pickupTimeIcon} />
                      <input
                        type="time"
                        value={customModalState.pickup_time}
                        onChange={e => setCustomModalState(prev => ({ ...prev, pickup_time: e.target.value }))}
                        className={styles.productCustomTimeInput}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Actions: Cancel & Add to Cart */}
              <div className={styles.productCustomFooter}>
                <button
                  type="button"
                  onClick={() => setCustomModalState(prev => ({ ...prev, product: null }))}
                  className={styles.btnModalCancel}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCustomModal}
                  className={styles.btnModalAddToCart}
                >
                  <ShoppingCart size={16} />
                  <span>Add to Cart</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────── */}
      {/* MODAL 3: ORDER PRINTING DIALOG */}
      {/* ─────────────────────────────────────────────────────────── */}
      {orderPrintDialogOpen && currentPrintOrder && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalDialog} style={{ maxWidth: '480px' }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>
                <Printer size={18} color="#ea580c" />
                Print Order Documents — {currentPrintOrder.order_number}
              </h3>
              <button 
                type="button" 
                onClick={() => setOrderPrintDialogOpen(false)}
                className={styles.modalCloseBtn}
              >
                &times;
              </button>
            </div>

            <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '12px', flex: 1, overflowY: 'auto' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {/* Bill */}
                <div 
                  onClick={() => setPrintDocSelection('bill')}
                  className={`${styles.printDocOption} ${printDocSelection === 'bill' ? styles.printDocOptionActive : ''}`}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '13px' }}>Bill (Guest Check)</div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Struk tagihan sementara untuk tamu</div>
                  </div>
                  {printDocSelection === 'bill' && <Check size={16} color="#ea580c" />}
                </div>

                {/* Invoice */}
                <div 
                  onClick={() => setPrintDocSelection('invoice')}
                  className={`${styles.printDocOption} ${printDocSelection === 'invoice' ? styles.printDocOptionActive : ''}`}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '13px' }}>Invoice (Official Receipt)</div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Faktur pembayaran lunas resmi</div>
                  </div>
                  {printDocSelection === 'invoice' && <Check size={16} color="#ea580c" />}
                </div>

                {/* Waiter Copy */}
                <div 
                  onClick={() => setPrintDocSelection('waiter')}
                  className={`${styles.printDocOption} ${printDocSelection === 'waiter' ? styles.printDocOptionActive : ''}`}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '13px' }}>Waiter Copy</div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Salinan nota untuk pramusaji & runners</div>
                  </div>
                  {printDocSelection === 'waiter' && <Check size={16} color="#ea580c" />}
                </div>

                {/* Kitchen Tickets */}
                <div 
                  onClick={() => setPrintDocSelection('kitchen')}
                  className={`${styles.printDocOption} ${printDocSelection === 'kitchen' ? styles.printDocOptionActive : ''}`}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '13px' }}>Kitchen Tickets</div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Tiket masak cetak thermal untuk koki dapur</div>
                  </div>
                  {printDocSelection === 'kitchen' && <Check size={16} color="#ea580c" />}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    alert(`Preview print dokumen ${printDocSelection.toUpperCase()} dibuka.`);
                    setOrderPrintDialogOpen(false);
                  }}
                  className={styles.previewPrintBtn}
                >
                  Preview Print
                </button>
                <button
                  type="button"
                  onClick={() => {
                    alert(`Mengirim dokumen ${printDocSelection.toUpperCase()} ke Printer Agen (Qintrix).`);
                    setOrderPrintDialogOpen(false);
                  }}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#f97316',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  Direct Print
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────── */}
      {/* MODAL: ORDER DETAILS (Matching Image #1)                    */}
      {/* ─────────────────────────────────────────────────────────── */}
      {orderDetailsModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setOrderDetailsModalOpen(false)}>
          <div className={styles.orderDetailsDialog} onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className={styles.orderDetailsHeader}>
              <div className={styles.orderDetailsHeaderLeft}>
                <div className={styles.orderDetailsIconBadge}>
                  <LayoutGrid size={18} color="#ea580c" />
                </div>
                <div>
                  <h3 className={styles.orderDetailsTitle}>Order Details</h3>
                  <span className={styles.orderDetailsSubtitle}>
                    {orderType === 'drive_thru' ? 'Drive-Thru' :
                     orderType === 'pre_order' ? 'Pre-Order' :
                     orderType === 'catering' ? 'Catering' :
                     orderType === 'pickup' ? 'Pick-up' : 'Takeaway'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOrderDetailsModalOpen(false)}
                className={styles.orderDetailsCloseBtn}
                title="Tutup dialog"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body Fields */}
            <div className={styles.orderDetailsBody}>
              {/* Drive-Thru specific fields */}
              {orderType === 'drive_thru' && (
                <>
                  <div className={styles.dialogFieldGroupFloating}>
                    <span className={styles.dialogFloatingLabelCut}>Car Plate</span>
                    <input
                      type="text"
                      placeholder="e.g. B 1234 XYZ"
                      value={carPlate}
                      onChange={e => setCarPlate(e.target.value)}
                      className={styles.dialogInputField}
                    />
                  </div>

                  <div className={styles.dialogFieldGroupFloating}>
                    <span className={styles.dialogFloatingLabelCut}>Car Description</span>
                    <input
                      type="text"
                      placeholder="e.g. Silver Toyota Innova"
                      value={carDescription}
                      onChange={e => setCarDescription(e.target.value)}
                      className={styles.dialogInputField}
                    />
                  </div>
                </>
              )}

              {/* Scheduled At (Image #1) */}
              <div className={styles.dialogFieldGroupFloating}>
                <span className={styles.dialogFloatingLabelCut}>Scheduled At</span>
                <div className={styles.dialogInputWithIconWrap}>
                  <Calendar size={16} color="#64748b" />
                  <input
                    type="text"
                    value={scheduledAt}
                    onChange={e => setScheduledAt(e.target.value)}
                    className={styles.dialogInputWithIcon}
                  />
                </div>
              </div>

              {/* Notes (Image #1) */}
              <div className={styles.dialogFieldGroupFloating}>
                <span className={styles.dialogFloatingLabelCut}>Notes</span>
                <textarea
                  rows={3}
                  value={orderNotes}
                  onChange={e => setOrderNotes(e.target.value)}
                  className={styles.dialogTextareaField}
                  placeholder="Catatan pesanan / instruksi khusus..."
                />
              </div>

              {/* Guest Count (Image #1) */}
              <div className={styles.dialogFieldGroupFloating}>
                <span className={styles.dialogFloatingLabelCut}>Guest count</span>
                <div className={styles.dialogInputWithIconWrap}>
                  <User size={16} color="#64748b" />
                  <input
                    type="number"
                    min={1}
                    value={guestCount}
                    onChange={e => setGuestCount(Math.max(1, parseInt(e.target.value) || 1))}
                    className={styles.dialogInputWithIcon}
                  />
                </div>
              </div>
            </div>

            {/* Footer (Image #1) */}
            <div className={styles.orderDetailsFooter}>
              <button
                type="button"
                onClick={() => {
                  setOrderDetailsModalOpen(false);
                  showToast('Rincian pesanan tersimpan!');
                }}
                className={styles.orderDetailsSubmitBtn}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────── */}
      {/* MODAL: DISCOUNT / VOUCHER (Matching Images #2, #3, #4)      */}
      {/* ─────────────────────────────────────────────────────────── */}
      {discountModalOpen && (
        <div className={styles.modalOverlay} onClick={() => {
          setDiscountModalOpen(false);
          setIsDiscountDropdownOpen(false);
        }}>
          <div className={styles.discountDialog} onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className={styles.discountHeader}>
              <div className={styles.discountHeaderLeft}>
                <div className={styles.discountHeaderBadge}>
                  <Ticket size={20} color="#ea580c" />
                </div>
                <div>
                  <h3 className={styles.discountTitle}>Discount / Voucher</h3>
                  <span className={styles.discountSubtitle}>
                    Order Summary · {formatPrice(grandTotal)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDiscountModalOpen(false);
                  setIsDiscountDropdownOpen(false);
                }}
                className={styles.discountCloseBtn}
                title="Tutup dialog"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className={styles.discountBody}>
              {/* Segmented Tabs (Discount vs Voucher) */}
              <div className={styles.discountSegmentedTabs}>
                <button
                  type="button"
                  onClick={() => {
                    setDiscountActiveTab('discount');
                    setIsDiscountDropdownOpen(false);
                  }}
                  className={`${styles.discountTabBtn} ${discountActiveTab === 'discount' ? styles.discountTabBtnActive : ''}`}
                >
                  <ShoppingBag size={17} />
                  <span>Discount</span>
                  {discountActiveTab === 'discount' && (
                    <span className={styles.tabActiveCheckCircle}>
                      <Check size={11} strokeWidth={3} color="#ffffff" />
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDiscountActiveTab('voucher');
                    setIsDiscountDropdownOpen(false);
                  }}
                  className={`${styles.discountTabBtn} ${discountActiveTab === 'voucher' ? styles.discountTabBtnActive : ''}`}
                >
                  <Ticket size={17} />
                  <span>Voucher</span>
                  {discountActiveTab === 'voucher' && (
                    <span className={styles.tabActiveCheckCircle}>
                      <Check size={11} strokeWidth={3} color="#ffffff" />
                    </span>
                  )}
                </button>
              </div>

              {/* TAB 1: DISCOUNT (Images #2 & #4) */}
              {discountActiveTab === 'discount' && (
                <div className={styles.discountFieldWrap}>
                  <div
                    className={`${styles.discountDropdownTrigger} ${isDiscountDropdownOpen ? styles.discountDropdownTriggerOpen : ''}`}
                    onClick={() => {
                      setIsDiscountDropdownOpen(prev => !prev);
                      setDiscountSearchQuery('');
                    }}
                  >
                    <span className={styles.dialogFloatingLabelCut}>Discount</span>
                    <div className={styles.discountTriggerLeft}>
                      <ShoppingBag size={17} color={isDiscountDropdownOpen ? '#ea580c' : '#64748b'} />
                      <span className={styles.discountTriggerText}>
                        {AVAILABLE_DISCOUNTS.find(d => d.id === selectedDiscountId)?.label || 'Pilih Diskon...'}
                      </span>
                    </div>
                    {isDiscountDropdownOpen ? (
                      <ChevronUp size={18} color="#ea580c" />
                    ) : (
                      <ChevronDown size={18} color="#64748b" />
                    )}
                  </div>

                  {/* Dropdown Menu List (Select2 searchable filter) */}
                  {isDiscountDropdownOpen && (
                    <div className={styles.discountDropdownMenu}>
                      <div className={styles.posSelect2SearchWrap}>
                        <Search size={14} color="#94a3b8" />
                        <input
                          type="text"
                          placeholder="Cari promo diskon..."
                          value={discountSearchQuery}
                          onChange={e => setDiscountSearchQuery(e.target.value)}
                          className={styles.posSelect2SearchInput}
                          onClick={e => e.stopPropagation()}
                          autoFocus
                        />
                        {discountSearchQuery && (
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              setDiscountSearchQuery('');
                            }}
                            style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#94a3b8', display: 'flex' }}
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>

                      <div style={{ maxHeight: 180, overflowY: 'auto' }}>
                        {filteredDiscounts.map(d => {
                          const isSelected = selectedDiscountId === d.id;
                          return (
                            <div
                              key={d.id}
                              onClick={() => {
                                setSelectedDiscountId(d.id);
                                setIsDiscountDropdownOpen(false);
                                setDiscountSearchQuery('');
                              }}
                              className={`${styles.discountDropdownItem} ${isSelected ? styles.discountDropdownItemActive : ''}`}
                            >
                              <span>{d.label}</span>
                              {isSelected && <Check size={15} color="#ea580c" strokeWidth={2.5} />}
                            </div>
                          );
                        })}
                        {filteredDiscounts.length === 0 && (
                          <div className={styles.posSelect2Empty}>
                            Promo diskon tidak ditemukan
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: VOUCHER (Image #3) */}
              {discountActiveTab === 'voucher' && (
                <div className={styles.voucherFieldWrap}>
                  <div className={styles.voucherInputBox}>
                    <Ticket size={17} color="#64748b" />
                    <input
                      type="text"
                      placeholder="Enter voucher code"
                      value={voucherCodeInput}
                      onChange={e => setVoucherCodeInput(e.target.value)}
                      className={styles.voucherInput}
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleApplyDiscountOrVoucher();
                      }}
                    />
                  </div>
                  <div className={styles.voucherHint}>
                    Kode voucher aktif: <strong>FORKIVA10</strong> (10%), <strong>ANVIEO25</strong> (Rp 25.000), <strong>HEMAT50</strong> (Rp 50.000), <strong>WELCOME</strong> (15%)
                  </div>
                </div>
              )}
            </div>

            {/* Footer: Full-Width Apply Button */}
            <div className={styles.discountFooter}>
              <button
                type="button"
                onClick={handleApplyDiscountOrVoucher}
                className={styles.btnApplyDiscount}
              >
                <Check size={18} strokeWidth={2.5} />
                <span>Apply</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
