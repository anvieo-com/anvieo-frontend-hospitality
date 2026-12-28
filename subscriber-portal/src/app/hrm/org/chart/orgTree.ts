/** Susunan bagan organisasi dari daftar departemen dan jabatan yang sama dengan tab lainnya. */

export interface OrgDepartment { id: string; name: string; description?: string | null; parent_id?: string | null }
export interface OrgPerson { id: string; name: string; emp_number?: string | null }
export interface OrgPosition {
  id: string; title: string; department_id?: string | null; parent_id?: string | null; sop_text?: string | null;
  employees: OrgPerson[]; employee_ids: string[];
}

export type OrgView = 'department' | 'reporting';

export interface TreeNode {
  id: string;
  kind: 'root' | 'department' | 'position';
  title: string;
  subtitle?: string;
  note?: string;
  people?: string[];
  recordId?: string;
  children: TreeNode[];
}

const byTitle = (a: { title: string }, b: { title: string }) => a.title.localeCompare(b.title, 'id');

/** Semua id di bawah `id`, termasuk dirinya; aman walau datanya berputar. */
export function withDescendants(rows: { id: string; parent_id?: string | null }[], id: string): Set<string> {
  const found = new Set([id]);
  for (let grew = true; grew;) {
    grew = false;
    rows.forEach((row) => {
      if (row.parent_id && found.has(row.parent_id) && !found.has(row.id)) { found.add(row.id); grew = true; }
    });
  }
  return found;
}

/**
 * Tampilan `department`: departemen (dengan sub-departemennya), lalu jabatan menurut atasan di departemen
 * itu. Atasan dari departemen lain ditulis di kartunya. Tampilan `reporting`: murni garis atasan jabatan.
 */
export function buildOrgTree(
  departments: OrgDepartment[], positions: OrgPosition[], view: OrgView, departmentId: string, rootTitle: string,
): TreeNode {
  const scope = departmentId ? withDescendants(departments, departmentId) : null;
  const shownDepartments = departments.filter((d) => !scope || scope.has(d.id));
  const shown = positions.filter((p) => !scope || (p.department_id && scope.has(p.department_id)));
  const departmentOf = new Map(departments.map((d) => [d.id, d]));
  const positionOf = new Map(positions.map((p) => [p.id, p]));
  const shownIds = new Set(shown.map((p) => p.id));

  const isUnder = (p: OrgPosition) => {
    const boss = p.parent_id ? positionOf.get(p.parent_id) : undefined;
    if (!boss || !shownIds.has(boss.id)) return false;
    return view === 'reporting' || (boss.department_id || '') === (p.department_id || '');
  };
  const placed = new Set<string>();
  const positionNode = (p: OrgPosition): TreeNode => {
    placed.add(p.id);
    const boss = p.parent_id ? positionOf.get(p.parent_id) : undefined;
    return {
      id: `p-${p.id}`, kind: 'position', recordId: p.id, title: p.title,
      subtitle: view === 'reporting' ? departmentOf.get(p.department_id || '')?.name || 'Tanpa departemen' : undefined,
      note: boss && !isUnder(p) ? `Melapor ke ${boss.title}` : undefined,
      people: p.employees.map((e) => e.name),
      children: shown.filter((c) => c.parent_id === p.id && isUnder(c) && !placed.has(c.id)).sort(byTitle).map(positionNode),
    };
  };

  const root: TreeNode = { id: 'root', kind: 'root', title: rootTitle, children: [] };
  if (view === 'department') {
    const drawn = new Set<string>();
    const departmentNode = (d: OrgDepartment): TreeNode => {
      drawn.add(d.id);
      const own = shown.filter((p) => p.department_id === d.id);
      const people = new Set(own.flatMap((p) => p.employee_ids)).size;
      return {
        id: `d-${d.id}`, kind: 'department', recordId: d.id, title: d.name, subtitle: `${own.length} jabatan · ${people} karyawan`,
        children: [
          ...own.filter((p) => !isUnder(p)).sort(byTitle).map(positionNode),
          ...shownDepartments.filter((c) => c.parent_id === d.id && !drawn.has(c.id)).map(departmentNode),
        ],
      };
    };
    const isTop = (d: OrgDepartment) => (departmentId ? d.id === departmentId : !d.parent_id || !departmentOf.has(d.parent_id));
    root.children = shownDepartments.filter(isTop).map(departmentNode);
    const loose = shown.filter((p) => !p.department_id || !departmentOf.has(p.department_id));
    if (loose.length) {
      root.children.push({
        id: 'd-none', kind: 'department', title: 'Tanpa departemen', subtitle: `${loose.length} jabatan`,
        children: loose.filter((p) => !isUnder(p)).sort(byTitle).map(positionNode),
      });
    }
  } else {
    root.children = shown.filter((p) => !isUnder(p)).sort(byTitle).map(positionNode);
  }
  // Data lama yang atasannya berputar tidak punya puncak; tetap ditampilkan.
  shown.forEach((p) => { if (!placed.has(p.id)) root.children.push(positionNode(p)); });
  return root.children.length === 1 && departmentId ? root.children[0] : root;
}

export const CARD_WIDTH = 200;
const ROOT_WIDTH = 320;
export const cardWidth = (node: TreeNode) => (node.kind === 'root' ? ROOT_WIDTH : CARD_WIDTH);
const GAP_X = 20;
const GAP_Y = 48;
const STACK_INDENT = 24;
const STACK_GAP = 14;

export interface PlacedNode { node: TreeNode; x: number; y: number }
export interface PlacedEdge { source: string; target: string; side: boolean }

export const cardHeight = (node: TreeNode) => 46
  + (node.subtitle ? 16 : 0) + (node.note ? 16 : 0)
  + (node.kind === 'position' ? 24 + 17 * Math.max(0, Math.min(node.people?.length || 0, 4) - 1) : 0);

/**
 * Letak kartu. Bawahan disusun menurun dan menjorok supaya bagan tidak melebar: di tampilan departemen untuk
 * semua tingkat, di garis atasan hanya untuk bawahan yang tidak punya bawahan lagi.
 */
export function layoutOrgTree(root: TreeNode, view: OrgView) {
  const nodes: PlacedNode[] = [];
  const edges: PlacedEdge[] = [];
  const stacked = (node: TreeNode) => node.kind !== 'root' && (view === 'department' || node.children.every((c) => !c.children.length));
  const width = (node: TreeNode): number => {
    if (!node.children.length) return cardWidth(node);
    if (stacked(node)) return Math.max(CARD_WIDTH, STACK_INDENT + Math.max(...node.children.map(width)));
    return Math.max(cardWidth(node), node.children.reduce((sum, c) => sum + width(c) + GAP_X, -GAP_X));
  };
  /** Mengembalikan batas bawah cabang yang diletakkan. */
  const place = (node: TreeNode, left: number, top: number): number => {
    const bottom = top + cardHeight(node);
    if (stacked(node)) {
      nodes.push({ node, x: left, y: top });
      return node.children.reduce((end, child) => {
        edges.push({ source: node.id, target: child.id, side: true });
        return place(child, left + STACK_INDENT, end + STACK_GAP);
      }, bottom);
    }
    const total = width(node);
    nodes.push({ node, x: left + (total - cardWidth(node)) / 2, y: top });
    const childrenWidth = node.children.reduce((sum, c) => sum + width(c) + GAP_X, -GAP_X);
    let x = left + (total - childrenWidth) / 2;
    return node.children.reduce((end, child) => {
      edges.push({ source: node.id, target: child.id, side: false });
      const childEnd = place(child, x, bottom + GAP_Y);
      x += width(child) + GAP_X;
      return Math.max(end, childEnd);
    }, bottom);
  };
  place(root, 0, 0);
  return { nodes, edges };
}
