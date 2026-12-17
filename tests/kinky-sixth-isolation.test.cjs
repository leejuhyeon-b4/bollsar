const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');

const SIXTH = 'kinky-boots-2024-2025-6th';
const SEVENTH = 'kinky-boots-2025-2026-7th';
const USER_A = { id:'uuid-a', email:'account-a@bollsar.app' };
const USER_B = { id:'uuid-b', email:'account-b@bollsar.app' };
const dataSource = fs.readFileSync('data.js', 'utf8');
const settlementSource = fs.readFileSync('settlement-app.js', 'utf8');
const settlementFunctions = settlementSource.slice(
  settlementSource.indexOf('const VISIT_COLOR_STORAGE_KEY ='),
  settlementSource.indexOf('/* 배역별 고정 조합 헬퍼 */')
);
assert(settlementFunctions.includes('function seatVisitCounts'));
const plain = value => JSON.parse(JSON.stringify(value));
const storage = values => ({
  getItem:key => values.has(key) ? values.get(key) : null,
  setItem:(key,value) => values.set(key,String(value)),
  removeItem:key => values.delete(key)
});

// In-memory RLS emulation checks application scoping; it never contacts Supabase.
function createSession (production, shared) {
  let principal = null;
  const calls = [];
  const client = {
    from (table) {
      assert.equal(table, 'records');
      const filters = [];
      let operation;
      const query = {
        select (columns) {
          assert.equal(columns, 'perf_key, seat');
          operation = 'select';
          return query;
        },
        delete () { operation = 'delete'; return query; },
        eq (column,value) { filters.push([column,value]); return query; },
        async upsert (rows,options) {
          assert.equal(options.onConflict, 'user_id,production_id,perf_key');
          for (const row of rows) {
            assert.equal(row.user_id, principal.id);
            const rowKey = [row.user_id,row.production_id,row.perf_key].join('/');
            shared.database.set(rowKey, plain(row));
          }
          calls.push({ operation:'upsert', owner:principal.id, rows:plain(rows) });
          return { error:null };
        },
        then (resolve,reject) {
          try {
            assert(principal);
            assert(filters.some(([column,value]) => column === 'production_id' && value === production));
            if (operation === 'delete') {
              assert(filters.some(([column,value]) => column === 'user_id' && value === principal.id));
              assert(filters.some(([column]) => column === 'perf_key'));
            }
            const matches = [...shared.database.entries()].filter(([,row]) =>
              row.user_id === principal.id && filters.every(([column,value]) => row[column] === value)
            );
            if (operation === 'delete') for (const [rowKey] of matches) shared.database.delete(rowKey);
            calls.push({ operation, owner:principal.id, filters:plain(filters) });
            resolve({ data:matches.map(([,row]) => ({ perf_key:row.perf_key, seat:row.seat })), error:null });
          } catch (error) { reject(error); }
        }
      };
      return query;
    }
  };
  const context = vm.createContext({
    localStorage:storage(shared.local),
    sessionStorage:storage(shared.session),
    console:{ warn () {}, error () {} },
    supabase:{ createClient:() => client },
    setPrincipal:user => { principal = user; }
  });
  const productionData = ['schedule.js','seat-map.js'].map(file =>
    fs.readFileSync('productions/' + production + '/data/' + file,'utf8')
  ).join('\n');
  vm.runInContext(fs.readFileSync('venues/seat-maps.js','utf8') + '\n' + productionData + '\n' + dataSource, context);
  context.window = { BollsarThemeRegistry:{ selectedThemeId:() => production + '-lola' } };
  vm.runInContext([
    'let hongOnly = false, includeTour = true, completedOnly = false;',
    'let visitColors = {};',
    settlementFunctions,
    'globalThis.api = {',
    'setUser(user) { AUTH_USER = user; setPrincipal(user); MY_RECORDS = loadLocalRecords(user); },',
    'async save(records) { MY_RECORDS = records; await saveRecords(); },',
    'async pull() { await pullRecords(); return MY_RECORDS; },',
    'async remove(key) { MY_RECORDS = MY_RECORDS.filter(record => record.key !== key); await removeRecordRemote(key); await saveRecords(); },',
    'localKey(user) { return recordsStorageKey(user); },',
    'loadLocal(user) { return loadLocalRecords(user); },',
    'merge() { return mergeLocalIntoCloud(); },',
    'authStorage, favoriteKey:favoritePairStorageKey, favorites:loadFavoritePairs, paletteKey:visitColorStorageKey,',
    'savePalette(colors) { visitColors = colors; saveVisitColors(); }, palette:loadVisitColors,',
    'stats() { const records = myRecords(); return { keys:records.map(item => item.rec.key), seats:[...seatVisitCounts(records)], total:denominator() }; },',
    'seatCounts(venue) { return [...seatVisitCounts(myRecords(),seatMapForVenue(venue))]; },',
    'setRecords(records) { MY_RECORDS = records; },',
    'setFilters(filters) { ({ includeTour, hongOnly } = filters); },',
    'firstKey:perfKey(PERFS.find(perf => (perf.venue || WORK.venue) === SEAT_MAP.venue)), count:PERFS.length, venue:SEAT_MAP.venue,',
    'mixedVenueCounts() { return [...seatVisitCounts([',
    "{ perf:{ venue:SEAT_MAP.venue }, rec:{ seat:'1-1-8' } },",
    "{ perf:{ venue:SEAT_MAP.venue }, rec:{ seat:'1-1-8' } },",
    "{ perf:{ venue:'미확인 지방 공연장' }, rec:{ seat:'1-1-8' } },",
    '{ perf:{ venue:SEAT_MAP.venue }, rec:{ seat:null } }',
    '])]; } };'
  ].join('\n'), context);
  return { api:context.api, calls, context };
}
const memory = () => ({ local:new Map(), session:new Map(), database:new Map() });

test('OP3 24 and 27 persist, update visit statistics, and delete independently of regular seats', async () => {
  const { api } = createSession(SIXTH,memory());
  api.setUser(USER_A);
  const keys = ['2024|9|7|14:00','2024|9|8|14:00','2024|9|10|19:30'];
  let records = keys.map((key,i) => ({ key,seat:i === 2 ? '1-1-8' : '1-OP3-24' }));
  await api.save(records);
  assert.deepEqual(plain(await api.pull()),records);
  assert.deepEqual(plain(api.stats()),{ keys,seats:[['1-OP3-24',2],['1-1-8',1]],total:125 });
  records = records.map((record,i) => i === 0 ? { ...record,seat:'1-OP3-27' } : record);
  await api.save(records);
  assert.deepEqual(plain(await api.pull()),records);
  assert.deepEqual(plain(api.stats()).seats,[['1-OP3-27',1],['1-OP3-24',1],['1-1-8',1]]);
  await api.remove(keys[0]);
  assert.deepEqual(plain(await api.pull()),records.slice(1));
  assert.deepEqual(plain(api.stats()).seats,[['1-OP3-24',1],['1-1-8',1]]);
});

test('same performance key supports isolated account and season read/write/update/delete', async () => {
  const shared = memory();
  const sixth = createSession(SIXTH,shared);
  const seventh = createSession(SEVENTH,shared);
  const key = '2024|9|7|14:00';
  const owners = [
    [sixth,USER_A,'1-1-8'],
    [sixth,USER_B,'2-1-1'],
    [seventh,USER_A,'1-OP-1'],
    [seventh,USER_B,'2-A-1']
  ];
  for (const [session,user,seat] of owners) {
    session.api.setUser(user);
    await session.api.save([{ key,seat }]);
  }
  assert.equal(shared.database.size,4);
  const localKeys = owners.map(([session,user]) => session.api.localKey(user));
  assert.equal(new Set(localKeys).size,4);
  for (const [session,user,seat] of owners) {
    session.api.setUser(user);
    assert.deepEqual(plain(await session.api.pull()),[{ key,seat }]);
    assert.deepEqual(plain(session.api.loadLocal(user)),[{ key,seat }]);
  }
  sixth.api.setUser(USER_A);
  await sixth.api.save([{ key,seat:'1-2-7' }]);
  assert.equal(shared.database.size,4);
  seventh.api.setUser(USER_A);
  assert.deepEqual(plain(await seventh.api.pull()),[{ key,seat:'1-OP-1' }]);
  sixth.api.setUser(USER_B);
  assert.deepEqual(plain(await sixth.api.pull()),[{ key,seat:'2-1-1' }]);
  sixth.api.setUser(USER_A);
  assert.deepEqual(plain(await sixth.api.pull()),[{ key,seat:'1-2-7' }]);
  await sixth.api.remove(key);
  assert.equal(shared.database.size,3);
  assert.deepEqual(plain(await sixth.api.pull()),[]);
  for (const [session,user,seat] of owners.slice(1)) {
    session.api.setUser(user);
    assert.deepEqual(plain(await session.api.pull()),[{ key,seat }]);
  }
  assert.equal(shared.session.size,0,'record data belongs to owner-scoped local cache');
  assert.equal(JSON.parse(shared.local.get(localKeys[0])).length,0);
  assert.equal(sixth.calls.filter(call => call.operation === 'delete').length,1);
});

test('legacy, guest and other-season caches cannot merge into a sixth-season account', async () => {
  const shared = memory();
  const legacy = JSON.stringify([{ key:'legacy', seat:'1-1-8' }]);
  shared.local.set('bollsar.records.v2.user.uuid-a',legacy);
  shared.local.set('aebaeryeok.records.v2.user.uuid-a',legacy);
  shared.local.set('aebaeryeok.records.v1',legacy);
  shared.local.set('bollsar.records.v2.production.' + SIXTH + '.guest',legacy);
  shared.local.set('bollsar.records.v2.production.' + SEVENTH + '.user.uuid-a',legacy);
  const sixth = createSession(SIXTH,shared);
  sixth.api.setUser(USER_A);
  assert.deepEqual(plain(sixth.api.loadLocal(USER_A)),[]);
  await sixth.api.merge();
  assert.equal(shared.database.size,0);
  assert.equal(shared.local.has(sixth.api.localKey(USER_A)),false);
  assert.equal(shared.local.get('bollsar.records.v2.user.uuid-a'),legacy);
  sixth.api.setUser(USER_B);
  assert.deepEqual(plain(sixth.api.loadLocal(USER_B)),[]);
});

test('remember-me auth storage keeps local and session tokens distinct and removes stale copies', () => {
  const shared = memory();
  const { api } = createSession(SIXTH,shared);
  api.authStorage.setItem('auth-test','session-token');
  assert.equal(shared.session.get('auth-test'),'session-token');
  assert.equal(shared.local.has('auth-test'),false);
  shared.local.set('bollsar.auth.remember','1');
  api.authStorage.setItem('auth-test','persistent-token');
  assert.equal(shared.local.get('auth-test'),'persistent-token');
  assert.equal(shared.session.has('auth-test'),false);
  assert.equal(api.authStorage.getItem('auth-test'),'persistent-token');
  shared.local.set('bollsar.auth.remember','0');
  api.authStorage.setItem('auth-test','new-session-token');
  assert.equal(shared.local.has('auth-test'),false);
  assert.equal(shared.session.get('auth-test'),'new-session-token');
  api.authStorage.removeItem('auth-test');
  assert.equal(shared.local.has('auth-test'),false);
  assert.equal(shared.session.has('auth-test'),false);
});

test('settlement resolves only active-season performances and excludes other-venue seat counts', () => {
  const shared = memory();
  const sixth = createSession(SIXTH,shared).api;
  const seventh = createSession(SEVENTH,shared).api;
  const records = [
    { key:sixth.firstKey, seat:'1-1-8' },
    { key:seventh.firstKey, seat:'1-OP-1' },
    { key:'unknown|key', seat:'1-1-8' }
  ];
  sixth.setRecords(records);
  seventh.setRecords(records);
  assert.deepEqual(plain(sixth.stats()),{ keys:[sixth.firstKey], seats:[['1-1-8',1]], total:125 });
  assert.deepEqual(plain(seventh.stats()),{ keys:[seventh.firstKey], seats:[['1-OP-1',1]], total:seventh.count });
  assert.notEqual(sixth.venue,seventh.venue);
  assert.deepEqual(plain(sixth.mixedVenueCounts()),[['1-1-8',2]]);
});

test('sixth favorites reject unscoped legacy data and palettes remain account/season/theme scoped', () => {
  const shared = memory();
  const sixthSession = createSession(SIXTH,shared);
  const sixth = sixthSession.api;
  const seventh = createSession(SEVENTH,shared).api;
  shared.local.set('bollsar.favorite-pairs.v1.account-a',JSON.stringify([{ lola:'hong' }]));
  shared.local.set('hongcal.favorite-pairs.v1.account-a',JSON.stringify([{ lola:'hong' }]));
  shared.local.set('bollsar.favorite-pairs.v1.production.' + SEVENTH + '.account-a',JSON.stringify([{ lola:'seokyung' }]));
  shared.local.set('bollsar.visit-colors.v1.account-a',JSON.stringify({ 1:'red' }));
  sixth.setUser(USER_A);
  assert.deepEqual(plain(sixth.favorites()),[]);
  assert.equal(shared.local.has(sixth.favoriteKey()),false);
  assert.match(sixth.favoriteKey(),/production\.kinky-boots-2024-2025-6th\.account-a$/);
  shared.local.set(sixth.favoriteKey(),JSON.stringify([{ lola:'hong' }]));
  assert.deepEqual(plain(sixth.favorites()),[{ lola:'hong' }]);
  const keys = [];
  for (const [session,user] of [[sixth,USER_A],[sixth,USER_B],[seventh,USER_A],[seventh,USER_B]]) {
    session.setUser(user);
    keys.push(session.paletteKey());
  }
  assert.equal(new Set(keys).size,4);
  assert.equal(keys[0],'bollsar.visit-colors.v1.production.' + SIXTH + '.theme.' + SIXTH + '-lola.account-a');
  assert(keys.every(key => !shared.local.has(key)),'legacy palettes must not be imported');
  sixth.setUser(USER_B);
  assert.deepEqual(plain(sixth.favorites()),[]);
  sixth.setUser(USER_A);
  sixth.savePalette({ 1:'red' });
  assert.equal(shared.local.get(keys[0]),'{"1":"red"}');
  assert(keys.slice(1).every(key => !shared.local.has(key)));
  sixthSession.context.window.BollsarThemeRegistry.selectedThemeId = () => SIXTH + '-future';
  assert.notEqual(sixth.paletteKey(),keys[0]);
  assert.equal(shared.local.has(sixth.paletteKey()),false);
  assert.equal(shared.local.get(keys[0]),'{"1":"red"}');
});

test('an unverified regional venue cannot open the Seoul seat selector', () => {
  const scheduleApp = fs.readFileSync('schedule-app.js','utf8');
  const context = vm.createContext({ WORK:{ venue:'블루스퀘어 신한카드홀' }, SEAT_MAP:{ venue:'블루스퀘어 신한카드홀' }, TOUR_SEAT_VENUES:{}, seatMapForVenue:() => null });
  vm.runInContext(scheduleApp.slice(scheduleApp.indexOf('function tourSeatSelectHTML ('),scheduleApp.indexOf('/* 선택이 바뀌면')),context);
  assert.equal(context.seatSelectHTML({seat:null},{venue:'unverified-regional-venue'}),'');
  assert.equal(context.seatSelectHTML({seat:null},{venue:'부산 드림씨어터'}),'');
  assert.equal(context.seatSelectHTML({seat:null},{venue:'광주예술의전당 대극장'}),'');
});

test('Busan records persist independently and tour filters retain Seoul totals and seats', async () => {
  const shared = memory();
  const { api } = createSession(SIXTH,shared);
  const seoul = { key:'2024|9|7|14:00', seat:'1-OP3-24' };
  const busan = { key:'2024|11|23|14:00', seat:null };
  api.setUser(USER_A);
  await api.save([seoul,busan]);
  assert.deepEqual(plain(await api.pull()),[seoul,busan]);
  assert.deepEqual(plain(api.stats()),{ keys:[seoul.key,busan.key], seats:[['1-OP3-24',1]], total:125 });
  for (const [includeTour,hongOnly,total,keys] of [
    [true,true,47,[seoul.key,busan.key]], [false,true,25,[seoul.key]], [false,false,85,[seoul.key]]
  ]) {
    api.setFilters({ includeTour,hongOnly });
    assert.deepEqual(plain(api.stats()),{ keys, seats:[['1-OP3-24',1]], total });
  }
  api.setUser(USER_B);
  await api.save([busan]);
  assert.deepEqual(plain(await api.pull()),[busan]);
  api.setUser(USER_A);
  assert.deepEqual(plain(await api.pull()),[seoul,busan]);
  await api.remove(busan.key);
  assert.deepEqual(plain(await api.pull()),[seoul]);
  api.setUser(USER_B);
  assert.deepEqual(plain(await api.pull()),[busan]);
});

test('Gwangju records can reload, update and delete without altering Seoul, Busan or another account', async () => {
  const shared = memory();
  const { api } = createSession(SIXTH,shared);
  const seoul = { key:'2024|9|7|14:00', seat:'1-OP3-24' };
  const busan = { key:'2024|11|23|14:00', seat:null };
  const gwangju = { key:'2024|12|7|19:00', seat:null };
  api.setUser(USER_A);
  await api.save([seoul,busan,gwangju]);
  const reloaded = createSession(SIXTH,shared).api;
  reloaded.setUser(USER_A);
  assert.deepEqual(plain(await reloaded.pull()),[seoul,busan,gwangju]);
  // Even a stale regional record with a Seoul-style seat must not count on the Seoul map.
  await reloaded.save([seoul,busan,{ ...gwangju,seat:seoul.seat }]);
  assert.deepEqual(plain(reloaded.stats()),{ keys:[seoul.key,busan.key,gwangju.key],seats:[[seoul.seat,1]],total:125 });
  reloaded.setUser(USER_B);
  await reloaded.save([gwangju]);
  reloaded.setUser(USER_A);
  await reloaded.pull();
  await reloaded.remove(gwangju.key);
  assert.deepEqual(plain(await reloaded.pull()),[seoul,busan]);
  reloaded.setUser(USER_B);
  assert.deepEqual(plain(await reloaded.pull()),[gwangju]);
});

test('Maru OP and regular seats save, update and delete within their owner and venue', async () => {
  const shared = memory();
  const { api } = createSession(SIXTH,shared);
  const venue = '김해문화의전당 마루홀';
  const seoul = { key:'2024|9|7|14:00',seat:'1-OP3-24' };
  const busan = { key:'2024|11|23|14:00',seat:null };
  const gwangju = { key:'2024|12|7|14:00',seat:null };
  const op = { key:'2024|12|15|14:00',seat:'1-OP1-OA5' };
  const regular = { key:'2024|12|15|19:00',seat:'1-1-A1' };
  api.setUser(USER_A);
  await api.save([seoul,busan,gwangju,op,regular]);
  assert.deepEqual(plain(await api.pull()),[seoul,busan,gwangju,op,regular]);
  assert.deepEqual(plain(api.seatCounts(venue)),[[op.seat,1],[regular.seat,1]]);
  assert.deepEqual(plain(api.stats()).seats,[[seoul.seat,1]]);
  const updated = { ...op,seat:'1-OP4-OB11' };
  await api.save([seoul,busan,gwangju,updated,regular]);
  const reloaded = createSession(SIXTH,shared).api;
  reloaded.setUser(USER_A);
  assert.deepEqual(plain(await reloaded.pull()),[seoul,busan,gwangju,updated,regular]);
  assert.deepEqual(plain(reloaded.seatCounts(venue)),[[updated.seat,1],[regular.seat,1]]);
  reloaded.setUser(USER_B);
  assert.deepEqual(plain(await reloaded.pull()),[]);
  await reloaded.save([op]);
  reloaded.setUser(USER_A);
  await reloaded.pull();
  await reloaded.remove(updated.key);
  assert.deepEqual(plain(await reloaded.pull()),[seoul,busan,gwangju,regular]);
  await reloaded.remove(regular.key);
  assert.deepEqual(plain(await reloaded.pull()),[seoul,busan,gwangju]);
  reloaded.setUser(USER_B);
  assert.deepEqual(plain(await reloaded.pull()),[op]);
});

test('the existing Goyang manual OP record format remains isolated by account and season', async () => {
  const shared = memory();
  const sixth = createSession(SIXTH,shared);
  const seventh = createSession(SEVENTH,shared);
  const entries = [sixth,seventh].flatMap(session => {
    const key = vm.runInContext("perfKey(PERFS.find(p => p.venue === '고양아람누리 아람극장'))",session.context);
    return [USER_A,USER_B].map(user => ({ session,user,key }));
  });
  // Format compatibility fixtures only; these do not establish physical OP seat numbers.
  const seat = 'TV:GOY:1:OP:1:1';
  for (const { session,user,key } of entries) {
    session.api.setUser(user);
    await session.api.save([{ key,seat }]);
  }
  assert.equal(shared.database.size, 4);
  assert.equal(new Set(entries.map(({ session,user }) => session.api.localKey(user))).size, 4);
  for (const { session,user,key } of entries) {
    session.api.setUser(user);
    assert.deepEqual(plain(await session.api.pull()), [{ key,seat }]);
    assert.deepEqual(plain(session.api.loadLocal(user)), [{ key,seat }]);
  }
  const first = entries[0];
  first.session.api.setUser(first.user);
  await first.session.api.save([{ key:first.key,seat:'TV:GOY:1:OP:1:2' }]);
  await first.session.api.remove(first.key);
  assert.deepEqual(plain(await first.session.api.pull()), []);
  for (const { session,user,key } of entries.slice(1)) {
    session.api.setUser(user);
    assert.deepEqual(plain(await session.api.pull()), [{ key,seat }]);
  }
});
