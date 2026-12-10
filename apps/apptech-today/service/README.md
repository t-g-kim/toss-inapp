# 앱테크 투데이 (apptech-today)

오늘의 앱테크 퀴즈 정답 + 데일리 체크리스트 + 수익 기록 — Cloudflare Workers 서비스.
개인용 로컬 버전은 `../apptech/` (별개, launchd로 Mac에서 수집).

## 아키텍처

```
[cron: KST 07:30/09/12/15/18]
  Worker scheduled() ── collect.mjs ──> KV(DATA).latest
                                            │
폰/웹 ── GET /            (public/ PWA) ────┤
     └─ GET /api/today    (JSON, CORS *) ───┘   ← 앱인토스 미니앱도 이걸 읽으면 됨
```

- `src/collect.mjs` — 수집 코어 (위키트리 뉴스 사이트맵 → 정답 기사 파싱, Node/Worker 공용)
- `src/worker.mjs` — fetch/scheduled 핸들러
- `public/` — 모바일 PWA (manifest, sw.js, 아이콘 포함)
- 체크리스트·수익 기록은 서버 저장 없음(기기 localStorage) — 개인정보 無

## 배포 (최초 1회)

```sh
npx wrangler login
npx wrangler kv namespace create DATA   # 출력된 id를 wrangler.jsonc 에 기입
npx wrangler deploy
# 즉시 1회 수집(선택): 콘솔에서 cron 수동 트리거하거나
#   npx wrangler secret put COLLECT_KEY  → GET /api/collect?key=...
```

이후 배포는 `npm run deploy`. 로컬 개발: `npm run dev` 후
`curl "http://localhost:8787/__scheduled?cron=0+0+*+*+*"` 로 수집 트리거.

## 운영 메모 / 리스크

- **소스 단일 의존**: 정답은 위키트리 기사에서 추출(사실 정보 + 축약 문제 + 원문 링크).
  서비스 확장/수익화 전에 소스 다변화(복수 매체, 제보/크라우드소싱) 필요.
- **CF 엣지 차단 가능성**: 위키트리가 Cloudflare IP를 막으면 수집 실패 → errors에 기록됨.
  그 경우 수집만 Mac launchd(개인판)에서 돌려 /api/collect 로 밀어넣는 구조로 전환 가능.
- **앱인토스 미니앱 포팅 시**: 토스 행운퀴즈 정답을 토스 안에서 보여주는 건 심사 리스크
  → 미니앱판에서는 `id === 'toss'` 그룹 제외를 검토.
- 수집 실패(0건+에러) 시 기존 KV 데이터를 덮어쓰지 않음 (worker.mjs).
