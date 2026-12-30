import React from 'react';
import {
  Activity, AlarmClockPlus, AlertCircle, Armchair, ArrowDownRight, ArrowLeftRight, ArrowRightLeft, ArrowUpRight,
  Award, BadgeCheck, BadgeDollarSign, BadgePercent, Banknote, BarChart2, BarChart3, Barcode, Bed, BedDouble,
  BedSingle, Bell, Blocks, Bolt, BookOpen, BookOpenCheck, BookUser, Box, Boxes, Briefcase, Brush, Building,
  Building2, Cake, Calculator, Calendar, CalendarCheck, CalendarClock, CalendarHeart, CalendarOff,
  CalendarRange, Car, Carrot, ChartArea, ChartBar, ChartColumn, ChartGantt, ChartLine,
  ChartNoAxesColumnDecreasing, ChartNoAxesCombined, ChartPie, ChartSpline, CheckSquare, ChefHat,
  CircleDollarSign, CirclePlus, CircleUser, ClipboardCheck, ClipboardList, Clock, CloudSun, Cog, Coins,
  Component, ConciergeBell, Construction, Contact, CreditCard, Database, DollarSign, DoorOpen, Dumbbell,
  Ellipsis, File, FileChartColumn, FileCheck, FileClock, FileSearch, FileSpreadsheet, FileText, FileUser, Files,
  Fingerprint, Flame, FlaskConical, Flower2, FolderClock, FolderCog, FolderKanban, FolderOpen, FolderTree,
  Forklift, Funnel, Gauge, Gift, GitBranch, GitFork, GlassWater, Globe, GraduationCap, Grid2x2, Hammer,
  HandCoins, HandHeart, Handshake, Heart, HeartHandshake, HelpCircle, History, Hotel, IdCard, KeyRound,
  Landmark, Layers, LayoutDashboard, LayoutGrid, Leaf, Library, List, ListChecks, ListOrdered, ListTodo,
  ListTree, Lock, LockKeyhole, LogIn, LogOut, Mail, Map, MapPin, MapPinned, Megaphone, Monitor, MonitorCog,
  Moon, MoonStar, Network, NotebookPen, Package, PackageCheck, PackageMinus, PanelsTopLeft, PartyPopper,
  PencilRuler, PieChart, PiggyBank, Presentation, Printer, Puzzle, QrCode, Receipt, ReceiptText, RefreshCw,
  Repeat, RotateCcw, Scale, ScrollText, Search, Settings, Shapes, Shield, ShieldAlert, ShieldCheck, ShieldX,
  Shirt, ShoppingBag, ShoppingBasket, ShoppingCart, Signature, Siren, Sliders, SlidersHorizontal, Smartphone,
  Smile, Sparkles, Sprout, SquareKanban, Stamp, Star, Store, Tag, Tags, Target, Ticket, Timer, ToggleRight,
  TreePalm, TrendingDown, TrendingUp, Trophy, Truck, Upload, UserCheck, UserCog, UserRoundCog, UserPlus, UserSearch, Users,
  UsersRound, Utensils, Wallet, Warehouse, WashingMachine, Waypoints, Webhook, Weight, Wine, Workflow, Wrench,
  Zap,
} from 'lucide-react';

// Semua ikon yang boleh dipakai di `icon` pada manifest.json backend. Ikon baru harus ditambahkan di sini juga.
const ICONS = {
  Activity, AlarmClockPlus, AlertCircle, Armchair, ArrowDownRight, ArrowLeftRight, ArrowRightLeft, ArrowUpRight,
  Award, BadgeCheck, BadgeDollarSign, BadgePercent, Banknote, BarChart2, BarChart3, Barcode, Bed, BedDouble,
  BedSingle, Bell, Blocks, Bolt, BookOpen, BookOpenCheck, BookUser, Box, Boxes, Briefcase, Brush, Building,
  Building2, Cake, Calculator, Calendar, CalendarCheck, CalendarClock, CalendarHeart, CalendarOff,
  CalendarRange, Car, Carrot, ChartArea, ChartBar, ChartColumn, ChartGantt, ChartLine,
  ChartNoAxesColumnDecreasing, ChartNoAxesCombined, ChartPie, ChartSpline, CheckSquare, ChefHat,
  CircleDollarSign, CirclePlus, CircleUser, ClipboardCheck, ClipboardList, Clock, CloudSun, Cog, Coins,
  Component, ConciergeBell, Construction, Contact, CreditCard, Database, DollarSign, DoorOpen, Dumbbell,
  Ellipsis, File, FileChartColumn, FileCheck, FileClock, FileSearch, FileSpreadsheet, FileText, FileUser, Files,
  Fingerprint, Flame, FlaskConical, Flower2, FolderClock, FolderCog, FolderKanban, FolderOpen, FolderTree,
  Forklift, Funnel, Gauge, Gift, GitBranch, GitFork, GlassWater, Globe, GraduationCap, Grid2x2, Hammer,
  HandCoins, HandHeart, Handshake, Heart, HeartHandshake, HelpCircle, History, Hotel, IdCard, KeyRound,
  Landmark, Layers, LayoutDashboard, LayoutGrid, Leaf, Library, List, ListChecks, ListOrdered, ListTodo,
  ListTree, Lock, LockKeyhole, LogIn, LogOut, Mail, Map, MapPin, MapPinned, Megaphone, Monitor, MonitorCog,
  Moon, MoonStar, Network, NotebookPen, Package, PackageCheck, PackageMinus, PanelsTopLeft, PartyPopper,
  PencilRuler, PieChart, PiggyBank, Presentation, Printer, Puzzle, QrCode, Receipt, ReceiptText, RefreshCw,
  Repeat, RotateCcw, Scale, ScrollText, Search, Settings, Shapes, Shield, ShieldAlert, ShieldCheck, ShieldX,
  Shirt, ShoppingBag, ShoppingBasket, ShoppingCart, Signature, Siren, Sliders, SlidersHorizontal, Smartphone,
  Smile, Sparkles, Sprout, SquareKanban, Stamp, Star, Store, Tag, Tags, Target, Ticket, Timer, ToggleRight,
  TreePalm, TrendingDown, TrendingUp, Trophy, Truck, Upload, UserCheck, UserCog, UserRoundCog, UserPlus, UserSearch, Users,
  UsersRound, Utensils, Wallet, Warehouse, WashingMachine, Waypoints, Webhook, Weight, Wine, Workflow, Wrench,
  Zap,
};

// Warna di tema gelap, bergiliran menurut urutan ikon supaya ikon yang berdekatan mudah dibedakan.
const DARK_COLORS = [
  '#60a5fa', '#fb923c', '#22d3ee', '#34d399', '#a78bfa', '#f472b6', '#2dd4bf', '#f87171', '#a3e635', '#fbbf24', '#818cf8', '#38bdf8',
];
const names = Object.keys(ICONS);

export const menuIconDarkColor = (name?: string): string | undefined => {
  const index = name ? names.indexOf(name) : -1;
  return index < 0 ? undefined : DARK_COLORS[index % DARK_COLORS.length];
};

export function MenuIcon({ name, size = 15, color }: { name?: string; size?: number; color?: string }) {
  const Icon = (name && ICONS[name as keyof typeof ICONS]) || Box;
  return <Icon size={size} color={color} />;
}
