const test = require('node:test'), assert = require('node:assert');
const R = require('../rules/2026.json'), S = require('../shifts.js');
const sh = (date, start, end, job = 'a') => ({ date, start, end, job });

test('a shift past midnight books the part after 0:00 on the next day', () => {
  const { hours } = S.dayHours([sh('2026-10-30', '22:00', '03:00')]);
  assert.strictEqual(hours[S.dayNum('2026-10-30')], 2);
  assert.strictEqual(hours[S.dayNum('2026-10-31')], 3);
});
test('a shift ending exactly at 24:00 / 0:00 stays on its own day', () => {
  assert.deepStrictEqual(Object.values(S.dayHours([sh('2026-10-30', '18:00', '24:00')]).hours), [6]);
  assert.deepStrictEqual(Object.values(S.dayHours([sh('2026-10-30', '18:00', '00:00')]).hours), [6]);
});
test('hours-only shifts and bad input', () => {
  const { hours } = S.dayHours([{ date: '2026-11-02', hours: 4.5 }, { date: 'x', hours: 3 }, sh('2026-11-02', '10:00', '10:00')]);
  assert.deepStrictEqual(hours, { [S.dayNum('2026-11-02')]: 4.5 });
});

test('overlapping shifts (two jobs at once) are counted once and reported', () => {
  const r = S.dayHours([sh('2026-11-02', '10:00', '15:00', 'a'), sh('2026-11-02', '14:00', '18:00', 'b'), sh('2026-11-02', '11:00', '12:00', 'b')]);
  assert.strictEqual(r.hours[S.dayNum('2026-11-02')], 8);
  assert.strictEqual(r.overlaps.length, 2);
});
test('back-to-back shifts are not an overlap', () => {
  const r = S.dayHours([sh('2026-11-02', '10:00', '14:00'), sh('2026-11-02', '14:00', '18:00', 'b')]);
  assert.strictEqual(r.overlaps.length, 0); assert.strictEqual(r.hours[S.dayNum('2026-11-02')], 8);
});

test('28 h is checked over any 7 days, not calendar weeks', () => {
  // Thu–Sun 7 h each = 28 h in Mon–Sun week; plus Mon–Wed next week 7 h each.
  // Every calendar week is ≤ 28, but Thu..Wed = 49 h.
  const days = ['2026-11-05', '2026-11-06', '2026-11-07', '2026-11-08', '2026-11-09', '2026-11-10', '2026-11-11'];
  const r = S.check(R, days.map(d => sh(d, '10:00', '17:00')), []);
  assert.strictEqual(r.max, 49); assert.strictEqual(r.maxFrom, '2026-11-05'); assert.ok(r.over.length > 0);
});
test('exactly 28 h in 7 days is fine, 28.5 h is over', () => {
  const four = ['2026-11-02', '2026-11-03', '2026-11-04', '2026-11-05'].map(d => sh(d, '10:00', '17:00'));
  assert.strictEqual(S.check(R, four, []).over.length, 0);
  assert.ok(S.check(R, four.concat([sh('2026-11-08', '10:00', '10:30')]), []).over.length > 0);
});
test('a midnight shift moves hours into the next window', () => {
  const r = S.check(R, [sh('2026-11-01', '20:00', '04:00'), ...['2026-11-02', '2026-11-03', '2026-11-04'].map(d => sh(d, '09:00', '17:00'))], []);
  assert.strictEqual(r.max, 32);
  const w = r.windows.find(x => x.from === '2026-11-02');
  assert.strictEqual(w.hours, 28); assert.ok(!r.over.includes(w));
});

const VAC = [{ from: '2027-02-10', to: '2027-03-31' }];
test('inside a long vacation the week limit is 40 h and the day limit 8 h', () => {
  const five = ['2027-02-15', '2027-02-16', '2027-02-17', '2027-02-18', '2027-02-19'].map(d => sh(d, '09:00', '17:00'));
  const r = S.check(R, five, VAC);
  assert.strictEqual(r.max, 40); assert.strictEqual(r.over.length, 0); assert.strictEqual(r.dayOver.length, 0);
  assert.strictEqual(S.check(R, [sh('2027-02-15', '09:00', '18:00')], VAC).dayOver.length, 1);
});
test('a window straddling the vacation start uses 28 h (conservative)', () => {
  // 2/7–2/9 term, 2/10– vacation: 8 h on 2/9 and 4 × 8 h on 2/10–2/13 = 40 h in one 7-day window
  const s = ['2027-02-09', '2027-02-10', '2027-02-11', '2027-02-12', '2027-02-13'].map(d => sh(d, '09:00', '17:00'));
  const r = S.check(R, s, VAC);
  assert.ok(r.over.some(w => w.from === '2027-02-07' && w.limit === 28 && !w.vac));
  assert.ok(r.windows.some(w => w.from === '2027-02-10' && w.vac && w.limit === 40));
});
test('vacation end date is inclusive; the next day is term time again', () => {
  assert.ok(S.isVac(VAC, S.dayNum('2027-03-31'))); assert.ok(!S.isVac(VAC, S.dayNum('2027-04-01')));
});

test('room on a date is the tightest of its 7 windows', () => {
  const s = [sh('2026-11-02', '09:00', '17:00'), sh('2026-11-05', '09:00', '19:00')];
  assert.strictEqual(S.roomOn(R, s, [], '2026-11-07'), 10);
  assert.strictEqual(S.roomOn(R, s, [], '2026-11-11'), 18);
  assert.strictEqual(S.roomOn(R, s, [], '2026-11-20'), 28);
  assert.strictEqual(S.roomOn(R, [sh('2027-02-15', '09:00', '14:00')], VAC, '2027-02-15'), 3);
});

test('income is summed per employer, planned shifts counted separately', () => {
  const jobs = [{ id: 'a', name: 'Cafe', wage: 1100 }, { id: 'b', name: 'Juku', wage: 1500 }];
  const r = S.byJob(jobs, [sh('2026-10-20', '10:00', '14:00', 'a'), sh('2026-10-30', '18:00', '21:00', 'b'), { date: '2026-11-01', hours: 2, job: 'b' }], '2026-10-24');
  assert.strictEqual(r.rows[0].income, 4400); assert.strictEqual(r.rows[1].hours, 5);
  assert.strictEqual(r.income, 4400 + 7500); assert.strictEqual(r.future, 7500);
});
test('a shift with an unknown job falls back to the first job', () => {
  assert.strictEqual(S.byJob([{ id: 'a', wage: 1000 }], [{ date: '2026-10-01', hours: 3, job: 'zzz' }], '2026-10-24').income, 3000);
});

test('times: 24:00 is end of day, 24:30 and 25:00 are invalid', () => {
  const S = require('../shifts.js');
  assert.strictEqual(S.mins('24:00'), 1440);
  assert.ok(isNaN(S.mins('24:30')));
  assert.ok(isNaN(S.mins('25:00')));
});
test('a night shift on 12/31 puts the hours after midnight on 1/1', () => {
  const S = require('../shifts.js');
  const h = S.dayHours([{ date: '2026-12-31', start: '22:00', end: '03:00' }]).hours;
  assert.strictEqual(h[S.dayNum('2026-12-31')], 2);
  assert.strictEqual(h[S.dayNum('2027-01-01')], 3);
});

test('backup round-trips and restore() drops junk', () => {
  const st = { jobs: [{ id: 'a', name: 'コンビニ', wage: '1200' }], shifts: [{ date: '2026-10-27', start: '10:00', end: '15:00', hours: '', job: 'a' }], vac: [{ from: '2026-12-20', to: '2027-01-07' }] };
  const b = JSON.parse(JSON.stringify(S.backup(st)));
  assert.deepStrictEqual(S.restore(b), st);
  const messy = { ...b, jobs: [...b.jobs, null, { name: 'no id' }], shifts: [...b.shifts, { date: 'bad' }, { date: '2026-10-28', hours: 3, job: 'gone', evil: '<x>' }], vac: [{ from: 'x', to: 'y' }] };
  const r = S.restore(messy);
  assert.strictEqual(r.jobs.length, 1); assert.strictEqual(r.vac.length, 0);
  assert.deepStrictEqual(r.shifts[1], { date: '2026-10-28', start: '', end: '', hours: '3', job: 'a' });
});
test('restore() refuses files that are not a backup', () => {
  for (const o of [null, {}, { app: 'other', v: 1, jobs: [], shifts: [], vac: [] }, { app: 'ato-jikan', v: 2, jobs: [], shifts: [], vac: [] }, { app: 'ato-jikan', v: 1, jobs: {}, shifts: [], vac: [] }])
    assert.throws(() => S.restore(o), /backup/);
});
test('impossible calendar dates are rejected instead of rolling over', () => {
  for (const s of ['2026-02-30', '2026-02-29', '2026-04-31', '2026-13-01', '2026-00-10', '2026-01-00'])
    assert.ok(isNaN(S.dayNum(s)), s);
  assert.ok(!isNaN(S.dayNum('2028-02-29')));
  assert.strictEqual(S.dayStr(S.dayNum('2028-02-29')), '2028-02-29');
  assert.ok(!isNaN(S.dayNum('2026-02-28')));
  assert.ok(isNaN(S.dayNum(['2026-10-27'])));
  assert.ok(isNaN(S.dayNum(20261027)));
});
test('impossible dates are ignored by interval, dayHours, roomOn and isVac', () => {
  assert.strictEqual(S.interval({ date: '2026-02-30', start: '10:00', end: '12:00' }), null);
  assert.deepStrictEqual(S.dayHours([{ date: '2026-02-30', hours: 4 }, { date: '2026-04-31', start: '10:00', end: '12:00' }]).hours, {});
  assert.strictEqual(S.roomOn(R, [], [], '2026-02-30'), null);
  assert.ok(!S.isVac([{ from: '2026-02-30', to: '2026-03-02' }], S.dayNum('2026-03-01')));
  assert.ok(!S.isVac([{ from: '2026-03-10', to: '2026-03-01' }], S.dayNum('2026-03-05')));
});
test('non-finite hours and wages are ignored', () => {
  for (const hours of [Infinity, -Infinity, NaN, 'Infinity', '-Infinity']) {
    assert.deepStrictEqual(S.dayHours([{ date: '2026-11-02', hours }]).hours, {});
    assert.strictEqual(S.shiftHours({ date: '2026-11-02', hours }), 0);
  }
  assert.strictEqual(S.shiftHours({ date: '2026-11-02', hours: 3.5 }), 3.5);
  assert.deepStrictEqual(S.dayHours([{ date: '2026-11-02', hours: 3.5 }]).hours, { [S.dayNum('2026-11-02')]: 3.5 });
  for (const wage of [Infinity, -Infinity, NaN, 'Infinity']) {
    const r = S.byJob([{ id: 'a', wage }], [{ date: '2026-11-02', hours: 2, job: 'a' }], '2026-11-01');
    assert.strictEqual(r.rows[0].wage, 0); assert.strictEqual(r.income, 0); assert.ok(Number.isFinite(r.income));
  }
  assert.strictEqual(S.byJob([{ id: 'a', wage: 1100 }], [{ date: '2026-11-02', hours: Infinity, job: 'a' }], '2026-11-01').income, 0);
});
test('restore() drops impossible dates, non-string dates and reversed vacation ranges', () => {
  const r = S.restore({ app: 'ato-jikan', v: 1,
    jobs: [{ id: 'a', name: 'A', wage: '1000' }],
    shifts: [
      { date: '2026-02-30', hours: 2, job: 'a' },
      { date: '2026-02-29', hours: 2, job: 'a' },
      { date: '2026-04-31', hours: 2, job: 'a' },
      { date: '2026-13-01', hours: 2, job: 'a' },
      { date: '2026-00-10', hours: 2, job: 'a' },
      { date: '2026-01-00', hours: 2, job: 'a' },
      { date: ['2026-10-27'], hours: 2, job: 'a' },
      { date: '2028-02-29', hours: 2, job: 'a' },
      { date: '2026-10-27', hours: 2, job: 'a' }
    ],
    vac: [
      { from: '2026-02-30', to: '2026-03-02' },
      { from: '2026-12-20', to: '2026-02-30' },
      { from: ['2026-12-20'], to: '2027-01-07' },
      { from: '2027-01-07', to: '2026-12-20' },
      { from: '2026-12-20', to: '2027-01-07' }
    ] });
  assert.deepStrictEqual(r.shifts.map(sh => sh.date), ['2028-02-29', '2026-10-27']);
  assert.deepStrictEqual(r.vac, [{ from: '2026-12-20', to: '2027-01-07' }]);
});
test('restore() only keeps safe job ids (they go into HTML attributes) and re-links shifts', () => {
  const bad = '"><img src=x onerror=alert(1)>';
  const r = S.restore({ app: 'ato-jikan', v: 1, vac: [],
    jobs: [{ id: bad, name: 'A', wage: '1000' }, { id: 'ok_1', name: 'B', wage: '1100' }, { id: 'ok_1', name: 'C', wage: '1200' }, { id: 5, name: 'D', wage: '900' }],
    shifts: [{ date: '2026-11-01', hours: 2, job: bad }, { date: '2026-11-02', hours: 3, job: 'ok_1' }, { date: '2026-11-03', hours: 1, job: 5 }, { date: '2026-11-04', hours: 1 }] });
  for (const j of r.jobs) assert.match(j.id, /^[A-Za-z0-9_-]{1,32}$/);
  assert.strictEqual(new Set(r.jobs.map(j => j.id)).size, 4, 'ids stay unique');
  assert.deepStrictEqual(r.jobs.map(j => j.name), ['A', 'B', 'C', 'D']);
  const nameOf = id => r.jobs.find(j => j.id === id).name;
  assert.deepStrictEqual(r.shifts.map(sh => nameOf(sh.job)), ['A', 'B', 'D', 'A']);
});
