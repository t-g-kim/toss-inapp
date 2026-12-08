import React, { useState, useMemo, useEffect } from "react";
import {
  TossHeader,
  TossCard,
  TossButton,
  TossBadge,
  AdBanner,
  RewardedAdModal,
  TossPayModal,
} from "@shared/index";
import {
  CATEGORIES,
  APPTECH_ITEMS,
  ROUTINE_PRESETS,
  SECRET_GUIDE_TIPS,
  AppTechCategory,
  AppTechItem,
  TimeSlot,
  getAvgMonthly,
  getHourlyEfficiency,
  getEfficiencyGrade,
  getAccessGuide,
  getTodayKey,
  getYesterdayKey,
} from "./data";
import {
  Coins,
  Search,
  CheckCircle2,
  Circle,
  Plus,
  Check,
  Clock,
  Flame,
  TrendingUp,
  Calculator,
  Sparkles,
  ShieldAlert,
  Wallet,
  X,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Lock,
  Unlock,
  Coffee,
  SlidersHorizontal,
  RotateCcw,
  Award,
  Sun,
  Moon,
  Sunrise,
  ListChecks,
  Navigation,
  ExternalLink,
  Copy,
  BookOpen,
} from "lucide-react";
import confetti from "canvas-confetti";

interface AppTechHubAppProps {
  onBack?: () => void;
}

type TabType = "explore" | "routine" | "calculator";
type SortType = "efficiency" | "monthly" | "time";

interface DailyCheckState {
  date: string;
  checkedIds: string[];
}

interface StreakState {
  count: number;
  lastCompletedDate: string | null;
}

const STORAGE_ROUTINE_KEY = "apptech_my_routine_v1";
const STORAGE_CHECKS_KEY = "apptech_daily_checks_v1";
const STORAGE_STREAK_KEY = "apptech_streak_v1";

const DEFAULT_ROUTINE_IDS = ["toss-benefit", "monimo-walk", "naver-pay-click", "kb-starbanking"];

const TIME_SLOT_META: Record<
  TimeSlot,
  { label: string; sub: string; icon: React.ReactNode }
> = {
  morning: {
    label: "출근 · 아침 루틴",
    sub: "기상 직후 · 이동 중 2분",
    icon: <Sunrise className="w-4 h-4 text-amber-500" />,
  },
  lunch: {
    label: "점심 · 짬짬이 루틴",
    sub: "식후 · 정각 퀴즈 타임",
    icon: <Sun className="w-4 h-4 text-orange-500" />,
  },
  evening: {
    label: "퇴근 · 취침 전 루틴",
    sub: "영수증 · 걸음 수 마감 전",
    icon: <Moon className="w-4 h-4 text-indigo-500" />,
  },
  anytime: {
    label: "수시 · 자동 적립",
    sub: "생각날 때 가볍게",
    icon: <Sparkles className="w-4 h-4 text-blue-500" />,
  },
};

export const AppTechHubApp: React.FC<AppTechHubAppProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<TabType>("explore");

  // Explore Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<AppTechCategory>("all");
  const [onlyCashOut, setOnlyCashOut] = useState(false);
  const [onlyBeginner, setOnlyBeginner] = useState(false);
  const [sortBy, setSortBy] = useState<SortType>("efficiency");

  // Detail Modal
  const [selectedItem, setSelectedItem] = useState<AppTechItem | null>(null);

  // My Routine (Persisted)
  const [routineIds, setRoutineIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ROUTINE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_ROUTINE_IDS;
  });

  // Daily Checks (Auto-resets per day)
  const [dailyChecks, setDailyChecks] = useState<DailyCheckState>(() => {
    const today = getTodayKey();
    try {
      const saved = localStorage.getItem(STORAGE_CHECKS_KEY);
      if (saved) {
        const parsed: DailyCheckState = JSON.parse(saved);
        if (parsed.date === today && Array.isArray(parsed.checkedIds)) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return { date: today, checkedIds: [] };
  });

  // Streak State
  const [streak, setStreak] = useState<StreakState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_STREAK_KEY);
      if (saved) {
        const parsed: StreakState = JSON.parse(saved);
        const today = getTodayKey();
        const yesterday = getYesterdayKey();
        if (parsed.lastCompletedDate === today || parsed.lastCompletedDate === yesterday) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return { count: 0, lastCompletedDate: null };
  });

  // Calculator State
  const [dailyBudgetMinutes, setDailyBudgetMinutes] = useState<number>(10);
  const [preferCashOnly, setPreferCashOnly] = useState<boolean>(false);
  const [allowSurvey, setAllowSurvey] = useState<boolean>(true);
  const [allowWalk, setAllowWalk] = useState<boolean>(true);

  // Monetization Modals
  const [isAdModalOpen, setIsAdModalOpen] = useState(false);
  const [secretUnlocked, setSecretUnlocked] = useState(false);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [proPackUnlocked, setProPackUnlocked] = useState(false);

  // Routine inline guide accordion state
  const [expandedGuideIds, setExpandedGuideIds] = useState<string[]>([]);

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2200);
  };

  const toggleGuide = (id: string) => {
    setExpandedGuideIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAllGuides = () => {
    if (expandedGuideIds.length >= routineIds.length && routineIds.length > 0) {
      setExpandedGuideIds([]);
    } else {
      setExpandedGuideIds([...routineIds]);
    }
  };

  const copyMenuPath = async (appName: string, menuPath: string) => {
    try {
      await navigator.clipboard.writeText(`${appName}: ${menuPath}`);
      showToast("📋 접속 경로를 클립보드에 복사했어요!");
    } catch {
      showToast(`📍 ${menuPath}`);
    }
  };

  // Sync localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ROUTINE_KEY, JSON.stringify(routineIds));
    } catch {
      // ignore
    }
  }, [routineIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHECKS_KEY, JSON.stringify(dailyChecks));
    } catch {
      // ignore
    }
  }, [dailyChecks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_STREAK_KEY, JSON.stringify(streak));
    } catch {
      // ignore
    }
  }, [streak]);

  // Routine derived metrics
  const routineItems = useMemo(
    () => APPTECH_ITEMS.filter((item) => routineIds.includes(item.id)),
    [routineIds]
  );

  const routineStats = useMemo(() => {
    const monthlyMin = routineItems.reduce((acc, i) => acc + i.monthlyMin, 0);
    const monthlyMax = routineItems.reduce((acc, i) => acc + i.monthlyMax, 0);
    const avgMonthly = Math.round((monthlyMin + monthlyMax) / 2);
    const dailyMinutes = routineItems.reduce((acc, i) => acc + i.dailyMinutes, 0);
    const completedCount = routineItems.filter((i) => dailyChecks.checkedIds.includes(i.id)).length;
    const progressPct =
      routineItems.length > 0 ? Math.round((completedCount / routineItems.length) * 100) : 0;
    const todayEarnedEst = routineItems
      .filter((i) => dailyChecks.checkedIds.includes(i.id))
      .reduce((acc, i) => acc + Math.round(getAvgMonthly(i) / 30), 0);

    return {
      monthlyMin,
      monthlyMax,
      avgMonthly,
      dailyMinutes,
      completedCount,
      progressPct,
      todayEarnedEst,
    };
  }, [routineItems, dailyChecks.checkedIds]);

  // Explore filtered & sorted list
  const filteredItems = useMemo(() => {
    const list = APPTECH_ITEMS.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) return false;
      if (onlyCashOut && item.payoutType !== "cash") return false;
      if (onlyBeginner && !item.isBeginnerPick) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const hay = `${item.name} ${item.provider} ${item.summary} ${item.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "efficiency") return getHourlyEfficiency(b) - getHourlyEfficiency(a);
      if (sortBy === "monthly") return getAvgMonthly(b) - getAvgMonthly(a);
      return a.dailyMinutes - b.dailyMinutes;
    });
  }, [selectedCategory, onlyCashOut, onlyBeginner, searchQuery, sortBy]);

  // Calculator auto-portfolio
  const recommendedPortfolio = useMemo(() => {
    const pool = APPTECH_ITEMS.filter((item) => {
      if (preferCashOnly && item.payoutType !== "cash") return false;
      if (!allowSurvey && item.category === "survey") return false;
      if (!allowWalk && item.category === "walk") return false;
      return true;
    }).sort((a, b) => getHourlyEfficiency(b) - getHourlyEfficiency(a));

    const picked: AppTechItem[] = [];
    let usedMinutes = 0;
    for (const item of pool) {
      if (usedMinutes + item.dailyMinutes <= dailyBudgetMinutes) {
        picked.push(item);
        usedMinutes += item.dailyMinutes;
      }
    }

    const monthlyMin = picked.reduce((acc, i) => acc + i.monthlyMin, 0);
    const monthlyMax = picked.reduce((acc, i) => acc + i.monthlyMax, 0);
    const avgMonthly = Math.round((monthlyMin + monthlyMax) / 2);
    const annualAvg = avgMonthly * 12;
    const coffeeCups = Math.floor(avgMonthly / 4500);
    const hourlyWage = usedMinutes > 0 ? Math.round(avgMonthly / ((usedMinutes * 30) / 60)) : 0;

    return {
      picked,
      usedMinutes,
      monthlyMin,
      monthlyMax,
      avgMonthly,
      annualAvg,
      coffeeCups,
      hourlyWage,
    };
  }, [dailyBudgetMinutes, preferCashOnly, allowSurvey, allowWalk]);

  const toggleRoutine = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const target = APPTECH_ITEMS.find((i) => i.id === id);
    setRoutineIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        showToast(`${target?.name || "앱"}을 내 루틴에서 뺐어요`);
        return prev.filter((item) => item !== id);
      } else {
        confetti({
          particleCount: 22,
          spread: 45,
          origin: { y: 0.8 },
          colors: ["#2563EB", "#10B981", "#F59E0B"],
        });
        showToast(`${target?.name || "앱"}을 내 루틴에 추가했어요!`);
        return [...prev, id];
      }
    });
  };

  const toggleDailyCheck = (id: string) => {
    const today = getTodayKey();
    setDailyChecks((prev) => {
      const baseIds = prev.date === today ? prev.checkedIds : [];
      const exists = baseIds.includes(id);
      const nextIds = exists ? baseIds.filter((x) => x !== id) : [...baseIds, id];

      // Check if all routine items just completed
      const allDone =
        routineIds.length > 0 && routineIds.every((rId) => nextIds.includes(rId));
      if (!exists && allDone) {
        confetti({
          particleCount: 70,
          spread: 70,
          origin: { y: 0.65 },
          colors: ["#2563EB", "#10B981", "#F59E0B", "#EC4899"],
        });
        setStreak((prevStreak) => {
          if (prevStreak.lastCompletedDate === today) return prevStreak;
          const yesterday = getYesterdayKey();
          const nextCount =
            prevStreak.lastCompletedDate === yesterday ? prevStreak.count + 1 : 1;
          return { count: nextCount, lastCompletedDate: today };
        });
        showToast("🎉 오늘의 앱테크 루틴 100% 완료!");
      }

      return { date: today, checkedIds: nextIds };
    });
  };

  const applyPreset = (ids: string[], label: string) => {
    setRoutineIds(ids);
    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.7 },
    });
    showToast(`'${label}' 조합을 내 루틴에 적용했어요!`);
    setActiveTab("routine");
  };

  const payoutBadgeStyle = (type: AppTechItem["payoutType"]) => {
    if (type === "cash") return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (type === "point") return "bg-blue-50 text-blue-700 border-blue-200";
    return "bg-amber-50 text-amber-700 border-amber-200";
  };

  const difficultyLabel = (d: AppTechItem["difficulty"]) => {
    if (d === "easy") return "초보 추천";
    if (d === "medium") return "보통";
    return "집중형";
  };

  // Group routine items by time slot
  const groupedRoutine = useMemo(() => {
    const slots: TimeSlot[] = ["morning", "lunch", "evening", "anytime"];
    return slots
      .map((slot) => ({
        slot,
        items: routineItems.filter((i) => i.bestTimeSlot === slot),
      }))
      .filter((g) => g.items.length > 0);
  }, [routineItems]);

  return (
    <div className="min-h-screen bg-toss-bg pb-24 text-toss-text">
      <TossHeader
        title="앱테크 정보통"
        subtitle="매일 돈 버는 루틴 & 시급 효율 분석"
        onBack={onBack}
        rightAction={
          <button
            onClick={() => setActiveTab("routine")}
            className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold active:scale-95 transition"
          >
            <ListChecks className="w-3.5 h-3.5" />
            <span>내 루틴 {routineItems.length}</span>
          </button>
        }
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-slate-900/95 text-white text-xs font-bold shadow-xl animate-fade-in whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* Top Sticky Segment Tab */}
      <div className="sticky top-14 z-30 bg-white/95 backdrop-blur-md border-b border-toss-border/60 px-4 py-2">
        <div className="max-w-lg mx-auto grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-2xl">
          {[
            { id: "explore" as TabType, label: "인기 탐색", icon: <Coins className="w-3.5 h-3.5 shrink-0" /> },
            {
              id: "routine" as TabType,
              label: `내 루틴 ${routineStats.completedCount}/${routineItems.length}`,
              icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
            },
            { id: "calculator" as TabType, label: "수익 계산기", icon: <Calculator className="w-3.5 h-3.5 shrink-0" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                activeTab === tab.id
                  ? "bg-white text-toss-blue shadow-sm"
                  : "text-toss-subtext hover:text-toss-text"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-4 max-w-lg mx-auto">
        {/* ============================================================
            TAB 1: 인기 앱테크 탐색
        ============================================================ */}
        {activeTab === "explore" && (
          <>
            {/* Hero Summary Banner */}
            <TossCard
              padding="lg"
              className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white border-0"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-white/15 px-2.5 py-0.5 rounded-full">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  2026 검증 앱테크 {APPTECH_ITEMS.length}선
                </span>
                <span className="text-[11px] text-blue-100 font-semibold">
                  시급 효율 실시간 분석
                </span>
              </div>

              <div className="mt-3 flex items-end justify-between gap-2">
                <div>
                  <p className="text-xs text-blue-100">내 루틴 예상 월 수익</p>
                  <h2 className="text-2xl font-black tracking-tight mt-0.5">
                    월 {routineStats.monthlyMin.toLocaleString()}~{routineStats.monthlyMax.toLocaleString()}원
                  </h2>
                  <p className="text-[11px] text-blue-200 mt-1">
                    선택 {routineItems.length}개 앱 · 하루 약 {routineStats.dailyMinutes}분 투자
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("routine")}
                  className="shrink-0 px-3 py-2 rounded-xl bg-white text-blue-700 font-bold text-xs shadow-sm active:scale-95 transition flex items-center gap-1"
                >
                  <span>오늘 체크</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </TossCard>

            {/* Quick Presets Horizontal Scroll */}
            <div>
              <div className="flex items-center justify-between mb-2 px-0.5">
                <h3 className="text-sm font-extrabold text-toss-text">⚡ 1초 추천 루틴 프리셋</h3>
                <span className="text-[11px] text-toss-muted">누르면 바로 적용</span>
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {ROUTINE_PRESETS.map((preset) => {
                  const items = APPTECH_ITEMS.filter((i) => preset.itemIds.includes(i.id));
                  const avg = items.reduce((acc, i) => acc + getAvgMonthly(i), 0);
                  const mins = items.reduce((acc, i) => acc + i.dailyMinutes, 0);
                  return (
                    <button
                      key={preset.id}
                      onClick={() => applyPreset(preset.itemIds, preset.title)}
                      className="min-w-[205px] text-left bg-white border border-toss-border/70 hover:border-toss-blue rounded-2xl p-3 shadow-xs active:scale-[0.98] transition shrink-0"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-lg">{preset.emoji}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                          {preset.badge}
                        </span>
                      </div>
                      <p className="text-xs font-extrabold text-toss-text line-clamp-1">
                        {preset.title}
                      </p>
                      <p className="text-[11px] text-toss-muted mt-0.5 line-clamp-1">
                        {preset.subtitle}
                      </p>
                      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold">
                        <span className="text-emerald-600">월 약 {avg.toLocaleString()}원</span>
                        <span className="text-slate-500">하루 {mins}분</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-toss-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="앱 이름, 만보기, 현금출금, 설문 검색..."
                className="w-full pl-10 pr-9 py-2.5 bg-white border border-toss-border/80 rounded-2xl text-sm text-toss-text placeholder:text-toss-muted focus:outline-none focus:border-toss-blue"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Category Pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.code}
                  onClick={() => setSelectedCategory(cat.code)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1 ${
                    selectedCategory === cat.code
                      ? "bg-toss-blue text-white shadow-xs"
                      : "bg-white text-toss-subtext border border-toss-border/60 hover:bg-slate-50"
                  }`}
                >
                  <span>{cat.emoji}</span>
                  <span>{cat.name}</span>
                </button>
              ))}
            </div>

            {/* Filter Toggles & Sort Bar */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setOnlyCashOut((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                    onlyCashOut
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white text-toss-subtext border-toss-border"
                  }`}
                >
                  💵 현금출금만
                </button>
                <button
                  onClick={() => setOnlyBeginner((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                    onlyBeginner
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-toss-subtext border-toss-border"
                  }`}
                >
                  🌱 초보추천
                </button>
              </div>

              <div className="flex items-center gap-1 text-[11px] text-toss-subtext">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortType)}
                  className="bg-white border border-toss-border rounded-lg px-2 py-1 text-[11px] font-bold text-toss-text focus:outline-none"
                >
                  <option value="efficiency">시급 효율순</option>
                  <option value="monthly">월 수익 높은순</option>
                  <option value="time">소요 시간 짧은순</option>
                </select>
              </div>
            </div>

            {/* AppTech Cards List */}
            <div className="space-y-3">
              {filteredItems.length === 0 ? (
                <TossCard padding="lg" className="text-center py-10">
                  <p className="text-sm font-bold text-toss-text">조건에 맞는 앱테크가 없어요</p>
                  <p className="text-xs text-toss-muted mt-1">검색어나 필터를 초기화해 보세요.</p>
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("all");
                      setOnlyCashOut(false);
                      setOnlyBeginner(false);
                    }}
                    className="mt-3 px-4 py-2 rounded-xl bg-toss-blueLight text-toss-blue text-xs font-bold"
                  >
                    필터 전체 초기화
                  </button>
                </TossCard>
              ) : (
                filteredItems.map((item) => {
                  const inRoutine = routineIds.includes(item.id);
                  const grade = getEfficiencyGrade(item);
                  const hourly = getHourlyEfficiency(item);

                  return (
                    <TossCard
                      key={item.id}
                      padding="md"
                      onClick={() => setSelectedItem(item)}
                      className="hover:border-toss-blue/60 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-3 min-w-0">
                          <div
                            className={`w-11 h-11 rounded-2xl ${item.accentBg} flex items-center justify-center text-xl shrink-0 shadow-xs`}
                          >
                            {item.emoji}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="font-extrabold text-[15px] text-toss-text truncate">
                                {item.name}
                              </h4>
                              {item.isHot && (
                                <TossBadge variant="red" size="sm">
                                  HOT
                                </TossBadge>
                              )}
                            </div>
                            <p className="text-[11px] text-toss-muted mt-0.5">{item.provider}</p>
                            <p className="text-xs text-toss-subtext mt-1.5 leading-relaxed line-clamp-2">
                              {item.summary}
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={(e) => toggleRoutine(item.id, e)}
                          className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 transition active:scale-95 ${
                            inRoutine
                              ? "bg-blue-50 text-toss-blue border border-blue-200"
                              : "bg-slate-900 text-white hover:bg-slate-800"
                          }`}
                        >
                          {inRoutine ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>루틴 중</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>담기</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Bottom Metrics Strip */}
                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${grade.colorClass}`}
                          >
                            {grade.label}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${payoutBadgeStyle(
                              item.payoutType
                            )}`}
                          >
                            {item.payoutLabel}
                          </span>
                          <span className="text-[10px] font-semibold text-toss-muted flex items-center gap-0.5">
                            <Clock className="w-3 h-3" />
                            하루 {item.dailyMinutes}분
                          </span>
                        </div>

                        <div className="text-right">
                          <span className="text-xs font-black text-toss-blue">
                            월 {item.monthlyMin.toLocaleString()}~{item.monthlyMax.toLocaleString()}원
                          </span>
                          <span className="block text-[10px] text-toss-muted">
                            시급 환산 약 {hourly.toLocaleString()}원
                          </span>
                        </div>
                      </div>
                    </TossCard>
                  );
                })
              )}
            </div>

            <AdBanner
              title="토스페이 결제할 때마다 포인트 즉시 적립"
              subtitle="일상 소비 + 앱테크 루틴으로 월 고정비 줄이기"
            />
          </>
        )}

        {/* ============================================================
            TAB 2: 내 매일 루틴 체크리스트
        ============================================================ */}
        {activeTab === "routine" && (
          <>
            {/* Daily Progress Card */}
            <TossCard
              padding="lg"
              className="bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-white border-0"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-200 flex items-center gap-1">
                  <CalendarIcon /> {getTodayKey()} 오늘의 출석 체크
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[11px] font-extrabold">
                  <Flame className="w-3.5 h-3.5" />
                  {streak.count}일 연속 달성
                </span>
              </div>

              <div className="mt-3 flex items-end justify-between">
                <div>
                  <div className="text-3xl font-black">
                    {routineStats.progressPct}%
                    <span className="text-sm font-semibold text-slate-300 ml-1.5">
                      ({routineStats.completedCount}/{routineItems.length} 완료)
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1">
                    오늘 모은 예상 포인트:{" "}
                    <strong className="text-emerald-300">
                      약 +{routineStats.todayEarnedEst.toLocaleString()}원
                    </strong>
                  </p>
                </div>

                {dailyChecks.checkedIds.length > 0 && (
                  <button
                    onClick={() => setDailyChecks({ date: getTodayKey(), checkedIds: [] })}
                    className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition"
                    title="오늘 체크 초기화"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2.5 bg-white/15 rounded-full overflow-hidden mt-3">
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 to-blue-400 transition-all duration-500 rounded-full"
                  style={{ width: `${routineStats.progressPct}%` }}
                />
              </div>

              {routineStats.progressPct === 100 && routineItems.length > 0 && (
                <div className="mt-3 p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-xs font-bold text-emerald-200 text-center">
                  🎉 오늘의 앱테크 루틴을 모두 끝냈어요! 내일도 이어가 보세요.
                </div>
              )}
            </TossCard>

            {/* Routine Checklist Grouped by TimeSlot */}
            {routineItems.length === 0 ? (
              <TossCard padding="lg" className="text-center space-y-3 py-8">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-toss-blue mx-auto flex items-center justify-center">
                  <Coins className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-toss-text">
                    아직 등록된 루틴 앱이 없어요
                  </h3>
                  <p className="text-xs text-toss-subtext mt-1">
                    인기 탐색 탭에서 앱을 담거나 아래 추천 루틴을 1초 만에 적용해 보세요!
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-2 pt-2">
                  {ROUTINE_PRESETS.slice(0, 2).map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => applyPreset(preset.itemIds, preset.title)}
                      className="p-3 rounded-2xl border border-toss-border hover:border-toss-blue bg-slate-50 text-left flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-extrabold text-toss-text">
                          {preset.emoji} {preset.title}
                        </p>
                        <p className="text-[11px] text-toss-muted mt-0.5">{preset.subtitle}</p>
                      </div>
                      <span className="text-xs font-bold text-toss-blue shrink-0">적용 →</span>
                    </button>
                  ))}
                </div>
              </TossCard>
            ) : (
              <div className="space-y-4">
                {/* All Guides Toggle Strip */}
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-bold text-toss-subtext flex items-center gap-1">
                    <Navigation className="w-3.5 h-3.5 text-toss-blue" />
                    앱별 접속 경로 & 실행 가이드
                  </span>
                  <button
                    type="button"
                    onClick={toggleAllGuides}
                    className="text-[11px] font-bold text-toss-blue bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg transition flex items-center gap-1"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>
                      {expandedGuideIds.length >= routineIds.length && routineIds.length > 0
                        ? "가이드 모두 접기"
                        : "가이드 모두 펼치기"}
                    </span>
                  </button>
                </div>

                {groupedRoutine.map(({ slot, items }) => {
                  const meta = TIME_SLOT_META[slot];
                  return (
                    <div key={slot} className="space-y-2">
                      <div className="flex items-center justify-between px-1">
                        <div className="flex items-center gap-1.5">
                          {meta.icon}
                          <h3 className="text-xs font-extrabold text-toss-text">{meta.label}</h3>
                        </div>
                        <span className="text-[11px] text-toss-muted">{meta.sub}</span>
                      </div>

                      <div className="space-y-2.5">
                        {items.map((item) => {
                          const checked = dailyChecks.checkedIds.includes(item.id);
                          const dailyEst = Math.round(getAvgMonthly(item) / 30);
                          const guide = getAccessGuide(item.id);
                          const isExpanded = expandedGuideIds.includes(item.id);

                          return (
                            <TossCard
                              key={item.id}
                              padding="md"
                              className={`transition ${
                                checked ? "bg-emerald-50/50 border-emerald-200/80" : "bg-white"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => toggleDailyCheck(item.id)}
                                  className="flex items-center gap-2.5 text-left flex-1 min-w-0 active:scale-[0.99] transition"
                                >
                                  {checked ? (
                                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                                  ) : (
                                    <Circle className="w-6 h-6 text-slate-300 shrink-0" />
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-base shrink-0">{item.emoji}</span>
                                      <p
                                        className={`text-sm font-bold truncate ${
                                          checked
                                            ? "line-through text-slate-400"
                                            : "text-toss-text"
                                        }`}
                                      >
                                        {item.name}
                                      </p>
                                    </div>
                                    <p className="text-[11px] text-toss-muted mt-0.5">
                                      하루 {item.dailyMinutes}분 · 일 약 {dailyEst.toLocaleString()}원 ·{" "}
                                      {item.payoutLabel}
                                    </p>
                                  </div>
                                </button>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => toggleGuide(item.id)}
                                    className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-0.5 transition ${
                                      isExpanded
                                        ? "bg-blue-600 text-white"
                                        : "bg-blue-50 text-toss-blue hover:bg-blue-100"
                                    }`}
                                  >
                                    <span>가이드</span>
                                    {isExpanded ? (
                                      <ChevronUp className="w-3.5 h-3.5" />
                                    ) : (
                                      <ChevronDown className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => toggleRoutine(item.id, e)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition"
                                    title="루틴에서 제거"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>

                              {/* Always-Visible Access Path Strip */}
                              <div className="mt-2.5 px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2">
                                <div className="flex items-start gap-1.5 min-w-0 flex-1">
                                  <Navigation className="w-3.5 h-3.5 text-toss-blue shrink-0 mt-0.5" />
                                  <p className="text-[11px] font-semibold text-slate-700 leading-snug break-keep">
                                    {guide.menuPath}
                                  </p>
                                </div>
                                <a
                                  href={guide.officialUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="shrink-0 whitespace-nowrap inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-toss-blue text-[10px] font-extrabold text-toss-blue transition"
                                >
                                  <span>이동</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>

                              {/* Expandable Step-by-Step Routine Guide Drawer */}
                              {isExpanded && (
                                <div className="mt-2.5 pt-2.5 border-t border-slate-100 space-y-2.5 animate-fade-in">
                                  {/* Reset / Deadline Tip */}
                                  <div className="px-2.5 py-1.5 rounded-lg bg-amber-50/90 border border-amber-200/70 text-[11px] text-amber-900 flex items-start gap-1.5">
                                    <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                                    <span className="leading-snug break-keep">
                                      <strong>마감/리셋:</strong> {guide.resetTip}
                                    </span>
                                  </div>

                                  {/* 3-Step Checklist */}
                                  <div className="space-y-1.5">
                                    <p className="text-[11px] font-extrabold text-toss-text">
                                      ✅ 오늘 실행 가이드 ({guide.appStoreName})
                                    </p>
                                    {item.howToSteps.map((step, idx) => (
                                      <div
                                        key={idx}
                                        className="flex items-start gap-1.5 text-[11px] text-toss-subtext"
                                      >
                                        <span className="w-4 h-4 rounded-full bg-blue-100 text-toss-blue text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                                          {idx + 1}
                                        </span>
                                        <span className="leading-relaxed break-keep">{step}</span>
                                      </div>
                                    ))}
                                  </div>

                                  {/* Quick Action Footer */}
                                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => copyMenuPath(item.name, guide.menuPath)}
                                      className="py-1.5 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 flex items-center justify-center gap-1 whitespace-nowrap transition"
                                    >
                                      <Copy className="w-3 h-3" />
                                      <span>경로 복사</span>
                                    </button>
                                    <a
                                      href={guide.officialUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="py-1.5 px-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[11px] font-bold text-toss-blue flex items-center justify-center gap-1 whitespace-nowrap transition"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                      <span>공식 안내</span>
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedItem(item)}
                                      className="py-1.5 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-[11px] font-bold text-white flex items-center justify-center gap-1 whitespace-nowrap transition"
                                    >
                                      <span>상세 정보</span>
                                    </button>
                                  </div>
                                </div>
                              )}
                            </TossCard>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Add More CTA */}
            <TossButton variant="secondary" onClick={() => setActiveTab("explore")}>
              <Plus className="w-4 h-4 mr-1" />
              다른 앱테크 더 찾아서 루틴 추가하기
            </TossButton>
          </>
        )}

        {/* ============================================================
            TAB 3: 월 수익 계산기 & 시크릿 공략집
        ============================================================ */}
        {activeTab === "calculator" && (
          <>
            {/* Interactive Time Slider Card */}
            <TossCard padding="md" className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="text-[15px] font-extrabold text-toss-text leading-snug break-keep">
                    ⏱️ 하루 투자 시간 맞춤 계산기
                  </h3>
                  <p className="text-xs text-toss-muted mt-0.5 leading-relaxed break-keep">
                    내 여유 시간에 딱 맞는 최고 효율 조합을 자동 추천해요
                  </p>
                </div>
                <span className="shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl bg-blue-50 text-toss-blue font-black text-sm border border-blue-100">
                  {dailyBudgetMinutes}분
                </span>
              </div>

              <div>
                <div className="py-2">
                  <input
                    type="range"
                    min={3}
                    max={30}
                    step={1}
                    value={dailyBudgetMinutes}
                    onChange={(e) => setDailyBudgetMinutes(Number(e.target.value))}
                    style={{
                      background: `linear-gradient(to right, #3182f6 0%, #3182f6 ${
                        ((dailyBudgetMinutes - 3) / (30 - 3)) * 100
                      }%, #e5e8eb ${
                        ((dailyBudgetMinutes - 3) / (30 - 3)) * 100
                      }%, #e5e8eb 100%)`,
                    }}
                    className="w-full h-2 rounded-full cursor-pointer block"
                  />
                </div>
                <div className="grid grid-cols-4 gap-1.5 mt-2">
                  {[
                    { min: 3, label: "초간단" },
                    { min: 10, label: "직장인" },
                    { min: 20, label: "알뜰" },
                    { min: 30, label: "풀코스" },
                  ].map((opt) => {
                    const active = dailyBudgetMinutes === opt.min;
                    return (
                      <button
                        key={opt.min}
                        type="button"
                        onClick={() => setDailyBudgetMinutes(opt.min)}
                        className={`py-1.5 px-1 rounded-xl text-center border transition ${
                          active
                            ? "bg-blue-50 border-blue-300 text-toss-blue"
                            : "bg-slate-50 border-slate-200/70 text-toss-subtext hover:bg-slate-100"
                        }`}
                      >
                        <span className="block text-xs font-extrabold whitespace-nowrap">
                          {opt.min}분
                        </span>
                        <span className="block text-[10px] opacity-80 whitespace-nowrap">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preference Chips */}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPreferCashOnly((v) => !v)}
                  className={`py-2 px-1.5 rounded-xl text-[11px] font-bold border whitespace-nowrap transition flex items-center justify-center gap-1 ${
                    preferCashOnly
                      ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                      : "bg-slate-50 text-toss-subtext border-toss-border/80"
                  }`}
                >
                  <span>💵</span>
                  <span>현금출금만</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAllowWalk((v) => !v)}
                  className={`py-2 px-1.5 rounded-xl text-[11px] font-bold border whitespace-nowrap transition flex items-center justify-center gap-1 ${
                    allowWalk
                      ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                      : "bg-slate-50 text-toss-subtext border-toss-border/80"
                  }`}
                >
                  <span>👟</span>
                  <span>만보기 포함</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAllowSurvey((v) => !v)}
                  className={`py-2 px-1.5 rounded-xl text-[11px] font-bold border whitespace-nowrap transition flex items-center justify-center gap-1 ${
                    allowSurvey
                      ? "bg-violet-600 text-white border-violet-600 shadow-xs"
                      : "bg-slate-50 text-toss-subtext border-toss-border/80"
                  }`}
                >
                  <span>📋</span>
                  <span>설문 포함</span>
                </button>
              </div>
            </TossCard>

            {/* Result Summary Card */}
            <TossCard
              padding="md"
              className="bg-gradient-to-br from-emerald-600 via-teal-600 to-blue-700 text-white border-0"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-emerald-100 flex items-center gap-1 min-w-0 truncate">
                  <TrendingUp className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    시급 효율 조합 ({recommendedPortfolio.picked.length}개 앱)
                  </span>
                </span>
                <span className="shrink-0 whitespace-nowrap text-[11px] bg-white/15 px-2.5 py-0.5 rounded-full font-bold">
                  실제 {recommendedPortfolio.usedMinutes}분/일
                </span>
              </div>

              <div className="mt-3">
                <p className="text-xs text-emerald-100">예상 월 평균 수익</p>
                <h2 className="text-3xl font-black tracking-tight mt-0.5">
                  월 {recommendedPortfolio.avgMonthly.toLocaleString()}원
                </h2>
                <p className="text-xs text-emerald-100 mt-1">
                  범위: {recommendedPortfolio.monthlyMin.toLocaleString()}원 ~{" "}
                  {recommendedPortfolio.monthlyMax.toLocaleString()}원
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/15 text-center">
                <div className="bg-white/10 rounded-xl py-2 px-1.5">
                  <p className="text-[10px] text-emerald-100 whitespace-nowrap">연간 누적</p>
                  <p className="text-xs font-black mt-0.5 whitespace-nowrap">
                    {(recommendedPortfolio.annualAvg / 10000).toFixed(1)}만원
                  </p>
                </div>
                <div className="bg-white/10 rounded-xl py-2 px-1.5">
                  <p className="text-[10px] text-emerald-100 flex items-center justify-center gap-0.5 whitespace-nowrap">
                    <Coffee className="w-3 h-3 shrink-0" /> 아메리카노
                  </p>
                  <p className="text-xs font-black mt-0.5 whitespace-nowrap">
                    매달 {recommendedPortfolio.coffeeCups}잔
                  </p>
                </div>
                <div className="bg-white/10 rounded-xl py-2 px-1.5">
                  <p className="text-[10px] text-emerald-100 whitespace-nowrap">시급 환산</p>
                  <p className="text-xs font-black mt-0.5 whitespace-nowrap">
                    {recommendedPortfolio.hourlyWage.toLocaleString()}원
                  </p>
                </div>
              </div>

              {/* Recommended Apps Mini List */}
              <div className="mt-4 space-y-1.5">
                {recommendedPortfolio.picked.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    className="flex items-center justify-between gap-2 bg-white/10 hover:bg-white/15 rounded-xl px-3 py-2 text-xs cursor-pointer transition"
                  >
                    <span className="font-bold min-w-0 flex-1 truncate">
                      {item.emoji} {item.name}
                    </span>
                    <span className="text-emerald-100 font-semibold shrink-0 whitespace-nowrap">
                      {item.dailyMinutes}분 · 약 {getAvgMonthly(item).toLocaleString()}원
                    </span>
                  </div>
                ))}
              </div>

              {recommendedPortfolio.picked.length > 0 && (
                <button
                  onClick={() =>
                    applyPreset(
                      recommendedPortfolio.picked.map((i) => i.id),
                      `하루 ${dailyBudgetMinutes}분 맞춤 루틴`
                    )
                  }
                  className="mt-4 w-full py-3 rounded-2xl bg-white text-emerald-700 font-extrabold text-sm shadow-md active:scale-[0.98] transition"
                >
                  이 추천 조합을 내 루틴에 바로 적용하기
                </button>
              )}
            </TossCard>

            {/* Rewarded Ad Unlockable Secret Guide */}
            <TossCard padding="md" className="border-blue-200/80 bg-blue-50/40">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                    {secretUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-extrabold text-toss-text leading-snug break-keep">
                      2026 앱테크 고수 시크릿 4대 공략
                    </h4>
                    <p className="text-[11px] text-toss-subtext mt-0.5 break-keep">
                      만보기 4중 적립 · 영수증 2중 파밍 · 세금 팩트체크
                    </p>
                  </div>
                </div>
                <div className="shrink-0">
                  <TossBadge variant={secretUnlocked ? "green" : "blue"} size="sm">
                    {secretUnlocked ? "열람 중" : "무료"}
                  </TossBadge>
                </div>
              </div>

              {secretUnlocked ? (
                <div className="mt-3 space-y-2.5 animate-fade-in">
                  {SECRET_GUIDE_TIPS.map((tip, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-white border border-blue-100 text-xs"
                    >
                      <p className="font-extrabold text-blue-700">{tip.title}</p>
                      <p className="text-toss-subtext mt-1 leading-relaxed">{tip.desc}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-3">
                  <TossButton size="md" onClick={() => setIsAdModalOpen(true)}>
                    🎬 짧은 광고 보고 시크릿 공략 무료 열람
                  </TossButton>
                </div>
              )}
            </TossCard>

            {/* TossPay Optional Pro Pack */}
            <TossCard padding="md" className="bg-white">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs font-extrabold text-toss-text leading-snug break-keep">
                      월 10만원 챌린지 정밀 수익 트래커팩
                    </h4>
                    <p className="text-[11px] text-toss-muted mt-0.5 break-keep">
                      {proPackUnlocked
                        ? "✅ 구매 완료! 고수용 체크표가 활성화되었습니다."
                        : "카테고리별 월별 정산표 + 이벤트 캘린더 가이드"}
                    </p>
                  </div>
                </div>
                {proPackUnlocked ? (
                  <div className="shrink-0">
                    <TossBadge variant="green">소장 중</TossBadge>
                  </div>
                ) : (
                  <button
                    onClick={() => setIsPayModalOpen(true)}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold shrink-0 whitespace-nowrap active:scale-95 transition"
                  >
                    990원
                  </button>
                )}
              </div>

              {proPackUnlocked && (
                <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1.5 text-amber-950">
                  <p className="font-extrabold">📅 월간 앱테크 이벤트 골든데이 체크표</p>
                  <p>• 매월 1일 00시: 모니모 걷기·기상 챌린지 신청 오픈</p>
                  <p>• 매월 1~5일: 카드사 앱테크 출석 이벤트 리셋 집중 공략</p>
                  <p>• 매주 월요일 09시: 손목닥터·발로소득 주간 챌린지 수령</p>
                  <p>• 매일 23시 30분: 캐시워크·토스 만보기 미수령 걸음 마감 정산</p>
                </div>
              )}
            </TossCard>

            {/* Disclaimer */}
            <p className="text-[11px] text-toss-muted text-center leading-relaxed px-2">
              ※ 안내된 월 예상 수익과 출금 조건은 각 서비스의 일반적 이용 기준 시뮬레이션이며,
              운영사 정책·이벤트 변동에 따라 달라질 수 있습니다.
            </p>
          </>
        )}
      </div>

      {/* ============================================================
          DETAIL BOTTOM SHEET MODAL
      ============================================================ */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs animate-fade-in"
          onClick={() => setSelectedItem(null)}
        >
          <div
            className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[88vh] overflow-y-auto p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl ${selectedItem.accentBg} flex items-center justify-center text-2xl shrink-0 shadow-sm`}
                >
                  {selectedItem.emoji}
                </div>
                <div>
                  <span className="text-[11px] font-bold text-toss-blue">
                    {selectedItem.provider} · {difficultyLabel(selectedItem.difficulty)}
                  </span>
                  <h3 className="text-lg font-black text-toss-text leading-tight">
                    {selectedItem.name}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1.5 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-toss-subtext leading-relaxed bg-slate-50 p-3 rounded-2xl">
              {selectedItem.summary}
            </p>

            {/* Key Metrics Grid */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-2xl bg-blue-50/70 border border-blue-100">
                <p className="text-[10px] text-toss-muted font-semibold">월 예상 수익</p>
                <p className="text-xs font-black text-toss-blue mt-0.5">
                  {selectedItem.monthlyMin.toLocaleString()}~{selectedItem.monthlyMax.toLocaleString()}원
                </p>
              </div>
              <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-100">
                <p className="text-[10px] text-toss-muted font-semibold">하루 투자 시간</p>
                <p className="text-xs font-black text-toss-text mt-0.5">
                  약 {selectedItem.dailyMinutes}분
                </p>
              </div>
              <div className="p-2.5 rounded-2xl bg-emerald-50/70 border border-emerald-100">
                <p className="text-[10px] text-toss-muted font-semibold">시급 환산</p>
                <p className="text-xs font-black text-emerald-700 mt-0.5">
                  {getHourlyEfficiency(selectedItem).toLocaleString()}원
                </p>
              </div>
            </div>

            {/* Access Path & Quick Launch */}
            {(() => {
              const guide = getAccessGuide(selectedItem.id);
              return (
                <div className="p-3 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0 flex-1">
                      <Navigation className="w-4 h-4 text-toss-blue shrink-0 mt-0.5" />
                      <div className="text-xs min-w-0">
                        <p className="font-extrabold text-toss-text">
                          앱 내 접속 경로 ({guide.appStoreName})
                        </p>
                        <p className="text-blue-900 font-semibold mt-0.5 leading-snug break-keep">
                          {guide.menuPath}
                        </p>
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 flex items-start gap-1.5 pl-0.5">
                    <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span className="break-keep">{guide.resetTip}</span>
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => copyMenuPath(selectedItem.name, guide.menuPath)}
                      className="py-2 px-2.5 rounded-xl bg-white border border-blue-200 hover:bg-blue-50 text-xs font-bold text-slate-700 flex items-center justify-center gap-1 transition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>접속 경로 복사</span>
                    </button>
                    <a
                      href={guide.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-2.5 rounded-xl bg-toss-blue hover:bg-toss-blueDark text-xs font-bold text-white flex items-center justify-center gap-1 transition"
                    >
                      <span>공식 페이지 이동</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })()}

            {/* Payout Condition */}
            <div className="p-3 rounded-2xl border border-toss-border/80 flex items-start gap-2.5">
              <Wallet className="w-4 h-4 text-toss-blue shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-extrabold text-toss-text">
                  출금 · 사용 조건 ({selectedItem.payoutLabel})
                </p>
                <p className="text-toss-subtext mt-0.5">{selectedItem.minPayout}</p>
              </div>
            </div>

            {/* 3-Step Strategy */}
            <div>
              <h4 className="text-xs font-extrabold text-toss-text mb-2">
                📌 실전 3단계 수익 루틴
              </h4>
              <div className="space-y-2">
                {selectedItem.howToSteps.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-toss-subtext">
                    <span className="w-5 h-5 rounded-full bg-toss-blue text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pros */}
            <div>
              <h4 className="text-xs font-extrabold text-toss-text mb-1.5">✅ 이런 점이 좋아요</h4>
              <ul className="space-y-1">
                {selectedItem.pros.map((pro, idx) => (
                  <li key={idx} className="text-xs text-toss-subtext flex items-start gap-1.5">
                    <span className="text-emerald-600 font-bold">•</span>
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Reality Fact-Check Caution */}
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 leading-relaxed">
                <strong className="font-extrabold block mb-0.5">현실 팩트체크 (주의사항)</strong>
                {selectedItem.caution}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-1 flex gap-2">
              <TossButton
                variant={routineIds.includes(selectedItem.id) ? "outline" : "primary"}
                onClick={() => toggleRoutine(selectedItem.id)}
              >
                {routineIds.includes(selectedItem.id)
                  ? "✓ 내 루틴에서 빼기"
                  : "+ 내 매일 루틴에 담기"}
              </TossButton>
            </div>
          </div>
        </div>
      )}

      {/* Monetization Modals */}
      <RewardedAdModal
        isOpen={isAdModalOpen}
        rewardTitle="2026 앱테크 고수 시크릿 4대 공략"
        onClose={() => setIsAdModalOpen(false)}
        onRewarded={() => {
          setSecretUnlocked(true);
          showToast("🎉 시크릿 4대 공략이 무료로 열렸어요!");
        }}
      />

      <TossPayModal
        isOpen={isPayModalOpen}
        productTitle="월 10만원 챌린지 정밀 수익 트래커팩"
        price={990}
        onClose={() => setIsPayModalOpen(false)}
        onSuccess={() => {
          setProPackUnlocked(true);
          showToast("💳 결제가 완료되어 골든데이 체크표가 열렸어요!");
        }}
      />
    </div>
  );
};

const CalendarIcon: React.FC = () => (
  <svg
    className="w-3.5 h-3.5"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);
