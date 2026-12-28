const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { pendingOperationalNotes, hasHousekeepingRemark, hasOperationalGroup, operationalGroupMetadata } = require('../src/components/hotel/operationalActions.ts');
const today = '2026-12-29';
const emptyGroup = { groupCode: '', groupName: '', totalRooms: 1, masterFolio: '', contactPerson: '' };

test('no operational data leaves all four indicators inactive, including placeholder groups and whitespace remarks', () => {
  assert.deepEqual(pendingOperationalNotes([], today), { messages: [], followUps: [], dueFollowUp: undefined });
  assert.equal(hasOperationalGroup(false, emptyGroup), false);
  assert.equal(hasOperationalGroup(true, emptyGroup), false);
  for (const remark of [undefined, null, '', ' \n\t']) assert.equal(hasHousekeepingRemark(remark), false);
});

test('only actionable messages, follow-ups and wake-up calls are counted independently', () => {
  const msg = { kind: 'message', status: 'PENDING', date: today };
  const follow = { kind: 'follow_up', status: 'PENDING', date: '2026-12-30' };
  const call = { kind: 'wake_up', status: 'PENDING', date: '2026-12-28' };
  const completed = ['DONE', 'VOID'].flatMap(status => [msg, follow, call].map(n => ({ ...n, status })));
  assert.deepEqual(pendingOperationalNotes([msg, ...completed], today), { messages: [msg], followUps: [], dueFollowUp: undefined });
  assert.deepEqual(pendingOperationalNotes([follow, call, ...completed], today), { messages: [], followUps: [follow, call], dueFollowUp: call });
  assert.deepEqual(pendingOperationalNotes(completed, today), pendingOperationalNotes([], today));
  assert.equal(pendingOperationalNotes([{ ...call, date: '' }], today).dueFollowUp, undefined);
});

test('actual group membership and HK notes activate independently; group removal clears persisted metadata', () => {
  const group = { ...emptyGroup, groupName: 'Corporate', groupCode: 'GR-1', totalRooms: 5 };
  assert.equal(hasOperationalGroup(true, group), true);
  assert.equal(hasOperationalGroup(false, group), false);
  assert.equal(hasOperationalGroup(true, { ...emptyGroup, groupName: '  ' }), false);
  assert.equal(hasHousekeepingRemark('Extra towels'), true);
  assert.equal(operationalGroupMetadata(true, group).group_booking_no, 'GR-1');
  assert.deepEqual(operationalGroupMetadata(false, group), { is_group_booking: false, group_booking_no: '', group_name: '', group_total_rooms: null, group_master_folio: '', group_contact: '' });
});

test('both reservation forms disable empty or unauthorized action buttons and retain independent creation routes', () => {
  for (const file of ['ReservationWizard.tsx', 'WalkInCheckInWizard.tsx']) {
    const source = fs.readFileSync(path.join(__dirname, '../src/components/hotel', file), 'utf8');
    const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    assert.equal(ast.parseDiagnostics.length, 0, file);
    assert.match(source, /const canManageOperational = !readOnly && \(initialReservation\?\.id \? canUpdate : canCreate\)/);
    for (const [short, has] of [['Msg', 'hasMsg'], ['Fu', 'hasFu'], ['Grp', 'hasGrp'], ['Hk', 'hasHk']]) {
      const disabled = 'is' + short + 'Disabled';
      assert.ok(source.includes('const ' + disabled + ' = !canManageOperational || !' + has), file + ' ' + short);
      const buttons = [];
      function visit(node) {
        if (ts.isJsxOpeningElement(node) && node.tagName.getText(ast) === 'button') {
          const attrs = node.attributes.properties;
          if (attrs.some(a => ts.isJsxAttribute(a) && a.name.getText(ast) === 'disabled' && a.initializer?.getText(ast) === '{' + disabled + '}')) buttons.push(node);
        }
        ts.forEachChild(node, visit);
      }
      visit(ast);
      assert.equal(buttons.length, 1, file + ' ' + short);
      const action = buttons[0].attributes.properties.find(a => ts.isJsxAttribute(a) && a.name.getText(ast) === 'onClick');
      assert.ok(action.initializer.getText(ast).startsWith('{' + disabled + ' ? undefined :'), file + ' ' + short);
    }
    for (const label of ['Add Guest Message', 'Set Group Booking', 'Add Follow Up', 'Add Wakeup Call']) assert.ok(source.includes(label), file + ' ' + label);
    assert.ok(source.includes('hasHousekeepingRemark(remarks.hk)'));
    assert.ok(source.includes('operationalGroupMetadata(isGroupBooking, groupData)'));
  }
});
