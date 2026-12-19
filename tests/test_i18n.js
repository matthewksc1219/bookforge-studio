/* BookForge Studio i18n tests — 三語 key 完整對齊、無空字串。Run: node tests/test_i18n.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

function loadI18n() {
  const candidates = ['../js/i18n.js', '../i18n.js', '../assets/i18n.js', '../src/i18n.js'];
  for (const rel of candidates) {
    const p = path.join(__dirname, rel);
    if (fs.existsSync(p)) return require(p);
  }
  throw new Error('i18n.js not found in any known location: ' + candidates.join(', '));
}
const i18n = loadI18n();
const STRINGS = i18n.STRINGS || i18n.strings || i18n;

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok - ' + name); }
  catch (e) { failed++; console.log('  FAIL - ' + name + '\n       ' + e.message); }
}

console.log('i18n tests');
const langs = Object.keys(STRINGS).filter(k => STRINGS[k] && typeof STRINGS[k] === 'object');

test('exactly three languages: zh-Hant + zh-Hans/zh-CN + en', () => {
  assert.strictEqual(langs.length, 3, 'langs=' + langs.join(','));
  assert.ok(langs.includes('zh-Hant'));
  assert.ok(langs.includes('zh-Hans') || langs.includes('zh-CN'));
  assert.ok(langs.includes('en'));
});

const base = 'zh-Hant';
const baseKeys = Object.keys(STRINGS[base]).sort();

test('substantial string table (>50 keys)', () => {
  assert.ok(baseKeys.length > 50, 'keys=' + baseKeys.length);
});

for (const lang of langs) {
  test(`keys fully aligned: ${lang} == ${base}`, () => {
    assert.deepStrictEqual(Object.keys(STRINGS[lang]).sort(), baseKeys);
  });
  test(`no empty/non-string values: ${lang}`, () => {
    for (const [k, v] of Object.entries(STRINGS[lang])) {
      assert.strictEqual(typeof v, 'string', `${lang}.${k} not a string`);
      assert.ok(v.trim().length > 0, `${lang}.${k} is empty`);
    }
  });
}

test('t() returns localised string and falls back safely', () => {
  assert.strictEqual(typeof i18n.t, 'function');
  const key = baseKeys[0];
  assert.strictEqual(i18n.t('en', key), STRINGS.en[key]);
  assert.strictEqual(i18n.t(base, key), STRINGS[base][key]);
  // unknown lang -> zh-Hant fallback; unknown key -> key itself (never blank/crash)
  assert.strictEqual(i18n.t('xx-unknown', key), STRINGS[base][key]);
  assert.strictEqual(i18n.t('en', '__no_such_key__'), '__no_such_key__');
});

test('langs list (if exported) matches string tables', () => {
  if (Array.isArray(i18n.langs)) {
    const ids = i18n.langs.map(l => (typeof l === 'string' ? l : l.id || l.code));
    for (const lang of langs) assert.ok(ids.includes(lang), lang + ' missing from langs list');
  }
});

console.log(`\ni18n tests: ${passed} passed, ${failed} failed (${baseKeys.length} keys x ${langs.length} langs)`);
process.exit(failed ? 1 : 0);
