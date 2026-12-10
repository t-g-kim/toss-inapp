/**
 * 앱테크 투데이 — 퀴즈 정답 수집 코어 (Cloudflare Worker / Node 공용)
 * 위키트리 뉴스 사이트맵에서 오늘/어제자 퀴즈 정답 기사를 찾아 문제/정답을 추출한다.
 * 서비스 표시용으로 문제 원문은 축약하고, 항상 출처 기사 링크를 포함한다.
 */

const SITEMAP = 'https://www.wikitree.co.kr/news-sitemap.xml';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const MAX_ARTICLES = 12;
const Q_MAX = 140; // 서비스 표시용 문제 축약 길이

export const QUIZZES = [
  { id: 'cashwalk', app: '캐시워크 돈버는퀴즈', match: t => t.includes('캐시워크') },
  { id: 'toss', app: '토스 행운퀴즈', match: t => t.includes('행운퀴즈') || (t.includes('토스') && t.includes('퀴즈')) },
  { id: 'kakaopay', app: '카카오페이 퀴즈타임', match: t => t.includes('퀴즈타임') || (t.includes('카카오페이') && t.includes('퀴즈')) },
  { id: 'kakaobank', app: '카카오뱅크 퀴즈', match: t => t.includes('카카오뱅크') && t.includes('퀴즈') },
  { id: 'etc', app: '기타 퀴즈', match: t => t.includes('퀴즈') },
];

const sleep = ms => new Promise(r => setTimeout(r, ms));

export function kstDateStr(d = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(d);
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.text();
}

function decodeEntities(s) {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function parseSitemap(xml) {
  const out = [];
  for (const block of xml.split('<url>').slice(1)) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
    const title = block.match(/<news:title>([^<]*)<\/news:title>/)?.[1];
    const pub = block.match(/<news:publication_date>([^<]+)<\/news:publication_date>/)?.[1];
    if (!loc || !title || !pub) continue;
    out.push({ url: loc.trim(), title: decodeEntities(title.trim()), date: kstDateStr(new Date(pub)), pub });
  }
  return out;
}

function clip(s, n) {
  return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
}

function parseArticle(html) {
  const start = html.indexOf('id="wikicon"');
  if (start === -1) return [];
  let body = html.slice(start);
  const end = body.search(/keyword_wrap|<!-- keyword -->|article_bottom/);
  if (end !== -1) body = body.slice(0, end);
  body = body
    .replace(/<figure[\s\S]*?<\/figure>/g, '')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '');
  const lines = body
    .split(/<[^>]+>/)
    .map(s => decodeEntities(s).replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const items = [];
  let q = null;
  const Q_RE = /^[◈■▶●○•\-\s]*(?:문제|Q\d*)\s*[:：]\s*(.+)/;
  const A_RE = /^[◈■▶●○•\-\s]*(?:정답|A\d*)\s*[:：]\s*(.+)/;
  for (const line of lines) {
    const qm = line.match(Q_RE);
    const am = line.match(A_RE);
    if (qm) { q = qm[1].trim(); continue; }
    if (am) {
      const a = am[1].trim();
      if (a && a.length <= 120) items.push({ q: q ? clip(q, Q_MAX) : '', a });
      q = null;
    }
  }
  if (items.length === 0) {
    for (const line of lines) {
      const m = line.match(/정답은\s*['‘"“]?([^'’"”.]{1,40})['’"”]?\s*(?:이?다|입니다)/);
      if (m) items.push({ q: '', a: m[1].trim() });
    }
  }
  return items;
}

/** 전체 수집 실행 → data 객체 반환 */
export async function collectData({ delayMs = 250 } = {}) {
  const today = kstDateStr();
  const yesterday = kstDateStr(new Date(Date.now() - 86400e3));
  const errors = [];

  let entries = [];
  try {
    entries = parseSitemap(await fetchText(SITEMAP));
  } catch (e) {
    errors.push(`사이트맵 수집 실패: ${e.message}`);
  }

  const candidates = entries.filter(e =>
    e.title.includes('정답') && (e.date === today || e.date === yesterday));

  const groups = new Map(QUIZZES.map(qz => [qz.id, { id: qz.id, app: qz.app, articles: [], items: [] }]));
  for (const c of candidates) {
    const qz = QUIZZES.find(qz => qz.match(c.title));
    if (qz) groups.get(qz.id).articles.push(c);
  }

  let budget = MAX_ARTICLES;
  for (const g of groups.values()) {
    g.articles.sort((a, b) => b.pub.localeCompare(a.pub));
    g.articles = g.articles.slice(0, 3);
  }

  for (const g of groups.values()) {
    for (const art of g.articles) {
      if (budget <= 0) break;
      budget--;
      try {
        if (delayMs) await sleep(delayMs);
        const html = await fetchText(art.url);
        const parsed = parseArticle(html);
        for (const it of parsed) {
          const dup = g.items.some(x => (it.q && x.q === it.q) || (!it.q && x.a === it.a));
          if (!dup) g.items.push({ ...it, url: art.url, date: art.date });
        }
      } catch (e) {
        errors.push(`${art.url} 수집 실패: ${e.message}`);
      }
    }
  }

  return {
    updatedAt: new Date().toISOString(),
    today,
    source: 'wikitree.co.kr',
    quizzes: [...groups.values()]
      .filter(g => g.articles.length > 0)
      .map(g => ({
        id: g.id, app: g.app, items: g.items,
        articles: g.articles.map(a => ({ title: a.title, url: a.url, date: a.date })),
      })),
    errors,
  };
}
