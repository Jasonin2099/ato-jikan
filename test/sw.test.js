const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');

function loadSW(cacheStore) {
  const listeners = {};
  const deleted = [];
  const caches = {
    keys: async () => [...cacheStore.keys()],
    delete: async k => { deleted.push(k); return cacheStore.delete(k); },
    open: async name => {
      if (!cacheStore.has(name)) cacheStore.set(name, new Map());
      const bucket = cacheStore.get(name);
      return {
        addAll: async () => {},
        put: async (req, res) => { bucket.set(String(req.url || req), res); },
        match: async req => bucket.get(String(req.url || req))
      };
    },
    match: async () => undefined
  };
  const self = {
    addEventListener(type, fn) { listeners[type] = fn; },
    skipWaiting() { return Promise.resolve(); },
    clients: { claim() { return Promise.resolve(); } }
  };
  const ctx = {
    self, caches, URL, Promise, console,
    location: { origin: 'https://example.test' },
    fetch: async () => ({ ok: true, clone() { return this; } })
  };
  vm.runInNewContext(src, ctx);
  return { listeners, deleted, cacheStore };
}

async function dispatch(listeners, type) {
  let pending = Promise.resolve();
  listeners[type]({ waitUntil(p) { pending = Promise.resolve(p); } });
  await pending;
}

test('activate deletes old ato-jikan caches and leaves other apps on the same origin alone', async () => {
  const current = /const CACHE = '([^']+)'/.exec(src)[1];
  const store = new Map([
    ['atojikan-v0', new Map()],
    [current, new Map()],
    ['other-app-v1', new Map([['/other', 'keep']])]
  ]);
  const { listeners, deleted, cacheStore } = loadSW(store);
  await dispatch(listeners, 'activate');
  assert.deepStrictEqual(deleted.sort(), ['atojikan-v0']);
  assert.ok(cacheStore.has(current));
  assert.ok(cacheStore.has('other-app-v1'));
  assert.strictEqual(cacheStore.get('other-app-v1').get('/other'), 'keep');
});
