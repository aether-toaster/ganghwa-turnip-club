/* ============================================================
   app.js — 강화순무클럽 프로토타입 동작
   ------------------------------------------------------------
   [0] 도구        [1] 공유 데이터 API            [2] 일러스트
   [3] 화면 전환   [4] 순무밭                      [5] 바텀시트
   [6] 순무 심기   [7] 심기 완료                   [8] 시작
   ============================================================ */

/* ---------- [0] 자주 쓰는 도구 ---------- */
const $  = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

/* 앱의 현재 상태 */
const state = {
  screen: 'home',
  filter: 'here',        // 'all' | 'here' | 'recent'
  sharedEntries: [],     // 모든 방문객에게 공유되는 순무
  draft: null,           // 지금 작성 중인 순무
  highlightId: null,     // 순무밭에서 강조할 순무 id
  isSubmitting: false,

  placeId: CURRENT_PLACE_ID,  // 지금 정해진 장소
  placeName: null,            // 직접 입력한 장소 이름
  placeFixed: false,          // 장소가 확정되었는가
  entryMode: 'none',          // 'qr' | 'gps' | 'manual'
  afterLocate: null,          // 장소를 정한 뒤 갈 화면
  locateFrom: null,           // 장소 확인 화면에 들어오기 전 화면
  pendingFilter: null,        // 장소를 정한 뒤 적용할 필터
};

/* 문자열을 숫자로 바꾸는 간단한 해시 (같은 글자 → 항상 같은 숫자) */
function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/* 씨앗(seed)으로 만드는 난수 생성기.
   같은 방명록 id → 항상 같은 값 → 새로고침해도 잎 배치가 같습니다. */
function seededRandom(seed) {
  let t = seed >>> 0;
  return function () {
    t = (t + 0x6D2B79F5) >>> 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function placeName(placeId, customName) {
  if (customName) return customName;
  const place = PLACES.find((p) => p.id === placeId);
  return place ? place.name : '강화도';
}

function currentPlaceName() {
  return placeName(state.placeId, state.placeName);
}

function normalizePlaceName(value) {
  return value.trim().replace(/\s+/g, ' ');
}

function customPlaceId(name) {
  return `custom-${hashString(normalizePlaceName(name).toLowerCase()).toString(36)}`;
}

function formatDate(dateStr) {
  const [y, m, d] = dateStr.split('-');
  return `${y}년 ${Number(m)}월 ${Number(d)}일`;
}

let toastTimer = null;
function showToast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
}

/* ---------- [1] 공유 데이터 API ---------- */
async function loadSharedEntries() {
  try {
    const response = await fetch('/api/entries', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const payload = await response.json();
    state.sharedEntries = Array.isArray(payload.entries) ? payload.entries : [];
    if (state.screen === 'field') renderField();
  } catch (err) {
    console.warn('공유 순무를 불러오지 못했어요.', err);
    showToast('새 순무를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
}

/* 작성 시각이 없는 샘플 순무는 해당 날짜의 시작 시각으로 취급합니다.
   같은 날짜라면 실제 방문객이 심은 순무가 샘플보다 먼저 옵니다. */
function entrySortTime(entry) {
  if (Number.isFinite(entry.createdAt)) return entry.createdAt;
  const dayStart = Date.parse(`${entry.date}T00:00:00+09:00`);
  return Number.isNaN(dayStart) ? 0 : dayStart;
}

/* 샘플 데이터 + 공유 데이터를 합쳐서, 실제 작성 시각 기준 최신순으로 정렬 */
function allEntries() {
  return SEED_ENTRIES.concat(state.sharedEntries).sort((a, b) => {
    const timeDiff = entrySortTime(b) - entrySortTime(a);
    if (timeDiff !== 0) return timeDiff;
    return a.id < b.id ? 1 : -1;
  });
}

/* 현재 필터에 맞는 목록 */
function visibleEntries() {
  const all = allEntries();
  if (state.filter === 'here') return all.filter((e) => e.placeId === state.placeId);
  if (state.filter === 'recent') return all.slice(0, 12);
  return all;
}

/* ---------- [2] 일러스트 (이미지 없으면 CSS 그림) ---------- */
/* kind: 'turnip' | 'leaf'  /  src: 이미지 경로  /  color: 임시 색 */
function makeArt(kind, src, color) {
  const wrap = document.createElement('span');
  wrap.className = `art art--${kind} is-loading`;
  if (color) wrap.style.setProperty('--art-color', color);

  const ph = document.createElement('span');
  ph.className = 'art__ph';

  const img = document.createElement('img');
  img.className = 'art__img';
  img.alt = '';
  img.decoding = 'async';
  img.addEventListener('load', () => {
    wrap.classList.remove('is-loading', 'is-fallback');
    wrap.classList.add('is-ready');
  });
  img.addEventListener('error', () => {
    wrap.classList.remove('is-loading', 'is-ready');
    wrap.classList.add('is-fallback');
  });
  img.src = src;

  wrap.append(ph, img);
  return wrap;
}

function turnipInfo(key) {
  return TURNIPS.find((t) => t.key === key) || TURNIPS[0];
}

function makeTurnipArt(key) {
  const t = turnipInfo(key);
  return makeArt('turnip', t.file, t.color);
}

function makeLeafArt(index) {
  const safe = ((index % LEAVES.length) + LEAVES.length) % LEAVES.length;
  return makeArt('leaf', LEAVES[safe]);
}

/* ---------- [3] 화면 전환 ---------- */
const SCREENS = ['home', 'locate', 'field', 'plant', 'done'];

function goTo(name) {
  SCREENS.forEach((s) => {
    const el = $(`#screen-${s}`);
    if (el) el.hidden = (s !== name);
  });
  state.screen = name;

  if (name === 'field') renderField();
  if (name === 'plant') startPlanting();
  if (name === 'locate') startLocating();

  // 화면이 바뀌면 스크롤을 위로
  const body = $(`#screen-${name} .screen__body`);
  if (body) body.scrollTop = 0;

  // 화면 전환을 키보드·스크린리더 사용자에게도 분명히 알립니다
  const heading = $(`#screen-${name} h1, #screen-${name} h2`);
  if (heading) {
    heading.tabIndex = -1;
    requestAnimationFrame(() => heading.focus({ preventScroll: true }));
  }
}

/* ---------- [4] 순무밭 ---------- */
function renderField() {
  const grid = $('#fieldGrid');
  const list = visibleEntries();

  grid.textContent = '';
  $('#fieldEmpty').hidden = list.length > 0;
  $('.field__hint').hidden = list.length === 0;

  list.forEach((entry) => {
    const rand = seededRandom(hashString(entry.id));   // id 기준 → 배치 고정
    const size = 0.78 + rand() * 0.46;                 // 크기 0.78 ~ 1.24배
    const angle = -36 + rand() * 72;                   // 각도 -36 ~ 36도
    const shiftX = -14 + rand() * 28;                  // 좌우 흔들림
    const shiftY = -12 + rand() * 24;                  // 위아래 흔들림

    const cell = document.createElement('div');
    cell.className = 'plot';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'plot__btn';
    btn.dataset.id = entry.id;
    btn.setAttribute('aria-label', `${entry.nickname}의 순무 보기`);
    btn.style.setProperty(
      '--tf',
      `translate(${shiftX.toFixed(1)}%, ${shiftY.toFixed(1)}%) rotate(${angle.toFixed(1)}deg) scale(${size.toFixed(2)})`
    );

    btn.appendChild(makeLeafArt(entry.leaf));
    btn.addEventListener('click', () => openSheet(entry.id));

    cell.appendChild(btn);
    grid.appendChild(cell);
  });

  // 상단 안내 문구 (장소명 + 순무 수)
  const sub = $('#fieldSub');
  if (state.filter === 'all')         sub.textContent = `강화도 전체 · 순무 ${list.length}포기`;
  else if (state.filter === 'recent') sub.textContent = `최근 심어진 순무 ${list.length}포기`;
  else                                sub.textContent = `${currentPlaceName()} · 순무 ${list.length}포기`;

  highlightNewTurnip();
}

/* 방금 심은 순무를 잠깐 강조하고 그 위치로 스크롤 */
function highlightNewTurnip() {
  if (!state.highlightId) return;
  const btn = $(`.plot__btn[data-id="${state.highlightId}"]`);
  state.highlightId = null;
  if (!btn) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  btn.classList.add('is-new');
  requestAnimationFrame(() => {
    btn.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
  });
  setTimeout(() => btn.classList.remove('is-new'), 5200);
}

function updateChips() {
  $$('.chip').forEach((chip) => {
    const on = chip.dataset.filter === state.filter;
    chip.classList.toggle('is-on', on);
    chip.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}

function applyFilter(next) {
  state.filter = next;
  updateChips();
  renderField();
}

/* '이곳의 순무'는 장소가 정해져 있어야 볼 수 있습니다.
   아직 안 정해졌으면 장소 확인 화면을 먼저 거칩니다. */
function setFilter(next) {
  if (next === 'here' && !state.placeFixed) {
    state.pendingFilter = 'here';
    state.afterLocate = 'field';
    state.locateFrom = state.screen;
    goTo('locate');
    return;
  }
  applyFilter(next);
}

/* ============================================================
   [4-B] 장소 정하기 — QR 기본, GPS 보조
   ------------------------------------------------------------
   · QR 로 들어옴          → 장소 확정, 확인 절차 없음
   · QR 없이 들어옴        → GPS 로 후보 추천 → 사용자가 확인
   · 정확도가 나쁘거나 실패 → 장소 목록에서 직접 선택
   ============================================================ */

/* 두 지점 사이 거리(미터) */
function distanceMeters(a, b) {
  const R = 6371000;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 +
            Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

/* 주소창의 ?place=sochang 로 들어왔는지 확인 (QR 진입을 흉내 냅니다) */
function qrPlaceId() {
  try {
    const id = new URLSearchParams(location.search).get('place');
    return PLACES.some((p) => p.id === id) ? id : null;
  } catch {
    return null;
  }
}

/* 지금 위치에서 가까운 장소 후보 (가까운 순 최대 3곳) */
function findCandidates(pos) {
  return PLACES
    .map((place) => ({ place, dist: distanceMeters(pos, place) }))
    // 위치 오차만큼은 넉넉하게 봐줍니다 (최대 50m)
    .filter((c) => c.dist <= c.place.radius + Math.min(pos.accuracy, 50))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 3);
}

/* 위치 한 번 받아오기. 실패해도 오류를 던지지 않고 결과로 알려줍니다. */
function readPosition() {
  if (!navigator.geolocation) return Promise.resolve({ ok: false, reason: 'unsupported' });

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ ok: true, lat: p.coords.latitude, lng: p.coords.longitude,
                       accuracy: Math.round(p.coords.accuracy) }),
      (err) => resolve({ ok: false, reason: err.code === 1 ? 'denied' : 'failed' }),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  });
}

/* 장소를 확정하고 다음 화면으로 */
function confirmPlace(placeId, mode, customName = null) {
  state.placeId = placeId;
  state.placeName = customName;
  state.placeFixed = true;
  state.entryMode = mode;

  // 장소를 정하려고 눌렀던 필터가 있으면 이제 적용합니다
  if (state.pendingFilter) {
    state.filter = state.pendingFilter;
    state.pendingFilter = null;
    updateChips();
  }

  const next = state.afterLocate || 'plant';
  state.afterLocate = null;
  goTo(next);
}

/* --- 장소 확인 화면 그리기 --- */
function renderLocate(view) {
  const body = $('#locateBody');
  const footer = $('#locateFooter');
  body.textContent = '';
  footer.textContent = '';

  const title = document.createElement('p');
  title.className = 'locate__title';
  const desc = document.createElement('p');
  desc.className = 'locate__desc';

  if (view.kind === 'loading') {
    title.textContent = '지금 계신 곳을 찾고 있어요';
    desc.textContent = '현재 위치는 가까운 장소 추천에만 사용하며 저장하지 않아요.';
    const dots = document.createElement('div');
    dots.className = 'locate__dots';
    dots.innerHTML = '<span></span><span></span><span></span>';
    body.append(title, desc, dots);
    return;
  }

  if (view.kind === 'candidates') {
    const best = view.candidates[0];
    title.textContent = '지금 이 근처인 것 같아요';
    desc.textContent = '여기에 순무를 심을까요?';

    const card = document.createElement('div');
    card.className = 'locate__card';
    card.innerHTML =
      `<strong class="locate__name"></strong><span class="locate__dist"></span>`;
    card.querySelector('.locate__name').textContent = best.place.name;
    card.querySelector('.locate__dist').textContent = `약 ${best.dist}m · 위치 오차 ±${view.accuracy}m`;

    body.append(title, desc, card);

    // 나머지 후보
    const others = view.candidates.slice(1);
    if (others.length) {
      const label = document.createElement('p');
      label.className = 'locate__other';
      label.textContent = '다른 곳이신가요?';
      body.append(label);
      others.forEach((c) => body.appendChild(placeRow(c.place, `약 ${c.dist}m`)));
    }

    const yes = document.createElement('button');
    yes.type = 'button';
    yes.className = 'btn btn--primary';
    yes.textContent = '여기 맞아요';
    yes.addEventListener('click', () => confirmPlace(best.place.id, 'gps'));

    const pick = document.createElement('button');
    pick.type = 'button';
    pick.className = 'btn btn--text';
    pick.textContent = '목록에서 고르기';
    pick.addEventListener('click', () => renderLocate({ kind: 'list', reason: 'manual' }));

    footer.append(yes, pick);
    return;
  }

  if (view.kind === 'list') {
    const MESSAGES = {
      inaccurate: ['지금 계신 곳을 정확히 알기 어려워요',
                   '위치 오차가 커서 가까운 곳을 고르기 어렵습니다. 직접 골라주세요.'],
      none:       ['강화도에서 조금 떨어져 있는 것 같아요',
                   '심고 싶은 장소를 직접 골라주세요.'],
      denied:     ['위치를 사용할 수 없어요',
                   '위치 권한이 꺼져 있습니다. 장소를 직접 골라주세요.'],
      failed:     ['위치를 찾지 못했어요',
                   '잠시 후 다시 시도하거나, 장소를 직접 골라주세요.'],
      manual:     ['어디에 심을까요', '장소를 골라주세요.'],
    };
    const [t, d] = MESSAGES[view.reason] || MESSAGES.manual;
    title.textContent = t;
    desc.textContent = d;
    body.append(title, desc);

    PLACES.forEach((p) => body.appendChild(placeRow(p, null, () => confirmPlace(p.id, 'manual'))));
    body.appendChild(customPlaceForm());

    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'btn btn--ghost';
    retry.textContent = '위치 다시 찾기';
    retry.addEventListener('click', startLocating);
    footer.append(retry);
    return;
  }
}

/* 목록에 없는 장소를 직접 적어서 선택 */
function customPlaceForm() {
  const form = document.createElement('form');
  form.className = 'locate__custom';

  const label = document.createElement('label');
  label.className = 'locate__customLabel';
  label.htmlFor = 'customPlaceInput';
  label.textContent = '직접 입력하기';

  const help = document.createElement('p');
  help.className = 'locate__customHelp';
  help.textContent = '목록에 없다면 지금 계신 장소 이름을 적어주세요.';

  const input = document.createElement('input');
  input.id = 'customPlaceInput';
  input.className = 'locate__customInput';
  input.type = 'text';
  input.name = 'customPlace';
  input.maxLength = 40;
  input.placeholder = '예: 강화 풍물시장';
  input.autocomplete = 'off';
  input.enterKeyHint = 'done';

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'btn btn--primary locate__customSubmit';
  submit.textContent = '이 장소로 선택';
  submit.disabled = true;

  input.addEventListener('input', () => {
    submit.disabled = normalizePlaceName(input.value).length === 0;
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = normalizePlaceName(input.value);
    if (!name) return;
    confirmPlace(customPlaceId(name), 'custom', name);
  });

  form.append(label, help, input, submit);
  return form;
}

/* 장소 한 줄 (누르면 그 장소로 확정) */
function placeRow(place, hint, onClick) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'placeRow';
  const name = document.createElement('span');
  name.className = 'placeRow__name';
  name.textContent = place.name;
  row.appendChild(name);
  if (hint) {
    const h = document.createElement('span');
    h.className = 'placeRow__hint';
    h.textContent = hint;
    row.appendChild(h);
  }
  row.addEventListener('click', onClick || (() => confirmPlace(place.id, 'manual')));
  return row;
}

/* 위치 찾기 시작 */
async function startLocating() {
  renderLocate({ kind: 'loading' });
  const pos = await readPosition();

  if (!pos.ok) {
    renderLocate({ kind: 'list', reason: pos.reason });
    return;
  }
  if (pos.accuracy > ACCURACY_LIMIT) {
    renderLocate({ kind: 'list', reason: 'inaccurate' });
    return;
  }
  const candidates = findCandidates(pos);
  if (!candidates.length) {
    renderLocate({ kind: 'list', reason: 'none' });
    return;
  }
  renderLocate({ kind: 'candidates', candidates, accuracy: pos.accuracy });
}

/* 장소가 필요할 때 부릅니다. 이미 정해졌으면 바로 통과. */
function needPlace(nextScreen) {
  if (state.placeFixed) { goTo(nextScreen); return; }
  openLocate(nextScreen);
}

/* 장소 확인 화면 열기 (돌아갈 곳을 기억해 둡니다) */
function openLocate(nextScreen) {
  state.locateFrom = state.screen;
  state.afterLocate = nextScreen;
  goTo('locate');
}

/* ---------- [5] 순무 상세 바텀시트 ---------- */
let lastFocused = null;

function openSheet(id) {
  const entry = allEntries().find((e) => e.id === id);
  if (!entry) return;

  lastFocused = document.activeElement;
  const art = $('#sheetArt');
  art.textContent = '';
  art.appendChild(makeTurnipArt(entry.turnip));

  $('#sheetNick').textContent = entry.nickname;
  $('#sheetText').textContent = entry.text;
  $('#sheetPlace').textContent = placeName(entry.placeId, entry.placeName);
  $('#sheetDate').textContent = formatDate(entry.date);
  const sheet = $('#sheet');
  sheet.classList.remove('is-opening', 'is-dragging', 'is-returning');
  sheet.style.transform = '';
  sheet.scrollTop = 0;

  $('#sheetWrap').hidden = false;
  // 기본 상태가 아니라 열릴 때만 애니메이션을 붙여, 터치 후 재실행되지 않게 합니다.
  void sheet.offsetWidth;
  sheet.classList.add('is-opening');
  sheet.onanimationend = () => {
    sheet.classList.remove('is-opening');
    sheet.onanimationend = null;
  };
  // 시트가 열려 있는 동안에는 뒤쪽 화면을 Tab 으로 선택할 수 없게 합니다
  $$('.screen').forEach((s) => { s.inert = true; });
  $('#sheetClose').focus({ preventScroll: true });
}

function closeSheet() {
  $('#sheetWrap').hidden = true;
  const sheet = $('#sheet');
  sheet.onanimationend = null;
  sheet.classList.remove('is-opening', 'is-dragging', 'is-returning');
  sheet.style.transform = '';
  $$('.screen').forEach((s) => { s.inert = false; });
  if (lastFocused && lastFocused.isConnected) lastFocused.focus({ preventScroll: true });
  lastFocused = null;
}

/* 바텀시트를 아래로 스와이프해서 닫기 (손잡이 / 순무 그림 영역) */
function bindSheetSwipe() {
  const sheet = $('#sheet');
  let start = null;

  const onDown = (e) => {
    start = { id: e.pointerId, y: e.clientY, dy: 0 };
    sheet.classList.add('is-dragging');
    sheet.classList.remove('is-returning');
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 무시해도 되는 오류 */ }
  };

  const onMove = (e) => {
    if (!start || e.pointerId !== start.id) return;
    start.dy = Math.max(0, e.clientY - start.y);       // 아래 방향만
    sheet.style.transform = `translateY(${start.dy}px)`;
  };

  const onUp = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dy = start.dy;
    start = null;
    sheet.classList.remove('is-dragging');

    if (dy > 90) {
      closeSheet();
    } else {
      sheet.classList.add('is-returning');
      requestAnimationFrame(() => { sheet.style.transform = ''; });
      setTimeout(() => sheet.classList.remove('is-returning'), 260);
    }
  };

  ['#sheetGrab', '#sheetArt'].forEach((sel) => {
    const handle = $(sel);
    handle.addEventListener('pointerdown', onDown);
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onUp);
  });
}

/* ---------- [6] 내 순무 심기 ---------- */
function randomNickname() {
  return `${pickRandom(NICKNAME_FIRST)} ${pickRandom(NICKNAME_LAST)}`;
}

function startPlanting() {
  state.isSubmitting = false;
  state.draft = {
    nickname: randomNickname(),
    turnip: pickRandom(TURNIPS).key,
    leaf: Math.floor(Math.random() * LEAVES.length),
  };

  $('#nickName').textContent = state.draft.nickname;
  $('#plantPlace').textContent = currentPlaceName();
  $('#plantText').value = '';

  const turnip = $('#dragTurnip');
  turnip.textContent = '';
  turnip.style.transform = '';
  turnip.classList.remove('is-holding', 'is-armed', 'is-returning', 'is-on');
  turnip.appendChild(makeTurnipArt(state.draft.turnip));

  $('#soil').classList.remove('is-over', 'is-hintable');
  updateTextState();
}

function draftText() {
  return $('#plantText').value.trim();
}

/* 글자 수 표시 + 순무 활성/비활성 */
function updateTextState() {
  const value = $('#plantText').value;
  const count = $('#plantCount');
  count.textContent = `${value.length} / 100`;
  count.classList.toggle('is-full', value.length >= 100);

  const ready = draftText().length > 0;
  const turnip = $('#dragTurnip');
  const wasOff = turnip.classList.contains('is-off');

  turnip.classList.toggle('is-off', !ready);
  turnip.disabled = !ready;
  turnip.setAttribute(
    'aria-label',
    ready ? '내 순무. 길게 눌러 흙으로 옮기면 심어져요.' : '내 순무. 글을 쓰면 활성화됩니다.'
  );
  if (ready && wasOff) {
    // 순무가 깨어나는 애니메이션. 끝나면 클래스를 지웁니다.
    // (남겨두면 애니메이션이 드래그 위치를 덮어써서 순무가 움직이지 않습니다)
    turnip.classList.add('is-on');
    const clearWake = () => turnip.classList.remove('is-on');
    turnip.addEventListener('animationend', clearWake, { once: true });
    setTimeout(clearWake, 800);
  }
  if (!ready) turnip.classList.remove('is-on');

  $('#plantFallback').disabled = !ready;
  $('#soil').classList.toggle('is-hintable', ready);
  $('#stageGuide').textContent = ready
    ? '순무를 0.5초 길게 눌러 흙으로 옮겨보세요'
    : '글을 쓰면 순무가 깨어나요';
}

/* --- Pointer Events 로 만든 길게 누르기 + 드래그 ---
   손가락으로 쓸 때 잘 되도록 아래를 신경 썼습니다.
   · 누른 채 손이 조금 흔들려도 길게 누르기가 풀리지 않습니다
   · 누르자마자 끌기 시작해도, 0.5초가 지나면 손가락 위치에서 순무가 들립니다
   · 순무 그림이 흙에 걸치기만 해도 심어집니다 (손가락 위치까지 볼 필요 없음)
   · 어떤 경우에도 아무 반응 없이 끝나지 않습니다 */
function bindTurnipDrag() {
  const turnip = $('#dragTurnip');
  const soil = $('#soil');
  let drag = null;

  /* 순무 그림과 흙이 겹치는지 봅니다 */
  const isOverSoil = () => {
    const t = turnip.getBoundingClientRect();
    const s = soil.getBoundingClientRect();
    return t.right > s.left && t.left < s.right && t.bottom > s.top && t.top < s.bottom;
  };

  const clearStates = () => {
    turnip.classList.remove('is-holding', 'is-armed');
    soil.classList.remove('is-over');
  };

  /* 원래 자리로 스르륵 돌아가기 */
  const returnHome = () => {
    clearStates();
    turnip.classList.add('is-returning');
    void turnip.offsetWidth;            // 이 줄이 있어야 되돌아가는 애니메이션이 보입니다
    turnip.style.transform = '';
    setTimeout(() => turnip.classList.remove('is-returning'), 320);
  };

  turnip.addEventListener('pointerdown', (e) => {
    if (turnip.disabled || state.isSubmitting) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;   // 오른쪽 버튼은 무시

    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY,
             lastX: e.clientX, lastY: e.clientY, armed: false };
    try { turnip.setPointerCapture(e.pointerId); } catch { /* 무시해도 되는 오류 */ }

    turnip.classList.remove('is-returning');
    turnip.classList.add('is-holding');   // 누르는 동안 조금씩 커집니다

    // 0.5초 이상 누르고 있으면 "들어올리기" 상태가 됩니다.
    // 그 사이 손가락이 움직였다면, 움직인 위치를 새 출발점으로 삼습니다.
    drag.timer = setTimeout(() => {
      if (!drag) return;
      drag.armed = true;
      drag.x0 = drag.lastX;
      drag.y0 = drag.lastY;
      turnip.classList.remove('is-holding');
      turnip.classList.add('is-armed');
      if (navigator.vibrate) navigator.vibrate(12);
      // 들고 있는 동안의 안내는 흙 위 문구('여기에 순무를 놓아주세요')가 맡습니다
    }, 500);
  });

  turnip.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    if (!drag.armed) return;            // 아직 들리기 전에는 움직여도 그대로 둡니다

    e.preventDefault();
    turnip.style.transform =
      `translate(${e.clientX - drag.x0}px, ${e.clientY - drag.y0}px)`;
    soil.classList.toggle('is-over', isOverSoil());
  });

  const finish = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    clearTimeout(drag.timer);
    const wasArmed = drag.armed;
    const cancelled = e.type === 'pointercancel';
    drag = null;

    // 흙에 놓았을 때 → 심기
    if (wasArmed && !cancelled && isOverSoil()) {
      clearStates();
      plantTurnip();
      return;
    }

    // 제스처가 강제로 끊긴 경우 → 조용히 제자리로 (사용자 잘못이 아님)
    if (cancelled) {
      returnHome();
      $('#stageGuide').textContent = '순무를 0.5초 길게 눌러 흙으로 옮겨보세요';
      return;
    }

    // 들긴 했는데 흙 밖에서 놓은 경우
    if (wasArmed) {
      returnHome();
      $('#stageGuide').textContent = '흙 위에 놓아야 심어져요. 다시 해볼까요?';
      return;
    }

    // 0.5초를 못 채우고 손을 뗀 경우 (짧게 누르든, 빠르게 끌든 항상 안내)
    clearStates();
    showToast('순무를 0.5초 이상 길게 눌러주세요');
  };

  turnip.addEventListener('pointerup', finish);
  turnip.addEventListener('pointercancel', finish);

  // 길게 눌렀을 때 뜨는 브라우저 기본 메뉴 막기
  turnip.addEventListener('contextmenu', (e) => e.preventDefault());

  // 키보드(Enter/Space)로 순무를 선택했을 때는 바로 심기
  turnip.addEventListener('click', (e) => {
    if (e.detail === 0) plantTurnip();
  });

  // 드래그가 어려운 분을 위한 대체 버튼
  $('#plantFallback').addEventListener('click', () => plantTurnip());
}

/* 실제로 순무를 심는 부분 (중복 제출 차단) */
async function plantTurnip() {
  if (state.isSubmitting || !state.draft) return;
  const text = draftText();
  if (!text) {
    showToast('먼저 마음을 적어주세요');
    return;
  }

  state.isSubmitting = true;
  $('#plantFallback').disabled = true;
  $('#dragTurnip').disabled = true;

  const draft = {
    placeId: state.placeId,
    placeName: state.placeName,
    nickname: state.draft.nickname,
    text: text,
    turnip: state.draft.turnip,
    leaf: state.draft.leaf,
  };

  let entry;
  try {
    const response = await fetch('/api/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(draft),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.entry) {
      throw new Error(payload.error || `HTTP ${response.status}`);
    }
    entry = payload.entry;
    state.sharedEntries.push(entry);
  } catch (err) {
    console.warn('순무를 저장하지 못했어요.', err);
    state.isSubmitting = false;
    $('#plantFallback').disabled = false;
    $('#dragTurnip').disabled = false;
    showToast('순무를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.');
    return;
  }

  // 오늘 이곳에 심어진 순무 중 몇 번째인지
  const today = entry.date;
  const order = allEntries().filter(
    (e) => e.placeId === state.placeId && e.date === today
  ).length;

  showDone(entry, order);
}

/* ---------- [7] 심기 완료 ---------- */
function showDone(entry, order) {
  const leaf = $('#doneLeaf');
  leaf.textContent = '';
  leaf.appendChild(makeLeafArt(entry.leaf));

  $('#doneCopy').textContent =
    `${entry.nickname}의 순무가\n잘 심어졌어요.\n\n` +
    `오늘 이곳에 심어진\n${order}번째 순무예요.\n\n` +
    `다음에 다시 오면\n이 순무를 찾아보세요.`;

  $('#doneGoMine').onclick = () => {
    setFilter('here');            // 내 순무가 있는 '이곳의 순무'로
    state.highlightId = entry.id; // 순무밭이 그려질 때 강조됩니다
    goTo('field');
  };

  // isSubmitting 은 여기서 풀지 않습니다.
  // '내 순무 심기' 화면에 다시 들어올 때(startPlanting)만 풀려서 중복 제출을 막습니다.
  goTo('done');
}

/* ---------- [8] 시작 ---------- */
function init() {
  // 홈 문구와 대표 순무 그림
  $('#homeIntro').textContent = COPY.homeIntro;
  $('#homeCta').textContent = COPY.homeCta;
  $('.screen--field .topbar__title').textContent = COPY.fieldTitle;
  $('.plant__q').textContent = COPY.plantQuestion;
  $('#plantText').placeholder = COPY.plantPlaceholder;
  // 로고 이미지가 없으면 글자 로고로 대체
  const logoImg = $('#logoImg');
  const showTextLogo = () => {
    logoImg.classList.add('is-missing');
    $('#logoText').classList.add('is-on');
  };
  logoImg.addEventListener('error', showTextLogo);
  logoImg.addEventListener('load', () => {
    logoImg.classList.remove('is-missing');
    $('#logoText').classList.remove('is-on');
  });
  // 이 코드가 실행되기 전에 이미 실패했을 수도 있어서 한 번 더 확인
  if (logoImg.complete && logoImg.naturalWidth === 0) showTextLogo();

  // 화면 이동 버튼 (data-go="화면이름")
  // 순무밭은 그냥 볼 수 있고, '심기'만 장소가 정해져 있어야 합니다.
  $$('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.go;
      if (target === 'plant') needPlace('plant');
      else goTo(target);
    });
  });

  // 순무밭 헤더의 장소명 → 장소 다시 고르기
  $('#fieldSub').addEventListener('click', () => {
    state.pendingFilter = 'here';
    openLocate('field');
  });

  // 심기 화면의 '바꾸기' → 장소 다시 고르기
  $('#placeChange').addEventListener('click', () => openLocate('plant'));

  // 장소 확인 화면의 뒤로가기 → 들어오기 전 화면으로
  $('#locateBack').addEventListener('click', () => {
    state.pendingFilter = null;
    goTo(state.locateFrom || 'home');
  });

  // QR(?place=...)로 들어왔으면 장소를 바로 확정합니다
  const fromQr = qrPlaceId();
  if (fromQr) {
    state.placeId = fromQr;
    state.placeName = null;
    state.placeFixed = true;
    state.entryMode = 'qr';
  }

  // 필터 칩
  $$('.chip').forEach((chip) => {
    chip.addEventListener('click', () => setFilter(chip.dataset.filter));
  });

  // 바텀시트 닫기
  $('#sheetBackdrop').addEventListener('click', closeSheet);
  $('#sheetClose').addEventListener('click', closeSheet);
  bindSheetSwipe();

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#sheetWrap').hidden) closeSheet();
  });

  // 글쓰기 + 닉네임
  $('#plantText').addEventListener('input', updateTextState);
  $('#nickReroll').addEventListener('click', () => {
    if (!state.draft) return;
    state.draft.nickname = randomNickname();
    $('#nickName').textContent = state.draft.nickname;
  });
  bindTurnipDrag();

  // QR 로 들어왔으면 '이곳의 순무', 아니면 아직 장소를 모르니 '전체 순무'
  applyFilter(state.placeFixed ? 'here' : 'all');
  goTo('home');
  loadSharedEntries();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
