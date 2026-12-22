const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const origin = 'https://example.test';
const source = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

function serviceWorker(cacheFiles) {
  const handlers = new Map();
  const deleted = [];
  let skipped = false;
  let claimed = false;
  vm.runInNewContext(source, {
    Request, URL,
    self: {
      location: { href: origin + '/sw.js' },
      addEventListener: (event, handler) => handlers.set(event, handler),
      skipWaiting: () => { skipped = true; },
      clients: { claim: () => { claimed = true; } },
    },
    caches: {
      open: async () => ({ addAll: cacheFiles }),
      keys: async () => ['bollsar-v88', 'bollsar-v95', 'bollsar-v96', 'bollsar-v97', 'bollsar-v98', 'bollsar-v99', 'bollsar-v100', 'bollsar-v101', 'bollsar-v102', 'unrelated'],
      delete: async name => deleted.push(name),
    },
  });
  return {
    dispatch(event) {
      let completion;
      handlers.get(event)({ waitUntil: promise => { completion = promise; } });
      return completion;
    },
    state: () => ({ skipped, claimed, deleted }),
  };
}

test('updating the PWA precaches the offline theme entry points and all shared Three.js imports', async () => {
  const cached = new Set();
  const worker = serviceWorker(async requests => {
    for (const request of requests) {
      assert.equal(request.cache, 'reload');
      const file = decodeURIComponent(new URL(request.url).pathname.slice(1));
      assert(fs.existsSync(path.join(root, file)), file);
      cached.add(file);
    }
  });
  await worker.dispatch('install');
  assert.deepEqual(worker.state(), { skipped: true, claimed: false, deleted: [] });
  const shared = 'themes/kinky-boots-2025-2026-7th-lola/assets/three';
  const required = new Set([
    'index.html', 'settlement.html', 'production-loader.js', 'data.js', 'theme-registry.js',
    'schedule-app.js', 'settlement-app.js', 'venues/seat-maps.js', `${shared}/lola.glb`,
    'themes/elisabeth-2026-6th-lucheni/scheduletab/view.js',
    'themes/elisabeth-2026-6th-lucheni/fonts/fonts.css',
    'themes/elisabeth-2026-6th-lucheni/settlement/theme.css',
  ]);
  for (const id of ['kinky-boots-2024-2025-6th', 'kinky-boots-2025-2026-7th', 'elisabeth-2026-6th']) {
    required.add(`productions/${id}/data/schedule.js`);
    required.add(`productions/${id}/data/seat-map.js`);
    if (!id.startsWith('kinky')) continue;
    for (const file of ['scheduletab/theme.css', 'scheduletab/view.js', 'scheduletab/lola-viewer.css', 'scheduletab/lola-viewer.js', 'settlement/theme.css']) {
      required.add(`themes/${id}-lola/${file}`);
    }
  }
  const schedule = fs.readFileSync(path.join(root, 'productions/kinky-boots-2024-2025-6th/data/schedule.js'), 'utf8');
  const portraits = [...schedule.matchAll(/photo:'([^']+\/assets\/cast\/[^']+)'/g)].map(match => match[1]);
  assert.equal(portraits.length, 46);
  portraits.forEach(file => required.add(file));
  for (const file of required) {
    assert(cached.has(file), `${file} is missing from the offline app shell`);
    if (!file.endsWith('/lola-viewer.js') && !file.startsWith(`${shared}/`)) continue;
    if (!file.endsWith('.js')) continue;
    const module = fs.readFileSync(path.join(root, file), 'utf8');
    for (const [, dependency] of module.matchAll(/\bfrom ['"](\.\.?\/[^'"]+\.js)['"]/g)) {
      required.add(path.posix.normalize(path.posix.join(path.posix.dirname(file), dependency)));
    }
  }
  await worker.dispatch('activate');
  assert.deepEqual(worker.state(), { skipped: true, claimed: true, deleted: ['bollsar-v88', 'bollsar-v95', 'bollsar-v96', 'bollsar-v97', 'bollsar-v98', 'bollsar-v99', 'bollsar-v100', 'bollsar-v101'] });
});

test('a failed precache leaves the existing worker and its essential resources active', async () => {
  const worker = serviceWorker(async () => { throw Error('missing module'); });
  await assert.rejects(worker.dispatch('install'), /missing module/);
  assert.deepEqual(worker.state(), { skipped: false, claimed: false, deleted: [] });
});
