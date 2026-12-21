import React, { useMemo, useState } from "react";
import { ExternalLink, X, Sparkles, RefreshCw, BookmarkPlus } from "lucide-react";

interface AdBannerProps {
  placement?: "bottom" | "inline" | (string & {});
  title?: string;
  subtitle?: string;
  actionText?: string;
  url?: string;
  className?: string;
  onClick?: () => void;
  currentAppId?: string;
}

interface MiniAppPromoItem {
  id: string;
  name: string;
  tagline: string;
  emoji: string;
  url: string;
  category: "money" | "tech" | "life" | "fun";
  keywords: string[];
}

/**
 * 오리의 개발 — 토스 공식 출시 미니앱 13종 크로스 프로모션 디렉토리
 * 모든 링크는 토스 콘솔 공식 공유 딥링크(minion.toss.im)로, 클릭 유입이 자연 유입으로 집계됩니다.
 */
export const LIVE_TOSS_MINIAPPS: MiniAppPromoItem[] = [
  {
    id: "gohyang-gift",
    name: "고향사랑 답례품",
    tagline: "10만원 전액 환급 + 3만원 특산품 무료",
    emoji: "🎁",
    url: "https://minion.toss.im/xxI9tPgr",
    category: "money",
    keywords: ["고향사랑", "gohyang", "답례품"],
  },
  {
    id: "phone-saver",
    name: "자급제 알뜰폰 견적",
    tagline: "약정 vs 자급제 24개월 통신비 절약 비교",
    emoji: "📱",
    url: "https://minion.toss.im/LINEm3Oo",
    category: "money",
    keywords: ["자급제", "알뜰폰", "phone-saver"],
  },
  {
    id: "make-my-pc",
    name: "가상 PC 조립 견적",
    tagline: "부품 호환성·게임 FPS·3D 조립 시뮬레이터",
    emoji: "🖥️",
    url: "https://minion.toss.im/L0LkvvHy",
    category: "tech",
    keywords: ["PC", "조립", "make-my-pc"],
  },
  {
    id: "apptech-today",
    name: "앱테크 투데이",
    tagline: "오늘의 퀴즈 정답 원클릭 복사·체크리스트",
    emoji: "🪙",
    url: "https://minion.toss.im/VlqZQiQv",
    category: "money",
    keywords: ["앱테크", "apptech"],
  },
  {
    id: "subsidy-calc",
    name: "지원금 모의 계산기",
    tagline: "K-패스·청년도약·근로장려금 1분 자가진단",
    emoji: "🏛️",
    url: "https://minion.toss.im/BkbbOiNb",
    category: "money",
    keywords: ["지원금", "subsidy"],
  },
  {
    id: "salary-hero",
    name: "연봉히어로",
    tagline: "2026 실수령액 & 이직 연봉 인상 체감 계산",
    emoji: "💼",
    url: "https://minion.toss.im/1K0MWncy",
    category: "money",
    keywords: ["연봉", "salary"],
  },
  {
    id: "charger-fit",
    name: "동시 충전 W수 계산기",
    tagline: "노트북·폰·워치 동시 고속충전 최적 GaN 추천",
    emoji: "⚡",
    url: "https://minion.toss.im/d7vNV2bD",
    category: "tech",
    keywords: ["충전", "GaN", "charger"],
  },
  {
    id: "deskterior",
    name: "데스크테리어",
    tagline: "예산별 책상 셋업 & 모니터암 3D 하중 검증",
    emoji: "🛋️",
    url: "https://minion.toss.im/N9ao401e",
    category: "tech",
    keywords: ["데스크테리어", "모니터암", "desk"],
  },
  {
    id: "home-cafe",
    name: "홈카페 손익분기 계산",
    tagline: "매일 사 먹는 커피 vs 머신 본전 회수 기간",
    emoji: "☕",
    url: "https://minion.toss.im/9JlqwJHl",
    category: "life",
    keywords: ["홈카페", "커피머신", "home-cafe"],
  },
  {
    id: "roomfit-3d",
    name: "원룸 가구 배치 3D",
    tagline: "이사 전 침대·책상 문 간섭 3D 미리보기",
    emoji: "📐",
    url: "https://minion.toss.im/91DVg8Po",
    category: "life",
    keywords: ["원룸", "가구", "roomfit", "room-fit"],
  },
  {
    id: "world-art",
    name: "월드아트맵",
    tagline: "세계 27대 미술관 지도 투어 & 명화 4x 돋보기",
    emoji: "🖼️",
    url: "https://minion.toss.im/9Tzs1YW",
    category: "fun",
    keywords: ["월드아트", "미술관", "world-art"],
  },
  {
    id: "my-fortune-tarot",
    name: "오늘의 타로 운세",
    tagline: "하루 한 장 금전·연애 운세 & 디지털 부적",
    emoji: "🔮",
    url: "https://minion.toss.im/X67KpHL7",
    category: "fun",
    keywords: ["타로", "운세", "tarot"],
  },
  {
    id: "lotto-filter",
    name: "AI 행운 로또 번호",
    tagline: "역대 1등 통계 필터 & 꿈자리 해몽 번호 조합",
    emoji: "🍀",
    url: "https://minion.toss.im/VX5QwSW7",
    category: "fun",
    keywords: ["로또", "lotto"],
  },
];

function detectCurrentAppId(
  explicitId?: string,
  placement?: string,
  title?: string
): string | null {
  if (explicitId) return explicitId;
  const search = typeof window !== "undefined" ? window.location.search : "";
  const docTitle = typeof document !== "undefined" ? document.title : "";
  const haystack = `${placement || ""} ${title || ""} ${search} ${docTitle}`.toLowerCase();

  for (const app of LIVE_TOSS_MINIAPPS) {
    if (haystack.includes(app.id)) return app.id;
    if (app.keywords.some((kw) => haystack.includes(kw.toLowerCase()))) {
      return app.id;
    }
  }
  return null;
}

export const AdBanner: React.FC<AdBannerProps> = ({
  placement = "inline",
  title,
  subtitle,
  actionText = "[광고] 바로가기",
  url,
  className = "",
  onClick,
  currentAppId,
}) => {
  const [sponsorClosed, setSponsorClosed] = useState(false);
  const [pageOffset, setPageOffset] = useState(0);

  const detectedId = useMemo(
    () => detectCurrentAppId(currentAppId, placement, title),
    [currentAppId, placement, title]
  );

  // 현재 앱을 제외하고 시너지가 높은 카테고리 순으로 정렬
  const orderedSiblings = useMemo(() => {
    const current = LIVE_TOSS_MINIAPPS.find((a) => a.id === detectedId);
    const others = LIVE_TOSS_MINIAPPS.filter((a) => a.id !== detectedId);
    if (!current) return others;

    return [...others].sort((a, b) => {
      const aSame = a.category === current.category ? 0 : 1;
      const bSame = b.category === current.category ? 0 : 1;
      return aSame - bSame;
    });
  }, [detectedId]);

  const visibleApps = useMemo(() => {
    if (orderedSiblings.length <= 3) return orderedSiblings;
    const start = (pageOffset * 3) % orderedSiblings.length;
    const out: MiniAppPromoItem[] = [];
    for (let i = 0; i < 3; i++) {
      out.push(orderedSiblings[(start + i) % orderedSiblings.length]);
    }
    return out;
  }, [orderedSiblings, pageOffset]);

  const hasRealExternalSponsor = Boolean((url && url.startsWith("http")) || onClick);

  return (
    <div className={`space-y-3 ${placement === "bottom" ? "sticky bottom-4 mx-4 z-30" : "my-4"} ${className}`}>
      {/* 실제 외부 제휴 링크(예: 쿠팡 파트너스)가 명시된 경우에만 스폰서 배너 유지 */}
      {hasRealExternalSponsor && !sponsorClosed && (
        <div className="relative overflow-hidden bg-gradient-to-r from-blue-50/90 via-indigo-50/70 to-blue-50/90 border border-blue-200/60 rounded-2xl p-3.5 transition shadow-sm">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5 text-[10px] text-gray-500 font-medium">
              <span className="bg-slate-800 text-white px-1.5 py-0.5 rounded text-[9px] font-bold">
                광고
              </span>
              <span className="text-gray-500 font-semibold">스폰서 외부 링크</span>
            </div>
            <button
              type="button"
              onClick={() => setSponsorClosed(true)}
              className="text-gray-400 hover:text-gray-600 p-0.5"
              aria-label="광고 닫기"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h4 className="text-sm font-bold text-gray-900 truncate">
                {title || "추천 제휴 혜택 보기"}
              </h4>
              {subtitle && <p className="text-xs text-gray-600 truncate mt-0.5">{subtitle}</p>}
            </div>
            {url && !onClick ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 flex items-center gap-1 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-xl transition active:scale-95 shadow-sm whitespace-nowrap cursor-pointer no-underline"
              >
                <span>{actionText}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <button
                type="button"
                onClick={onClick}
                className="shrink-0 flex items-center gap-1 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-xl transition active:scale-95 shadow-sm whitespace-nowrap cursor-pointer"
              >
                <span>{actionText}</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 오리의 개발 크로스 프로모션 카드 (공식 minion.toss.im 딥링크로 자연 유입 시너지 극대화) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 shadow-xs">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="text-xs font-extrabold text-slate-900">
              함께 쓰면 좋은 무료 토스 미니앱
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPageOffset((p) => p + 1)}
            className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-blue-600 px-1.5 py-0.5 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>다른 추천</span>
          </button>
        </div>

        <div className="space-y-2">
          {visibleApps.map((app) => (
            <a
              key={app.id}
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/70 border border-slate-100 hover:border-blue-200/70 transition-all no-underline group"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center text-lg shrink-0 shadow-2xs">
                  {app.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 truncate group-hover:text-blue-700">
                    {app.name}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">{app.tagline}</div>
                </div>
              </div>
              <span className="shrink-0 text-[11px] font-bold text-blue-600 bg-blue-50 group-hover:bg-blue-600 group-hover:text-white px-2.5 py-1 rounded-lg transition-colors whitespace-nowrap">
                열기
              </span>
            </a>
          ))}
        </div>

        {/* 토스 공식 자연 유입 확대 팁: 홈 화면 바로가기 안내 */}
        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-1.5 text-[10.5px] text-slate-500">
          <BookmarkPlus className="w-3.5 h-3.5 text-blue-500 shrink-0" />
          <span className="leading-snug">
            우측 상단 <strong>⋯ → 홈 화면에 추가</strong>하면 다음에도 1초 만에 바로 열려요
          </span>
        </div>
      </div>
    </div>
  );
};
