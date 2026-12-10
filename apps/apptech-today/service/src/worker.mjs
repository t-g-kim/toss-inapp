/**
 * 앱테크 투데이 — Cloudflare Worker
 * - cron: 퀴즈 정답 수집 → KV(DATA) 저장
 * - GET /api/today : 최신 수집 데이터(JSON, CORS 허용)
 * - GET /api/collect?key=... : 수동 수집 (COLLECT_KEY 설정 시에만)
 * - 그 외: public/ 정적 자산 (assets 바인딩)
 */
import { collectData } from './collect.mjs';

const KV_KEY = 'latest';

async function runCollect(env) {
  const data = await collectData({ delayMs: 150 });
  // 수집이 완전히 실패(퀴즈 0건 + 에러)한 경우 기존 데이터를 덮어쓰지 않는다
  if (data.quizzes.length === 0 && data.errors.length > 0) {
    const prev = await env.DATA.get(KV_KEY);
    if (prev) return { skipped: true, errors: data.errors };
  }
  await env.DATA.put(KV_KEY, JSON.stringify(data));
  return { skipped: false, count: data.quizzes.reduce((s, q) => s + q.items.length, 0), errors: data.errors };
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(runCollect(env));
  },

  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/today') {
      const body = await env.DATA.get(KV_KEY);
      return new Response(body ?? JSON.stringify({ updatedAt: null, quizzes: [], errors: ['아직 수집 전'] }), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=300',
        },
      });
    }

    if (url.pathname === '/api/collect') {
      if (!env.COLLECT_KEY || url.searchParams.get('key') !== env.COLLECT_KEY) {
        return new Response('forbidden', { status: 403 });
      }
      const r = await runCollect(env);
      return new Response(JSON.stringify(r), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
    }

    // 정적 자산 (assets 바인딩이 처리)
    return env.ASSETS.fetch(request);
  },
};
