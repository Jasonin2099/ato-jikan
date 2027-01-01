const test = require('node:test'), assert = require('node:assert');
const C = require('../calc.js'), S = require('../shifts.js');
const R = require('../rules/2027.json');
const sh = (date, start, end) => ({ date, start, end, job: 'a' });

test('weeksLeft drops to 0 at the end of 2026 and jumps back above 52 weeks on 2027-01-01', () => {
  assert.strictEqual(C.weeksLeft(new Date(2026, 11, 31, 23, 59)), 0);
  const jan1 = C.weeksLeft(new Date(2027, 0, 1, 0, 0));
  assert.ok(jan1 > 52 && jan1 < 53, String(jan1));
  assert.ok(C.weeksLeft(new Date(2027, 0, 1)) > C.weeksLeft(new Date(2026, 11, 31, 12, 0)));
});

test('a 7-day window that crosses New Year still counts as one consecutive week', () => {
  const days = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'];
  const r = S.check(R, days.map(d => sh(d, '10:00', '15:00')), []);
  const w = r.windows.find(x => x.from === '2026-12-28');
  assert.ok(w, 'window starting 2026-12-28');
  assert.strictEqual(w.to, '2027-01-03');
  assert.strictEqual(w.hours, 35);
  assert.ok(r.over.some(x => x.from === '2026-12-28' && x.to === '2027-01-03'));
});

test('a vacation that spans New Year includes both 12/31 and 1/1', () => {
  const vac = [{ from: '2026-12-20', to: '2027-01-07' }];
  assert.ok(S.isVac(vac, S.dayNum('2026-12-31')));
  assert.ok(S.isVac(vac, S.dayNum('2027-01-01')));
  assert.ok(S.isVac(vac, S.dayNum('2027-01-07')));
  assert.ok(!S.isVac(vac, S.dayNum('2027-01-08')));
  assert.strictEqual(S.dayStr(S.dayNum('2026-12-31') + 1), '2027-01-01');
});
