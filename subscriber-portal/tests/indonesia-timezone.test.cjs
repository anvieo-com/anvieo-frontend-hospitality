const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

require.extensions['.ts'] = (mod, filename) => {
  mod._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, filename);
};
const { INDONESIA_TIMEZONES, timezoneOfProvince } = require(path.join(__dirname, '../src/lib/indonesiaTimezone.ts'));

test('each of the 38 provinces has one Indonesian timezone', () => {
  const codes = 'AC SU SB RI KR JA SS BB BE LA BT JK JB JT YO JI KB KT KS KI KU BA NB NT SA GO ST SR SN SG MA MU PA PB PD PE PS PT'.split(' ');
  assert.equal(new Set(codes).size, 38);
  const known = INDONESIA_TIMEZONES.map(zone => zone.value);
  for (const code of codes) assert.ok(known.includes(timezoneOfProvince(`ID-${code}`)), code);
});

test('Kalimantan is split between WIB and WITA; unknown places stay empty', () => {
  assert.equal(timezoneOfProvince('ID-KT'), 'Asia/Jakarta');
  assert.equal(timezoneOfProvince('ID-KI'), 'Asia/Makassar');
  assert.equal(timezoneOfProvince('ID-PA'), 'Asia/Jayapura');
  for (const code of [undefined, null, '', 'MY-12', 'ID-XX']) assert.equal(timezoneOfProvince(code), '');
});
