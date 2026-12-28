const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const core = JSON.parse('[' + /const CORE = \[([\s\S]*?)\];/.exec(sw)[1].replace(/'/g, '"') + ']');

test('every precached file exists', () => {
  for (const f of core) if (f !== './') assert.ok(fs.existsSync(path.join(root, f)), f);
});
test('runtime scripts, fonts and manifest icons are in the service-worker cache list', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const needed = new Set(['index.html', 'manifest.webmanifest']);
  for (const m of html.matchAll(/<script src="([^"]+)"/g)) needed.add(m[1].split('?')[0]);
  for (const m of html.matchAll(/url\((fonts\/[^)]+)\)/g)) needed.add(m[1]);
  for (const f of needed) assert.ok(core.includes(f), f + ' not in sw.js CORE');
  assert.match(sw, /atojikan-v\d+/);
  assert.match(sw, /ignoreSearch:\s*true/);
});
test('both yearly rule tables are precached and the page loads the table for the calendar year', () => {
  assert.ok(core.includes('rules/2026.json'));
  assert.ok(core.includes('rules/2027.json'));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /RULE_YEAR/);
  assert.match(html, /rules\/'\s*\+\s*RULE_YEAR/);
  assert.ok(!/fetch\('rules\/2026\.json'\)/.test(html));
});
test('manifest icons exist and are precached for offline install', () => {
  const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  for (const i of m.icons) {
    assert.ok(fs.existsSync(path.join(root, i.src)), i.src);
    assert.ok(core.includes(i.src), i.src + ' not in sw.js CORE');
  }
});
test('add buttons do not share a class with the fixed summary bar', () => {
  // .mini is the hidden-until-scrolled summary bar; reusing it made ＋ buttons invisible (0.3.0)
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const id of ['addJob', 'addShift', 'addVac']) {
    const m = new RegExp(`<button class="([^"]*)" id="${id}"`).exec(html);
    assert.ok(m, id); assert.ok(!m[1].split(' ').includes('mini'), id);
  }
});

test('font subsets cover every character in the UI text (run tools/subset-fonts.py after changing text)', () => {
  const fs = require('fs'), root = __dirname + '/../';
  const have = new Set(fs.readFileSync(root + 'fonts/chars.txt', 'utf8'));
  const text = fs.readFileSync(root + 'index.html', 'utf8') + fs.readFileSync(root + 'i18n.js', 'utf8');
  const missing = [...new Set(text)].filter(c => c.codePointAt(0) > 0x7e && !have.has(c));
  assert.deepStrictEqual(missing, []);
});
test('every form control has an accessible name (static rows and the rendered shift/job/vacation rows)', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const forIds = new Set([...html.matchAll(/<label for="([^"]+)"/g)].map(m => m[1]));
  const controls = [...html.matchAll(/<(input|select)\b[^>]*>/g)].map(m => m[0]).filter(c => !/type="file"/.test(c));
  assert.ok(controls.length > 10);
  for (const c of controls) {
    const id = (/\bid="([^"]+)"/.exec(c) || [])[1];
    assert.ok(/aria-label(ledby)?="[^"]+"/.test(c) || (id && forIds.has(id)), c);
    assert.ok(!/aria-label="(h|wage)"/.test(c), 'localised label: ' + c);
  }
});
test('job ids are escaped where they go into HTML and selectors', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(!/value="\$\{j\.id\}"/.test(html));
  assert.ok(!/\[value="\$\{j\.id\}"\]/.test(html));
});
