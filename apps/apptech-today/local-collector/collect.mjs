#!/usr/bin/env node
/**
 * 앱테크 퀴즈 정답 수집기
 * 위키트리 뉴스 사이트맵(robots.txt에서 허용)에서 오늘/어제자 퀴즈 정답 기사를 찾아
 * 문제/정답을 추출해 data.js 로 저장한다.
 * 개인 비상업 용도. 각 정답에는 출처 기사 링크를 함께 저장한다.
 *
 * 실행: node collect.mjs
 */

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), 'data.js');
const SITEMAP = 'https://www.wikitree.co.kr/news-sitemap.xml';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const MAX_ARTICLES = 12; // 과도한 요청 방지
const FETCH_DELAY_MS = 400;

// 퀴즈 분류: 위에서부터 먼저 매칭된 그룹에 들어간다. 제목에 '정답'은 공통 필수.
const QUIZZES = [
  { id: 'cashwalk', app: '캐시워크 돈버는퀴즈', match: t => t.includes('캐시워크') },
  { id: 'toss', app: '토스 행운퀴즈', match: t => t.includes('행운퀴즈') || (t.includes('토스') && t.includes('퀴즈')) },
  { id: 'kakaopay', app: '카카오페이 퀴즈타임', match: t => t.includes('퀴즈타임') || (t.includes('카카오페이') && t.includes('퀴즈')) },
  { id: 'kakaobank', app: '카카오뱅크 퀴즈', match: t => t.includes('카카오뱅크') && t.includes('퀴즈') },
  { id: 'etc', app: '기타 퀴즈', match: t => t.includes('퀴즈') },
];

const sleep = ms => new Promise(r => setTimeout(r, ms));

function kstDateStr(d = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(d); // YYYY-MM-DD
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

/** 사이트맵에서 {url, title, date(YYYY-MM-DD KST)} 목록 추출 */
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

/** 기사 본문에서 [{q, a}] 추출 */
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
      if (a && a.length <= 120) items.push({ q: q || '', a });
      q = null;
    }
  }
  // 보조 패턴: "~ 정답은 'X'다/이다" 형태 (기본 패턴이 하나도 안 잡혔을 때만)
  if (items.length === 0) {
    for (const line of lines) {
      const m = line.match(/정답은\s*['‘"“]?([^'’"”.]{1,40})['’"”]?\s*(?:이?다|입니다)/);
      if (m) items.push({ q: '', a: m[1].trim() });
    }
  }
  return items;
}

async function main() {
  const today = kstDateStr();
  const yesterday = kstDateStr(new Date(Date.now() - 86400e3));
  const errors = [];

  let entries = [];
  try {
    entries = parseSitemap(await fetchText(SITEMAP));
  } catch (e) {
    errors.push(`사이트맵 수집 실패: ${e.message}`);
  }

  // 퀴즈 정답 기사만: 제목에 '정답' 포함 + 오늘/어제자
  const candidates = entries.filter(e =>
    e.title.includes('정답') && (e.date === today || e.date === yesterday));

  // 그룹 분류 (첫 매칭 우선)
  const groups = new Map(QUIZZES.map(qz => [qz.id, { id: qz.id, app: qz.app, articles: [], items: [] }]));
  for (const c of candidates) {
    const qz = QUIZZES.find(qz => qz.match(c.title));
    if (qz) groups.get(qz.id).articles.push(c);
  }

  // 그룹별 최신순 정렬, 전체 기사 수 제한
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
        await sleep(FETCH_DELAY_MS);
        const html = await fetchText(art.url);
        const parsed = parseArticle(html);
        for (const it of parsed) {
          // 같은 문제/정답 중복 제거 (최신 기사 우선이라 먼저 들어간 것이 최신)
          const dup = g.items.some(x => (it.q && x.q === it.q) || (!it.q && x.a === it.a));
          if (!dup) g.items.push({ ...it, url: art.url, date: art.date, title: art.title });
        }
        art.parsed = parsed.length;
      } catch (e) {
        errors.push(`${art.url} 수집 실패: ${e.message}`);
      }
    }
  }

  const quizzes = [...groups.values()]
    .filter(g => g.articles.length > 0)
    .map(g => ({
      id: g.id, app: g.app, items: g.items,
      articles: g.articles.map(a => ({ title: a.title, url: a.url, date: a.date })),
    }));

  const data = {
    updatedAt: new Date().toISOString(),
    today,
    source: '위키트리(wikitree.co.kr) 기사 — 개인 비상업 용도, 출처 표기',
    quizzes,
    errors,
  };

  writeFileSync(OUT, 'window.APPTECH_DATA = ' + JSON.stringify(data, null, 1) + ';\n');
  const n = quizzes.reduce((s, q) => s + q.items.length, 0);
  console.log(`[apptech] ${today} 퀴즈 ${quizzes.length}종 / 정답 ${n}건 저장 → data.js`);
  if (errors.length) console.warn(errors.join('\n'));
}

main().catch(e => { console.error(e); process.exit(1); });
