const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.join(__dirname, '..');
const themeId = 'kinky-boots-2024-2025-6th-lola';
const previousThemeId = 'kinky-boots-2025-2026-7th-lola';
const themePath = `themes/${themeId}`;
const read = relative => fs.readFileSync(path.join(root, relative), 'utf8');
const source = read(`${themePath}/scheduletab/view.js`);

function bell() {
  const values = new Map([
    [`bollsar.bell.v1.theme.${previousThemeId}.user-a`, '99']
  ]);
  let owner = 'user-a';
  let displayed;
  const context = {
    KINKY_BELL_COUNTER_ID: themeId,
    authUserId: () => owner,
    localStorage: {
      getItem: key => values.get(key),
      setItem: (key, value) => values.set(key, value)
    },
    setKinkyBellCount: value => { displayed = value; },
    SB: {
      from() { throw Error('Sixth-season bell must not query seventh-season totals'); },
      rpc() { throw Error('Sixth-season bell must not call seventh-season RPC'); }
    }
  };
  vm.createContext(context);
  const begin = source.indexOf('  const bellStorageKey');
  const end = source.indexOf('  function playKinkyBellSound');
  assert.ok(begin >= 0 && end > begin);
  vm.runInContext(source.slice(begin, end) + '\nthis.increment = incrementKinkyBellCounter; this.read = readBellCount;', context);
  return { context, values, owner: value => { owner = value; }, displayed: () => displayed };
}

test('sixth-season bell keeps user and season counters separate without a remote RPC', async () => {
  assert.ok(source.includes(`id:'${themeId}'`));
  assert.doesNotMatch(source, /SB\.rpc|\.from\('kinky_bell_counter'\)/);
  const state = bell();
  assert.equal(state.context.read(), 0);
  await state.context.increment();
  assert.equal(state.displayed(), 1);
  state.owner('user-b');
  assert.equal(state.context.read(), 0);
  await state.context.increment();
  state.owner('user-a');
  assert.equal(state.context.read(), 1);
  state.owner(null);
  assert.equal(state.context.read(), 0);
  assert.equal(state.values.get(`bollsar.bell.v1.theme.${previousThemeId}.user-a`), '99');
  state.values.set(`bollsar.bell.v1.theme.${themeId}.guest`, '-1');
  assert.equal(state.context.read(), 0);
  state.values.set(`bollsar.bell.v1.theme.${themeId}.guest`, 'broken');
  assert.equal(state.context.read(), 0);
  state.context.localStorage.getItem = () => { throw Error('Storage unavailable'); };
  state.context.localStorage.setItem = () => { throw Error('Storage unavailable'); };
  await state.context.increment();
  assert.equal(state.displayed(), 1);
});

test('independent sixth-season styles preserve seventh-season design and resolve shared assets', () => {
  for (const relative of ['scheduletab/theme.css', 'scheduletab/lola-viewer.css', 'settlement/theme.css', 'settlement/export.css']) {
    const css = read(`${themePath}/${relative}`);
    const previous = read(`themes/${previousThemeId}/${relative}`);
    const expected = previous.replaceAll('../assets/', `../../${previousThemeId}/assets/`).replaceAll('\r\n', '\n');
    if (relative === 'settlement/theme.css') {
      assert.ok(css.includes('--seatmap-background:#E9DCD6'));
      assert.ok(previous.includes('--seatmap-background:#E9DCD6'));
    }
    if (relative === 'settlement/export.css') {
      for (const stylesheet of [css,previous]) {
        const panel = stylesheet.match(/\.seat-panel\{([^}]+)\}/)[1];
        assert.ok(!panel.includes('background'),'PNG seat panel must leave the original white backdrop and regional stats visible');
      }
    }
    // Preserve the paper design while allowing each season's verified map/stat layout to differ.
    if (relative === 'settlement/export.css') {
      const rules = text => new Map([...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([,selector,body]) => [selector.trim(),body]));
      const actualRules = rules(css.replaceAll('\r\n','\n')), expectedRules = rules(expected);
      for (const selector of ['body','#board','.backdrop','.separator','.accepted-stamp','.resume-logo','.resume-photo','.resume-details']) {
        assert(expectedRules.has(selector),selector);
        assert.equal(actualRules.get(selector),expectedRules.get(selector),selector+' paper design');
      }
    }
    else if (relative.startsWith('settlement/')) assert.ok(css.replaceAll('\r\n', '\n').startsWith(expected));
    else if (relative === 'scheduletab/theme.css') {
      const portrait = /\.kb-calendar-portrait img\{[^}]+\}/;
      assert.match(css, /\.kb-calendar-portrait img\{[^}]*object-fit:cover/);
      assert.equal(css.replaceAll('\r\n', '\n').replace(portrait, ''), expected.replace(portrait, ''));
    }
    else assert.equal(css.replaceAll('\r\n', '\n'), expected);
    for (const match of css.matchAll(/url\(['"]?([^'"\)]+)['"]?\)/g)) {
      const asset = path.resolve(root, themePath, path.dirname(relative), match[1].split('?')[0]);
      assert.ok(fs.existsSync(asset), `Shared asset exists: ${asset}`);
    }
  }
  const viewer = read(`${themePath}/scheduletab/lola-viewer.js`);
  for (const match of viewer.matchAll(/(?:from |new URL\()'([^']+)'/g)) {
    assert.ok(fs.existsSync(path.resolve(root, themePath, 'scheduletab', match[1])));
  }
  const original = read(`themes/${previousThemeId}/scheduletab/view.js`);
  assert.ok(original.includes(`id:'${previousThemeId}'`));
  assert.ok(original.includes("SB.rpc('ring_kinky_bell')"));
  assert.ok(!original.includes(themeId));
  assert.ok(read('settlement-export.html').includes('productions/kinky-boots-2025-2026-7th/data/schedule.js'));
});

test('sixth-season PNG loads all registered cities and waits for every registered portrait', async () => {
  const html = read(`${themePath}/settlement/export.html`);
  assert.ok(html.includes('<base href="../../../">'));
  assert.ok(html.includes('<script src="venues/seat-maps.js"></script>'));
  assert.ok(html.indexOf('src="venues/seat-maps.js"') < html.indexOf('src="productions/kinky-boots-2024-2025-6th/data/seat-map.js"'));
  const productionScripts = [...html.matchAll(/<script src="(productions\/[^\"]+)"/g)].map(match => match[1]);
  assert.deepEqual(productionScripts, [
    'productions/kinky-boots-2024-2025-6th/data/schedule.js',
    'productions/kinky-boots-2024-2025-6th/data/seat-map.js'
  ]);
  const context = {};
  vm.createContext(context);
  vm.runInContext(read('venues/seat-maps.js') + '\n' + productionScripts.map(read).join('\n') + '\nthis.data = {WORK, ACTORS, ROLES, PERFS, SEAT_MAP, SIXTH_SETTLEMENT_ROSTER};', context);
  const { WORK, ACTORS, ROLES, PERFS, SEAT_MAP, SIXTH_SETTLEMENT_ROSTER } = context.data;
  assert.equal(WORK.id, 'kinky-boots-2024-2025-6th');
  assert.equal(PERFS.length, 125);
  assert.equal(PERFS.filter(perf => perf.cast.lola === 'hong').length, 47);
  assert.equal(PERFS.filter(perf => (perf.venue || WORK.venue) === WORK.venue).length, 85);
  assert.equal(SEAT_MAP.venue, WORK.venue);
  assert.equal(SEAT_MAP.floors.length, 3);

  class Element {
    constructor() { this.children = []; this.style = {}; this.dataset = {}; }
    append(...children) { this.children.push(...children); }
    setAttribute() {}
    getContext() { return { drawImage: image => { this.paintedSource = image.src; } }; }
  }
  const cast = new Element();
  const loads = [];
  const decoders = [];
  class Image {
    naturalWidth = 360;
    naturalHeight = 480;
    decode() { return new Promise(resolve => decoders.push(resolve)); }
  }
  Object.assign(context, {
    loads, Image,
    actorName: id => ACTORS[id].name,
    document: { getElementById: () => cast, createElement: () => new Element() }
  });
  const exporter = read(`${themePath}/settlement/export.js`);
  vm.runInContext(exporter.slice(exporter.indexOf('const cast ='), exporter.indexOf('const pairList=')), context);
  assert.deepEqual(cast.children.map(group => group.children[0].textContent),
    [...ROLES, ...SIXTH_SETTLEMENT_ROSTER].map(role => role.name));
  const cards = cast.children.flatMap(group => group.children.slice(1).flatMap(row => row.children));
  const actorIds = Array.from(ROLES).flatMap(role => Array.from(role.actors));
  const countedCards = cards.filter(card => card.children[2]);
  const canvases = cards.map(card => card.children[0].children[0]);
  assert.deepEqual(countedCards.map(card => card.children[1].textContent), actorIds.map(id => ACTORS[id].name));
  assert.deepEqual(countedCards.map(card => card.children[2].dataset.actor), actorIds);
  assert.deepEqual(actorIds.slice(0, 11), ['hoyoung', 'seokhoon', 'sungkyu', 'jaebeom',
    'euntae', 'jaerim', 'hong', 'seokyung', 'jiwoo', 'hwanhee', 'hana']);
  const angels = SIXTH_SETTLEMENT_ROSTER.find(group => group.name === '엔젤들').actors;
  assert.equal(angels.length, 8);
  assert.deepEqual(Array.from(angels.slice(-2), actor => actor.name), ['김명주', '신동해']);
  assert.equal(SIXTH_SETTLEMENT_ROSTER.find(group => group.name === '스윙').actors.length, 4);
  assert.equal(loads.length, 46);
  assert.ok(canvases.every(canvas => !canvas.paintedSource));
  decoders.forEach(resolve => resolve());
  await Promise.all(loads);
  assert.deepEqual(canvases.map(canvas => canvas.paintedSource), [
    ...actorIds.map(id => ACTORS[id].photo),
    ...Array.from(SIXTH_SETTLEMENT_ROSTER).flatMap(group => Array.from(group.actors, actor => actor.photo))
  ]);
  assert.ok(exporter.includes("const regionalVenues = [['부산', '부산 드림씨어터'], ['광주', '광주예술의전당 대극장'], ['김해', '김해문화의전당 마루홀'], ['성남', '성남아트센터 오페라하우스'], ['고양', '고양아람누리 아람극장'], ['세종', '세종예술의전당 대공연장'], ['대구', '계명아트센터']];"));
  assert.ok(html.includes('서울 좌석 · 블루스퀘어 신한카드홀'));
  assert.ok(!exporter.includes('assets/boots/'));
  assert.ok(exporter.includes('window.SeatLines?.renderExport(document)'));
  assert.ok(!html.includes('7연'));
});

test('sixth-season archive maps all 46 profiles to unique season assets', () => {
  const context = {};
  vm.createContext(context);
  vm.runInContext(read('productions/kinky-boots-2024-2025-6th/data/schedule.js') + '\nthis.cast = { ACTORS, ROLES, SIXTH_SETTLEMENT_ROSTER };', context);
  const { ACTORS, ROLES, SIXTH_SETTLEMENT_ROSTER } = context.cast;
  const { leadProfiles, supporting } = JSON.parse(read('sources/kinky-boots-2024-2025-6th/cast-profiles.json'));
  const profiles = [...leadProfiles, ...supporting.profiles];
  assert.equal(leadProfiles.length, 14);
  assert.equal(supporting.profiles.length, 32);
  assert.equal(new Set(profiles.map(profile => profile.actor)).size, 46);
  assert.equal(new Set(profiles.map(profile => profile.runtime_file)).size, 46);
  for (const profile of profiles) {
    assert.ok(profile.runtime_file.startsWith(themePath + '/assets/cast/'));
    const bytes = fs.readFileSync(path.join(root, profile.runtime_file));
    assert.equal(profile.runtime_file.endsWith('.webp') ? bytes.toString('ascii', 8, 12) : bytes.toString('ascii', 1, 4),
      profile.runtime_file.endsWith('.webp') ? 'WEBP' : 'PNG');
    if (profile.actor_id) {
      const actor = ACTORS[profile.actor_id];
      assert.equal(actor.name, profile.actor);
      assert.equal(actor.photo, profile.runtime_file);
      assert.equal(ROLES.find(role => role.actors.includes(profile.actor_id)).name, profile.role);
    }
  }
  assert.deepEqual(Object.keys(ACTORS).sort(), profiles.flatMap(profile => profile.actor_id || []).sort());
  const roster = new Map(Array.from(SIXTH_SETTLEMENT_ROSTER).flatMap(group => Array.from(group.actors, actor => [actor.photo, actor])));
  assert.equal(roster.size, 30);
  for (const profile of supporting.profiles.filter(profile => !profile.actor_id)) {
    assert.equal(roster.get(profile.runtime_file)?.name, profile.actor);
    assert.equal(roster.get(profile.runtime_file)?.role, profile.role);
  }
});
