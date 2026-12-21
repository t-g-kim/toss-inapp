import React, { useState, useMemo, useEffect } from "react";
import { TossCard, TossButton, TossBadge, AdBanner } from "@shared/index";
import {
  REGIONS,
  CATEGORIES,
  GIFT_ITEMS,
  GiftItem,
  RegionCode,
  CategoryCode,
  CURRENT_YEAR,
  EFFECTIVE_TAX_YEAR,
  calculateTaxBenefit,
} from "./data";
import {
  Gift,
  Calculator,
  Heart,
  Search,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Info,
  CheckCircle2,
  Share2,
  ArrowRight,
  TrendingUp,
  MapPin,
  Star,
  Award,
  ShieldCheck,
  Check,
  SlidersHorizontal,
  X,
  HelpCircle,
} from "lucide-react";
import confetti from "canvas-confetti";

interface GohyangGiftAppProps {
  onBack?: () => void;
}

type TabType = "explore" | "calculator" | "wishlist";

export const GohyangGiftApp: React.FC<GohyangGiftAppProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<TabType>("explore");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<RegionCode>("all");
  const [selectedCategory, setSelectedCategory] = useState<CategoryCode>("all");
  const [only100kFit, setOnly100kFit] = useState(false);
  const [sortBy, setSortBy] = useState<"popular" | "pointLow" | "pointHigh" | "rating">("popular");
  const [myResidence, setMyResidence] = useState<RegionCode | "none">("none");

  // Wishlist (초기값 0개 빈 보관함)
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("gohyang_wishlist_v1");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Selected item for modal
  const [selectedGift, setSelectedGift] = useState<GiftItem | null>(null);

  // Calculator State
  const [donationInput, setDonationInput] = useState<number>(100000);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // 연말정산 마감(12월 31일) D-Day 실시간 계산 (자정 기준 정확한 일수)
  const yearEndInfo = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1; // 1~12
    const todayStart = new Date(year, now.getMonth(), now.getDate());
    const endDayStart = new Date(year, 11, 31);
    const daysLeft = Math.max(
      0,
      Math.round((endDayStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24))
    );
    return {
      year,
      daysLeft,
      isPeakSeason: month >= 11, // 11~12월 연말정산 마감 집중 시즌
    };
  }, []);

  const showToast = (msg: string) => {
    setCopiedNotice(msg);
    setTimeout(() => setCopiedNotice(null), 2600);
  };

  const shareContent = (title: string, text: string) => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title, text, url }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(`${text}\n${url}`).catch(() => {});
      showToast("공유 문구와 링크가 복사되었어요!");
    } else {
      showToast("공유 링크를 확인해 주세요!");
    }
  };

  // Save wishlist
  useEffect(() => {
    try {
      localStorage.setItem("gohyang_wishlist_v1", JSON.stringify(wishlistIds));
    } catch (e) {
      console.error(e);
    }
  }, [wishlistIds]);

  const toggleWishlist = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setWishlistIds((prev) => {
      const exists = prev.includes(id);
      if (!exists) {
        confetti({
          particleCount: 25,
          spread: 45,
          origin: { y: 0.8 },
          colors: ["#10B981", "#059669", "#34D399"],
        });
        return [...prev, id];
      } else {
        return prev.filter((item) => item !== id);
      }
    });
  };

  // Filtered gift list
  const filteredGifts = useMemo(() => {
    return GIFT_ITEMS.filter((item) => {
      // 거주지 제외 (주민등록 거주지 지자체에는 기부 불가)
      if (myResidence !== "none" && item.region === myResidence) {
        return false;
      }
      // 지역 필터
      if (selectedRegion !== "all" && item.region !== selectedRegion) {
        return false;
      }
      // 카테고리 필터
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      // 10만원 맞춤 (3만 포인트 이하)
      if (only100kFit && item.point > 30000) {
        return false;
      }
      // 검색어 필터
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const inTitle = item.title.toLowerCase().includes(q);
        const inRegion = item.regionName.toLowerCase().includes(q);
        const inLocality = item.localityName.toLowerCase().includes(q);
        const inTag = item.tag.toLowerCase().includes(q);
        const inDesc = item.description.toLowerCase().includes(q);
        if (!inTitle && !inRegion && !inLocality && !inTag && !inDesc) {
          return false;
        }
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === "popular") return a.popularRank - b.popularRank;
      if (sortBy === "pointLow") return a.point - b.point;
      if (sortBy === "pointHigh") return b.point - a.point;
      if (sortBy === "rating") return b.rating - a.rating;
      return 0;
    });
  }, [selectedRegion, selectedCategory, only100kFit, searchQuery, sortBy, myResidence]);

  // Wishlist items
  const wishlistItems = useMemo(() => {
    return GIFT_ITEMS.filter((item) => wishlistIds.includes(item.id));
  }, [wishlistIds]);

  const wishlistTotalPoints = useMemo(() => {
    return wishlistItems.reduce((acc, cur) => acc + cur.point, 0);
  }, [wishlistItems]);

  // Tax calculation (dynamic year)
  const taxBenefit = useMemo(() => {
    return calculateTaxBenefit(donationInput, EFFECTIVE_TAX_YEAR);
  }, [donationInput]);

  const handleShare = () => {
    const ddayText = yearEndInfo.isPeakSeason
      ? `[${yearEndInfo.year} 연말정산 마감 D-${yearEndInfo.daysLeft}] `
      : "";
    shareContent(
      `고향사랑기부제 답례품 & ${CURRENT_YEAR} 세액공제 계산기`,
      `${ddayText}10만원 기부하면 10만원 전액 환급 + 3만원 지역 특산품까지 무료 득템! 전국 24대 인기 답례품을 비교해보세요.`
    );
  };

  const handleShareCalcResult = () => {
    shareContent(
      `내 고향사랑기부제 환급액은 ${taxBenefit.totalBenefit.toLocaleString()}원!`,
      `${taxBenefit.donationAmount.toLocaleString()}원 기부 시 연말정산 세액공제 ${taxBenefit.taxCredit.toLocaleString()}원 + 답례품 ${taxBenefit.giftPoint.toLocaleString()}원 (실부담 ${taxBenefit.realCost.toLocaleString()}원)! 내 환급액도 3초 만에 계산해보세요.`
    );
  };

  const handleShareWishlist = () => {
    const names = wishlistItems.slice(0, 3).map((i) => i.title.split(" (")[0]).join(", ");
    shareContent(
      `내가 찜한 고향사랑 답례품 (${wishlistItems.length}개)`,
      `올해 연말정산으로 받을 찜 목록: ${names}${wishlistItems.length > 3 ? ` 외 ${wishlistItems.length - 3}개` : ""} (총 ${wishlistTotalPoints.toLocaleString()}P)`
    );
  };

  const FAQ_LIST = [
    {
      q: "같은 광역시 내 다른 구·군에도 기부할 수 있나요?",
      a: "네, 가능합니다! 주민등록상 본인의 주소지(예: 인천 미추홀구 거주 시 '미추홀구'와 '인천광역시청')에만 기부가 제한되며, 같은 광역시 내 다른 구·군(예: 강화군·옹진군)이나 전국 타 지자체에는 정상 기부 및 전액 세액공제가 가능합니다.",
    },
    {
      q: "기부하면 연말정산 세액공제는 따로 신청해야 하나요?",
      a: "아니요, 자동 반영됩니다! 12월 31일 23:59까지 결제 완료된 기부 내역은 국세청 연말정산 간소화 서비스에 자동으로 올라오므로 별도 영수증을 제출할 필요가 없습니다.",
    },
    {
      q: "답례품을 신청했는데 배송 조회나 문의는 어디서 하나요?",
      a: "실제 기부금 처리와 답례품 배송은 행정안전부 공식 '고향사랑e음'과 해당 지자체에서 진행합니다. 고향사랑e음(ilovegohyang.go.kr) → [마이페이지] → [답례품 주문내역]에서 송장번호를 확인할 수 있으며, 지연 시 고객센터(1522-2431)로 문의해 주세요.",
    },
    {
      q: "10만원 넘게 기부하면 손해인가요?",
      a: `${EFFECTIVE_TAX_YEAR}년 개정세법으로 10만~20만원 구간 세액공제율이 기존 16.5%에서 44%로 대폭 상향되었습니다. 여기에 30% 답례품까지 더해져 10만~20만원 구간도 총 74% 환급 효율을 누릴 수 있어요.`,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 select-none">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-md mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {onBack && (
              <button
                onClick={onBack}
                className="p-1.5 -ml-1.5 rounded-full hover:bg-slate-100 text-slate-700 active:scale-95 transition-transform"
                aria-label="뒤로가기"
              >
                <ChevronRight className="w-5 h-5 rotate-180" />
              </button>
            )}
            <div className="flex items-center gap-1.5">
              <span className="text-xl">🎁</span>
              <h1 className="font-bold text-base text-slate-900 tracking-tight">고향사랑 답례품</h1>
              <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-full">
                {CURRENT_YEAR} 세법
              </span>
            </div>
          </div>
          <button
            onClick={handleShare}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-600 transition-colors"
            title="공유하기"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Segmented Control */}
        <div className="max-w-md mx-auto px-4 pb-2 pt-1">
          <div className="grid grid-cols-3 bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600">
            <button
              onClick={() => setActiveTab("explore")}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeTab === "explore"
                  ? "bg-white text-emerald-700 shadow-sm font-bold"
                  : "hover:text-slate-900"
              }`}
            >
              <Gift className="w-3.5 h-3.5" />
              답례품 탐색
            </button>
            <button
              onClick={() => setActiveTab("calculator")}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeTab === "calculator"
                  ? "bg-white text-emerald-700 shadow-sm font-bold"
                  : "hover:text-slate-900"
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              환급 계산기
            </button>
            <button
              onClick={() => setActiveTab("wishlist")}
              className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
                activeTab === "wishlist"
                  ? "bg-white text-emerald-700 shadow-sm font-bold"
                  : "hover:text-slate-900"
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${wishlistIds.length > 0 ? "fill-red-500 text-red-500" : ""}`}
              />
              보관함{wishlistIds.length > 0 ? ` (${wishlistIds.length})` : ""}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-md mx-auto px-4 pt-3">
        {/* ======================= TAB 1: EXPLORE ======================= */}
        {activeTab === "explore" && (
          <div className="space-y-4">
            {/* Banner: Year-end D-Day + 100k = Free 30k gift notice */}
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-4 text-white shadow-sm relative overflow-hidden">
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1.5 text-xs text-emerald-100 font-semibold">
                    <Sparkles className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
                    <span>직장인 필수 연말정산 치트키</span>
                  </div>
                  <span
                    className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full whitespace-nowrap shrink-0 ${
                      yearEndInfo.isPeakSeason
                        ? "bg-amber-400 text-slate-950 shadow-xs"
                        : "bg-white/20 text-white"
                    }`}
                  >
                    {yearEndInfo.isPeakSeason
                      ? `🔥 ${yearEndInfo.year} 마감 ${yearEndInfo.daysLeft === 0 ? "D-DAY" : `D-${yearEndInfo.daysLeft}`}`
                      : `✨ ${yearEndInfo.year} 한도 리셋`}
                  </span>
                </div>
                <h2 className="text-lg font-bold leading-tight">
                  10만원 기부하면 100% 환급,
                  <br />
                  <span className="text-yellow-300">3만원 답례품</span>은 전액 무료!
                </h2>
                <p className="text-xs text-emerald-100 mt-1.5 leading-snug">
                  {yearEndInfo.isPeakSeason
                    ? `12월 31일 23:59까지 결제 완료 시 ${yearEndInfo.year} 귀속 연말정산에 자동 반영돼요.`
                    : `${EFFECTIVE_TAX_YEAR}년부터 10만~20만원 구간 공제율도 44%로 대폭 상향되었어요.`}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setOnly100kFit(true);
                      window.scrollTo({ top: 360, behavior: "smooth" });
                    }}
                    className="bg-white text-emerald-800 hover:bg-emerald-50 active:scale-95 transition-all text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 shadow-xs"
                  >
                    10만원 맞춤 답례품
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setActiveTab("calculator")}
                    className="bg-white/20 hover:bg-white/30 active:scale-95 transition-all text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 backdrop-blur-sm"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    내 환급액 3초 계산
                  </button>
                </div>
              </div>
              <div className="absolute -bottom-6 -right-6 text-7xl opacity-20 pointer-events-none">
                🎁
              </div>
            </div>

            {/* My Residence 1-Second Eligibility Check */}
            <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div className="text-xs truncate">
                    <span className="text-slate-500 font-medium">내 거주지: </span>
                    <span className="font-bold text-slate-800">
                      {myResidence === "none"
                        ? "선택 안 함 (전국 표시)"
                        : REGIONS.find((r) => r.code === myResidence)?.name}
                    </span>
                  </div>
                </div>
                <select
                  value={myResidence}
                  onChange={(e) => setMyResidence(e.target.value as RegionCode | "none")}
                  className="text-xs bg-slate-100 border border-slate-200 rounded-lg px-2 py-1 text-slate-700 font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500 shrink-0"
                >
                  <option value="none">거주지 선택</option>
                  {REGIONS.filter((r) => r.code !== "all").map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
              {myResidence !== "none" ? (
                <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200/60 rounded-lg px-2.5 py-1.5 mt-2 flex items-start gap-1.5 leading-snug">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600" />
                  <span>
                    <strong>{REGIONS.find((r) => r.code === myResidence)?.name}</strong> 제외 전국 지자체 기부 가능!
                    (단, 같은 광역시·도 내 <strong>다른 시·군·구</strong>는 기부 가능해요)
                  </span>
                </p>
              ) : (
                <p className="text-[11px] text-slate-500 mt-1.5 leading-snug">
                  💡 본인 주민등록 시·도·군·구는 불가 · 같은 광역시 <strong>다른 구·군</strong>(예: 인천 미추홀구 → 강화군)은 가능!
                </p>
              )}
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="답례품, 지자체, 한우, 상품권 등 검색..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-8 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Region Scroll Bar */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold text-slate-700">지역별 선택</span>
                {selectedRegion !== "all" && (
                  <button
                    onClick={() => setSelectedRegion("all")}
                    className="text-[11px] text-emerald-600 font-semibold"
                  >
                    초기화
                  </button>
                )}
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {REGIONS.map((r) => {
                  const isSelected = selectedRegion === r.code;
                  return (
                    <button
                      key={r.code}
                      onClick={() => setSelectedRegion(r.code)}
                      className={`shrink-0 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                        isSelected
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <span>{r.badgeEmoji}</span>
                      <span>{r.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Scroll Bar */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {CATEGORIES.map((c) => {
                const isSelected = selectedCategory === c.code;
                return (
                  <button
                    key={c.code}
                    onClick={() => setSelectedCategory(c.code)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 transition-all ${
                      isSelected
                        ? "bg-slate-900 text-white"
                        : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span>{c.emoji}</span>
                    <span>{c.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Sub Filters & Sort */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={only100kFit}
                  onChange={(e) => setOnly100kFit(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                />
                <span className="font-medium text-slate-700">10만원 기부 맞춤 (3만P 이하)</span>
              </label>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-transparent border-0 text-slate-600 font-semibold focus:outline-none cursor-pointer pr-1"
              >
                <option value="popular">인기순</option>
                <option value="rating">별점 높은순</option>
                <option value="pointLow">포인트 낮은순</option>
                <option value="pointHigh">포인트 높은순</option>
              </select>
            </div>

            {/* Gift Items Count */}
            <div className="text-[11px] text-slate-500 font-medium">
              총 <span className="font-bold text-slate-800">{filteredGifts.length}</span>개의 답례품
            </div>

            {/* Gift Grid */}
            {filteredGifts.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-slate-200">
                <div className="text-4xl mb-2">🔍</div>
                <div className="text-sm font-bold text-slate-800 mb-1">일치하는 답례품이 없어요</div>
                <div className="text-xs text-slate-500 mb-4">
                  검색어나 필터 조건을 변경하여 다시 확인해보세요.
                </div>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedRegion("all");
                    setSelectedCategory("all");
                    setOnly100kFit(false);
                  }}
                  className="text-xs bg-slate-100 hover:bg-slate-200 font-bold px-3 py-1.5 rounded-lg text-slate-700"
                >
                  필터 초기화
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {filteredGifts.map((item) => {
                  const isWishlisted = wishlistIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedGift(item)}
                      className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs hover:border-emerald-500 transition-all cursor-pointer flex flex-col active:scale-[0.98]"
                    >
                      {/* Image / Emoji Area */}
                      <div className="h-32 bg-slate-100 relative overflow-hidden flex items-center justify-center group">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                            const fallback = (e.target as HTMLElement).nextElementSibling as HTMLElement;
                            if (fallback) fallback.style.display = "flex";
                          }}
                        />
                        <div className="hidden absolute inset-0 items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-5xl">
                          {item.imageEmoji}
                        </div>

                        {/* Contrast gradient overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

                        {/* Badges */}
                        <div className="absolute top-2 left-2 flex flex-col gap-1 z-10">
                          {item.isBestSeller && (
                            <span className="bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md shadow-xs">
                              BEST
                            </span>
                          )}
                          {item.is100kFit && (
                            <span className="bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md shadow-xs">
                              10만맞춤
                            </span>
                          )}
                        </div>

                        {/* Wishlist Button */}
                        <button
                          onClick={(e) => toggleWishlist(item.id, e)}
                          className="absolute top-2 right-2 p-1.5 rounded-full bg-white/85 hover:bg-white text-slate-600 backdrop-blur-xs transition-colors z-10 shadow-xs"
                          title="찜하기"
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              isWishlisted ? "fill-red-500 text-red-500" : "text-slate-500"
                            }`}
                          />
                        </button>

                        {/* Location Tag */}
                        <div className="absolute bottom-2 left-2 bg-slate-900/80 text-white text-[10px] px-2 py-0.5 rounded-md backdrop-blur-xs z-10 font-medium">
                          {item.regionName}
                        </div>
                      </div>

                      {/* Content Area */}
                      <div className="p-3 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="text-[11px] text-emerald-700 font-semibold mb-0.5 truncate">
                            {item.tag}
                          </div>
                          <h3 className="font-bold text-xs text-slate-900 line-clamp-2 leading-snug">
                            {item.title}
                          </h3>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-slate-100">
                          <div className="flex items-baseline justify-between">
                            <span className="text-[10px] text-slate-500">필요 포인트</span>
                            <span className="font-extrabold text-sm text-emerald-700">
                              {item.point.toLocaleString()} P
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-500 mt-1">
                            <span className="flex items-center gap-0.5 text-amber-600 font-semibold">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {item.rating}
                            </span>
                            <span>후기 {item.reviewCount}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 자주 묻는 질문 (세액공제 · 거주지 · 배송 조회) */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-2.5">
              <div className="flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <h3 className="text-xs font-extrabold text-slate-900">
                  기부 전 꼭 확인하는 자주 묻는 질문 (FAQ)
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {FAQ_LIST.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={idx} className="py-2 first:pt-0.5 last:pb-0">
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between gap-2 text-left py-1"
                      >
                        <span className="text-xs font-bold text-slate-800 leading-snug">
                          Q. {faq.q}
                        </span>
                        <ChevronRight
                          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                            isOpen ? "rotate-90 text-emerald-600" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="text-[11.5px] text-slate-600 bg-slate-50 rounded-xl p-2.5 mt-1.5 leading-relaxed">
                          {faq.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 직장 동료 공유 & 리뷰 유도 카드 */}
            <div className="bg-gradient-to-br from-slate-900 to-emerald-950 text-white rounded-2xl p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold text-emerald-300 mb-1">
                    연말정산 아직 안 한 동료가 있다면?
                  </div>
                  <h3 className="text-sm font-extrabold leading-snug">
                    10만원 전액 환급 + 3만원 공짜 답례품
                    <br />
                    지금 바로 공유해 주세요!
                  </h3>
                  <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                    도움이 되셨다면 토스 앱 하단에서 별점 리뷰도 남겨주세요 ⭐
                  </p>
                </div>
                <span className="text-2xl shrink-0">💌</span>
              </div>
              <button
                type="button"
                onClick={handleShare}
                className="mt-3 w-full bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] transition-all text-slate-950 font-extrabold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-xs"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>직장 동료·가족에게 공유하기</span>
              </button>
            </div>

            {/* Ad Banner */}
            <div className="pt-1">
              <AdBanner placement="gohyang_list_bottom" />
            </div>
          </div>
        )}

        {/* ======================= TAB 2: CALCULATOR ======================= */}
        {activeTab === "calculator" && (
          <div className="space-y-4">
            {/* Header info */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-xl">💰</span>
                <h2 className="font-bold text-sm text-slate-900">
                  {EFFECTIVE_TAX_YEAR}년 개정세법 환급 시뮬레이터
                </h2>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                기부금액을 설정하면 <strong>연말정산 세액공제액</strong>과 받을 수 있는{" "}
                <strong>30% 답례품 포인트</strong>를 실시간으로 계산해 드려요.
              </p>

              {/* Key Law Changes Card */}
              <div className="mt-3 bg-emerald-50/70 border border-emerald-200/60 rounded-xl p-3 text-xs space-y-1.5">
                <div className="font-bold text-emerald-900 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  {EFFECTIVE_TAX_YEAR}년 신설 혜택 체크포인트
                </div>
                <div className="text-slate-700 text-[11px] space-y-1">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      <strong>10만원 이하:</strong> 100% 전액 세액공제 (실부담 0원)
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      <strong>10만~20만원 구간:</strong> 공제율 <strong>44%</strong>로 대폭 상향 신설!
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      <strong>30% 답례품:</strong> 모든 기부금의 30% 특산품 포인트 무조건 지급
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Donation Input Area */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">희망 기부금액</label>
                <div className="text-lg font-black text-emerald-700">
                  {donationInput.toLocaleString()}원
                </div>
              </div>

              {/* Slider (전역 appearance:none 대응 명시적 진행 바) */}
              <input
                type="range"
                min={10000}
                max={1000000}
                step={10000}
                value={donationInput}
                onChange={(e) => setDonationInput(Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #059669 0%, #059669 ${
                    ((donationInput - 10000) / (1000000 - 10000)) * 100
                  }%, #E2E8F0 ${((donationInput - 10000) / (1000000 - 10000)) * 100}%, #E2E8F0 100%)`,
                }}
                className="w-full cursor-pointer h-2 rounded-full"
              />

              {/* Quick Preset Buttons */}
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {[
                  { label: "10만원 (추천)", value: 100000, tag: "100%환급" },
                  { label: "20만원 (신설)", value: 200000, tag: "44%상향" },
                  { label: "50만원", value: 500000 },
                  { label: "100만원", value: 1000000 },
                ].map((preset) => (
                  <button
                    key={preset.value}
                    onClick={() => setDonationInput(preset.value)}
                    className={`py-1.5 px-1 rounded-lg text-[11px] font-bold border transition-all flex flex-col items-center ${
                      donationInput === preset.value
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <span>{preset.value / 10000}만원</span>
                    {preset.tag && (
                      <span
                        className={`text-[9px] ${
                          donationInput === preset.value ? "text-emerald-100" : "text-emerald-700"
                        }`}
                      >
                        {preset.tag}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Benefit Result Summary Card */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-5 shadow-md">
              <div className="flex items-center justify-between text-xs text-slate-300 pb-2 border-b border-slate-700">
                <span>총 기부 금액</span>
                <span className="font-bold text-white text-sm">
                  {taxBenefit.donationAmount.toLocaleString()}원
                </span>
              </div>

              <div className="py-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    연말정산 세액공제 환급액
                  </span>
                  <span className="font-extrabold text-emerald-400 text-sm">
                    +{taxBenefit.taxCredit.toLocaleString()}원
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 flex items-center gap-1">
                    <Gift className="w-3.5 h-3.5 text-amber-400" />
                    지급되는 답례품 포인트 (30%)
                  </span>
                  <span className="font-extrabold text-amber-400 text-sm">
                    +{taxBenefit.giftPoint.toLocaleString()} P
                  </span>
                </div>
              </div>

              {/* Total Benefit Box */}
              <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-3.5 mt-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-300 font-semibold">총 혜택 합계</span>
                  <span className="text-lg font-black text-yellow-300">
                    {taxBenefit.totalBenefit.toLocaleString()}원 상당
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-700/60">
                  <span>내 실제 부담 지출액</span>
                  <span className="font-bold text-white">
                    {taxBenefit.realCost === 0
                      ? "0원 (실부담 없음!)"
                      : `${taxBenefit.realCost.toLocaleString()}원`}
                  </span>
                </div>
              </div>

              {/* Sweet Spot Explanation */}
              <div className="mt-3 text-center text-xs text-emerald-300 font-medium bg-emerald-950/40 rounded-lg p-2.5 border border-emerald-800/40">
                {donationInput <= 100000 ? (
                  <span>
                    🎉 <strong>실부담 0원 구간!</strong> 낸 돈 100%를 연말정산으로 돌려받고{" "}
                    <strong>{taxBenefit.giftPoint.toLocaleString()}원</strong> 상당 특산품을 공짜로
                    받는 셈이에요.
                  </span>
                ) : donationInput <= 200000 ? (
                  <span>
                    🚀 <strong>{EFFECTIVE_TAX_YEAR} 신설 꿀구간!</strong> 10만 초과분도 44% 공제 + 30% 답례품으로{" "}
                    <strong>74% 환급 효율</strong>을 누릴 수 있어요!
                  </span>
                ) : (
                  <span>
                    💡 20만원 초과분은 16.5% 공제 + 30% 답례품으로 약 46.5%의 환급 혜택이 적용됩니다.
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleShareCalcResult}
                className="mt-3 w-full bg-white/10 hover:bg-white/20 active:scale-[0.98] transition-all border border-white/15 text-white font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5 text-emerald-300" />
                <span>내 환급 계산 결과 공유하기</span>
              </button>
            </div>

            {/* Affordable Gifts for this Point */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-emerald-600" />
                  <span>
                    이 포인트({taxBenefit.giftPoint.toLocaleString()} P)로 받을 수 있는 대표 답례품
                  </span>
                </div>
                <button
                  onClick={() => {
                    setActiveTab("explore");
                    window.scrollTo({ top: 300, behavior: "smooth" });
                  }}
                  className="text-[11px] font-semibold text-emerald-600 flex items-center"
                >
                  더보기 <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                {GIFT_ITEMS.filter((item) => item.point <= taxBenefit.giftPoint)
                  .slice(0, 3)
                  .map((item) => (
                    <div
                      key={item.id}
                      onClick={() => setSelectedGift(item)}
                      className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between hover:border-emerald-500 cursor-pointer transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden relative shrink-0 flex items-center justify-center">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = "none";
                              const fallback = (e.target as HTMLElement).nextElementSibling as HTMLElement;
                              if (fallback) fallback.style.display = "flex";
                            }}
                          />
                          <div className="hidden absolute inset-0 items-center justify-center text-2xl">
                            {item.imageEmoji}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-slate-500 font-medium">
                            {item.regionName}
                          </div>
                          <div className="text-xs font-bold text-slate-900 truncate max-w-[180px]">
                            {item.title}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-black text-emerald-700">
                          {item.point.toLocaleString()} P
                        </div>
                        <div className="text-[10px] text-emerald-600 font-semibold">선택 가능</div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* ======================= TAB 3: WISHLIST ======================= */}
        {activeTab === "wishlist" && (
          <div className="space-y-4">
            {/* Wishlist Header Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Heart className="w-5 h-5 text-red-500 fill-red-500" />
                  <h2 className="font-bold text-sm text-slate-900">내가 찜한 답례품 보관함</h2>
                </div>
                <span className="text-xs font-bold text-slate-500">
                  {wishlistItems.length}개 선택
                </span>
              </div>

              {wishlistItems.length > 0 && (
                <div className="bg-emerald-50 border border-emerald-200/60 rounded-xl p-3 mt-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">총 필요 포인트</span>
                    <span className="font-black text-emerald-800 text-sm">
                      {wishlistTotalPoints.toLocaleString()} P
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>필요 기부 금액 (30% 기준)</span>
                    <span className="font-bold text-slate-900">
                      약 {Math.ceil(wishlistTotalPoints / 0.3 / 10000) * 10000}원 기부 시 획득 가능
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Wishlist Items List */}
            {wishlistItems.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center border border-slate-200">
                <div className="text-4xl mb-2">🤍</div>
                <div className="text-sm font-bold text-slate-800 mb-1">
                  아직 찜한 답례품이 없어요
                </div>
                <div className="text-xs text-slate-500 mb-4">
                  마음에 드는 지역 특산품을 하트(찜)해두고 필요한 기부액을 비교해보세요.
                </div>
                <button
                  onClick={() => setActiveTab("explore")}
                  className="text-xs bg-emerald-600 hover:bg-emerald-700 font-bold px-4 py-2 rounded-xl text-white shadow-xs"
                >
                  답례품 둘러보기
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {wishlistItems.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setSelectedGift(item)}
                    className="bg-white border border-slate-200 rounded-xl p-3.5 flex items-center justify-between hover:border-emerald-500 cursor-pointer transition-all shadow-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 bg-slate-100 rounded-xl overflow-hidden relative shrink-0 flex items-center justify-center">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                            const fallback = (e.target as HTMLElement).nextElementSibling as HTMLElement;
                            if (fallback) fallback.style.display = "flex";
                          }}
                        />
                        <div className="hidden absolute inset-0 items-center justify-center text-2xl">
                          {item.imageEmoji}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-emerald-700 font-semibold">
                          {item.regionName}
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 line-clamp-1">
                          {item.title}
                        </h4>
                        <div className="text-[11px] font-extrabold text-emerald-700 mt-0.5">
                          {item.point.toLocaleString()} P
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={(e) => toggleWishlist(item.id, e)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors ml-2"
                      title="찜 해제"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {/* Donation Action & Share Buttons */}
                <div className="pt-2 space-y-2">
                  <button
                    type="button"
                    onClick={handleShareWishlist}
                    className="w-full bg-slate-900 hover:bg-slate-800 active:scale-[0.98] transition-all text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 text-xs shadow-xs"
                  >
                    <Share2 className="w-3.5 h-3.5 text-emerald-300" />
                    <span>내가 찜한 답례품 목록 공유하기</span>
                  </button>
                  <a
                    href="https://www.ilovegohyang.go.kr"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] transition-all text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-xs shadow-md"
                  >
                    <span>고향사랑e음 공식 웹사이트에서 기부하기</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <p className="text-[11px] text-center text-slate-400">
                    행정안전부 공식 고향사랑e음 시스템으로 연결됩니다.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ======================= GIFT DETAIL MODAL ======================= */}
      {selectedGift && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end justify-center sm:items-center p-0 sm:p-4 animate-in fade-in duration-200"
          onClick={() => setSelectedGift(null)}
        >
          <div
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-2xl max-h-[85vh] overflow-y-auto p-5 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={() => setSelectedGift(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Hero Image */}
            <div className="relative h-48 w-full rounded-2xl overflow-hidden bg-slate-100 mb-3.5 shadow-xs">
              <img
                src={selectedGift.imageUrl}
                alt={selectedGift.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = "none";
                  const fallback = (e.target as HTMLElement).nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = "flex";
                }}
              />
              <div className="hidden absolute inset-0 items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-6xl">
                {selectedGift.imageEmoji}
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-3 left-3 bg-slate-900/85 backdrop-blur-md text-white text-xs px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1.5 shadow-xs">
                <span>{selectedGift.imageEmoji}</span>
                <span>
                  {selectedGift.regionName} ({selectedGift.localityName})
                </span>
              </div>
            </div>

            {/* Header Info */}
            <div className="text-center pb-4 border-b border-slate-100">
              <div className="inline-block bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full mb-1">
                {selectedGift.tag}
              </div>
              <h3 className="font-extrabold text-base text-slate-900 leading-snug px-2">
                {selectedGift.title}
              </h3>
              <div className="flex items-center justify-center gap-3 text-xs text-slate-500 mt-2">
                <span className="flex items-center gap-1 text-amber-600 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {selectedGift.rating}
                </span>
                <span>•</span>
                <span>리뷰 {selectedGift.reviewCount.toLocaleString()}건</span>
                <span>•</span>
                <span className="text-emerald-700 font-semibold">{selectedGift.provider}</span>
              </div>
            </div>

            {/* Price & Minimum Donation Info */}
            <div className="py-4 space-y-3">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between">
                <div>
                  <div className="text-[11px] text-slate-500 font-medium">필요 답례품 포인트</div>
                  <div className="text-xl font-black text-emerald-700">
                    {selectedGift.point.toLocaleString()} P
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-slate-500 font-medium">필요 기부 금액 (30%)</div>
                  <div className="text-xs font-bold text-slate-800">
                    {selectedGift.minDonation.toLocaleString()}원 이상
                  </div>
                </div>
              </div>

              {/* Highlights */}
              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-2">답례품 주요 특징</h4>
                <div className="space-y-1.5">
                  {selectedGift.highlights.map((h, i) => (
                    <div
                      key={i}
                      className="text-xs text-slate-700 flex items-center gap-2 bg-slate-50 p-2 rounded-lg"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-1">상세 안내</h4>
                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {selectedGift.description}
                </p>
              </div>

              {/* Step-by-Step Guide */}
              <div className="bg-emerald-50/70 border border-emerald-200/50 rounded-xl p-3 text-xs space-y-1.5">
                <div className="font-bold text-emerald-900 flex items-center gap-1">
                  <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
                  기부하고 답례품 받는 3단계
                </div>
                <ol className="text-[11px] text-slate-700 space-y-1 list-decimal list-inside pl-0.5">
                  <li>고향사랑e음(공식) 접속 후 본인 인증</li>
                  <li>
                    <strong>{selectedGift.localityName}</strong> 선택하여 원하는 금액 기부 (세액공제
                    자동신청)
                  </li>
                  <li>기부 직후 지급된 30% 포인트로 본 답례품 즉시 배송 신청</li>
                </ol>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex gap-2">
              <button
                onClick={(e) => toggleWishlist(selectedGift.id, e)}
                className={`py-3 px-3.5 rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                  wishlistIds.includes(selectedGift.id)
                    ? "bg-red-50 border-red-200 text-red-600"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${
                    wishlistIds.includes(selectedGift.id) ? "fill-red-500 text-red-500" : ""
                  }`}
                />
                <span>{wishlistIds.includes(selectedGift.id) ? "찜 완료" : "찜하기"}</span>
              </button>
              <a
                href="https://www.ilovegohyang.go.kr"
                target="_blank"
                rel="noreferrer"
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] transition-all text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 text-xs shadow-md"
              >
                <span>고향사랑e음에서 신청하기</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Copied Notice Toast */}
      {copiedNotice && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-1.5 animate-in fade-in slide-in-from-bottom-3 duration-200 whitespace-nowrap">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{copiedNotice}</span>
        </div>
      )}
    </div>
  );
};
