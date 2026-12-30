const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const ts = require('typescript');

require.extensions['.ts'] = (mod, filename) => {
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, filename);
};
const { formatInZone, fromZonedInput, resolveZone, toZonedInput, zoneLabel, zonedDate } = require(path.join(__dirname, '../src/lib/zonedTime.ts'));

test('the clock, date, and label follow the zone of the record', () => {
  const checkIn = '2026-12-29T23:30:15.123456Z';
  const clock = zone => `${formatInZone(checkIn, zone, { hour: '2-digit', minute: '2-digit' })} ${zoneLabel(zone)}`;
  assert.equal(clock('Asia/Jakarta'), '06.30 WIB');
  assert.equal(clock('Asia/Makassar'), '07.30 WITA');
  assert.equal(clock('Asia/Jayapura'), '08.30 WIT');
  assert.equal(zonedDate(checkIn, 'Asia/Makassar'), '2026-12-30');
});

test('an empty or unknown zone is read as Asia/Jakarta', () => {
  for (const zone of [undefined, null, '', ' ', 'WITA?']) assert.equal(resolveZone(zone), 'Asia/Jakarta');
});

test('an input value turns back into the same moment', () => {
  assert.equal(toZonedInput('2026-12-29T23:30:15.123456Z', 'Asia/Makassar'), '2026-12-30T07:30:15');
  assert.equal(fromZonedInput('2026-12-30T07:30:15', 'Asia/Makassar'), '2026-12-29T23:30:15.000Z');
  assert.equal(fromZonedInput('2026-12-30T07:30', 'Asia/Makassar'), '2026-12-29T23:30:00.000Z');
  assert.equal(fromZonedInput('2026-12-31T00:00', 'Asia/Jayapura'), '2026-12-30T15:00:00.000Z');
  // Satu jam setelah waktu musim panas mulai.
  assert.equal(fromZonedInput('2026-03-29T03:30', 'Europe/Amsterdam'), '2026-03-29T01:30:00.000Z');
});

test('the zone of the computer does not matter', () => {
  if (process.env.ZONED_TIME_CHILD) return;
  for (const TZ of ['UTC', 'Asia/Jakarta', 'Asia/Makassar', 'America/New_York']) {
    execFileSync(process.execPath, ['--test', __filename], { env: { ...process.env, NODE_TEST_CONTEXT: undefined, ZONED_TIME_CHILD: '1', TZ } });
  }
});
