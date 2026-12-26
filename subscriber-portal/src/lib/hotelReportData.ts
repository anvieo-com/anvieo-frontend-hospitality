import type { CrystalReportDataResult, ReportDefinition } from './hotelReportCatalog';

type Cell = string | number;
type Field = Cell | null | undefined;
type RecordRow = Record<string, Field>;
type ReportFilter = 'roomType' | 'bookingStatus' | 'businessSource';
type ReportMode = CrystalReportDataResult['searchType'];
type Source = 'rooms' | 'room_blocks' | 'reservations' | 'folios' | 'transactions' | 'room_rates' | 'stays' |
  'night_audits' | 'audit_logs' | 'city_ledger' | 'housekeeping' | 'banquets' | 'banquet_menus' |
  'laundries' | 'laundry_items' | 'linens' | 'minibar_audits' | 'leave_balances' | 'incidents' | 'feedback';

export type HotelReportFilters = {
  startDate: string;
  endDate: string;
  asOnDate: string;
  month: number;
  year: number;
  orderBy: string;
} & Record<ReportFilter, string>;

export type HotelReportMetadata = {
  success: boolean;
  report_version: number;
  property: { name: string } | null;
  business_date: string | null;
  reference_date: string;
  tenant_name: string | null;
  printed_by: string | null;
  room_types: { id: string; name: string }[];
  business_sources: string[];
};

export type HotelReportPayload = Omit<HotelReportMetadata, 'tenant_name' | 'printed_by' | 'room_types' | 'business_sources'> & Partial<Record<Source, RecordRow[] | null>>;

type Period = { from: string; to: string; asOn?: string };
type Context = {
  data: HotelReportPayload;
  period: Period;
  records: (source: Source) => RecordRow[];
};
type Content = Pick<CrystalReportDataResult, 'headers' | 'rows' | 'layoutType' | 'matrixSubheaders' | 'roomBuckets' | 'summaryTables' | 'emptyMessage'> & {
  total?: Cell;
  totalLabel?: string;
};
type ReportSpec = {
  sources: Source[];
  mode: ReportMode;
  filters?: ReportFilter[];
  yearToDate?: boolean;
  render: (ctx: Context) => Content;
};

const reservationFilters: ReportFilter[] = ['roomType', 'bookingStatus', 'businessSource'];
const financialFilters: ReportFilter[] = ['roomType', 'businessSource'];
const roomTypeFilter: ReportFilter[] = ['roomType'];
const amountFormat = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' });
const collator = new Intl.Collator('id-ID', { numeric: true, sensitivity: 'base' });

const cell = (value: Field): Cell => value ?? '';
const key = (value: Field) => String(value ?? '').trim().toLowerCase();
const day = (value: Field) => typeof value === 'string' ? value.slice(0, 10) : '';
const inPeriod = (value: Field, { from, to }: Period) => Boolean(day(value) && day(value) >= from && day(value) <= to);
const showDate = day;
const criteriaDate = (value: string) => dateFormat.format(new Date(`${value}T00:00:00Z`));
const amount = (value: Field) => value === undefined || value === null || value === '' ? '' : amountFormat.format(Number(value));
const sum = (rows: RecordRow[], field: string) => rows.reduce((total, row) => total + Math.round(Number(row[field] ?? 0) * 100), 0) / 100;
const values = (row: RecordRow, names: string[]) => names.map(name => cell(row[name]));

export function shiftReportDate(value: string, offset: number) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

export function defaultHotelReportFilters(reference: string): HotelReportFilters {
  return { asOnDate: reference, startDate: reference, endDate: reference, month: Number(reference.slice(5, 7)),
    year: Number(reference.slice(0, 4)), orderBy: '', roomType: '', bookingStatus: '', businessSource: '' };
}

function validDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value && value >= '0001-01-01' && value <= '9998-12-31';
}

function periodFor(mode: ReportMode, filters: HotelReportFilters): Period | undefined {
  if (mode === 'single_date' && validDay(filters.asOnDate)) {
    return { from: filters.asOnDate, to: filters.asOnDate, asOn: filters.asOnDate };
  }
  if (mode === 'year' && Number.isInteger(filters.year) && filters.year >= 1 && filters.year < 9999) {
    const year = String(filters.year).padStart(4, '0');
    return { from: `${year}-01-01`, to: `${year}-12-31` };
  }
  if (mode === 'month_year' && Number.isInteger(filters.year) && Number.isInteger(filters.month) && filters.year >= 1 && filters.year < 9999 && filters.month >= 1 && filters.month <= 12) {
    const year = String(filters.year).padStart(4, '0');
    const month = String(filters.month).padStart(2, '0');
    const from = `${year}-${month}-01`;
    const last = new Date(`${from}T00:00:00Z`);
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    return { from, to: last.toISOString().slice(0, 10) };
  }
  if (mode === 'date_range' && validDay(filters.startDate) && validDay(filters.endDate) && filters.startDate <= filters.endDate) {
    return { from: filters.startDate, to: filters.endDate };
  }
}

function grouped(rows: RecordRow[], field: string) {
  const groups = new Map<string, RecordRow[]>();
  for (const row of rows) {
    const name = String(row[field] ?? '');
    const group = groups.get(name) ?? [];
    group.push(row);
    groups.set(name, group);
  }
  return [...groups.entries()].sort(([a], [b]) => collator.compare(a, b));
}

function table(
  source: Source, headers: string[], read: (row: RecordRow) => Cell[],
  options: { mode?: ReportMode; filters?: ReportFilter[]; include?: (row: RecordRow, ctx: Context) => boolean } = {},
): ReportSpec {
  const { mode = 'date_range', filters, include } = options;
  return {
    sources: [source], mode, filters,
    render: ctx => ({ headers, rows: ctx.records(source).filter(row => !include || include(row, ctx)).map(read) }),
  };
}

const operationalBooking = (r: RecordRow) => ['confirmed', 'in_house', 'checked_out', 'reserved', 'guaranteed'].includes(key(r.status));
const reservationColumns = ['Reservasi', 'Tamu', 'Kamar', 'Tipe Kamar', 'Check-in', 'Check-out', 'Dewasa', 'Anak', 'Sumber', 'Status', 'Total Reservasi'];
const reservationRow = (r: RecordRow) => [
  ...values(r, ['reservation_no', 'guest_name', 'room_number', 'room_type_name']), showDate(r.check_in_date), showDate(r.check_out_date),
  ...values(r, ['num_adults', 'num_children', 'booking_source', 'status']), amount(r.grand_total),
];
const byArrival = (r: RecordRow, ctx: Context) => inPeriod(r.check_in_date, ctx.period);
const reservationList = (include: (r: RecordRow, ctx: Context) => boolean, mode: ReportMode = 'date_range') =>
  table('reservations', reservationColumns, reservationRow, { include, filters: reservationFilters, mode });

const stayColumns = ['Reservasi', 'Kamar', 'Tipe Kamar', 'Tamu', 'Check-in Aktual', 'Check-out Aktual', 'Status', 'Petugas'];
const stayRow = (r: RecordRow) => values(r, ['reservation_no', 'room_number', 'room_type_name', 'guest_name', 'check_in_time', 'check_out_time', 'status', 'created_by_staff']);
const actualCheckIn = (r: RecordRow, ctx: Context) => Boolean(r.check_in_time && inPeriod(r.scheduled_check_in, ctx.period));
const actualCheckOut = (r: RecordRow, ctx: Context) => key(r.status) === 'checked_out' && inPeriod(r.checked_out_business_date ?? r.check_out_time, ctx.period);
const checkedIn: ReportSpec = {
  sources: ['stays'], mode: 'date_range', filters: financialFilters,
  render: ctx => {
    const checked = ctx.records('stays').filter(row => actualCheckIn(row, ctx));
    const first = grouped(checked, 'reservation_id').flatMap(([id, rows]) => id ? rows.sort((a, b) =>
      collator.compare(String(a.check_in_time), String(b.check_in_time))).slice(0, 1) : rows);
    return { headers: stayColumns, rows: first.map(stayRow) };
  },
};
const checkedOut = table('stays', stayColumns, stayRow, { filters: financialFilters, include: actualCheckOut });

const auditColumns = ['Waktu', 'Petugas', 'Aksi', 'Reservasi', 'Folio', 'Kamar', 'Rincian', 'Nilai Lama', 'Nilai Baru'];
const auditReport = (...actions: string[]) => table('audit_logs', auditColumns, r => [
  cell(r.performed_at), cell(r.performed_by), cell(r.action_label ?? r.action), ...values(r, ['reservation_no', 'folio_no', 'room_number', 'details', 'old_value', 'new_value']),
], { include: r => actions.includes(String(r.action)), filters: financialFilters });

const transactionColumns = ['Tanggal Transaksi', 'Referensi', 'Folio', 'Kamar', 'Tamu', 'Kategori', 'Keterangan', 'Petugas', 'Nilai'];
const transactionRow = (r: RecordRow) => [
  showDate(r.transaction_date), ...values(r, ['reference_no', 'folio_no', 'room_number', 'guest_name', 'category', 'description', 'created_by_name']), amount(r.total_amount),
];
const isPayment = (r: RecordRow) => key(r.transaction_type) === 'payment';
const isRoomRevenue = (r: RecordRow) => key(r.category) === 'room' && ['charge', 'adjustment'].includes(key(r.transaction_type));
function transactions(include: (r: RecordRow) => boolean, totalLabel: string, groupBy?: 'created_by_name' | 'category'): ReportSpec {
  return {
    sources: ['transactions'], mode: 'date_range', filters: financialFilters,
    render: ctx => {
      const records = ctx.records('transactions').filter(r => inPeriod(r.transaction_date, ctx.period) && include(r));
      const groupedRecords = groupBy ? grouped(records, groupBy).flatMap(([, group]) => group) : records;
      return { headers: transactionColumns, rows: groupedRecords.map(transactionRow), totalLabel, total: amount(sum(records, 'total_amount')) };
    },
  };
}

const dailyReceipt = transactions(isPayment, 'Total Penerimaan');
const dailyReceiptByUser = transactions(isPayment, 'Total Penerimaan', 'created_by_name');
const roomRevenue = transactions(isRoomRevenue, 'Pendapatan Kamar Terposting');
const cityLedgerColumns = ['Tanggal Posting', 'Kode Akun', 'Akun City Ledger', 'Folio', 'Tamu', 'Status', 'Tagihan', 'Dibayar Terkini', 'Saldo Terkini'];
const cityLedgerRegister = table('city_ledger', cityLedgerColumns, row => [
  showDate(row.posting_date), ...values(row, ['account_code', 'account_name', 'folio_number', 'guest_name', 'status']),
  amount(row.amount), amount(row.paid_amount), amount(row.open_balance),
]);
const folioColumns = ['Folio', 'Kamar', 'Tamu', 'Dibuka', 'Ditutup', 'Status Terkini', 'Tagihan Terkini', 'Pembayaran Terkini', 'Saldo Terkini'];
const folioRow = (row: RecordRow) => [
  ...values(row, ['folio_no', 'room_number', 'guest_name']), showDate(row.opened_at), showDate(row.closed_at), cell(row.status),
  amount(row.total_charges), amount(row.total_payments), amount(row.balance),
];

function currentSnapshot(ctx: Context, content: () => Content): Content {
  if (ctx.period.asOn === ctx.data.business_date) return content();
  return { headers: [], rows: [], emptyMessage: 'Snapshot ini hanya tersedia untuk tanggal bisnis hotel yang sedang berjalan.' };
}

const roomStatus: ReportSpec = {
  sources: ['rooms'], mode: 'single_date', filters: roomTypeFilter,
  render: ctx => currentSnapshot(ctx, () => ({
    headers: ['Kamar', 'Tipe Kamar', 'Lantai', 'Status Front Desk', 'Status Housekeeping'],
    rows: ctx.records('rooms').map(r => values(r, ['room_number', 'room_type_name', 'floor_number', 'front_desk_status', 'housekeeping_status'])),
  })),
};

function availability(byType: boolean): ReportSpec {
  return {
    sources: ['rooms', 'reservations', 'room_blocks'], mode: 'month_year', filters: roomTypeFilter,
    render: ctx => {
      const { from, to } = ctx.period;
      const days = Array.from({ length: Number(to.slice(-2)) }, (_, i) => shiftReportDate(from, i));
      const rooms = ctx.records('rooms');
      const reservations = ctx.records('reservations').filter(operationalBooking);
      const byRoom = new Map(grouped(reservations.filter(r => r.room_id), 'room_id'));
      const unassignedByType = new Map(grouped(reservations.filter(r => !r.room_id), 'room_type_id'));
      const blocks = new Map(grouped(ctx.records('room_blocks'), 'room_id'));
      const bookingOn = (date: string, r: RecordRow) => day(r.check_in_date) <= date && day(r.check_out_date) > date;
      const status = (room: RecordRow, date: string) => {
        const booking = (byRoom.get(String(room.id)) ?? []).find(r => bookingOn(date, r));
        if (booking) return ['in_house', 'checked_out'].includes(key(booking.status)) ? 'C' : 'R';
        const blocked = (blocks.get(String(room.id)) ?? []).some(block => day(block.start_date) <= date && day(block.end_date) >= date && (!block.unblocked_at || day(block.unblocked_at) > date));
        return blocked ? 'B' : '–';
      };
      const firstHeaders = byType ? ['Tipe Kamar'] : ['Kamar', 'Tipe Kamar'];
      const rows = byType ? grouped(rooms, 'room_type_id').map(([typeId, typeRooms]) => {
        const counts = days.map(date => Math.max(0, typeRooms.filter(room => status(room, date) === '–').length
          - (unassignedByType.get(typeId) ?? []).filter(r => bookingOn(date, r)).length));
        return [cell(typeRooms[0]?.room_type_name), ...counts, counts.reduce((a, b) => a + b, 0)];
      }) : rooms.map(room => {
        const statuses = days.map(date => status(room, date));
        return [...values(room, ['room_number', 'room_type_name']), ...statuses, statuses.filter(s => s === 'C' || s === 'R').length];
      });
      return { headers: [...firstHeaders, ...days.map(date => date.slice(-2)), 'Total'], rows, layoutType: 'matrix_grid',
        matrixSubheaders: days.map(date => new Date(`${date}T00:00:00Z`).toLocaleDateString('id-ID', { weekday: 'short', timeZone: 'UTC' })) };
    },
  };
}

const nightAudit: ReportSpec = table('night_audits', ['Tanggal Audit', 'Hari Bisnis Berikutnya', 'Kamar Terjual', 'Kamar Tersedia', 'Okupansi (%)', 'ADR', 'RevPAR', 'Pendapatan Kamar', 'Pendapatan Total', 'Petugas'], r => [
  showDate(r.audit_date), showDate(r.next_business_date), ...values(r, ['rooms_sold', 'total_available_rooms', 'occupancy_rate']),
  amount(r.adr), amount(r.revpar), amount(r.room_revenue), amount(r.total_revenue), cell(r.executed_by_staff),
]);

const dailySummary: ReportSpec = {
  sources: ['night_audits'], mode: 'single_date', yearToDate: true,
  render: ctx => {
    const snapshots = ctx.records('night_audits');
    const date = ctx.period.from;
    const daily = snapshots.filter(r => day(r.audit_date) === date);
    const monthly = snapshots.filter(r => day(r.audit_date).slice(0, 7) === date.slice(0, 7));
    const periodRows = [daily, monthly, snapshots];
    const fmt = (rows: RecordRow[], field: string, money = false) => rows.length ? (money ? amount(sum(rows, field)) : sum(rows, field)) : '';
    const ratio = (rows: RecordRow[], numerator: string, denominator: string, percentage = false) => {
      const divisor = sum(rows, denominator);
      if (!divisor) return '';
      const result = sum(rows, numerator) / divisor;
      return percentage ? `${amount(result * 100)} %` : amount(result);
    };
    return { headers: ['Metrik dari Night Audit', 'Harian', 'MTD', 'YTD'], rows: snapshots.length ? [
      ['Kamar Terjual', ...periodRows.map(r => fmt(r, 'rooms_sold'))],
      ['Room Nights Tersedia', ...periodRows.map(r => fmt(r, 'total_available_rooms'))],
      ['Okupansi', ...periodRows.map(r => ratio(r, 'rooms_sold', 'total_available_rooms', true))],
      ['ADR', ...periodRows.map(r => ratio(r, 'room_revenue', 'rooms_sold'))],
      ['RevPAR', ...periodRows.map(r => ratio(r, 'room_revenue', 'total_available_rooms'))],
      ['Pendapatan Kamar', ...periodRows.map(r => fmt(r, 'room_revenue', true))],
      ['Pendapatan Total', ...periodRows.map(r => fmt(r, 'total_revenue', true))],
    ] : [] };
  },
};

const banquetColumns = ['Booking', 'Acara', 'Venue', 'Kontak', 'Tanggal Acara', 'Selesai', 'Mulai', 'Sampai', 'Pax Dewasa', 'Pax Anak', 'Total Booking', 'Status'];
const banquetRow = (r: RecordRow) => [
  ...values(r, ['booking_number', 'event_name', 'venue_name', 'contact_person']), showDate(r.event_date), showDate(r.departure_date),
  ...values(r, ['start_time', 'end_time', 'adult_pax', 'child_pax']), amount(r.grand_total), cell(r.status),
];
const activeBanquet = (r: RecordRow) => !['cancelled', 'void', 'no_show'].includes(key(r.status));
const banquetDetail = table('banquets', banquetColumns, banquetRow, { include: (r, ctx) => activeBanquet(r) && inPeriod(r.event_date, ctx.period) });
const banquetChange = (status: string) => table('banquets', ['Booking', 'Acara', 'Venue', 'Tanggal Acara', 'Terakhir Diubah', 'Catatan', 'Status'], r => [
  ...values(r, ['booking_number', 'event_name', 'venue_name']), showDate(r.event_date), cell(r.updated_at), cell(r.special_instructions), cell(r.status),
], { include: (r, ctx) => key(r.status) === status && inPeriod(r.updated_at, ctx.period) });

const laundryColumns = ['Order', 'Tanggal', 'Kamar', 'Tamu', 'Departemen', 'Jumlah Item', 'Status', 'Status Bayar', 'Pajak', 'Total'];
const laundryOrders = (type: string) => table('laundries', laundryColumns, r => [
  cell(r.order_number), showDate(r.order_date), ...values(r, ['room_number', 'guest_name', 'department', 'item_count', 'status', 'payment_status']),
  amount(r.tax_pb1_amount), amount(r.grand_total),
], { include: r => key(r.order_type) === type });
const workDetail = table('housekeeping', ['Tanggal Jadwal', 'Jadwal', 'Kamar', 'Task', 'Maid', 'Shift', 'Status Pekerjaan'], r => [
  showDate(r.schedule_date), ...values(r, ['schedule_number', 'room_number', 'task_name', 'maid_name', 'shift', 'work_status']),
], { filters: roomTypeFilter });

const reportSpecs: Record<string, ReportSpec> = {
  '1': availability(false),
  '3': checkedIn,
  '4': checkedOut,
  '5': reservationList((r, ctx) => operationalBooking(r) && byArrival(r, ctx)),
  '6': reservationList((r, ctx) => operationalBooking(r) && inPeriod(r.check_out_date, ctx.period), 'single_date'),
  '7': { sources: ['room_rates'], mode: 'single_date', filters: roomTypeFilter, render: ctx => currentSnapshot(ctx, () => ({
    headers: ['Tipe Kamar', 'Rate Type', 'Meal Plan', 'Weekday Rate', 'Weekend Rate'],
    rows: ctx.records('room_rates').map(r => [...values(r, ['room_type_name', 'rate_name', 'meal_plan']), amount(r.weekday_rate), amount(r.weekend_rate)]),
  })) },
  '8': { sources: ['folios'], mode: 'single_date', filters: financialFilters, render: ctx => currentSnapshot(ctx, () => ({
    headers: folioColumns, rows: ctx.records('folios').filter(r => key(r.status) === 'open').map(folioRow),
  })) },
  '9': dailyReceipt,
  '10': transactions(r => key(r.transaction_type) === 'charge' && key(r.category) === 'extra_charge', 'Total Extra Charge'),
  '16': { sources: ['reservations'], mode: 'single_date', filters: reservationFilters, render: ctx => {
    const rows = ctx.records('reservations').filter(operationalBooking).flatMap(r => {
      const result: Cell[][] = [];
      if (byArrival(r, ctx)) result.push(['Arrival', ...reservationRow(r)]);
      if (inPeriod(r.check_out_date, ctx.period)) result.push(['Departure', ...reservationRow(r)]);
      if (day(r.check_in_date) < ctx.period.from && day(r.check_out_date) > ctx.period.from) result.push(['Stay Over', ...reservationRow(r)]);
      return result;
    });
    return { headers: ['Jadwal', ...reservationColumns], rows };
  } },
  '17': reservationList((r, ctx) => operationalBooking(r) && byArrival(r, ctx) && Boolean(r.room_id)),
  '18': table('room_blocks', ['Kamar', 'Tipe Kamar', 'Lantai', 'Jenis Blokir', 'Mulai', 'Sampai', 'Alasan', 'Pelapor', 'Status Terkini'], r => [
    ...values(r, ['room_number', 'room_type_name', 'floor_number', 'severity']), showDate(r.start_date), showDate(r.end_date), ...values(r, ['reason', 'reported_by', 'status']),
  ], { mode: 'single_date', include: (r, ctx) => !r.unblocked_at || day(r.unblocked_at) > ctx.period.from }),
  '19': auditReport('CANCEL_RESERVATION'),
  '20': dailySummary,
  '24': { sources: ['transactions'], mode: 'date_range', filters: financialFilters, render: ctx => ({
    headers: ['Petugas', 'Jumlah Penerimaan', 'Total Penerimaan'],
    rows: grouped(ctx.records('transactions').filter(isPayment), 'created_by_name').map(([user, rows]) => [user, rows.length, amount(sum(rows, 'total_amount'))]),
  }) },
  '25': transactions(isPayment, 'Total Penerimaan', 'category'),
  '26': dailyReceiptByUser,
  '27': reservationList((r, ctx) => operationalBooking(r) && byArrival(r, ctx) && !r.room_id),
  '29': availability(true),
  '37': { sources: ['transactions'], mode: 'date_range', filters: financialFilters, render: ctx => ({
    headers: ['Tipe Kamar', 'Transaksi', 'Pendapatan Kamar Terposting'],
    rows: grouped(ctx.records('transactions').filter(isRoomRevenue), 'room_type_name').map(([type, rows]) => [type, rows.length, amount(sum(rows, 'total_amount'))]),
  }) },
  '38': roomRevenue,
  '39': cityLedgerRegister,
  '40': { sources: ['city_ledger'], mode: 'date_range', render: ctx => ({
    headers: ['Kode Akun', 'Akun City Ledger', 'Posting', 'Tagihan', 'Dibayar Terkini', 'Saldo Terkini'],
    rows: grouped(ctx.records('city_ledger'), 'account_code').map(([code, rows]) => [code, cell(rows[0].account_name), rows.length,
      amount(sum(rows, 'amount')), amount(sum(rows, 'paid_amount')), amount(sum(rows, 'open_balance'))]),
  }) },
  '41': cityLedgerRegister,
  '42': cityLedgerRegister,
  '43': table('stays', ['Kamar', 'Tipe Kamar', 'Reservasi', 'Tamu', 'Check-in Aktual', 'Check-out Aktual', 'Status'], r =>
    values(r, ['room_number', 'room_type_name', 'reservation_no', 'guest_name', 'check_in_time', 'check_out_time', 'status']), { filters: financialFilters }),
  '47': auditReport('VOID_RESERVATION'),
  '49': auditReport('CREATE_RESERVATION', 'CHANGE_STAY', 'CANCEL_RESERVATION', 'VOID_RESERVATION'),
  '50': auditReport('ADD_EXTRA_CHARGE'),
  '51': auditReport('ADD_SETTLEMENT'),
  '53': nightAudit,
  '67': table('linens', ['No. Linen', 'Tanggal', 'Item', 'Keluar', 'Diterima', 'Rusak', 'Status', 'Catatan'], r => [
    cell(r.linen_sheet_no), showDate(r.issue_date), ...values(r, ['item_name', 'issued_quantity', 'received_quantity', 'damaged_quantity', 'status', 'remarks']),
  ]),
  '68': laundryOrders('guest'),
  '69': laundryOrders('hotel'),
  '70': table('minibar_audits', ['Tanggal Audit', 'No. Audit', 'Kamar', 'Item', 'Unit', 'Par', 'Stok Fisik', 'Konsumsi', 'Petugas', 'Status'], r => [
    showDate(r.audit_date), ...values(r, ['audit_number', 'room_number', 'item_name', 'unit', 'par_quantity', 'physical_quantity', 'consumed_quantity', 'audited_by_user', 'status']),
  ], { mode: 'single_date', include: r => key(r.status) !== 'reversed' }),
  '71': table('folios', folioColumns, folioRow, { filters: financialFilters }),
  '73': roomStatus,
  '74': reservationList(byArrival),
  '75': reservationList((r, ctx) => inPeriod(r.created_at, ctx.period)),
  '76': { sources: ['stays'], mode: 'single_date', filters: financialFilters, render: ctx => currentSnapshot(ctx, () => ({
    headers: ['Tipe Kamar', 'Kamar Terisi', 'Dewasa', 'Anak'],
    rows: grouped(guestStays(ctx), 'room_type_name').map(([type, rows]) => [type, new Set(rows.map(r => r.room_number)).size, sum(rows, 'num_adults'), sum(rows, 'num_children')]),
  })) },
  '78': { sources: ['reservations'], mode: 'single_date', filters: reservationFilters, render: ctx => ({
    headers: ['Sumber Reservasi', 'Booking', 'Nilai Reservasi'],
    rows: grouped(ctx.records('reservations').filter(r => inPeriod(r.created_at, ctx.period)), 'booking_source')
      .map(([source, rows]) => [source, rows.length, amount(sum(rows, 'grand_total'))]),
  }) },
  '98': table('feedback', ['Tanggal', 'Tamu', 'Kamar', 'NPS', 'Resepsi', 'Kebersihan', 'F&B', 'Fasilitas', 'Sumber', 'Komentar'], r => [
    showDate(r.created_at), ...values(r, ['guest_name', 'room_number', 'nps_score', 'rating_reception', 'rating_cleanliness', 'rating_fnb', 'rating_facilities', 'source', 'comment']),
  ]),
  '100': table('incidents', ['No. Insiden', 'Tanggal', 'Tamu', 'Kamar', 'Departemen', 'Prioritas', 'Judul', 'Tindakan', 'Respons', 'Status'], r => [
    cell(r.ticket_no), showDate(r.created_at), ...values(r, ['guest_name', 'room_number', 'department', 'severity', 'title', 'action_taken', 'guest_response', 'status']),
  ]),
  '108': table('laundry_items', ['Order', 'Tanggal', 'Layanan', 'Item', 'Jumlah', 'Harga Satuan', 'Total', 'Status Order'], r => [
    cell(r.order_number), showDate(r.order_date), ...values(r, ['service_name', 'item_name', 'quantity']), amount(r.unit_price), amount(r.total_price), cell(r.status),
  ], { include: r => key(r.status) !== 'void' }),
  '109': { sources: ['banquets', 'banquet_menus'], mode: 'single_date', render: ctx => {
    const bookings = ctx.records('banquets').filter(r => activeBanquet(r) && inPeriod(r.event_date, ctx.period));
    const menus = new Map(grouped(ctx.records('banquet_menus'), 'booking_id'));
    return {
      headers: [...banquetColumns, 'Instruksi', 'Catatan Housekeeping'],
      rows: bookings.map(booking => [...banquetRow(booking), ...values(booking, ['special_instructions', 'housekeeping_notes'])]),
      summaryTables: bookings.flatMap(booking => {
        const items = menus.get(String(booking.id)) ?? [];
        return items.length ? [{ title: `Menu ${booking.booking_number}`, headers: ['Kategori', 'Item', 'Jumlah', 'Harga Satuan', 'Total', 'Catatan'],
          rows: items.map(item => [...values(item, ['category', 'item_name', 'quantity']), amount(item.unit_price), amount(item.total_price), cell(item.dietary_notes)]) }] : [];
      }),
      totalLabel: 'Total Nilai Booking', total: amount(sum(bookings, 'grand_total')),
    };
  } },
  '110': banquetDetail,
  '111': banquetChange('cancelled'),
  '112': banquetChange('void'),
  '117': roomStatus,
  '118': { sources: ['housekeeping'], mode: 'date_range', filters: roomTypeFilter, render: ctx => ({
    headers: ['Maid', 'Penugasan', 'Selesai', 'Diinspeksi', 'Belum Selesai', 'Penyelesaian (%)'],
    rows: grouped(ctx.records('housekeeping').filter(r => r.maid_id), 'maid_id').map(([, rows]) => {
      const inspected = rows.filter(row => key(row.work_status) === 'inspected').length;
      const finished = rows.filter(row => key(row.work_status) === 'done').length + inspected;
      return [cell(rows[0].maid_name), rows.length, finished, inspected, rows.length - finished, amount(finished / rows.length * 100)];
    }),
  }) },
  '119': workDetail,
  '120': workDetail,
  '121': workDetail,
  '123': table('leave_balances', ['Tahun', 'NIP', 'Karyawan', 'Jenis Cuti', 'Kuota', 'Digunakan', 'Carry Forward', 'Carry Forward Digunakan', 'Saldo'], r =>
    values(r, ['year', 'employee_number', 'employee_name', 'leave_type', 'total_days', 'used_days', 'carry_forward_days', 'carry_forward_used', 'remaining_days']), { mode: 'year' }),
  '131': { sources: ['stays', 'folios'], mode: 'date_range', filters: financialFilters, render: ctx => {
    const byReservation = new Map(grouped(ctx.records('folios'), 'reservation_id'));
    return { headers: [...stayColumns, 'Folio', 'Tagihan', 'Pembayaran', 'Saldo'], rows: ctx.records('stays').filter(r => actualCheckOut(r, ctx)).flatMap(stay => {
      const folios = byReservation.get(String(stay.reservation_id)) ?? [];
      return folios.length ? folios.map(folio => [...stayRow(stay), cell(folio.folio_no), amount(folio.total_charges), amount(folio.total_payments), amount(folio.balance)])
        : [[...stayRow(stay), '', '', '', '']];
    }) };
  } },
  '132': checkedOut,
  '133': roomRevenue,
  '134': table('banquets', banquetColumns, banquetRow, { include: activeBanquet }),
  '135': { sources: ['banquets'], mode: 'single_date', yearToDate: true, render: ctx => {
    const completed = ctx.records('banquets').filter(r => key(r.status) === 'completed' && day(r.event_date) <= ctx.period.from);
    const month = ctx.period.from.slice(0, 7);
    return { headers: ['Venue', 'Acara Selesai Harian', 'Nilai Harian', 'Acara Selesai MTD', 'Nilai MTD', 'Acara Selesai YTD', 'Nilai YTD'],
      rows: grouped(completed, 'venue_name').map(([venue, rows]) => {
        const daily = rows.filter(r => day(r.event_date) === ctx.period.from);
        const monthly = rows.filter(r => day(r.event_date).slice(0, 7) === month);
        return [venue, daily.length, amount(sum(daily, 'grand_total')), monthly.length, amount(sum(monthly, 'grand_total')), rows.length, amount(sum(rows, 'grand_total'))];
      }) };
  } },
  '138': table('transactions', transactionColumns, transactionRow, { filters: financialFilters }),
  '137': transactions(r => key(r.transaction_type) === 'refund', 'Total Refund'),
  '141': table('banquets', banquetColumns, banquetRow, { include: (r, ctx) => key(r.status) === 'completed' && inPeriod(r.departure_date, ctx.period) }),
  '143': { sources: ['stays'], mode: 'single_date', filters: financialFilters, render: ctx => currentSnapshot(ctx, () => ({ headers: stayColumns, rows: guestStays(ctx).map(stayRow) })) },
  '144': roomRevenue,
  '146': table('reservations', ['Reservasi', 'Kamar', 'Tamu', 'Meal Plan', 'Dewasa', 'Anak'], r =>
    values(r, ['reservation_no', 'room_number', 'guest_name', 'meal_plan', 'num_adults', 'num_children']),
  { mode: 'single_date', filters: reservationFilters, include: (r, ctx) => operationalBooking(r) && Boolean(r.meal_plan) && day(r.check_in_date) <= ctx.period.from && day(r.check_out_date) > ctx.period.from }),
  '150': checkedIn,
  '153': roomStatus,
  '154': { sources: ['transactions'], mode: 'single_date', filters: financialFilters, render: ctx => {
    const rows = ctx.records('transactions').filter(row => inPeriod(row.transaction_date, ctx.period));
    return { headers: ['Jenis Transaksi', 'Kategori', 'Jumlah Baris', 'Total Terposting'],
      rows: grouped(rows, 'transaction_type').flatMap(([type, list]) => grouped(list, 'category')
        .map(([category, entries]) => [type, category, entries.length, amount(sum(entries, 'total_amount'))])) };
  } },
  '156': auditReport('CHANGE_STAY'),
  '163': auditReport('ADD_ALLOWANCE'),
  '165': { sources: ['night_audits'], mode: 'date_range', render: nightAudit.render },
};

function guestStays(ctx: Context) {
  const rows = ctx.records('stays').filter(r => r.check_in_time && key(r.status) === 'in_house');
  return grouped(rows, 'reservation_id').flatMap(([id, stays]) => id ? stays.slice(-1) : stays);
}

const unavailable: Record<string, string> = {
  '21': 'Nominal deposit wajib dan tanggal jatuh temponya belum tersedia untuk laporan ini.',
  '34': 'Data tanggal jatuh tempo dan snapshot piutang historis belum tersedia untuk aging.',
  '44': 'Jejak void extra charge belum tersedia untuk laporan ini.',
  '45': 'Jejak void payment belum tersedia untuk laporan ini.',
  '52': 'Jejak historis perubahan tarif kamar belum tersedia untuk laporan ini.',
  '64': 'Data kewarganegaraan dan identitas yang diwajibkan belum tersedia untuk laporan ini.',
  '65': 'Data kewarganegaraan, paspor, dan visa yang diwajibkan belum tersedia untuk laporan ini.',
  '83': 'Data rombongan belum tersedia untuk laporan ini.',
  '85': 'Data reservasi rombongan belum tersedia untuk laporan ini.',
  '107': 'Data biaya aktual laundry belum tersedia untuk menghitung profit.',
  '128': 'Data penjemputan dan pengantaran tamu belum tersedia untuk laporan ini.',
  '155': 'Biaya dan jumlah porsi yang benar-benar disajikan belum tersedia untuk laporan ini.',
  '157': 'Data manifes penumpang belum tersedia untuk laporan ini.',
};

export function getHotelReportSpec(report: ReportDefinition): ReportSpec | undefined {
  return reportSpecs[report.id];
}

export function hotelReportQuery(report: ReportDefinition, filters: HotelReportFilters) {
  const spec = getHotelReportSpec(report);
  if (!spec) return '';
  const period = periodFor(spec.mode, filters);
  if (!period) return '';
  const params = new URLSearchParams({ date_from: spec.yearToDate ? `${period.from.slice(0, 4)}-01-01` : period.from,
    date_to: period.to, sources: spec.sources.join(',') });
  if (period.asOn) params.set('as_on_date', period.asOn);
  return params.toString();
}

function filterRecords(rows: RecordRow[], filters: HotelReportFilters, supported: ReportFilter[]) {
  return rows.filter(row => {
    if (supported.includes('roomType') && filters.roomType && 'room_type_id' in row && row.room_type_id !== filters.roomType) return false;
    if (supported.includes('bookingStatus') && filters.bookingStatus && 'status' in row && key(row.status) !== key(filters.bookingStatus)) return false;
    if (supported.includes('businessSource') && filters.businessSource && 'booking_source' in row && key(row.booking_source) !== key(filters.businessSource)) return false;
    return true;
  });
}

export function renderHotelReport(
  report: ReportDefinition, filters: HotelReportFilters, companyName: string, liveData: HotelReportPayload | null,
): CrystalReportDataResult {
  const spec = getHotelReportSpec(report);
  const searchType = spec?.mode ?? 'date_range';
  const period = periodFor(searchType, filters);
  const supported = spec?.filters ?? [];
  const orderBy = filters.orderBy;
  const base: CrystalReportDataResult = {
    title: report.name, companyName, searchType, defaultOrderBy: '',
    criteriaText: [period ? (period.from === period.to ? criteriaDate(period.from) : `${criteriaDate(period.from)} – ${criteriaDate(period.to)}`) : '',
      supported.includes('bookingStatus') && filters.bookingStatus ? `Status: ${filters.bookingStatus}` : '',
      supported.includes('businessSource') && filters.businessSource ? `Sumber: ${filters.businessSource}` : '',
      orderBy ? `Urutan: ${orderBy}` : ''].filter(Boolean).join('  ·  '),
    headers: ['Data Laporan'],
    rows: [], summary: { totalRecords: 0 },
  };
  if (!spec) return { ...base, emptyMessage: unavailable[report.id] ?? 'Sumber data yang sesuai belum tersedia untuk laporan ini.' };
  if (!period) return { ...base, emptyMessage: 'Pilih rentang tanggal yang valid.' };
  if (!liveData || liveData.report_version !== 2) return base;
  if (spec.sources.some(source => !Array.isArray(liveData[source]))) {
    return { ...base, emptyMessage: 'Sumber data laporan belum tersedia pada konfigurasi tenant ini.' };
  }
  const context: Context = { data: liveData, period,
    records: source => filterRecords(liveData[source] ?? [], filters, supported) };
  const { headers, rows, total, totalLabel, ...layout } = spec.render(context);
  const sortIndex = headers.indexOf(orderBy);
  const sorted = orderBy && sortIndex >= 0 ? [...rows].sort((a, b) => collator.compare(String(a[sortIndex] ?? ''), String(b[sortIndex] ?? ''))) : rows;
  return {
    ...base, ...layout, headers: headers.length ? headers : base.headers, rows: sorted,
    summary: { totalRecords: sorted.length, ...(sorted.length && total !== undefined ? { grandTotalLabel: totalLabel, grandTotalValue: String(total) } : {}) },
  };
}
