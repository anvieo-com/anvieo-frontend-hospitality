# Anvieo ERP Frontend

Dua aplikasi Next.js 16 yang membentuk frontend ekosistem SaaS ERP Anvieo.
Royal Heritage Hotel & Resort Wilayah Bali • Cabang Ubud
## Overview

| Aplikasi | Port | Backend | Deskripsi |
|---|---|---|---|
| admin-portal | 3000 | `127.0.0.1:8001` | Super admin console |
| subscriber-portal | 3001 | `127.0.0.1:8001` | Tenant ERP workspace |

## Tech Stack

| Category | Teknologi |
|---|---|
| Framework | Next.js 16.x (App Router) |
| Language | TypeScript 5.x (strict) |
| UI Library | React 19.x |
| Styling | Tailwind CSS v4 + CSS Modules |
| Icons | lucide-react |
| State | React Context API |
| Routing | File-system based (App Router) |

### Subscriber Portal Tambahan

| Category | Teknologi |
|---|---|
| Maps | Leaflet + react-leaflet |
| Flow Charts | @xyflow/react + dagre |
| Select | react-select |

## Struktur Folder

```
frontend/
├── admin-portal/
│   ├── .env.local              # Environment config
│   ├── next.config.ts          # API proxy config
│   ├── package.json
│   ├── src/
│   │   ├── app/                # Halaman (App Router)
│   │   ├── components/         # Komponen UI
│   │   ├── hooks/              # Custom hooks
│   │   └── lib/                # Utilities (api, auth, cookies)
│   └── public/                 # Static assets
│
└── subscriber-portal/
    ├── .env.local              # Environment config
    ├── next.config.ts          # API proxy config
    ├── package.json
    ├── src/
    │   ├── app/                # Halaman (App Router)
    │   ├── components/         # Komponen UI
    │   ├── hooks/              # Custom hooks
    │   └── lib/                # Utilities (api, cookies)
    └── public/                 # Static assets
```

---

## Admin Portal (port 3000)

Console untuk super admin mengelola seluruh platform Anvieo ERP.

### Setup

```bash
cd frontend/admin-portal
npm install
npm run dev
```

Buka `http://localhost:3000`

### Pages

| Route | Deskripsi |
|---|---|
| `/` | Dashboard — KPI tenants, modul aktif, revenue, grafik |
| `/login` | Admin login (superuser only) |
| `/tenants` | Tenant management — CRUD, subscription, module toggle |
| `/tenants/create` | Tenant creation wizard (5 langkah) |
| `/users` | System user management |
| `/roles` | Role/permission management |
| `/marketplace` | Module marketplace — upload, download, pricing |
| `/audit` | Security audit trail |

### Components

- `AppShell.tsx` — Main layout (header + sidebar + content)
- `LayoutProvider.tsx` — Context provider (sidebar, fullscreen, offline state)
- `ContentWrapper.tsx` — Auth guard wrapper
- `Sidebar.tsx` — Static menu sidebar
- `Footer.tsx` — Footer component

### API Proxy

Admin portal mem-proxy requests ke backend:

```
/api/backend/:path* → http://127.0.0.1:8001/api/v1/:path*
```

### Key Features

- **Tenant Management:** CRUD tenants, edit drawer (info + security + module toggles)
- **Tenant Wizard:** 5-step creation (Org info, Admin account, Plan, Confirm, Success)
- **Marketplace:** Module lifecycle — upload ZIP, download, toggle, pricing
- **Audit Trail:** Immutable log viewer with action badges

---

## Subscriber Portal (port 3001)

Tenant-facing ERP workspace untuk end users / business operators.

### Setup

```bash
cd frontend/subscriber-portal
npm install
npm run dev
```

Buka `http://localhost:3001`

### Pages

| Route | Deskripsi |
|---|---|
| `/login` | Login dengan 3D canvas wave animation |
| `/dashboard` | Performance dashboard — sales, branch, personal stats |
| `/settings/branches` | Branch management + Leaflet map |
| `/settings/users` | User management |
| `/settings/groups` | Group management |
| `/settings/profile` | Profile settings |
| `/settings/wilayah` | Region/Wilayah management |
| `/settings/audit` | Audit logs |
| `/settings/org-chart` | Org chart (ReactFlow + dagre) |
| `/settings/login-monitoring` | Login monitoring |
| `/settings/menu-position` | Menu position config |
| `/inventory/master/brands` | Brand master data |
| `/inventory/master/categories` | Category master data |
| `/inventory/master/categories-m` | Category (M) master data |
| `/inventory/master/models` | Model master data |
| `/inventory/master/jasa` | Service/Jasa master data |
| `/hcm/master/holidays` | Holiday master data |
| `/api/tiles/[z]/[x]/[y]` | Map tile proxy (OSM) |

### Components

- `AppShell.tsx` — Full app shell dengan branch selector
- `LayoutProvider.tsx` — Complex context (toasts, confirm, login requests, WebSocket)
- `ContentWrapper.tsx` — Auth guard
- `Sidebar.tsx` — Dynamic menu dari API
- `NotificationCenter/` — Bell + module switcher
- `NotificationProvider.tsx` — WebSocket-based notifications
- `ToastProvider.tsx` — Toast notification system
- `BranchMap.tsx` — Leaflet map untuk branch location

### API Proxy

Subscriber portal mem-proxy requests ke backend:

```
/api/v1/:path* → http://127.0.0.1:8001/api/v1/:path*
```

### Key Features

- **Dynamic Menu:** Sidebar dimuat dari API (`/workspace/config`), tenant bisa customize
- **Concurrent Session Control:** Login dari device lain muncul notifikasi approve/deny
- **Module Route Guard:** Cek `tenant.active_modules` — block akses ke modul non-aktif
- **WebSocket Notifications:** Real-time notifications via WebSocket
- **Server Offline Detection:** Auto-detect backend down, tampilkan reconnection overlay
- **Sliding Session:** Auto-refresh token jika 15 menit sudah berlalu
- **Org Chart:** Interactive flow chart dengan ReactFlow + dagre auto-layout
- **Branch Map:** Leaflet map dengan custom tile proxy + local caching

---

## Development Guidelines

### Code Conventions

- Gunakan TypeScript strict mode
- Path alias: `@/*` → `./src/*`
- State management: React Context (bukan Redux/Zustand)
- Styling: Tailwind CSS v4 + CSS Modules
- Format currency: IDR (Indonesian Rupiah)

### Auth Flow

1. User login → Backend return access + refresh tokens
2. Tokens disimpan di cookies (SameSite=Lax, Secure flags)
3. Auto-refresh jika 15 menit tidak ada activity
4. Jika 401 → otomatis refresh token, retry request

### Building

```bash
# Development
npm run dev

# Production build
npm run build

# Start production
npm run start

# Lint
npm run lint
```

### AGENTS.md

Kedua portal memiliki `AGENTS.md` yang berisi instruksi untuk AI assistant:

> **Note:** Next.js versi ini memiliki breaking changes. Baca guide di `node_modules/next/dist/docs/` sebelum menulis kode.

---

## Static Assets

### admin-portal/public

- `logo-kopel-besar.png`
- `logo-kopel-sedang.png`
- `logo-kopel-kecil.png`
- `kopel-big.png`

### subscriber-portal/public

- `logo-kopel-*.png`
- `kopel-big.png`
- `tiles/` — Cached OpenStreetMap tiles
