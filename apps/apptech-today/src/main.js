'use strict';
import { requestNotificationAgreement } from '@apps-in-toss/web-framework';
/* 앱테크 투데이 — 앱인토스 미니앱판
 * 데이터: Cloudflare Worker /api/today (CORS 허용)
 * 미니앱 정책: 토스 행운퀴즈 정답 그룹은 표시하지 않는다(심사 리스크). */
const PUSH_TEMPLATE_CODE = 'apptech-today-morning-quiz2'; // 콘솔 기능성 캠페인 발송 코드
const API_BASE = 'https://apptech-today.je23ct.workers.dev';
const HIDDEN_QUIZ_GROUPS = new Set(['toss']);

const $ = id => document.getElementById(id);
const LS = {
  get(k, fb) { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
};
const todayStr = () => new Date().toLocaleDateString('sv-SE');
const won = n => '₩' + Math.round(n).toLocaleString('ko-KR');
const wonCompact = n => n >= 10000
  ? (Math.round(n / 1000) / 10).toLocaleString('ko-KR') + '만'
  : Math.round(n).toLocaleString('ko-KR');

const WD = ['일','월','화','수','목','금','토'];
(function header() {
  const d = new Date();
  $('todayLabel').textContent = `${d.getMonth()+1}월 ${d.getDate()}일 (${WD[d.getDay()]})`;
})();

/* ---------- 아침 알림 신청 ---------- */
(function notifyOptIn() {
  const card = $('notifyCard'), btn = $('notifyBtn'), msg = $('notifyMsg');
  if (!card || !btn) return;
  if (LS.get('morningPushAgreed', false)) return; // 이미 동의한 기기에서는 카드 숨김 유지
  card.hidden = false;
  btn.addEventListener('click', () => {
    btn.disabled = true;
    msg.textContent = '';
    let cleanup = () => {};
    const done = agreed => {
      if (agreed) {
        LS.set('morningPushAgreed', true);
        btn.hidden = true;
        msg.textContent = '신청 완료! 내일 아침 8시부터 알려드릴게요.';
      } else {
        btn.disabled = false;
      }
      try { cleanup(); } catch {}
    };
    try {
      cleanup = requestNotificationAgreement({
        options: { templateCode: PUSH_TEMPLATE_CODE },
        onEvent: ({ type }) => {
          if (type === 'newAgreement' || type === 'alreadyAgreed') done(true);
          else { msg.textContent = '알림 수신을 거부했어요. 언제든 다시 신청할 수 있어요.'; done(false); }
        },
        onError: () => { msg.textContent = '지금은 신청할 수 없어요. 토스 앱 최신 버전에서 다시 시도해 주세요.'; done(false); },
      });
    } catch {
      msg.textContent = '토스 앱 안에서만 신청할 수 있어요.';
      btn.disabled = false;
    }
  });
})();

/* ---------- 퀴즈 정답 (API) ---------- */
async function loadQuizzes() {
  const grid = $('quizGrid');
  let data = null;
  try {
    const res = await fetch(API_BASE + '/api/today');
    data = await res.json();
  } catch { /* 오프라인 등 */ }
  grid.textContent = '';
  const quizzes = (data && Array.isArray(data.quizzes))
    ? data.quizzes.filter(q => !HIDDEN_QUIZ_GROUPS.has(q.id))
    : [];
  if (quizzes.length === 0) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = '아직 수집된 정답이 없어요. 잠시 후 다시 확인해 주세요.';
    grid.appendChild(p);
    return;
  }
  if (data.updatedAt) {
    const u = new Date(data.updatedAt);
    $('updatedLabel').textContent = `업데이트 ${String(u.getHours()).padStart(2,'0')}:${String(u.getMinutes()).padStart(2,'0')}`;
  }
  const total = quizzes.reduce((s, q) => s + q.items.length, 0);
  $('quizSub').textContent = `${total}건`;
  const safeUrl = u => (typeof u === 'string' && u.startsWith('https://www.wikitree.co.kr/')) ? u : null;

  for (const qz of quizzes) {
    const card = document.createElement('div');
    card.className = 'quiz-card';
    const h3 = document.createElement('h3');
    h3.appendChild(document.createTextNode(qz.app + ' '));
    const items = (qz.items || []).slice(0, 8);
    const hasToday = items.some(it => it.date === data.today);
    const chip = document.createElement('span');
    chip.className = 'chip' + (hasToday ? '' : ' dim');
    chip.textContent = hasToday ? '오늘' : '어제';
    h3.appendChild(chip);
    if (QUIZ_GUIDE[qz.id]) {
      const how = document.createElement('button');
      how.type = 'button'; how.className = 'qhow'; how.textContent = '참여 방법';
      how.addEventListener('click', () => openGuide(QUIZ_GUIDE[qz.id]));
      h3.appendChild(how);
    }
    card.appendChild(h3);

    if (items.length === 0) {
      const p = document.createElement('p');
      p.className = 'empty src';
      const art = (qz.articles || [])[0];
      const u = art && safeUrl(art.url);
      if (u) {
        const a = document.createElement('a');
        a.href = u; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = '원문 기사에서 확인 ↗';
        p.appendChild(a);
      } else p.textContent = '오늘 정답 없음';
      card.appendChild(p);
    }

    for (const it of items) {
      const box = document.createElement('div');
      box.className = 'qa';
      const ans = document.createElement('div');
      ans.className = 'answer';
      const mark = document.createElement('span');
      mark.className = 'mark';
      mark.textContent = it.a;
      ans.appendChild(mark);
      const copy = document.createElement('button');
      copy.className = 'copy'; copy.type = 'button'; copy.textContent = '복사'; copy.title = '정답 복사';
      copy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(String(it.a).split(/[(,]/)[0].trim()); copy.textContent = '복사됨!'; }
        catch { copy.textContent = '길게 눌러 복사'; }
        setTimeout(() => copy.textContent = '복사', 1500);
      });
      ans.appendChild(copy);
      if (it.date !== data.today) {
        const dchip = document.createElement('span');
        dchip.className = 'chip dim'; dchip.textContent = '어제';
        ans.appendChild(dchip);
      }
      box.appendChild(ans);
      if (it.q) {
        const q = document.createElement('div');
        q.className = 'question';
        q.textContent = 'Q. ' + it.q;
        q.addEventListener('click', () => q.classList.toggle('open'));
        box.appendChild(q);
      }
      const u = safeUrl(it.url);
      if (u) {
        const src = document.createElement('div');
        src.className = 'src';
        const a = document.createElement('a');
        a.href = u; a.target = '_blank'; a.rel = 'noopener';
        a.textContent = '출처: 위키트리 ↗';
        src.appendChild(a);
        box.appendChild(src);
      }
      card.appendChild(box);
    }
    grid.appendChild(card);
  }
}

/* ---------- 적립 가이드 ---------- */
const GUIDES = {
  d0: { app: "토스 만보기", reward: "걸음 목표 달성 시 포인트 적립",
    steps: [
      { where: "토스 앱", text: "토스를 열고 하단 탭에서 '혜택'을 눌러요" },
      { where: "혜택 탭", text: "'만보기'로 들어가요 (처음이면 만보기 켜기 + 동작 권한 허용)" },
      { where: "만보기", text: "달성한 걸음 보상의 '받기' 버튼을 모두 눌러요" },
      { text: "방문 미션(지정 장소 도착 보상)이 떠 있으면 같이 챙겨요" }],
    tip: "자정 전에 들어가 그날 보상을 한 번에 받는 게 편해요. 걸음이 안 올라오면 건강앱 연동/동작 권한을 확인하세요." },
  d1: { app: "토스 행운퀴즈", reward: "정답 시 랜덤 포인트 (보상 소진 시 조기 종료)",
    steps: [
      { where: "토스 앱", text: "하단 '혜택' 탭 → '행운퀴즈'로 들어가요 (안 보이면 토스 검색창에 '행운퀴즈')" },
      { where: "행운퀴즈", text: "진행 중인 퀴즈를 선택해 문제를 확인해요" },
      { text: "문제 아래 안내 페이지(힌트)에서 정답 단서를 찾아 입력해요" }],
    tip: "퀴즈는 하루 중에도 새로 올라와요. 오후에 한 번 더 들어가면 추가 퀴즈를 챙길 수 있어요." },
  d2: { app: "캐시워크 돈버는퀴즈", reward: "정답 시 랜덤 캐시 (퀴즈당 1회 참여)",
    steps: [
      { where: "캐시워크", text: "하단 '혜택' 메뉴(또는 홈의 돈버는퀴즈 배너)로 들어가요" },
      { where: "돈버는퀴즈", text: "진행 중인 퀴즈 목록에서 풀 퀴즈를 선택해요" },
      { where: "여기 ⬆", text: "이 페이지에서 정답 확인 후 입력란에 적어요" },
      { text: "힌트 보기(안내 페이지)를 한 번 열어야 제출되는 퀴즈도 있어요" }],
    tip: "같은 퀴즈 반복 제출은 보상 취소 사유예요. 한 번만 정확히!" },
  d3: { app: "캐시워크 걸음 적립", reward: "100걸음당 1캐시, 하루 최대 100캐시",
    steps: [
      { where: "캐시워크", text: "홈 만보기 화면으로 들어가요" },
      { where: "만보기", text: "쌓인 동전(캐시) 아이콘을 눌러 적립해요" },
      { text: "잠금화면 적립을 켰다면 잠금화면에서 동전을 바로 눌러도 돼요" }],
    tip: "동전은 누를 때 적립돼요. 자기 전에 그날 치를 꼭 털어가세요." },
  d4: { app: "카카오페이 퀴즈타임", reward: "정답 시 포인트 (소진 시 조기 종료)",
    steps: [
      { where: "카카오페이", text: "카카오페이 앱(또는 카카오톡 더보기 → 페이)을 열어요" },
      { where: "혜택", text: "'혜택' 메뉴에서 '퀴즈타임'을 찾아요" },
      { where: "여기 ⬆", text: "이 페이지에서 정답 확인 후 입력해요" },
      { text: "정답을 모르면 문제 아래 안내 페이지 버튼에서 힌트를 찾을 수 있어요" }],
    tip: "출제 직후 참여할수록 보상 소진 전에 받을 확률이 높아요." },
  d5: { app: "카카오뱅크 퀴즈", reward: "정답/참여 시 소액 캐시",
    steps: [
      { where: "카카오뱅크", text: "카카오뱅크 앱을 열어요" },
      { where: "이벤트", text: "전체 메뉴의 '이벤트/혜택'에서 AI 이모지 퀴즈·OX퀴즈 배너를 찾아요" },
      { where: "여기 ⬆", text: "이 페이지에서 정답 확인 후 참여해요" }],
    tip: "이모지 퀴즈는 하루 여러 번 바뀌는 날도 있어요. '어제' 표시 정답은 바뀌었을 수 있으니 주의!" },
  d6: { app: "모니모 출석체크", reward: "매일 젤리 적립 (젤리 → 포인트 전환)",
    steps: [
      { where: "모니모", text: "모니모 앱을 열어요" },
      { where: "혜택", text: "'혜택' 메뉴에서 '출석체크'(젤리 받기)로 들어가요" },
      { text: "출석 도장을 누르고, 떠 있는 미션 젤리도 같이 받아요" }],
    tip: "젤리는 유효기간이 있어요. 모이면 바로 포인트로 바꿔두세요." },
  d7: { app: "은행 앱 출석체크", reward: "은행별 상이 (포인트/응모권 등)",
    steps: [
      { text: "쓰는 은행 앱의 '이벤트' 또는 '혜택' 메뉴로 들어가요" },
      { text: "'출석체크' 이벤트를 찾아 오늘 도장을 눌러요" },
      { text: "연속 출석 보너스가 있는 은행은 끊기지 않게 유지하는 게 포인트!" }],
    tip: "은행 앱은 알림(푸시) 동의 시 추가 포인트를 주는 이벤트가 많아요." },
};
const QUIZ_GUIDE = { cashwalk: "d2", kakaopay: "d4", kakaobank: "d5" };

const sheet = $('guideSheet'), backdrop = $('sheetBackdrop');
function closeGuide() { sheet.classList.remove('show'); backdrop.classList.remove('show'); }
backdrop.addEventListener('click', closeGuide);

function openGuide(gid) {
  const g = GUIDES[gid];
  if (!g) return;
  sheet.textContent = '';
  const grab = document.createElement('div'); grab.className = 'grab';
  const close = document.createElement('button'); close.className = 'close'; close.textContent = '✕';
  close.setAttribute('aria-label', '닫기'); close.addEventListener('click', closeGuide);
  const h3 = document.createElement('h3'); h3.textContent = '📍 ' + g.app + ' 적립 가이드';
  const reward = document.createElement('div'); reward.className = 'reward'; reward.textContent = '💰 ' + g.reward;
  sheet.append(grab, close, h3, reward);

  const ol = document.createElement('ul'); ol.className = 'steps';
  for (const st of g.steps) {
    const li = document.createElement('li');
    const no = document.createElement('span'); no.className = 'no';
    const body = document.createElement('div');
    if (st.where) {
      const w = document.createElement('span'); w.className = 'where'; w.textContent = st.where;
      body.appendChild(w);
    }
    body.appendChild(document.createTextNode(st.text));
    li.append(no, body);
    ol.appendChild(li);
  }
  sheet.appendChild(ol);

  if (g.tip) {
    const tip = document.createElement('div'); tip.className = 'tip'; tip.textContent = '💡 ' + g.tip;
    sheet.appendChild(tip);
  }
  const note = document.createElement('p'); note.className = 'note';
  note.textContent = '메뉴 이름과 위치는 앱 업데이트에 따라 달라질 수 있어요. 보상 금액·조건은 각 운영사 정책을 따릅니다.';
  sheet.appendChild(note);

  backdrop.classList.add('show');
  sheet.classList.add('show');
}

/* ---------- 데일리 체크리스트 ---------- */
const DEFAULT_ITEMS = [
  '토스 만보기 포인트 받기', '토스 행운퀴즈 풀기', '캐시워크 돈버는퀴즈 풀기',
  '캐시워크 걸음 캐시 적립', '카카오페이 퀴즈타임 풀기', '카카오뱅크 퀴즈 풀기',
  '모니모 출석체크', '은행 앱 출석체크'
];
let items = LS.get('apptech.checklist.items', null);
if (!items) {
  items = DEFAULT_ITEMS.map((label, i) => ({ id: 'd' + i, label }));
  LS.set('apptech.checklist.items', items);
}
let day = LS.get('apptech.checklist.day', {});
if (day.date !== todayStr()) { day = { date: todayStr(), done: [] }; LS.set('apptech.checklist.day', day); }

function renderChecklist() {
  const ul = $('checkList');
  ul.textContent = '';
  for (const it of items) {
    const li = document.createElement('li');
    const done = day.done.includes(it.id);
    if (done) li.className = 'done';
    const cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = done; cb.id = 'cb_' + it.id;
    cb.addEventListener('change', () => {
      day.done = cb.checked ? [...new Set([...day.done, it.id])] : day.done.filter(x => x !== it.id);
      LS.set('apptech.checklist.day', day);
      renderChecklist();
    });
    const label = document.createElement('label');
    label.htmlFor = cb.id; label.textContent = it.label;
    const del = document.createElement('button');
    del.type = 'button'; del.className = 'del'; del.textContent = '✕'; del.title = '항목 삭제';
    del.addEventListener('click', () => {
      items = items.filter(x => x.id !== it.id);
      LS.set('apptech.checklist.items', items);
      renderChecklist();
    });
    if (GUIDES[it.id]) {
      const gi = document.createElement('button');
      gi.type = 'button'; gi.className = 'ginfo'; gi.textContent = '가이드';
      gi.addEventListener('click', () => openGuide(it.id));
      li.append(cb, label, gi, del);
    } else {
      li.append(cb, label, del);
    }
    ul.appendChild(li);
  }
  const n = day.done.filter(id => items.some(it => it.id === id)).length;
  $('tileCheck').textContent = `${n}/${items.length}`;
  $('checkMeter').style.width = items.length ? (n / items.length * 100) + '%' : '0%';
}
$('addForm').addEventListener('submit', e => {
  e.preventDefault();
  const v = $('addInput').value.trim();
  if (!v) return;
  items.push({ id: 'u' + Date.now(), label: v });
  LS.set('apptech.checklist.items', items);
  $('addInput').value = '';
  renderChecklist();
});

/* ---------- 수익 기록 ---------- */
let earnings = LS.get('apptech.earnings', []);

$('earnForm').addEventListener('submit', e => {
  e.preventDefault();
  const rec = {
    id: 'e' + Date.now(),
    date: $('earnDate').value,
    app: $('earnApp').value.trim(),
    amount: Math.round(Number($('earnAmount').value)),
    memo: $('earnMemo').value.trim()
  };
  if (!rec.date || !rec.app || !(rec.amount > 0)) return;
  earnings.push(rec);
  LS.set('apptech.earnings', earnings);
  $('earnAmount').value = ''; $('earnMemo').value = '';
  renderEarnings();
});

function monthKey(s) { return s.slice(0, 7); }
function last12Months() {
  const out = [];
  const d = new Date(); d.setDate(1);
  for (let i = 11; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(`${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`);
  }
  return out;
}
function niceMax(v) {
  if (v <= 0) return 1000;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 5, 10]) if (m * pow >= v) return m * pow;
  return 10 * pow;
}

function renderEarnings() {
  const months = last12Months();
  const sums = Object.fromEntries(months.map(m => [m, { total: 0, count: 0 }]));
  let total = 0;
  for (const r of earnings) {
    total += r.amount;
    const k = monthKey(r.date);
    if (sums[k]) { sums[k].total += r.amount; sums[k].count++; }
  }
  const curKey = monthKey(todayStr());
  const prevKey = months[months.indexOf(curKey) - 1];
  const cur = sums[curKey]?.total || 0;
  const prev = prevKey ? sums[prevKey].total : 0;

  $('tileMonth').textContent = won(cur);
  const diff = cur - prev;
  $('tileMonthDelta').textContent = prev || cur ? `지난달 대비 ${diff >= 0 ? '+' : '−'}${won(Math.abs(diff)).slice(1)}원` : '첫 기록을 추가해 보세요';
  $('tileMonthDelta').className = 'delta' + (diff > 0 ? ' up' : '');
  $('tileTotal').textContent = won(total);
  $('tileTotalSub').textContent = earnings.length ? `총 ${earnings.length}건` : '';

  drawChart(months, sums, curKey);
  renderMonthTable(months, sums);
  renderRecent();
}

function drawChart(months, sums, curKey) {
  const box = $('chartBox');
  box.querySelectorAll('svg').forEach(s => s.remove());
  const W = 720, H = 200, L = 52, R = 8, T = 16, B = 26;
  const iw = W - L - R, ih = H - T - B;
  const maxVal = niceMax(Math.max(...months.map(m => sums[m].total)));
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', '최근 12개월 월별 수익 막대 차트');
  const NS = svg.namespaceURI;
  const el = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };
  for (const f of [0, 0.5, 1]) {
    const y = T + ih - ih * f;
    svg.appendChild(el('line', { x1: L, x2: W - R, y1: y, y2: y,
      stroke: f === 0 ? 'var(--baseline)' : 'var(--grid)', 'stroke-width': 1 }));
    const t = el('text', { x: L - 8, y: y + 4, 'text-anchor': 'end',
      fill: 'var(--text-secondary)', 'font-size': 11, style: 'font-variant-numeric:tabular-nums' });
    t.textContent = wonCompact(maxVal * f);
    svg.appendChild(t);
  }
  const slot = iw / 12;
  const barW = Math.min(24, slot * 0.55);
  months.forEach((m, i) => {
    const v = sums[m].total;
    const x = L + slot * i + (slot - barW) / 2;
    const h = v / maxVal * ih;
    const y = T + ih - h;
    if (v > 0) {
      const r = Math.min(4, barW / 2, h);
      svg.appendChild(el('path', { fill: 'var(--series-1)', d:
        `M${x},${T + ih} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + barW - r},${y} Q${x + barW},${y} ${x + barW},${y + r} L${x + barW},${T + ih} Z` }));
    }
    if (m === curKey && v > 0) {
      const t = el('text', { x: x + barW / 2, y: y - 6, 'text-anchor': 'middle',
        fill: 'var(--text-primary)', 'font-size': 11.5, 'font-weight': 600 });
      t.textContent = wonCompact(v);
      svg.appendChild(t);
    }
    if (i % 2 === 1 || m === curKey) {
      const tx = el('text', { x: L + slot * i + slot / 2, y: H - 8, 'text-anchor': 'middle',
        fill: 'var(--text-secondary)', 'font-size': 12.5,
        'font-weight': m === curKey ? 600 : 400 });
      tx.textContent = Number(m.slice(5)) + '월';
      svg.appendChild(tx);
    }
    const hit = el('rect', { x: L + slot * i, y: T, width: slot, height: ih, fill: 'transparent' });
    const show = () => {
      const tip = $('chartTip');
      tip.textContent = `${m.slice(0, 4)}년 ${Number(m.slice(5))}월 · ${won(v)} (${sums[m].count}건)`;
      tip.style.display = 'block';
      const bb = box.getBoundingClientRect();
      const sb = svg.getBoundingClientRect();
      tip.style.left = (sb.left - bb.left + (L + slot * i + slot / 2) / W * sb.width) + 'px';
      tip.style.top = (sb.top - bb.top + (y > T + ih - 4 ? T + ih * 0.5 : y) / H * sb.height) + 'px';
    };
    hit.addEventListener('mouseenter', show);
    hit.addEventListener('click', show);
    hit.addEventListener('mouseleave', () => { $('chartTip').style.display = 'none'; });
    svg.appendChild(hit);
  });
  box.appendChild(svg);
}

function renderMonthTable(months, sums) {
  const tbl = $('monthTable');
  tbl.textContent = '';
  const tr0 = document.createElement('tr');
  for (const h of ['월', '금액', '건수']) {
    const th = document.createElement('th'); th.textContent = h; tr0.appendChild(th);
  }
  tbl.appendChild(tr0);
  for (const m of [...months].reverse()) {
    if (sums[m].count === 0) continue;
    const tr = document.createElement('tr');
    const td1 = document.createElement('td'); td1.textContent = `${m.slice(0, 4)}년 ${Number(m.slice(5))}월`;
    const td2 = document.createElement('td'); td2.textContent = won(sums[m].total);
    const td3 = document.createElement('td'); td3.textContent = sums[m].count + '건';
    tr.append(td1, td2, td3);
    tbl.appendChild(tr);
  }
  if (tbl.children.length === 1) {
    const tr = document.createElement('tr');
    const td = document.createElement('td'); td.colSpan = 3; td.textContent = '기록 없음'; td.style.textAlign = 'left';
    tr.appendChild(td); tbl.appendChild(tr);
  }
}

function renderRecent() {
  const ul = $('recentList');
  ul.textContent = '';
  const recent = [...earnings].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 15);
  for (const r of recent) {
    const li = document.createElement('li');
    const d = document.createElement('span'); d.className = 'd'; d.textContent = r.date.slice(5).replace('-', '/');
    const app = document.createElement('span'); app.textContent = r.app + (r.memo ? ` · ${r.memo}` : '');
    const amt = document.createElement('span'); amt.className = 'amt'; amt.textContent = won(r.amount);
    const del = document.createElement('button'); del.className = 'del'; del.textContent = '✕'; del.title = '삭제';
    del.addEventListener('click', () => {
      earnings = earnings.filter(x => x.id !== r.id);
      LS.set('apptech.earnings', earnings);
      renderEarnings();
    });
    li.append(d, app, amt, del);
    ul.appendChild(li);
  }
  if (recent.length === 0) {
    const li = document.createElement('li'); li.textContent = '기록 없음'; li.className = 'empty';
    ul.appendChild(li);
  }
}

/* ---------- 초기화 ---------- */
$('earnDate').value = todayStr();
loadQuizzes();
renderChecklist();
renderEarnings();
