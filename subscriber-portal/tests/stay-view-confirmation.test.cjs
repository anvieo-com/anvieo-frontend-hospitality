const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

require.extensions['.tsx'] = (module, filename) => {
  module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: {
      jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS,
      esModuleInterop: true, target: ts.ScriptTarget.ES2022,
    },
  }).outputText, filename);
};

const { default: ReservationChangeDetails, expectedStay, afterStayConfirmation } =
  require('../src/components/hotel/ReservationChangeDetails.tsx');

const source = {
  reservation_no: 'RES-SYNTHETIC', guest_name: 'Guest Test', booking_source: 'Booking.com',
  room_id: 'synthetic-uuid', room_number: '101', room_type_name: 'Standard',
  check_in_date: '2026-12-28', check_out_date: '2026-12-30', status: 'confirmed',
};

test('comparison shows old and new rooms, dates, guest, source and night count', () => {
  const html = renderToStaticMarkup(React.createElement(ReservationChangeDetails, {
    source, target: { room_number: '205', room_type_name: 'Deluxe',
      check_in_date: '2026-12-29', check_out_date: '2027-01-02' },
  }));
  for (const value of ['Guest Test', 'RES-SYNTHETIC', 'Booking.com', 'Current', 'New', '101', '205',
    '2026-12-28', '2026-12-30', '2026-12-29', '2027-01-02', 'Arrival Date', 'Departure Date', 'Nights']) {
    assert.ok(html.includes(value), value);
  }
  assert.match(html, /Nights.*?>2<.*?>4</);
  assert.equal(expectedStay(source).room_id, source.room_id);
  assert.equal(expectedStay(source).check_out_date, '2026-12-30');
});

test('No does not send a mutation, Yes sends once after explicit decision', async () => {
  let writes = 0;
  const persist = async () => { writes += 1; };
  assert.equal(await afterStayConfirmation(async () => false, persist), false);
  assert.equal(writes, 0);
  let decide;
  const pending = afterStayConfirmation(() => new Promise(resolve => { decide = resolve; }), persist);
  assert.equal(writes, 0);
  decide(true);
  assert.equal(await pending, true);
  assert.equal(writes, 1);
});

test('shift display and logout detail render actual snapshot with mandatory actual cash', () => {
  const Module = require('node:module');
  const load = Module._load;
  let gateStateQueue = [];
  let canCreate = true;
  Module._load = function(name, parent, isMain) {
    if (name === 'react' && parent?.filename.endsWith('/CashierShift.tsx')) {
      return {
        ...React,
        useState(initial) { return React.useState(gateStateQueue.length ? gateStateQueue.shift() : initial); },
      };
    }
    if (name === '@/lib/api') return { api: {}, apiErrorMessage: (_, fallback) => fallback };
    if (name === '@/components/PermissionGate') return { usePerm: () => ({ canCreate }) };
    if (name === '@/components/PermissionProvider') return { usePermission: () => ({ loading: false }) };
    if (name === '@/components/LoadingOverlay') return { __esModule: true, default: () => null };
    if (name === './CashierShift.css') return {};
    if (name === 'react-dom' && parent?.filename.endsWith('/CashierShift.tsx')) return { createPortal: children => children };
    return load.apply(this, arguments);
  };
  let dialog, activePage, openingPage, reviewedPage, readOnlyPage, nextShiftPage;
  try {
    const { CashierShiftGate, CloseCashierShiftDialog, countCash, readShiftReview, rememberShiftReview } = require('../src/components/hotel/CashierShift.tsx');
    assert.deepEqual(countCash({'100000': '3', '500': '2'}).total, 301000);
    assert.equal(countCash({'500': '-2'}).valid, false);
    assert.equal(countCash({'500': '1.5'}).valid, false);
    const snapshot = {
      as_of: '2026-12-28T08:45:00+00:00', shift_required: true, review_key: 'a'.repeat(64),
      shift: { id: 'synthetic-shift', user_name: 'Cashier Synthetic', business_date: '2026-12-28',
        started_at: '2026-12-28T01:00:00+00:00', opening_balance: 172000, cash_in: 234000,
        cash_out: 12000, current_balance: 394000, non_cash: 65000, transaction_count: 2,
        pos_revision: 'test-revision',
        pos_reports: [{ source: 'POS Retail', available: true, sessions: [] }, { source: 'POS Restaurant', available: false, sessions: [] }],
        payment_breakdown: [{ method: 'cash', in: 234000, out: 12000, net: 222000, count: 2 }],
        transactions: [{ description: 'Deposit Guest Test', method: 'cash', amount: 234000,
          occurred_at: '2026-12-28T08:00:00+00:00' }],
      },
    };
    global.document = { body: {} };
    const stored = new Map();
    global.window = { localStorage: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) } };
    // Simulate the API snapshot already loaded by the provider.
    const originalPage = React.createElement('div', { className: 'stay-view-timeline' }, 'Tape Chart');
    const renderGate = (loadedSnapshot, reviewedShiftId = readShiftReview(), error = '') => {
      gateStateQueue = [loadedSnapshot, error, '', false, reviewedShiftId];
      const html = renderToStaticMarkup(React.createElement(CashierShiftGate, null, originalPage));
      assert.equal(gateStateQueue.length, 0);
      return html;
    };
    activePage = renderGate(snapshot);
    rememberShiftReview(snapshot.review_key);
    assert.equal(readShiftReview(), snapshot.review_key);
    reviewedPage = renderGate(snapshot);
    assert.equal(reviewedPage, renderToStaticMarkup(originalPage), 'acknowledgement survives route remount and refresh');
    nextShiftPage = renderGate({ ...snapshot, review_key: 'b'.repeat(64) });
    // Admin/manager permissions are not an operational cashier assignment.
    canCreate = true;
    readOnlyPage = renderGate({ ...snapshot, shift_required: false, shift: null });
    assert.equal(readOnlyPage, renderToStaticMarkup(originalPage), 'non-front-desk users never open a shift despite having write access');
    assert.equal(renderGate({ ...snapshot, shift_required: false }), renderToStaticMarkup(originalPage), 'legacy active shift does not open an entry popup for another role');
    // Front office cashier may only have read access to Stay View itself.
    canCreate = false;
    assert.match(renderGate({ ...snapshot, review_key: 'c'.repeat(64) }), /<dialog[^>]+aria-label="Shift Information"/);
    canCreate = true;
    openingPage = renderGate({ ...snapshot, shift: null });
    dialog = renderToStaticMarkup(React.createElement(CloseCashierShiftDialog, {
      snapshot, onCancel() {}, onClosed() {}, onRefresh() {},
    }));
  } finally {
    delete global.document;
    delete global.window;
    Module._load = load;
  }
  for (const value of ['Cashier Synthetic', 'Start Date', 'Start Time', 'Opening Balance', 'Current Balance', '172.000', '394.000']) {
    assert.ok(activePage.includes(value), value);
  }
  for (const value of ['Cashier Report', 'Shift In', 'Shift Out', 'Cash Count', 'Jumlah pecahan 100000', 'Jumlah pecahan 50', 'POS Retail', 'POS Restaurant', 'Payment Summary', 'Cash In', 'Cash Out', 'Expected Cash', 'Net Non-Cash', 'Actual Closing Balance',
    'Difference', 'Deposit Guest Test', 'Close Shift &amp; Logout']) {
    assert.ok(dialog.includes(value), value);
  }
  assert.match(dialog, /disabled=""[^>]*>Close Shift &amp; Logout/);
  assert.match(dialog, /<dialog[^>]+class="erp-modal cashier-shift-dialog"[^>]+aria-label="Cashier Report"/);
  assert.match(activePage, /^<div class="stay-view-timeline">Tape Chart<\/div><dialog/);
  assert.match(activePage, /<dialog[^>]+aria-label="Shift Information"/);
  assert.match(activePage, /Lanjut ke Stay View/);
  assert.match(nextShiftPage, /<dialog[^>]+aria-label="Shift Information"/);
  assert.match(openingPage, /^<div class="stay-view-timeline">Tape Chart<\/div><dialog/);
  assert.match(openingPage, /<dialog[^>]+aria-label="Shift Information — Open Shift"/);
  assert.match(openingPage, /disabled=""[^>]*>Open Shift/);
  for (const html of [activePage, openingPage, dialog]) assert.match(html, /class="erp-modal cashier-shift-dialog"/);
});

test('Shift Information is owned exclusively by the cashier modal, never embedded in reservation or other screens', () => {
  const root = path.resolve(__dirname, '../src');
  const files = fs.readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && /\.[jt]sx?$/.test(entry.name));
  for (const file of files) {
    const filename = path.join(file.parentPath || file.path, file.name);
    if (filename === path.join(root, 'components/hotel/CashierShift.tsx')) continue;
    const source = fs.readFileSync(filename, 'utf8');
    assert.doesNotMatch(source, /\bShiftInformation(?:Dialog)?\b|<ShiftFields\b/, filename);
  }
  const modalSource = fs.readFileSync(path.join(root, 'components/hotel/CashierShift.tsx'), 'utf8');
  assert.equal((modalSource.match(/<ShiftFields\b/g) || []).length, 1);
  assert.equal((modalSource.match(/<ShiftInformationDialog\b/g) || []).length, 1);
  assert.match(modalSource, /dialog\.showModal\(\)/);
  assert.doesNotMatch(modalSource, /export function ShiftInformation|export function ShiftFields/);
  const css = fs.readFileSync(path.join(root, 'components/hotel/CashierShift.css'), 'utf8');
  assert.match(css, /\.cashier-shift-dialog::backdrop\s*\{[^}]*backdrop-filter:\s*blur\(6px\)/s);
});
