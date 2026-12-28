const test = require('node:test'), assert = require('node:assert');
const tables = [require('../rules/2026.json'), require('../rules/2027.json')];
const KEYS = ['kyuyoKojo', 'kiso', 'fuyoShotoku', 'fuyoKojo', 'tokutei', 'shaho', 'intlWeek', 'intlVacDay', 'intlVacWeek'];

for (const R of tables) {
  test(`${R.year}: 特定親族特別控除 table: income caps rise, deductions fall`, () => {
    const t = R.tokutei.table;
    for (let i = 1; i < t.length; i++) {
      assert.ok(t[i][0] > t[i - 1][0], `cap ${i}`);
      assert.ok(t[i][1] < t[i - 1][1], `deduction ${i}`);
    }
    assert.ok(t[0][0] > R.fuyoShotoku.value, 'table starts above the 扶養 income limit');
  });
  test(`${R.year}: every rule value is a positive number and every url is https`, () => {
    for (const [k, v] of Object.entries(R)) {
      if (!v || typeof v !== 'object') continue;
      assert.match(v.url, /^https:\/\//, k);
      for (const f of ['value', 'young', 'other']) if (f in v) assert.ok(Number.isFinite(v[f]) && v[f] > 0, `${k}.${f}`);
    }
  });
  test(`${R.year}: year, era, official amounts and 220万円 給与所得控除 threshold`, () => {
    assert.strictEqual(R.year, R === tables[0] ? 2026 : 2027);
    assert.strictEqual(R.era, R.year === 2026 ? '令和8年分' : '令和9年分');
    for (const k of KEYS) {
      assert.ok(R[k], k);
      assert.strictEqual(R[k].year, R.year, k);
      assert.ok(R[k].source, k);
      assert.match(R[k].url, /^https:\/\/www\.(nta|nenkin|moj)\.go\.jp\//, k);
    }
    assert.strictEqual(R.kyuyoKojo.value, 740000);
    assert.match(R.kyuyoKojo.desc, /220万円以下/);
    assert.doesNotMatch(R.kyuyoKojo.desc, /190万円/);
    assert.strictEqual(R.kiso.value, 1040000);
    assert.strictEqual(R.fuyoShotoku.value, 620000);
    assert.strictEqual(R.fuyoKojo.young, 630000);
    assert.strictEqual(R.fuyoKojo.other, 380000);
    assert.deepStrictEqual(R.tokutei.table, [[850000,630000],[900000,610000],[950000,510000],[1000000,410000],[1050000,310000],[1100000,210000],[1150000,110000],[1200000,60000],[1230000,30000]]);
    assert.strictEqual(R.shaho.young, 1500000);
    assert.strictEqual(R.shaho.other, 1300000);
    assert.strictEqual(R.intlWeek.value, 28);
    assert.strictEqual(R.intlVacDay.value, 8);
    assert.strictEqual(R.intlVacWeek.value, 40);
  });
}

test('calendar year selects 2026 through 2026 and 2027 from 2027; unknown years fall back', () => {
  const html = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
  const m = /const RULE_YEAR = y => ([^;]+);/.exec(html);
  assert.ok(m, 'RULE_YEAR');
  const RULE_YEAR = new Function('y', 'return (' + m[1] + ');');
  assert.strictEqual(RULE_YEAR(2025), 2026);
  assert.strictEqual(RULE_YEAR(2026), 2026);
  assert.strictEqual(RULE_YEAR(2027), 2027);
  assert.strictEqual(RULE_YEAR(2028), 2027);
  const fs = require('fs'), path = require('path');
  for (const y of [2025, 2026, 2027, 2028, 2030]) {
    const file = path.join(__dirname, '..', 'rules', RULE_YEAR(y) + '.json');
    assert.ok(fs.existsSync(file), file);
    assert.strictEqual(JSON.parse(fs.readFileSync(file, 'utf8')).year, RULE_YEAR(y));
  }
});

test('令和9年分 keeps the 令和8年分 amounts; note cites the 2026-12-18 outline', () => {
  const [a, b] = tables;
  for (const k of KEYS) {
    for (const f of ['value', 'young', 'other']) if (f in a[k]) assert.strictEqual(b[k][f], a[k][f], `${k}.${f}`);
    if (a[k].table) assert.deepStrictEqual(b[k].table, a[k].table, k);
    assert.strictEqual(b[k].url, a[k].url, k);
  }
  assert.match(b.note, /令和9年度/);
  assert.match(b.note, /2026-12-18/);
  assert.match(b.kyuyoKojo.url, /1410/);
  assert.match(b.kiso.url, /1199/);
});
