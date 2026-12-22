/* ═══════════════════════════════════════════════════════════
   볼살씨 — 공용 데이터 · 헬퍼 (PRD_v3)
   ───────────────────────────────────────────────────────────
   스케줄 탭(index.html)과 정산판 탭(settlement.html)이 같은 회차·기록
   데이터를 쓰므로 한 파일로 분리한다. 각 페이지는 이 파일을 먼저 로드한 뒤
   자기 화면 스크립트를 실행한다.

   데이터 출처: 운영자 제공 〈캐스팅 스케줄〉 4장 (sources/elisabeth-2026-6th/schedule/original-*.jpg).
     프리뷰 2026-08-16 ~ 현재까지 공개된 마지막 회차 2026-10-23.
     후속 스케줄이 올라오면 이 파일의 PERFS(및 필요 시 RANGE.max)만 교체한다 —
     화면 코드는 손대지 않는다.

   ⚠️ 아직 미확인: 실제 막공일(폐막 ~2026-11-15 예정, 마지막 회차 미발표), 배우 사진.
   ═══════════════════════════════════════════════════════════ */

/* ── 고정 주체 ── 정산판 기본값. "고정 해제" 시에만 공동출연 배우로 전환된다.
   강홍석은 '루케니' 역. cast 값이 이 상수와 일치할 때 강홍석 회차로 친다. */
const HONG = 'hong';

/* 공연 일정의 기준일은 관객과 공연장이 있는 한국 시간으로 계산한다.
   브라우저를 자정 너머 계속 열어둔 경우에도 아래 감시기가 TODAY를 갱신한다. */
const KOREA_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric'
});
const koreaDateParts = (date = new Date()) => {
  const parts = Object.fromEntries(
    KOREA_DATE_FORMATTER.formatToParts(date)
      .filter(part => part.type !== 'literal')
      .map(part => [part.type, Number(part.value)])
  );
  return { y: parts.year, m: parts.month, d: parts.day };
};
const TODAY = koreaDateParts();

function refreshToday () {
  const next = koreaDateParts();
  if (next.y === TODAY.y && next.m === TODAY.m && next.d === TODAY.d) return false;

  const previous = { ...TODAY };
  Object.assign(TODAY, next);
  window.dispatchEvent(new CustomEvent('todaychange', {
    detail: { previous, current: { ...TODAY } }
  }));
  return true;
}

if (typeof setInterval === 'function') setInterval(refreshToday, 60 * 1000);
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !refreshToday()) refreshPerformanceState();
  });
}

/* 좌석 색 — 유저가 정산판에서 고르는 색 (PRD_v3 4.1 / v2 7.2).
   앉은 횟수를 "같은 색의 진하기"가 아니라 "아예 다른 색"으로 구분한다.
   떨어져 있는 좌석끼리는 진하기 차이를 눈으로 못 재기 때문이다.
   빨주노초파남보 무지개 순 파스텔 8색을 두고, 유저가 횟수 칸마다 하나씩 끌어다 놓는다. */
const SEAT_COLORS = [
  { id:'rose',   hex:'#EBA0A6', label:'빨강' },
  { id:'amber',  hex:'#F0BE93', label:'주황' },
  { id:'gold',   hex:'#EFDD97', label:'노랑' },
  { id:'moss',   hex:'#B4D49E', label:'초록' },
  { id:'teal',   hex:'#9BD7C8', label:'청록' },
  { id:'slate',  hex:'#A6C3E6', label:'파랑' },
  { id:'indigo', hex:'#A9ABDF', label:'남색' },
  { id:'plum',   hex:'#CBABDD', label:'보라' }
];

/* 앉은 횟수 → 색. 기본값은 비워 둔다 — 유저가 팔레트에서 칸으로 끌어다 놓기 전엔
   색 칸이 점선 원형(빈칸)으로 남는다. */
const VISIT_LEVELS = [1, 2, 3, 4];
const DEFAULT_VISIT_COLORS = {};
const visitLabel = n => n >= 4 ? '4회+' : n + '회';

/* ═══════════════════════════════════════════════════════════
   Supabase — 아이디/비번 로그인 + 관극 기록 동기화

   ⚠️ Supabase 대시보드에서 먼저 해둘 것:
   1) Authentication → Providers → Email → "Confirm email" 끄기 (필수).
      아이디를 `<id>@bollsar.local` 가짜 이메일로 저장하므로 확인 메일이 안 감.
   2) "Allow new users to sign up" 켜져 있어야 함 (기본값).
   3) SQL Editor 에서 아래 실행:

      create table if not exists public.records (
        user_id       uuid not null references auth.users(id) on delete cascade,
        production_id text not null,
        perf_key      text not null,
        seat          text,
        updated_at    timestamptz not null default now(),
        primary key (user_id, production_id, perf_key)
      );
      alter table public.records enable row level security;
      create policy "records private to owner" on public.records
        for all to authenticated
        using (auth.uid() = user_id) with check (auth.uid() = user_id);
   ═══════════════════════════════════════════════════════════ */
const SUPABASE_URL  = 'https://ymzxbfyupsnyaqqawoyc.supabase.co';
const SUPABASE_ANON = 'sb_publishable_bx73KKDi7lZkeaDoGnndrA_GySTgosF';
/* 아이디를 `<id>@ID_EMAIL_DOMAIN` 가짜 이메일로 만들어 Supabase Auth 에 넣는다.
   Supabase 가 "email invalid" 를 뱉으면 이 도메인만 바꾸면 된다 (MX 있는 도메인 필요할 수 있음). */
const ID_EMAIL_DOMAIN = 'bollsar.app';
const ACTIVE_PRODUCTION_ID = WORK.id;
const REC_KEY = 'bollsar.records.v2';
const LEGACY_REC_KEYS = ['aebaeryeok.records.v2'];
const REMEMBER_KEY = 'bollsar.auth.remember';
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;
const PASSWORD_RULE_TEXT = '8자 이상이며 영문·숫자·특수문자를 모두 포함해야 합니다.';

/* 자동 로그인 체크박스: 켜짐 = localStorage(영구), 꺼짐 = sessionStorage(탭 닫으면 끝) */
const authStorage = {
  getItem (k) { try { return localStorage.getItem(k) ?? sessionStorage.getItem(k); } catch { return null; } },
  setItem (k, v) {
    try {
      const keep = localStorage.getItem(REMEMBER_KEY) === '1';
      (keep ? localStorage : sessionStorage).setItem(k, v);
      (keep ? sessionStorage : localStorage).removeItem(k);
    } catch {}
  },
  removeItem (k) { try { localStorage.removeItem(k); sessionStorage.removeItem(k); } catch {} }
};

let SB = null;
try {
  if (typeof supabase !== 'undefined' && supabase.createClient) {
    SB = supabase.createClient(SUPABASE_URL, SUPABASE_ANON, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storage: authStorage }
    });
  } else {
    console.warn('[auth] supabase-js 를 불러오지 못했습니다 — 로그인 비활성, 로컬 저장만.');
  }
} catch (e) {
  console.error('[auth] Supabase 클라이언트 생성 실패:', e);
  SB = null;
}

let AUTH_USER = null;   // Supabase user or null

const idToEmail = id => `${String(id).trim().toLowerCase()}@${ID_EMAIL_DOMAIN}`;
const idOk = id => /^[a-z0-9][a-z0-9._-]{2,19}$/i.test(String(id || '').trim());

function authMsg (e) {
  const m = ((e && e.message) || '').toLowerCase();
  if (m.includes('invalid login')) return '아이디 또는 비밀번호가 맞지 않습니다.';
  if (m.includes('already') && m.includes('regist')) return '이미 있는 아이디입니다.';
  if (m.includes('user already')) return '이미 있는 아이디입니다.';
  if (m.includes('password')) return PASSWORD_RULE_TEXT;
  if (m.includes('rate') && m.includes('limit')) return '잠시 후 다시 시도해 주세요.';
  if (m.includes('signups not allowed')) return '지금은 회원가입을 받지 않습니다.';
  return (e && e.message) || '알 수 없는 오류가 났어요.';
}

async function authSignIn (id, pw, remember) {
  if (!SB) return { message: '서버에 연결할 수 없습니다.' };
  localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0');
  const { error } = await SB.auth.signInWithPassword({ email: idToEmail(id), password: pw });
  if (error) return { message: authMsg(error) };
  return null;
}
async function authSignUp (id, pw, remember) {
  if (!SB) return { message: '서버에 연결할 수 없습니다.' };
  localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0');
  const { data, error } = await SB.auth.signUp({ email: idToEmail(id), password: pw });
  if (error) return { message: authMsg(error) };
  if (!data.session) return { message: '가입은 됐지만 자동 로그인이 안 됐어요. 로그인 탭에서 다시 시도해 주세요. (대시보드에서 이메일 확인을 껐는지 확인)' };
  return null;
}
async function authSignOut () { if (SB) await SB.auth.signOut(); }

/* ── 관극 기록 저장소 ──
   캐시 키를 Supabase user UUID별로 격리한다. 소유자를 판별할 수 없는 예전 전역 캐시는
   보존하되 앱에서 읽거나 자동 병합하지 않는다. 계정 전환 시 다른 사용자의 기록이
   섞이는 일을 막기 위해 로그인 상태에서는 절대 게스트 키를 조회하지 않는다. */
function migrateStorageValue (storage, currentKey, legacyKeys) {
  try {
    const current = storage.getItem(currentKey);
    if (current !== null) return current;
    for (const legacyKey of legacyKeys) {
      const legacy = storage.getItem(legacyKey);
      if (legacy === null) continue;
      storage.setItem(currentKey, legacy);
      return legacy;
    }
  } catch (_) {}
  return null;
}

const recordOwnerSuffix = user =>
  user && user.id
    ? `user.${user.id}`
    : 'guest';

const recordsStorageKeyFor = (prefix, user) =>
  `${prefix}.production.${ACTIVE_PRODUCTION_ID}.${recordOwnerSuffix(user)}`;

const legacyRecordsStorageKeyFor = (prefix, user) =>
  `${prefix}.${recordOwnerSuffix(user)}`;

const recordsStorageKey = user =>
  recordsStorageKeyFor(REC_KEY, user);

function migratedRecordsStorageKey (user = AUTH_USER) {
  const currentKey = recordsStorageKey(user);
  if (ACTIVE_PRODUCTION_ID === 'kinky-boots-2024-2025-6th') return currentKey;

  migrateStorageValue(
    localStorage,
    currentKey,
    [REC_KEY, ...LEGACY_REC_KEYS].map(
      prefix =>
        legacyRecordsStorageKeyFor(
          prefix,
          user
        )
    )
  );

  return currentKey;
}

function loadLocalRecords (user = AUTH_USER) {
  try {
    const list = JSON.parse(localStorage.getItem(migratedRecordsStorageKey(user)) || '[]');
    return Array.isArray(list) ? list.filter(r => r && r.key) : [];
  } catch { return []; }
}
function loadRecords () { return loadLocalRecords(); }   // 하위 호환

let MY_RECORDS = loadLocalRecords();

async function pullRecords () {
  if (!SB || !AUTH_USER) return;

  const { data, error } = await SB
    .from('records')
    .select('perf_key, seat')
    .eq(
      'production_id',
      ACTIVE_PRODUCTION_ID
    );

  if (error) {
    MY_RECORDS =
      loadLocalRecords(AUTH_USER);

    console.warn(
      '[records] pull:',
      error.message
    );

    return;
  }

  MY_RECORDS = (data || []).map(r => ({
    key: r.perf_key,
    seat: r.seat
  }));
}

async function mergeLocalIntoCloud () {
  if (!SB || !AUTH_USER) return;
  const local = loadLocalRecords(AUTH_USER);
  if (!local.length) return;
  const have = new Set(MY_RECORDS.map(r => r.key));
  const add = local.filter(r => !have.has(r.key));
  if (!add.length) return;
  MY_RECORDS = MY_RECORDS.concat(add);
  await saveRecords();
}

async function saveRecords () {
  try {
    localStorage.setItem(
      recordsStorageKey(AUTH_USER),
      JSON.stringify(MY_RECORDS)
    );
  } catch {}

  if (!SB || !AUTH_USER) return;

  const rows = MY_RECORDS.map(r => ({
    user_id: AUTH_USER.id,
    production_id:
      ACTIVE_PRODUCTION_ID,
    perf_key: r.key,
    seat: r.seat
  }));

  if (!rows.length) return;

  const { error } = await SB
    .from('records')
    .upsert(rows, {
      onConflict:
        'user_id,production_id,perf_key'
    });

  if (error) {
    console.warn(
      '[records] save:',
      error.message
    );
  }
}

async function removeRecordRemote (key) {
  if (!SB || !AUTH_USER) return;

  const { error } = await SB
    .from('records')
    .delete()
    .eq('user_id', AUTH_USER.id)
    .eq(
      'production_id',
      ACTIVE_PRODUCTION_ID
    )
    .eq('perf_key', key);

  if (error) {
    console.warn(
      '[records] delete:',
      error.message
    );
  }
}

const $  = s => document.querySelector(s);
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };

/* GA4 커스텀 이벤트 안전 래퍼. 회차·좌석·배우 조합 등 관람 내역을 재구성할 수
   있는 값은 호출부에서 실수로 넘겨도 여기서 폐기한다. */
const ANALYTICS_PARAM_ALLOWLIST = new Set([
  'source', 'view', 'from', 'target', 'vendor', 'hong_only', 'level', 'color',
  'has_seat', 'had_existing'
]);
function track (name, params) {
  try {
    if (typeof gtag !== 'function') return;
    const safe = {};
    Object.entries(params || {}).forEach(([key, value]) => {
      if (ANALYTICS_PARAM_ALLOWLIST.has(key)) safe[key] = value;
    });
    gtag('event', name, safe);
  } catch (e) {}
}

/* One-off/special schedules kept separate from production PERFS. */
const SPECIAL_EVENTS = Object.freeze([
  Object.freeze({
    y:2026, m:11, d:19, t:'22:00',
    special:true,
    displayWithProductionId:'elisabeth-2026-6th',
    category:'방송 / 드라마',
    hidePhoto:true,
    title:'KBS 드라마스페셜 2026 《사운드:트랙》 — 연극이 끝난 후',
    venue:'KBS 2TV',
    cast:{},
    castLabel:'강홍석(기봉석 역) · 표예진 · 이기택',
    events:[{ label:'연극이 끝난 후', verified:true }]
  }),
  Object.freeze({
    y:2026, m:11, d:28, t:'16:00',
    special:true,
    displayWithProductionId:'elisabeth-2026-6th',
    title:'2026 우주최강쇼 - 길리버셜 스튜디오',
    venue:'경희대학교 평화의전당',
    cast:{},
    castLabel:'강홍석 & 킹키부츠 엔젤 외',
    detailUrl:'https://m.ticketlink.co.kr/product/65916',
    events:[{ label:'우주최강쇼', verified:true }]
  }),
  Object.freeze({
    y:2026, m:12, d:27, t:'17:00',
    special:true,
    displayWithProductionId:'elisabeth-2026-6th',
    category:'콘서트',
    hidePhoto:true,
    title:'헐리우드 인 크리스마스 2026',
    venue:'롯데콘서트홀',
    cast:{},
    castLabel:'강홍석 · 민경아',
    detailUrl:'https://nol.yanolja.com/ticket/products/26015528',
    events:[{ label:'헐리우드 인 크리스마스 2026', verified:true }]
  })
]);

const specialEventsForActiveProduction = () =>
  SPECIAL_EVENTS.filter(p =>
    !p.displayWithProductionId || p.displayWithProductionId === WORK.id
  );
const perfKey  = p => [p.y, p.m, p.d, p.t].join('|');
const daysIn   = (y, m) => new Date(y, m, 0).getDate();
const firstDow = (y, m) => new Date(y, m - 1, 1).getDay();
const idx      = o => o.y * 12 + o.m;

const actorName  = id => (ACTORS[id] || {}).name || '—';
const perfFromKey = key => {
  const [y, m, d, t] = key.split('|');
  return [...PERFS, ...specialEventsForActiveProduction()].find(p => p.y === +y && p.m === +m && p.d === +d && p.t === t);
};

/* 강홍석이 오르는 회차만 */
const isHongPerf = p => Object.values(p.cast).includes(HONG);
const hongPerfs  = () => [...PERFS.filter(isHongPerf), ...specialEventsForActiveProduction()].sort(cmpPerf);

/* 강홍석이 맡은 배역 (이 회차 기준) */
const hongRole = p => ROLES.find(r => p.cast[r.id] === HONG) || null;

const recordFor = p => MY_RECORDS.find(r => r.key === perfKey(p));

/* 특정 배우가 오르는 회차 수 (정산판 분모) */
const assignedCount = actorId => PERFS.filter(p => Object.values(p.cast).includes(actorId)).length;

const cmpPerf = (a, b) =>
  (a.y - b.y) || (a.m - b.m) || (a.d - b.d) || a.t.localeCompare(b.t);

/* ═══ 좌석 헬퍼 ═══ */

/* [첫번호, 끝번호, 시작칸?] → [{ no, col }]. 'D2'~'D9'처럼 접두 문자도 편다. */
function seatRun (spec, aisles) {
  if (!spec) return [];
  const [from, to, at] = spec;
  const m = String(from).match(/^([A-Za-z]*)(\d+)$/);
  const prefix = m[1], start = +m[2];
  const end = +String(to).match(/(\d+)$/)[1];
  return Array.from({ length: end - start + 1 }, (_, i) => {
    const n = start + i;
    return {
      no: prefix + n,
      col: at ? at + i : n + aisles.filter(a => n > a).length * AISLE_W
    };
  });
}

/* 구역 → 블록 키. C2는 중앙이 갈라진 열의 뒷 토막이다 (3층 6열). */
const ZONE_KEYS = { L:['L'], C:['C', 'C2', 'C3'], R:['R'] };

/* 한 열의 좌석 전체 (좌·중앙·우 순) */
const seatsInRow = (floor, row) =>
  row.seats || ['L', 'C', 'C2', 'C3', 'R'].flatMap(b => seatRun(row[b], floor.aisles));

const seatMapForVenue = venue => venue === SEAT_MAP.venue ? SEAT_MAP
  : typeof TOUR_SEAT_VENUES !== 'undefined' ? TOUR_SEAT_VENUES[venue]?.map || null : null;
const floorById = (id, map = SEAT_MAP) => map.floors.find(f => f.id === id);

/* Block-local numbers need distinct stored IDs while selectors keep the official zone/row labels. */
function seatChoiceRows (floor) {
  if (!floor.rows.some(row => row.seats)) return floor.rows.map(row => ({
    r:row.r, label:row.r + '열', zone:row.r.startsWith('OP') ? 'OP' : 'REG',
    rowName:row.r.replace(/^OP/, ''), seats:seatsInRow(floor,row).map(seat => ({
      id:seatId(floor.id,row.r,seat.no), no:String(seat.no), label:String(seat.no)
    }))
  })).filter(row => row.seats.length);
  const groups = new Map();
  for (const row of floor.rows) for (const seat of row.seats || []) {
    const key = seat.zone + '|' + seat.row;
    if (!groups.has(key)) groups.set(key, {
      r:key, label:seat.rowLabel || seat.zone + (seat.row ? `구역 ${seat.row}열` : ''),
      zone:seat.zone, rowName:seat.row, zoneName:seat.rowLabel && !seat.row
        ? (seat.rowLabel === seat.zone ? `${seat.zone} 발코니석` : seat.rowLabel)
        : row.r.startsWith('box') ? `BOX ${seat.zone}` : row.op && seat.zone !== 'OP' ? `${seat.zone} OP석` : '',
      seats:[]
    });
    const id = seat.id || seatId(floor.id,row.r,seat.no);
    groups.get(key).seats.push({ id, no:id, label:seat.label });
  }
  return [...groups.values()].map(group => ({ ...group, seats:group.seats.sort((a,b) => Number(a.label)-Number(b.label)) }));
}

/* Only these controls group the inventory. Stored IDs and map rows stay in their original form. */
function seatChoiceZones (floor) {
  const zones = new Map();
  for (const row of floor ? seatChoiceRows(floor) : []) {
    const zone = row.zone;
    if (!zones.has(zone)) {
      const label = row.zoneName || ({REG:'일반석', OP:'OP석', WC:'휠체어석'})[zone]
        || (/^BOX\d+$/.test(zone) ? zone.replace('BOX','BOX ') : zone + '구역');
      zones.set(zone, {zone, label, rows:[]});
    }
    zones.get(zone).rows.push(row);
  }
  return [...zones.values()];
}

function seatChoiceSeats (floor, zoneId, rowId) {
  const zones = seatChoiceZones(floor);
  const zone = zones.length === 1 ? zones[0] : zones.find(z => z.zone === zoneId);
  const rows = zone?.rows || [];
  const row = rowId ? rows.find(r => r.r === rowId) : rows.length === 1 && !rows[0].rowName && rows[0];
  return row?.seats || [];
}

function seatChoiceFields (map, prefix, choice, { defaults = false, warning = '' } = {}) {
  const floor = floorById(choice.floor, map) || (defaults ? map.floors[0] : null);
  const zones = seatChoiceZones(floor);
  const zone = zones.find(z => z.zone === choice.zone) || (defaults || zones.length === 1 ? zones[0] : null);
  const rows = zone?.rows || [];
  const rowless = rows.length === 1 && !rows[0].rowName;
  const row = rows.find(r => r.r === choice.row) || (defaults || rowless ? rows[0] : null);
  const seats = row?.seats || [];
  const seat = seats.find(s => s.id === choice.seat) || (defaults ? seats[0] : null);
  const field = (suffix, label, options, selected, emptyLabel = label + ' 선택') =>
    `<select class="js-${prefix}${suffix}" aria-label="${label}"${options.length ? '' : ' disabled'}>${
      selected ? '' : `<option value="" selected>${warning || emptyLabel}</option>`
    }${options.map(([value, text]) => `<option value="${value}"${value === selected ? ' selected' : ''}>${text}</option>`).join('')}</select>`;
  return [
    field('f', '층', map.floors.map(f => [f.id, f.label]), floor?.id, '좌석 선택'),
    zones.length > 1 ? field('z', '구역', zones.map(z => [z.zone, z.label]), zone?.zone) : '',
    rowless ? '' : field('r', '열', rows.map(r => [r.r, r.rowName + '열']), row?.r),
    field('n', '번호', seats.map(s => [s.id, s.label + (s.label.startsWith('W') ? '' : '번')]), seat?.id)
  ].join('');
}

/* 좌석 id ↔ 사람이 읽는 이름 */
const seatId    = (floorId, row, no) => `${floorId}-${row}-${no}`;
const seatLabel = (id, map = SEAT_MAP) => {
  const text = String(id || '');
  if (map !== SEAT_MAP) {
    if (text.startsWith('TV:')) {
      const floorId = text.split(':')[2];
      const floor = floorById(floorId,map);
      const seat = floor?.rows.flatMap(row => row.seats || []).find(seat => seat.id === text);
      if (seat) return seat.title;
      const legacySeat = map.legacyFloors?.find(floor => floor.id === floorId)?.rows
        .flatMap(row => row.seats || []).find(seat => seat.id === text);
      if (legacySeat) return legacySeat.title + ' · 기존 기록';
    }
    const [fid, rowId, no] = text.split('-');
    const floor = floorById(fid,map);
    const seat = floor?.rows.find(row => row.r === rowId)?.seats?.find(seat => seat.no === no);
    if (seat) return `${map.venue} ${floor.label} ${seat.zone}${seat.row ? `구역 ${seat.row}열` : ''} ${seat.label}번`;
  }
  const tour = text.match(/^TV:(GOY|SNM|YSU|JJO|YIN|GWJ|DGU|BSN):([1-9]):([A-Za-z0-9가-힣_-]{1,12}):([1-9]\d?):([1-9]\d{0,2})$/);
  if (tour) {
    if (tour[1] === 'GOY') {
      const goyang = typeof TOUR_SEAT_VENUES !== 'undefined' && Object.values(TOUR_SEAT_VENUES).find(v => v.code === 'GOY')?.map;
      const actual = goyang?.floors.flatMap(f => f.rows.flatMap(r => r.seats || [])).find(s => s.id === text);
      return actual?.title || `고양아람누리 아람극장 ${tour[2]}층 ${tour[3]}구역 ${tour[4]}열 ${tour[5]}번 · 좌석 확인 필요(기존 기록)`;
    }
    if (tour[1] === 'BSN') {
      const floor = tour[2];
      const zone = tour[3];
      const row = tour[4];
      const no = tour[5];

      return zone === 'WC'
        ? `부산 드림씨어터 ${floor}층 ${row}열 휠체어석 W${no}`
        : `부산 드림씨어터 ${floor}층 ${row}열 ${no}번`;
    }
    if (tour[1] === 'GWJ') {
      return `광주예술의전당 ${tour[2]}층 ${tour[3]}열 ${tour[5]}번`;
    }
    if (tour[1] === 'JJO') {
      return `전주 모악당 ${tour[2]}층 ${tour[3]}블록 ${tour[5]}번`;
    }
    const name = Object.keys(TOUR_SEAT_VENUES).find(
      v => TOUR_SEAT_VENUES[v].code === tour[1]
    ) || tour[1];
    return `${name} ${tour[2]}층 ${tour[3]}구역 ${tour[4]}열 ${tour[5]}번`;
  }

  const gy = text.match(/^GY:([1-4]):([A-Z0-9]+):(\d+):(\d+)$/);
  if (gy) return `고양 ${gy[1]}층 ${gy[2]}구역 ${gy[3]}열 ${gy[4]}번 · 좌석 확인 필요(기존 기록)`;

  const [f, r, no] = text.split('-');
  return `${f}층 ${r}열 ${no}번`;
};

/* ── 배치도 렌더 메타 ──
   좌석 col(1-indexed, 통로에서 AISLE_W칸 빔) → 그리드 칸 gc = col + LABEL_W.
   양 끝 열번호는 없앴다(LABEL_W=0) — 좌석을 지면 폭에 꽉 채우기 위해.
   열번호는 좌·우 통로 자리에만 인쇄한다.
   labelGc = [왼끝(미사용), 통로1, 통로2, 오른끝(미사용)] — 통로는 AISLE_W칸을 걸친다. */
const LABEL_W = 0;

function floorGrid (floor) {
  let maxCol = 0;
  floor.rows.forEach(row =>
    seatsInRow(floor, row).forEach(s => { if (s.col > maxCol) maxCol = s.col; }));
  // 통로 첫 칸 (블록이 최대 2칸 안으로 밀려도 겹치지 않는 자리)
  const aisleGc = floor.aisles.map(a =>
    a + floor.aisles.filter(x => x < a).length * AISLE_W + 1 + LABEL_W);
  return {
    cols: maxCol + LABEL_W * 2,
    labelGc: [1, ...aisleGc, maxCol + LABEL_W + 1]
  };
}

/* 한 열을 그리드 셀 목록으로. no = 표시용 숫자(D2 → '2'), gc = grid-column */
const seatRowCells = (floor, row) =>
  seatsInRow(floor, row).map(s => ({
    id: s.id || seatId(floor.id, row.r, s.no),
    no: s.label || String(s.no).match(/(\d+)$/)[1],
    gc: s.col + LABEL_W
  }));

/* ── 구역 드릴다운 (스케줄 탭 좌석 선택) ── */
const SEAT_ZONES = [{ k:'L', label:'좌측' }, { k:'C', label:'중앙' }, { k:'R', label:'우측' }];
const zoneLabel  = k => (SEAT_ZONES.find(z => z.k === k) || {}).label || k;
const seatNum    = v => +String(v).match(/(\d+)$/)[1];

/* 특정 층·구역·열의 좌석들 */
const seatsAt = (floor, zoneKey, row) =>
  ZONE_KEYS[zoneKey].flatMap(k => seatRun(row[k], floor.aisles)).map(s => ({
    id: seatId(floor.id, row.r, s.no),
    no: String(s.no).match(/(\d+)$/)[1]
  }));

/* 좌석 id → { floor, row, zone } (기존 기록 자리로 바로 이동할 때) */
function seatWhere (id) {
  const [fid, rlab, no] = String(id).split('-');
  const floor = floorById(fid);
  const row = floor && floor.rows.find(r => r.r === rlab);
  if (!row) return null;
  const n = seatNum(no);
  for (const zone of ['L', 'C', 'R']) {
    for (const k of ZONE_KEYS[zone]) {
      const spec = row[k];
      if (spec && n >= seatNum(spec[0]) && n <= seatNum(spec[1])) return { fid, rlab, zone };
    }
  }
  return { fid, rlab, zone: 'C' };
}

/* 공연 시작 시각부터 정산 완료 회차로 본다. 일정 시각은 모두 한국 시간(KST)이다. */
const performanceStartMs = p => {
  const [hour, minute] = p.t.split(':').map(Number);
  return Date.UTC(p.y, p.m - 1, p.d, hour - 9, minute);
};
const isPast = (p, now = Date.now()) => now >= performanceStartMs(p);

let performanceChangeTimer = null;
function schedulePerformanceChange () {
  if (typeof setTimeout !== 'function' || typeof window === 'undefined') return;
  if (performanceChangeTimer && typeof clearTimeout === 'function') clearTimeout(performanceChangeTimer);

  const now = Date.now();
  const next = PERFS.map(performanceStartMs).filter(time => time > now).sort((a, b) => a - b)[0];
  if (!next) return;

  const delay = Math.min(next - now + 100, 12 * 60 * 60 * 1000);
  performanceChangeTimer = setTimeout(() => {
    if (Date.now() >= next) window.dispatchEvent(new CustomEvent('performancechange'));
    schedulePerformanceChange();
  }, delay);
}
function refreshPerformanceState () {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('performancechange'));
  schedulePerformanceChange();
}
schedulePerformanceChange();

/* ═══════════════════════════════════════════════════════════
   로그인 / 회원가입 모달 (스케줄·정산판 공용)
   각 페이지에서 mountAuth(onAuth) 한 번 호출.
   onAuth(true|false) 로 로그인 상태 변화를 페이지에 알린다.
   ═══════════════════════════════════════════════════════════ */
let _openAuth = null;
function openAuthModal () { if (_openAuth) _openAuth(); }

function authFormHTML (mode) {
  const signup = mode === 'signup';
  return `
    <div class="auth-tabs">
      <button type="button" class="auth-tab${signup ? '' : ' on'}" data-mode="login">로그인</button>
      <button type="button" class="auth-tab${signup ? ' on' : ''}" data-mode="signup">회원가입</button>
    </div>
    <form id="authForm" autocomplete="on">
      <label class="auth-f"><span>아이디</span>
        <input name="username" type="text" autocomplete="username" autocapitalize="none"
               spellcheck="false" placeholder="영문·숫자 3~20자" required></label>
      <label class="auth-f"><span>비밀번호</span>
        <input name="pw" type="password" minlength="${signup ? PASSWORD_MIN_LENGTH : 6}"
               autocomplete="${signup ? 'new-password' : 'current-password'}" placeholder="${signup ? '8자 이상 · 영문+숫자+특수문자' : '비밀번호'}" required></label>
      ${signup ? `<label class="auth-f"><span>비밀번호 확인</span>
        <input name="pw2" type="password" minlength="${PASSWORD_MIN_LENGTH}" autocomplete="new-password"
               placeholder="한 번 더" required></label>` : ''}
      <label class="auth-remember"><input name="remember" type="checkbox"><span>이 기기에서 자동 로그인</span></label>
      <p class="auth-err" id="authErr" role="alert"></p>
      <button type="submit" class="auth-submit">${signup ? '가입하고 시작' : '로그인'}</button>
      ${signup ? `<p class="auth-note">영문·숫자·특수문자를 모두 포함한 고유한 비밀번호를 사용해 주세요.</p>` : ''}
    </form>`;
}

function injectAuthCSS () {
  if (document.getElementById('authCSS')) return;
  const s = document.createElement('style');
  s.id = 'authCSS';
  s.textContent = `
    #authWrap { position:fixed; inset:0; z-index:60; display:flex; align-items:center; justify-content:center; padding:20px; }
    .auth-back { position:absolute; inset:0; background:rgba(15,14,10,.55); }
    .auth-box {
      position:relative; width:100%; max-width:320px;
      background:var(--paper); border:1px solid var(--ink);
      border-top:3px double var(--ink); border-bottom:3px double var(--ink);
      padding:22px 22px 20px;
    }
    .auth-x {
      position:absolute; right:10px; top:8px; border:0; background:none; cursor:pointer;
      font-family:var(--mono); font-size:14px; color:var(--ink);
    }
    .auth-tabs { display:flex; gap:0; margin-bottom:16px; border:1px solid var(--ink-40); }
    .auth-tab {
      flex:1; border:0; background:none; cursor:pointer; padding:8px 0;
      font-family:var(--mono); font-size:12px; letter-spacing:.06em; color:var(--ink-55);
    }
    .auth-tab + .auth-tab { border-left:1px solid var(--ink-40); }
    .auth-tab.on { background:var(--ink); color:var(--paper); }
    .auth-f { display:block; margin-bottom:11px; }
    .auth-f span {
      display:block; margin-bottom:4px;
      font-family:var(--mono); font-size:12px; letter-spacing:.06em; color:var(--ink-60);
    }
    .auth-f input {
      width:100%; box-sizing:border-box; padding:9px 10px;
      border:1px solid var(--ink-40); background:var(--paper-3); color:var(--ink);
      font-family:var(--mono); font-size:14px; border-radius:0;
    }
    .auth-f input:focus { outline:2px solid var(--accent); outline-offset:-1px; }
    .auth-remember {
      display:flex; align-items:center; gap:7px; margin:4px 0 12px; cursor:pointer;
      font-family:var(--mono); font-size:12px; color:var(--ink-72);
    }
    .auth-remember input { width:15px; height:15px; accent-color:var(--ink); }
    .auth-err { min-height:15px; margin-bottom:8px; font-family:var(--mono); font-size:12px; color:var(--accent); line-height:1.4; }
    .auth-submit {
      width:100%; padding:11px; border:1px solid var(--ink); background:var(--ink); color:var(--paper);
      cursor:pointer; font-family:var(--mono); font-size:12px; letter-spacing:.1em;
    }
    .auth-submit:disabled { opacity:.5; cursor:progress; }
    .auth-note { margin-top:10px; font-family:var(--mono); font-size:12px; line-height:1.6; color:var(--ink-55); }
    .auth-actions { display:grid; gap:8px; }
    .auth-actions button { width:100%; padding:9px; border:1px solid var(--ink-40); background:var(--paper-3); color:var(--ink); cursor:pointer; font-family:var(--mono); font-size:12px; }
    .auth-actions .danger { color:var(--accent); border-color:var(--accent); }
    .auth-modal { box-sizing:border-box; width:min(360px, calc(100% - 32px)); padding:20px; color:var(--ink); background:var(--paper); border:1px solid var(--ink-40); }
    .auth-modal::backdrop { background:rgba(15,14,10,.55); }
    .auth-withdrawal .auth-actions { grid-template-columns:1fr 1fr; }
    .privacy-trigger { display:inline-block; border:0; padding:8px 0; background:none; color:inherit; font:inherit; font-size:12px; text-decoration:underline; cursor:pointer; }
    html:has(.privacy-policy[open]) { overflow:hidden; }
    .privacy-policy { position:fixed; width:min(640px, calc(100% - 32px)); max-height:calc(100dvh - 32px); overflow:hidden; }
    .privacy-policy[open] { display:grid; grid-template-rows:auto minmax(0,1fr); gap:12px; }
    .privacy-policy-header { display:flex; align-items:center; justify-content:space-between; gap:12px; }
    .privacy-policy-content { overflow:auto; overscroll-behavior:contain; font-size:14px; line-height:1.65; }
    .privacy-policy-content h3 { margin:16px 0 4px; font-size:1em; }
    .privacy-policy-content p + p { margin-top:8px; }
    .auth-mfa-qr { display:block; width:180px; height:180px; margin:10px auto; background:#fff; }
    .auth-secret { overflow-wrap:anywhere; user-select:all; }`;
  document.head.appendChild(s);
}

function mountPrivacyPolicy () {
  const trigger = document.querySelector('[data-privacy-policy]');
  if (!trigger) return;
  const dialog = el(`<dialog class="auth-modal privacy-policy" aria-labelledby="privacyPolicyTitle">
    <header class="privacy-policy-header">
      <h2 id="privacyPolicyTitle" class="auth-account-title">개인정보처리방침</h2>
      <form method="dialog" class="auth-actions"><button type="submit" autofocus>닫기</button></form>
    </header>
    <div class="privacy-policy-content" tabindex="0" role="region" aria-labelledby="privacyPolicyTitle">
      <h3>처리하는 정보와 이용 목적</h3>
      <p>볼살씨의 하루는 회원가입과 로그인을 위해 아이디와 비밀번호를 처리합니다. 아이디로 내부 인증용 주소를 생성하고, 인증에 계정 식별번호와 로그인 세션을 사용합니다. 비밀번호는 Supabase Auth에서 해시 형태로 저장합니다.</p>
      <p>관극 기록을 표시하고 기기 간에 동기화하기 위해 계정 식별번호, 작품, 회차 날짜와 시간, 이용자가 선택한 좌석, 기록의 데이터베이스 저장 시각을 처리합니다. 로그인 없이 입력한 관극 기록은 해당 브라우저에 저장됩니다.</p>

      <h3>보유 기간과 삭제</h3>
      <p>계정 정보는 회원 탈퇴 시까지, 관극 기록은 이용자가 해당 기록을 삭제하거나 회원 탈퇴를 완료할 때까지 운영 데이터베이스에 보관합니다. 회원 탈퇴가 완료되면 계정과 연결된 모든 작품의 관극 기록을 운영 데이터베이스에서 삭제합니다. 탈퇴를 요청한 브라우저에서는 해당 계정의 저장본과 로그인 세션을 정리합니다. 다른 기기의 저장본과 이미 다운로드한 파일은 해당 기기에서 따로 삭제할 수 있습니다.</p>

      <h3>외부 서비스 이용과 보호조치</h3>
      <p>인증과 관극 기록 저장에는 Supabase를, 웹사이트 호스팅에는 Vercel을 사용합니다. 이용 통계는 Google Analytics 4로 측정하며, 브라우저는 jsDelivr에서 인증 프로그램 파일을 불러옵니다.</p>
      <p>인증과 관극 기록은 HTTPS로 전송합니다. 데이터베이스의 접근 정책은 로그인한 이용자가 자신의 관극 기록만 조회·추가·수정·삭제할 수 있도록 제한합니다.</p>

      <h3>이용 통계와 브라우저 저장소</h3>
      <p>스케줄과 정산판에서 Google Analytics 4로 페이지 조회와 기록 저장·삭제 등의 기능 이용을 측정합니다. 서비스가 직접 보내는 기능 이용 이벤트에는 아이디, 비밀번호, 구체적인 회차와 좌석 번호를 포함하지 않습니다. 분석 도구는 방문자와 세션을 구분하는 쿠키를 사용할 수 있습니다. 이용자는 브라우저 설정에서 쿠키를 차단하거나 삭제할 수 있습니다.</p>
      <p>관극 기록, 방문 색상, 즐겨찾기 조합과 화면 설정은 해당 브라우저에 저장합니다. 자동 로그인을 선택하면 로그인 세션을 브라우저에 유지하고, 선택하지 않으면 탭의 세션 저장소에 보관합니다. 브라우저에서 사이트 데이터를 삭제하면 기기에 저장된 비회원 기록과 설정도 삭제될 수 있습니다.</p>

      <h3>개인정보 관련 권리</h3>
      <p>이용자와 법정대리인은 개인정보 열람, 정정·삭제 및 처리정지 등을 요청할 수 있습니다. 정산판에서 관극 기록을 수정하거나 삭제할 수 있고, 로그인 후 계정 관리에서 현재 작품의 기록을 내려받거나 회원 탈퇴를 신청할 수 있습니다.</p>
      <h3>개인정보 보호 담당자 및 문의 방법</h3>
      <ul>
        <li>담당자: 볼살씨의 하루 운영자</li>
        <li>문의 방법: 팬카페 내 볼살씨의 하루 서비스 안내 게시글 작성자에게 쪽지 발송</li>
      </ul>
      <p>개인정보의 열람, 정정, 삭제, 처리정지 요청 및 개인정보 보호와 관련된 문의는 팬카페 내 볼살씨의 하루 서비스 안내 게시글 작성자에게 쪽지를 보내주시기 바랍니다.</p>
      <p>시행일: 2026년 12월 22일</p>
    </div>
  </dialog>`);
  document.body.appendChild(dialog);
  const content = dialog.querySelector('.privacy-policy-content');
  let scrollTop;
  trigger.addEventListener('click', () => {
    scrollTop = window.scrollY;
    dialog.showModal();
    content.scrollTop = 0;
  });
  dialog.addEventListener('close', () => {
    trigger.focus({ preventScroll:true });
    window.scrollTo({ top:scrollTop, behavior:'instant' });
  });
}

function downloadAccountData () {
  const payload = {
    exported_at: new Date().toISOString(),
    account: authUserId(),
    production_id: ACTIVE_PRODUCTION_ID,
    records: MY_RECORDS.map(r => ({
      production_id: ACTIVE_PRODUCTION_ID,
      performance_key: r.key,
      seat: r.seat || null
    }))
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `bollsar-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

function mountAuth (onAuth) {
  const btn = document.getElementById('loginBtn');

  /* 로그인 버튼 핸들러부터 건다 — 아래에서 뭐가 터져도 버튼은 항상 반응하게 */
  if (btn) btn.addEventListener('click', async () => {
    try {
      if (!SB) { alert('로그인 서버에 연결하지 못했어요.\n새로고침하거나 잠시 후 다시 시도해 주세요.'); return; }
      if (AUTH_USER) openAccount();
      else openAuthModal();
    } catch (e) { console.error('[auth] login button:', e); }
  });

  injectAuthCSS();
  mountPrivacyPolicy();
  if (!SB) { onAuth(false); return; }   // 서버 연결 불가 — 로컬 저장만

  const wrap = document.createElement('div');
  wrap.id = 'authWrap'; wrap.hidden = true;
  wrap.innerHTML = `<div class="auth-back"></div>
    <div class="auth-box" role="dialog" aria-modal="true" aria-label="로그인">
      <button type="button" class="auth-x" aria-label="닫기">✕</button>
      <div id="authBody"></div>
    </div>`;
  document.body.appendChild(wrap);

  let mode = 'login';
  let deletingAccount = false;
  const close = () => { wrap.hidden = true; };
  const openTo = m => {
    mode = m || 'login';
    wrap.hidden = false;
    wrap.querySelector('#authBody').innerHTML = authFormHTML(mode);
    bindForm();
    const first = wrap.querySelector('input[name=username]');
    if (first) setTimeout(() => first.focus(), 30);
  };
  _openAuth = () => openTo('login');

  const openAccount = () => {
    if (deletingAccount) { wrap.hidden = false; return; }
    const accountId = AUTH_USER?.id;
    wrap.hidden = false;
    wrap.querySelector('#authBody').innerHTML = `
      <h2 class="auth-account-title">계정 관리</h2>
      <p class="auth-note"><span data-account-id></span> 계정과 데이터를 관리합니다.</p>
      <div class="auth-actions">
        <button type="button" data-account="logout">로그아웃</button>
        <button type="button" data-account="export">내 기록 내보내기</button>
        <button type="button" class="danger" data-account="delete">회원 탈퇴</button>
      </div>
      <dialog class="auth-modal auth-withdrawal" aria-labelledby="withdrawalTitle" aria-describedby="withdrawalMessage">
        <h2 id="withdrawalTitle" class="auth-account-title">회원 탈퇴</h2>
        <p id="withdrawalMessage" class="auth-note">회원 탈퇴 시 로그인 계정과 모든 작품의 관극 기록, 이 기기의 계정 설정이 영구 삭제됩니다. 삭제한 데이터는 복구할 수 없습니다.</p>
        <form method="dialog" class="auth-actions">
          <button type="submit" autofocus>취소</button>
          <button type="button" class="danger" data-account="confirm-delete">회원 탈퇴</button>
        </form>
      </dialog>
      <p class="auth-err" id="authErr" role="alert"></p>`;
    wrap.querySelector('[data-account-id]').textContent = authUserId();
    const err = wrap.querySelector('#authErr');
    wrap.querySelector('[data-account="export"]').addEventListener('click', downloadAccountData);
    wrap.querySelector('[data-account="logout"]').addEventListener('click', async () => { await authSignOut(); close(); });
    const remove = wrap.querySelector('[data-account="delete"]');
    const confirmation = wrap.querySelector('.auth-withdrawal');
    remove.addEventListener('click', () => confirmation.showModal());
    confirmation.querySelector('[data-account="confirm-delete"]').addEventListener('click', async () => {
      const user = AUTH_USER;
      if (!confirmation.open || deletingAccount) return;
      confirmation.close();
      if (!user || user.id !== accountId) return;
      deletingAccount = remove.disabled = true;
      err.textContent = '';
      try {
        const verified = await SB.auth.getUser();
        if (verified.error || verified.data?.user?.id !== user.id || AUTH_USER?.id !== user.id) throw Error();
        const { error } = await SB.rpc('delete_account');
        if (error) throw error;
      } catch (_) {
        err.textContent = '회원 탈퇴를 완료하지 못했습니다. 연결과 로그인 상태를 확인한 뒤 다시 시도해 주세요.';
        deletingAccount = remove.disabled = false;
        remove.focus();
        return;
      }
      try {
        const name = (user.email || '').split('@')[0];
        const owned = [
          ...[REC_KEY, ...LEGACY_REC_KEYS].map(prefix => [prefix, recordOwnerSuffix(user)]),
          ...['bollsar.visit-colors.v1', 'hongcal.visit-colors.v1', 'bollsar.favorite-pairs.v1',
            'hongcal.favorite-pairs.v1', 'bollsar.bell.v1'].map(prefix => [prefix, name])
        ];
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const key = localStorage.key(i);
          if (key && owned.some(([prefix, owner]) => owner && key.startsWith(prefix + '.') &&
            key.slice(prefix.length + 1).replace(/^production\.[^.]+\./, '').replace(/^theme\.[^.]+\./, '') === owner)) {
            localStorage.removeItem(key);
          }
        }
      } catch (_) {}
      if (AUTH_USER?.id === user.id) {
        try {
          const { error } = await SB.auth.signOut({ scope:'local' });
          if (error) throw error;
        } catch (_) {
          if (AUTH_USER?.id === user.id) {
            const project = new URL(SUPABASE_URL).hostname.split('.')[0];
            authStorage.removeItem('sb-' + project + '-auth-token');
            await handle(null);
            window.location.reload();
          }
        }
      }
      deletingAccount = false;
      close();
    });
  };

  function bindForm () {
    wrap.querySelectorAll('.auth-tab').forEach(b =>
      b.addEventListener('click', () => openTo(b.dataset.mode)));
    const form = wrap.querySelector('#authForm');
    const err  = wrap.querySelector('#authErr');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const id  = form.username.value.trim();
      const pw  = form.pw.value;
      const pw2 = form.pw2 ? form.pw2.value : pw;
      const remember = form.remember.checked;
      err.textContent = '';
      if (!idOk(id))  { err.textContent = '아이디는 영문·숫자로 시작하는 3~20자예요. (. _ - 사용 가능)'; return; }
      if (mode === 'signup' && !PASSWORD_PATTERN.test(pw)) { err.textContent = PASSWORD_RULE_TEXT; return; }
      if (mode === 'signup' && pw !== pw2) { err.textContent = '비밀번호 확인이 일치하지 않아요.'; return; }
      const sub = form.querySelector('.auth-submit');
      const label = sub.textContent;
      sub.disabled = true; sub.textContent = '처리 중…';
      const r = mode === 'login'
        ? await authSignIn(id, pw, remember)
        : await authSignUp(id, pw, remember);
      sub.disabled = false; sub.textContent = label;
      if (r) { err.textContent = r.message; return; }
      track(mode === 'login' ? 'login' : 'signup', {});
      close();
    });
  }

  wrap.querySelector('.auth-back').addEventListener('click', close);
  wrap.querySelector('.auth-x').addEventListener('click', close);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !wrap.hidden && !wrap.querySelector('.auth-withdrawal[open]')) close();
  });

  async function handle (session) {
    AUTH_USER = session ? session.user : null;
    try {
      if (AUTH_USER) { await pullRecords(); await mergeLocalIntoCloud(); }
      else { MY_RECORDS = loadLocalRecords(); }
    } catch (e) { console.warn('[auth] record sync:', e); }
    onAuth(!!AUTH_USER);
  }
  SB.auth.getSession().then(({ data }) => handle(data.session)).catch(e => { console.warn('[auth] getSession:', e); onAuth(false); });
  SB.auth.onAuthStateChange((_evt, session) => handle(session));
}

/* 아이디 표시용 — user.email 의 @앞부분 */
const authUserId = () => (AUTH_USER && AUTH_USER.email || '').split('@')[0] || '';
