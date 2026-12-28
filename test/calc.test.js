const test = require('node:test'), assert = require('node:assert');
const TABLES = [require('../rules/2026.json'), require('../rules/2027.json')];
const R = TABLES[0], C = require('../calc.js');
const base = { wage: 1000, pays: 3, young: true, weeksLeft: 10 };
const amounts = (rules, y) => C.walls(rules, y).map(w => w.amount);

for (const rules of TABLES) {
  test(`${rules.year}: young walls are 136/150/159/178/197万円`, () => {
    assert.deepStrictEqual(amounts(rules, true), [1360000, 1500000, 1590000, 1780000, 1970000]);
  });
  test(`${rules.year}: other-age walls are 130/136/178万円`, () => {
    assert.deepStrictEqual(amounts(rules, false), [1300000, 1360000, 1780000]);
  });
  test(`${rules.year}: every rule cites an official source and year`, () => {
    for (const [k, v] of Object.entries(rules)) if (v && typeof v === 'object') {
      assert.match(v.url, /^https:\/\/www\.(nta|nenkin|moj)\.go\.jp\//, k); assert.ok(v.source, k); assert.strictEqual(v.year, rules.year, k);
    }
  });
  test(`${rules.year}: 150万円 is 未満: 1,499,999 ok, 1,500,000 over`, () => {
    const s = ytd => C.compute(rules, { ...base, ytd }).status.find(x => x.id === 'shaho').over;
    assert.strictEqual(s(1499999), false); assert.strictEqual(s(1500000), true);
  });
  test(`${rules.year}: 178万円 = 74万 + 基礎控除104万 (own income tax starts above)`, () => {
    assert.strictEqual(C.walls(rules, true).find(w => w.id === 'tax').amount, 1780000);
  });
}

test('136万円: exactly 136万 keeps 特定扶養 63万, +1 yen moves to 特定親族特別控除 (still 63万)', () => {
  assert.strictEqual(C.parentDed(R, 1360000, true), 630000);
  assert.strictEqual(C.parentDed(R, 1360001, true), 630000);
  assert.strictEqual(C.parentDed(R, 1360001, false), 0);
  assert.strictEqual(C.parentDed(R, 1360000, false), 380000);
});
test('159万円: 63万 up to 159万, 61万 above', () => {
  assert.strictEqual(C.parentDed(R, 1590000, true), 630000);
  assert.strictEqual(C.parentDed(R, 1590001, true), 610000);
});
test('No.1177 table steps', () => {
  const want = [[1640000,610000],[1690000,510000],[1740000,410000],[1790000,310000],[1840000,210000],[1890000,110000],[1940000,60000],[1970000,30000]];
  for (const [y, d] of want) assert.strictEqual(C.parentDed(R, y, true), d, String(y));
});
test('197万円: 3万 at 197万, 0 above', () => {
  assert.strictEqual(C.parentDed(R, 1970000, true), 30000);
  assert.strictEqual(C.parentDed(R, 1970001, true), 0);
});
test('hero example: 980,000 at 1,200/h → 433 h to 150万未満', () => {
  assert.strictEqual(C.compute(R, { ...base, wage: 1200, ytd: 980000 }).hours, 433);
});
test('28h/week binds for international students', () => {
  const r = C.compute(R, { ...base, ytd: 0, intl: true, termWeeks: 10, vacWeeks: 0 });
  assert.strictEqual(r.legalH, 280); assert.strictEqual(r.hours, 280); assert.ok(r.bindLegal);
});
test('vacation uses conservative 40h/week', () => {
  assert.strictEqual(C.compute(R, { ...base, ytd: 0, intl: true, termWeeks: 2, vacWeeks: 3 }).legalH, 2 * 28 + 3 * 40);
});
test('money binds before 28h rule', () => {
  const r = C.compute(R, { ...base, ytd: 1400000, intl: true, termWeeks: 10 });
  assert.strictEqual(r.hours, 99); assert.strictEqual(r.bindLegal, false);
});
test('edge cases: already over, zero wage, garbage input', () => {
  assert.strictEqual(C.compute(R, { ...base, ytd: 2000000 }).hours, 0);
  assert.strictEqual(C.compute(R, { ...base, ytd: 0, wage: 0 }).hours, 0);
  const r = C.compute(R, { wage: 'x', ytd: -5, pays: 0, young: true });
  assert.strictEqual(r.hours, 0); assert.strictEqual(r.perM, 0); assert.strictEqual(r.perW, 0);
});
test('projection flags walls the current pace will cross', () => {
  const r = C.compute(R, { ...base, ytd: 1300000, weekHours: 20, weeksLeft: 10 });
  assert.strictEqual(r.proj, 1500000);
  assert.ok(r.status.find(x => x.id === 'shaho').projOver);
  assert.ok(!r.status.find(x => x.id === 'tokuteiStart').projOver);
});
test('weeksLeft is 0 on Dec 31 night and ~52 on Jan 1', () => {
  assert.strictEqual(C.weeksLeft(new Date(2026, 11, 31, 23, 59)), 0);
  assert.ok(Math.abs(C.weeksLeft(new Date(2026, 0, 1)) - 52.1) < 0.2);
});
test('term + vacation weeks are capped at the weeks left in the year', () => {
  const r = C.compute(R, { ...base, ytd: 0, intl: true, termWeeks: 30, vacWeeks: 2, weeksLeft: 10 });
  assert.strictEqual(r.legalH, 8 * 28 + 2 * 40);
  const v = C.compute(R, { ...base, ytd: 0, intl: true, termWeeks: 5, vacWeeks: 20, weeksLeft: 3.4 });
  assert.strictEqual(v.legalH, 4 * 40);
});
test('without weeksLeft, weeks are taken as typed', () => {
  const { weeksLeft, ...noWl } = base;
  assert.strictEqual(C.compute(R, { ...noWl, ytd: 0, intl: true, termWeeks: 30, vacWeeks: 0 }).legalH, 30 * 28);
});
test('student visa caps: 28 h / 7 days, 8 h a day and 40 h a week in long vacations', () => {
  assert.strictEqual(R.intlWeek.value, 28); assert.strictEqual(R.intlVacDay.value, 8); assert.strictEqual(R.intlVacWeek.value, 40);
  assert.strictEqual(R.intlVacWeek.value, R.intlVacDay.value * 5);
});
test('planned shift income from all jobs is added to what was paid', () => {
  const r = C.compute(R, { ...base, ytd: 1450000, planned: 60000 });
  assert.strictEqual(r.planned, 60000);
  assert.ok(r.status.find(x => x.id === 'shaho').planOver);
  assert.ok(!r.status.find(x => x.id === 'shaho').over);
  assert.ok(!C.compute(R, { ...base, ytd: 1450000 }).status.some(x => x.planOver));
});

test('projection ignores negative or non-numeric weekly hours', () => {
  const C = require('../calc.js'), R = require('../rules/2026.json');
  for (const wh of [-5, 'abc', '']) {
    const r = C.compute(R, { wage: 1200, ytd: 500000, weekHours: wh, weeksLeft: 10 });
    assert.strictEqual(r.proj, 500000, String(wh));
  }
});

test('130万円未満 / 136万円以下 / 178万円以下 / 197万円以下: equality is still under, +1 yen is over', () => {
  for (const rules of TABLES) {
    const other = ytd => C.compute(rules, { ...base, young: false, ytd, wage: 1 });
    assert.strictEqual(other(1299999).status.find(x => x.id === 'shaho').over, false, String(rules.year));
    assert.strictEqual(other(1299999).hours, 0);
    assert.strictEqual(other(1300000).status.find(x => x.id === 'shaho').over, true);
    const young = ytd => C.compute(rules, { ...base, young: true, ytd });
    assert.strictEqual(young(1360000).status.find(x => x.id === 'fuyo').over, false);
    assert.strictEqual(young(1360001).status.find(x => x.id === 'fuyo').over, true);
    assert.strictEqual(young(1780000).status.find(x => x.id === 'tax').over, false);
    assert.strictEqual(young(1780001).status.find(x => x.id === 'tax').over, true);
    assert.strictEqual(young(1970000).status.find(x => x.id === 'tokuteiEnd').over, false);
    assert.strictEqual(young(1970001).status.find(x => x.id === 'tokuteiEnd').over, true);
  }
});

test('hours round down so paid + remaining hours never exceed the 未満 ceiling', () => {
  for (const wage of [1, 7, 999, 1200, 1500]) {
    const r = C.compute(R, { ...base, wage, ytd: 980000 });
    assert.ok(980000 + r.hours * wage <= r.target.at, String(wage));
    assert.ok(r.target.at - (980000 + r.hours * wage) < wage, String(wage));
  }
});

test('planned and projected totals use the same 超 boundary as paid income', () => {
  const at = C.walls(R, true).find(w => w.id === 'shaho').at;
  const eq = C.compute(R, { ...base, ytd: at - 1, planned: 1, wage: 1000, weekHours: 0 });
  assert.strictEqual(eq.status.find(x => x.id === 'shaho').planOver, false);
  const over = C.compute(R, { ...base, ytd: at, planned: 1 });
  assert.strictEqual(over.status.find(x => x.id === 'shaho').planOver, true);
  const projEq = C.compute(R, { ...base, ytd: at - 10000, wage: 1000, weekHours: 1, weeksLeft: 10 });
  assert.strictEqual(projEq.proj, at);
  assert.strictEqual(projEq.status.find(x => x.id === 'shaho').projOver, false);
});

test('特定親族特別控除 drops the yen after each 以下 cap, including 2027', () => {
  for (const rules of TABLES) {
    const k = rules.kyuyoKojo.value, t = rules.tokutei.table;
    for (let i = 0; i < t.length; i++) {
      const y = k + t[i][0];
      assert.strictEqual(C.parentDed(rules, y, true), t[i][1], `${rules.year} ${y}`);
      const next = i + 1 < t.length ? t[i + 1][1] : 0;
      assert.strictEqual(C.parentDed(rules, y + 1, true), next, `${rules.year} ${y}+1`);
    }
  }
});

test('non-finite wage, income, planned pay and weekly hours stay finite and do not invent earnings', () => {
  for (const bad of [Infinity, -Infinity, NaN, '1e309']) {
    const r = C.compute(R, { ...base, wage: bad, ytd: 0 });
    assert.strictEqual(r.hours, 0, String(bad));
    assert.ok(Number.isFinite(r.roomUsed), 'roomUsed ' + bad);
    const y = C.compute(R, { ...base, wage: 1000, ytd: bad });
    assert.ok(Number.isFinite(y.room) && Number.isFinite(y.hours), 'ytd ' + bad);
    const p = C.compute(R, { ...base, ytd: 500000, planned: bad });
    assert.strictEqual(p.planned, 0, 'planned ' + bad);
    assert.ok(!p.status.some(x => x.planOver), 'planOver ' + bad);
    const w = C.compute(R, { ...base, ytd: 500000, wage: 1000, weekHours: bad, weeksLeft: 10 });
    assert.strictEqual(w.proj, 500000, 'weekHours ' + bad);
    assert.ok(!w.status.some(x => x.projOver), 'projOver ' + bad);
  }
  assert.strictEqual(C.shotoku(R, NaN), 0);
  assert.strictEqual(C.parentDed(R, Infinity, true), 630000);
  assert.strictEqual(C.parentDed(R, NaN, false), 380000);
  assert.strictEqual(C.weeksLeft(new Date('not-a-date')), 0);
});

test('negative planned income and week counts are treated as zero', () => {
  const r = C.compute(R, { ...base, ytd: 0, planned: -50, intl: true, termWeeks: -3, vacWeeks: -2 });
  assert.strictEqual(r.planned, 0);
  assert.strictEqual(r.legalH, 0);
  assert.ok(!r.status.some(x => x.planOver));
});
