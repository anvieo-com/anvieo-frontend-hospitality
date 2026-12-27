<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:anvieo-ui-ux-standards -->
# Anvieo UI/UX Standards

## MANDATORY: Read before writing any frontend code

Full SOP: `docs/ui-ux-sop.md`
Style constants: `src/lib/styles.ts`

## Quick Rules

### Page Structure (ALWAYS follow)
```
'use client' → imports → usePerm → state → fetchData(useCallback) → useEffect → erp-page layout
```

### Required Imports
```tsx
import { api } from '@/lib/api';
import { usePerm } from '@/components/PermissionGate';
import LoadingOverlay from '@/components/LoadingOverlay';
```

### CSS Classes (use these, NOT custom styles)
- Layout: `.erp-page`, `.erp-topbar`, `.erp-scroll`
- Data: `.erp-card`, `.erp-table`, `.erp-table th`, `.erp-table td`
- Form: `.erp-form-row`, `.erp-field`, `.erp-label`, `.erp-input`, `.erp-select`
- Button: `.erp-btn`, `.erp-btn-primary`, `.erp-btn-icon`
- Overlay: `.erp-drawer-overlay`, `.erp-drawer`, `.erp-drawer-header`, `.erp-drawer-body`, `.erp-drawer-footer`

### Dark Mode
- First choice: tokens (`var(--surface)`, `var(--border)`, `var(--text-main)`, `var(--text-sub)`, `var(--surface-hover)`) and `erp-*` classes. They switch by themselves
- Hex colors written in `style={{...}}` get their dark counterpart from `src/app/dark-inline.css`, which is generated. After adding a new hex color run `node scripts/generate-dark-inline.mjs` and commit the result (`--check` verifies it). Never edit that file by hand
- Light colors in a `*.module.css` file are NOT covered: add a `:global([data-theme="dark"]) .yourClass` rule next to them
- `react-select` → import `@/components/ThemedSelect` instead
- Print previews (folio, voucher, receipt, payslip) → put `data-paper data-keep-color` on the sheet; it stays white with dark text. The modal around it follows the theme
- Progress fills and data-driven colors (room status, chart legend) → `className="dark-keep-bg"` or `data-keep-color`. Do not use `data-keep-color` on pale status badges
- A `var(--name)` that is not defined in `globals.css` silently falls back to its light value. Use an existing token

### Number Formatting
```tsx
const fmt = (n: number | string) => new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0 }).format(Number(n));
```

### Status Badges
```tsx
<span style={{ padding: '2px 8px', borderRadius: 10, fontSize: 10, fontWeight: 700, background: bg, color }}>Label</span>
```

### API Pattern
```tsx
const res = await api.get(`/module/items?page=${page}&limit=20&search=${search}`);
// Response: { success: true, data: [], total: N, page: N, total_pages: N }
```

### Permission Pattern
```tsx
const { canCreate, canUpdate, canDelete } = usePerm('/module/path');
{canCreate && <button>Add</button>}
```

### Toast Pattern
```tsx
const notify = (msg: string, ok = true) => { setToast({ msg, ok }); setTimeout(() => setToast(null), 3500); };
```

### DO NOT
- ❌ Use shadcn/ui, MUI, or any external UI library
- ❌ Use CSS modules for page styling (use erp-* classes)
- ❌ Create custom color variables (use globals.css tokens)
- ❌ Skip LoadingOverlay on data fetch
- ❌ Skip permission gating on CRUD actions

### Backend Router Pattern
```python
async def set_tenant_schema(db, user):
    tenant_schema = getattr(user, "_tenant_schema", None)
    if tenant_schema:
        await db.execute(text(f'SET search_path TO "{tenant_schema}", public'))

@router.get("/items")
async def list_items(
    search: str = Query(None), page: int = Query(1, ge=1), limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db), user=Depends(get_current_user),
    _perm=Depends(check_permission("/module/items", "read")),
):
    await set_tenant_schema(db, user)
    return {"success": True, "data": items, "total": total, "page": page, "total_pages": math.ceil(total / limit)}
```
<!-- END:anvieo-ui-ux-standards -->
