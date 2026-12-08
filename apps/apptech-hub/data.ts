/**
 * 앱테크 정보통 - 2026 실전 앱테크 데이터베이스 & 효율 계산 엔진
 * - 국내 대표 앱테크 18종 (만보기·출석·퀴즈·설문·영수증·금융미션)
 * - 객관적 소요시간 대비 시급 환산(효율 등급 S/A/B), 출금 조건, 현실 팩트체크 수록
 */

export type AppTechCategory =
  | "all"
  | "walk"
  | "attendance"
  | "quiz"
  | "survey"
  | "receipt"
  | "finance";

export type PayoutType = "cash" | "point" | "gifticon";
export type DifficultyLevel = "easy" | "medium" | "hard";
export type TimeSlot = "morning" | "lunch" | "evening" | "anytime";

export interface CategoryMeta {
  code: AppTechCategory;
  name: string;
  emoji: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { code: "all", name: "전체", emoji: "✨" },
  { code: "walk", name: "만보기·건강", emoji: "👟" },
  { code: "attendance", name: "출석·클릭", emoji: "📅" },
  { code: "quiz", name: "퀴즈·미션", emoji: "🧠" },
  { code: "survey", name: "설문조사", emoji: "📋" },
  { code: "receipt", name: "영수증·리뷰", emoji: "🧾" },
  { code: "finance", name: "금융·챌린지", emoji: "🏦" },
];

export interface AppTechItem {
  id: string;
  name: string;
  provider: string;
  category: Exclude<AppTechCategory, "all">;
  monthlyMin: number; // 현실적 월 최소 예상 수익 (원)
  monthlyMax: number; // 적극 활용 시 월 최대 예상 수익 (원)
  dailyMinutes: number; // 하루 평균 소요 시간 (분)
  payoutType: PayoutType;
  payoutLabel: string; // 예: "계좌 현금 출금"
  minPayout: string; // 최소 출금/사용 기준
  difficulty: DifficultyLevel;
  bestTimeSlot: TimeSlot;
  emoji: string;
  accentBg: string; // Tailwind bg class
  badgeText: string;
  summary: string;
  howToSteps: string[];
  pros: string[];
  caution: string; // 현실 팩트체크 / 주의사항
  tags: string[];
  isBeginnerPick?: boolean;
  isHot?: boolean;
}

export interface AppTechAccessGuide {
  menuPath: string; // 앱 내 정확한 메뉴 접속 경로
  resetTip: string; // 마감 / 리셋 타이밍 팁
  officialUrl: string; // 공식 안내/접속 URL
  appStoreName: string; // 앱스토어 / 플레이스토어 검색 앱명
}

export const APPTECH_ACCESS_GUIDES: Record<string, AppTechAccessGuide> = {
  "toss-benefit": {
    menuPath: "토스 앱 → 하단 [혜택] → [만보기] · [버튼 누르기] · [행운복권]",
    resetTip: "매일 자정(24:00) 걸음 수·일일 미션 초기화",
    officialUrl: "https://toss.im",
    appStoreName: "토스 (Toss)",
  },
  "monimo-walk": {
    menuPath: "모니모 앱 → [투데이] → [기상/걷기 챌린지] · [출석체크] → [젤리 교환]",
    resetTip: "기상 인증 06:00~07:30 · 매월 1일 신규 챌린지 신청 필수",
    officialUrl: "https://www.monimo.com",
    appStoreName: "모니모 (monimo)",
  },
  "naver-pay-click": {
    menuPath: "네이버페이 앱 → 하단 [혜택] → [클릭 적립] · [매일 출석체크]",
    resetTip: "매일 00:00 출석 리셋 · 클릭형 광고는 수시 신규 오픈",
    officialUrl: "https://new-m.pay.naver.com",
    appStoreName: "네이버페이",
  },
  "naver-myplace": {
    menuPath: "네이버 앱 → [MY플레이스] → [영수증 리뷰] → [결제 내역 불러오기]",
    resetTip: "일 최대 5건 인증 가능 · 결제 후 1개월 이내 등록 권장",
    officialUrl: "https://m.place.naver.com/my",
    appStoreName: "네이버 (MY플레이스)",
  },
  "wrist-doctor-9988": {
    menuPath: "손목닥터9988 앱 → [홈] → [걸음수 포인트 받기] → [서울페이 전환]",
    resetTip: "당일 8,000보 달성 후 자정 전 앱 실행 동기화 권장",
    officialUrl: "https://onhealth.seoul.go.kr",
    appStoreName: "손목닥터9988+",
  },
  "embrain-panel": {
    menuPath: "패널파워 앱 → [조사 참여] → [진행 중인 설문] → [적립금 계좌이체]",
    resetTip: "인기 설문은 알림 후 1~2시간 내 조기 마감(푸시 알림 켜기)",
    officialUrl: "https://www.panel.co.kr",
    appStoreName: "엠브레인 패널파워",
  },
  "kb-starbanking": {
    menuPath: "KB스타뱅킹 앱 → [혜택] → [별별출석] · [오늘의 퀴즈] · [KB매일걷기]",
    resetTip: "매일 00:00 출석·퀴즈 리셋 · 주간/월간 개근 보너스 자동 지급",
    officialUrl: "https://www.kbstar.com",
    appStoreName: "KB스타뱅킹",
  },
  "shinhan-solpay": {
    menuPath: "신한 SOL페이 앱 → [혜택] → [출석체크] · [OX퀴즈] · [쏠퀴즈]",
    resetTip: "매일 00:00 리셋 · 마이신한포인트 1P부터 계좌 전환 가능",
    officialUrl: "https://www.shinhancard.com",
    appStoreName: "신한 SOL페이",
  },
  "balso-income": {
    menuPath: "발로소득 앱 → [홈] → [걸음 수령] → [챌린지] → [일상 인증하기]",
    resetTip: "매주 월요일 일상지원금 지급 · 자정 전 걸음 코인 수령 필수",
    officialUrl: "https://balso.io",
    appStoreName: "발로소득",
  },
  cashwalk: {
    menuPath: "캐시워크 앱 → [홈] → [보물상자 100회 터치] → [돈버는퀴즈]",
    resetTip: "매일 23:59 전 보물상자 미수령 시 당일 걸음 캐시 소멸",
    officialUrl: "https://cashwalk.com",
    appStoreName: "캐시워크",
  },
  "cashdoc-quiz": {
    menuPath: "캐시닥 앱 → [홈] → [용돈퀴즈] · [캐시로또] → [가계부/건강 연동]",
    resetTip: "용돈퀴즈 오전 10시~오후 수시 출제 · 자정 전 캐시로또 수령",
    officialUrl: "https://cashdoc.me",
    appStoreName: "캐시닥",
  },
  "okcashbag-oquiz": {
    menuPath: "OK캐쉬백 앱 → [오퀴즈] → [정각 퀴즈 참여] · [출석체크]",
    resetTip: "오전 10시~오후 8시 정각 오픈 (선착순 마감 주의)",
    officialUrl: "https://www.okcashbag.com",
    appStoreName: "OK캐쉬백",
  },
  heypoll: {
    menuPath: "헤이폴 앱 → [홈] → [출석체크] → [투표] · [서베이] → [포인트 전환]",
    resetTip: "매일 00:00 출석 리셋 · 100P 이상 즉시 OK캐쉬백 전환",
    officialUrl: "https://www.heypoll.co.kr",
    appStoreName: "헤이폴 (Heypoll)",
  },
  surveylink: {
    menuPath: "서베이링크 앱/웹 → [설문조사] → [참여 가능 설문] → [현금 이체]",
    resetTip: "5,000원 이상 누적 시 정산 신청 (푸시 알림으로 빠른 참여)",
    officialUrl: "https://www.surveylink.co.kr",
    appStoreName: "서베이링크",
  },
  "cashcow-receipt": {
    menuPath: "캐시카우 앱 → [영수증 적립] → [영수증 촬영] → [현금 출금 신청]",
    resetTip: "결제일 기준 7~14일 이내 영수증만 인정 (장보기 직후 촬영 추천)",
    officialUrl: "https://www.cashcow.co.kr",
    appStoreName: "캐시카우",
  },
  "hpoint-hyundai": {
    menuPath: "H.Point 앱 → [혜택] → [출석룰렛] · [오늘의 퀴즈] · [포인트워크]",
    resetTip: "매일 00:00 룰렛·퀴즈 리셋 · 걸음 젤리는 당일 교환 권장",
    officialUrl: "https://www.h-point.co.kr",
    appStoreName: "H.Point (현대백화점)",
  },
  "kakaopay-benefit": {
    menuPath: "카카오톡 → [더보기(···)] → [페이] → [혜택] → [출석체크 · 매일 모으기]",
    resetTip: "매일 00:00 출석 리셋 · 결제 리워드(알 모으기)는 7일 내 개봉",
    officialUrl: "https://www.kakaopay.com",
    appStoreName: "카카오페이 (카카오톡 내)",
  },
  "challengers-habit": {
    menuPath: "챌린저스 앱 → [참가 중] → [오늘의 챌린지] → [인증샷 촬영]",
    resetTip: "각 챌린지 지정 인증 시간 엄수 (미인증 시 달성률 하락)",
    officialUrl: "https://www.chlngers.com",
    appStoreName: "챌린저스",
  },
};

export function getAccessGuide(itemId: string): AppTechAccessGuide {
  return (
    APPTECH_ACCESS_GUIDES[itemId] || {
      menuPath: "해당 앱 실행 → [혜택/이벤트] 탭 → 일일 미션 수행",
      resetTip: "매일 자정(24:00) 전 당일 리워드 수령 권장",
      officialUrl: "https://toss.im",
      appStoreName: "공식 앱",
    }
  );
}

export const APPTECH_ITEMS: AppTechItem[] = [
  {
    id: "toss-benefit",
    name: "토스 혜택 · 만보기",
    provider: "비바리퍼블리카(토스)",
    category: "walk",
    monthlyMin: 3500,
    monthlyMax: 9000,
    dailyMinutes: 2,
    payoutType: "cash",
    payoutLabel: "현금 출금",
    minPayout: "1원부터 수수료 없이 토스 계좌 출금",
    difficulty: "easy",
    bestTimeSlot: "morning",
    emoji: "💙",
    accentBg: "bg-blue-600",
    badgeText: "현금화 1티어",
    summary: "걷기·버튼 누르기·오늘의 행운복권·고양이 키우기까지 한 앱에서 바로 현금화",
    howToSteps: [
      "출근길 5,000보/10,000보 달성 후 만보기 포인트 및 주변 장소 방문 리워드 수령",
      "혜택 탭에서 버튼 누르기·행운퀴즈·라이브 쇼핑 구경하기 1분 루틴 완료",
      "모인 토스포인트는 1원 단위까지 내 계좌로 즉시 출금 또는 토스페이 결제",
    ],
    pros: [
      "최소 출금 금액 제한 없이 수수료 무료 계좌 출금",
      "별도 앱 설치 없이 매일 쓰는 금융 앱 안에서 완결",
      "토스페이 결제 시 포인트 즉시 차감 활용 가능",
    ],
    caution: "일부 미션(광고 클릭/장소 방문)은 일일 한도가 있으며, 5,000원 미만 출금 정책 변동 여부를 앱 내에서 수시 확인하세요.",
    tags: ["현금출금", "만보기", "초보필수", "출석"],
    isBeginnerPick: true,
    isHot: true,
  },
  {
    id: "monimo-walk",
    name: "모니모 (걷기·기상 챌린지)",
    provider: "삼성금융네트웍스",
    category: "walk",
    monthlyMin: 4000,
    monthlyMax: 8500,
    dailyMinutes: 1,
    payoutType: "cash",
    payoutLabel: "현금 출금",
    minPayout: "젤리 → 모니머니 전환 후 즉시 계좌 출금",
    difficulty: "easy",
    bestTimeSlot: "morning",
    emoji: "🍬",
    accentBg: "bg-sky-500",
    badgeText: "가성비 최강",
    summary: "하루 10초 기상 인증 + 5,000보 걷기만으로 매달 스페셜 젤리 현금화",
    howToSteps: [
      "매월 1일 '기상 챌린지(06:00~07:30)'와 '걷기 챌린지(5,000보)' 미리 신청",
      "아침 기상 버튼 1번 클릭 + 출석 체크로 일반 젤리 매일 적립",
      "월말 챌린지 달성 보너스 스페셜 젤리를 모니머니로 바꿔 내 계좌로 송금",
    ],
    pros: [
      "하루 1분 미만 투자 대비 시급 효율 최상위권",
      "삼성금융 계열사 연계 시 젤리 환산 배수 상승",
      "광고 시청 강제가 적어 피로도가 매우 낮음",
    ],
    caution: "챌린지는 매월 말~익월 초 신청 기간을 놓치면 해당 월 참여가 불가하므로 1일 알림 설정이 필수입니다.",
    tags: ["현금출금", "기상인증", "만보기", "저피로"],
    isBeginnerPick: true,
    isHot: true,
  },
  {
    id: "naver-pay-click",
    name: "네이버페이 클릭 · 출석",
    provider: "네이버파이낸셜",
    category: "attendance",
    monthlyMin: 4000,
    monthlyMax: 10000,
    dailyMinutes: 3,
    payoutType: "point",
    payoutLabel: "현금성 포인트",
    minPayout: "1원부터 네이버쇼핑·오프라인 QR 즉시 결제",
    difficulty: "easy",
    bestTimeSlot: "lunch",
    emoji: "💚",
    accentBg: "bg-emerald-600",
    badgeText: "활용도 100%",
    summary: "네이버페이 혜택 탭 클릭 적립 + 매일 출석으로 쇼핑·편의점 현금처럼 결제",
    howToSteps: [
      "네이버페이 앱 → '혜택' 탭에서 클릭형(10~15원) 광고 링크 빠르게 순회",
      "매일 출석체크 및 룰렛·오늘의 퀴즈 참여로 추가 포인트 확보",
      "네이버쇼핑 결제나 오프라인 삼성페이/QR 결제로 1원 단위 차감 사용",
    ],
    pros: [
      "1포인트 = 1원 그대로 현금과 동일한 범용 사용처",
      "클릭 후 3초 체류만으로 즉시 적립되어 속도 빠름",
      "네이버플러스 멤버십·쇼핑 적립과 시너지 극대화",
    ],
    caution: "계좌 현금 인출은 불가하며 네이버페이 온·오프라인 결제 전용 포인트로 사용됩니다.",
    tags: ["네이버페이", "클릭적립", "초보필수", "즉시사용"],
    isBeginnerPick: true,
    isHot: true,
  },
  {
    id: "naver-myplace",
    name: "네이버 MY플레이스 영수증",
    provider: "네이버",
    category: "receipt",
    monthlyMin: 3000,
    monthlyMax: 9000,
    dailyMinutes: 3,
    payoutType: "point",
    payoutLabel: "현금성 포인트",
    minPayout: "건당 10~50원 (첫 방문/사진·키워드 리뷰 보너스)",
    difficulty: "easy",
    bestTimeSlot: "evening",
    emoji: "🧾",
    accentBg: "bg-teal-600",
    badgeText: "소비 환급",
    summary: "카페·식당 결제 후 카드 내역 연동이나 영수증 촬영만으로 네이버페이 적립",
    howToSteps: [
      "MY플레이스에서 본인 신용/체크카드 결제내역 자동 불러오기 연동",
      "종이 영수증 없이도 방문 장소 선택 후 키워드 리뷰 10초 등록",
      "5번째·10번째 누적 방문 보너스 포인트 및 첫 리뷰 가산점 챙기기",
    ],
    pros: [
      "실제 일상 지출을 그대로 포인트로 돌려받는 구조",
      "종이 영수증을 안 챙겨도 카드 결제 내역으로 인증 가능",
      "적립 포인트가 바로 네이버페이로 합산됨",
    ],
    caution: "하루 최대 영수증 인증 건수(5건) 제한이 있으며, 동일 매장 반복 방문 시 적립액이 줄어듭니다.",
    tags: ["영수증", "네이버페이", "생활밀착", "리뷰"],
    isBeginnerPick: true,
  },
  {
    id: "wrist-doctor-9988",
    name: "손목닥터 9988+",
    provider: "서울특별시",
    category: "walk",
    monthlyMin: 5000,
    monthlyMax: 12000,
    dailyMinutes: 2,
    payoutType: "point",
    payoutLabel: "서울페이 전환",
    minPayout: "5,000P 이상 서울페이머니 전환 (연 최대 10만원)",
    difficulty: "easy",
    bestTimeSlot: "evening",
    emoji: "⌚",
    accentBg: "bg-indigo-600",
    badgeText: "지자체 꿀혜택",
    summary: "서울 시민·직장인이라면 하루 8,000보 걷고 연간 최대 10만 서울페이 적립",
    howToSteps: [
      "앱 설치 후 서울 거주지 또는 서울 소재 직장/학교 인증 완료",
      "하루 8,000보 걷기(200P) + 건강 퀴즈/식단 기록 미션 수행",
      "5,000P 이상 모이면 서울페이+ 상품권으로 전환해 병원·약국·식당 결제",
    ],
    pros: [
      "민간 앱 대비 걸음당 포인트 단가가 압도적으로 높음(일 200P)",
      "스마트워치 없이 스마트폰 만보기만으로도 참여 가능",
      "서울시 공식 사업으로 먹튀·포인트 증발 걱정 없음",
    ],
    caution: "서울시민 또는 서울 소재 직장인·대학생 대상이며, 연간 최대 적립 한도(10만P)가 존재합니다.",
    tags: ["지자체", "만보기", "고효율", "서울페이"],
    isHot: true,
  },
  {
    id: "embrain-panel",
    name: "엠브레인 패널파워",
    provider: "마크로밀 엠브레인",
    category: "survey",
    monthlyMin: 8000,
    monthlyMax: 25000,
    dailyMinutes: 10,
    payoutType: "cash",
    payoutLabel: "현금 출금",
    minPayout: "10,000원부터 계좌 현금 이체 (3,000원부터 상품권)",
    difficulty: "medium",
    bestTimeSlot: "evening",
    emoji: "📊",
    accentBg: "bg-violet-600",
    badgeText: "설문 1위",
    summary: "국내 최대 리서치 설문조사 앱 — 건당 500~3,000원, 좌담회 참여 시 3~5만원",
    howToSteps: [
      "프로필(직업·관심사·가구정보)을 상세히 입력해 맞춤 설문 수신율 향상",
      "알림이 오면 마감 전 5~10분 내 설문 응답 (조기 탈락 시에도 50원 위로 적립)",
      "10,000원 이상 누적 시 본인 계좌로 수수료 없이 현금 이체 신청",
    ],
    pros: [
      "단순 클릭 앱테크 대비 건당 수익 단가가 월등히 높음",
      "조사 대상 탈락(스크리닝 아웃) 시에도 소액 포인트 지급",
      "온라인·오프라인 좌담회 당첨 시 고액 사례비 수령 가능",
    ],
    caution: "불성실 응답(스피드 클릭·모순 답변)이 누적되면 설문 배정이 줄어들 수 있으니 정확히 응답해야 합니다.",
    tags: ["설문조사", "현금출금", "고수익", "좌담회"],
    isHot: true,
  },
  {
    id: "kb-starbanking",
    name: "KB스타뱅킹 별별출석 · 퀴즈",
    provider: "KB국민은행",
    category: "attendance",
    monthlyMin: 2500,
    monthlyMax: 6500,
    dailyMinutes: 2,
    payoutType: "cash",
    payoutLabel: "현금 출금",
    minPayout: "KB 포인트리 1P=1원 즉시 계좌 입금",
    difficulty: "easy",
    bestTimeSlot: "morning",
    emoji: "⭐",
    accentBg: "bg-amber-500",
    badgeText: "1금융 안전",
    summary: "매일 별별출석 + 오늘의 퀴즈 + 걷기 미션으로 KB 포인트리 현금 적립",
    howToSteps: [
      "KB스타뱅킹 앱 '혜택' 메뉴에서 매일 출석체크 및 퀴즈 1문제 풀이",
      "주간/월간 개근 보너스 및 매일 걷기(KB매일걷기) 리워드 수령",
      "KB Pay 또는 스타뱅킹에서 포인트리를 내 계좌로 1원 단위 현금화",
    ],
    pros: [
      "1금융권 은행 공식 앱으로 현금 전환 신뢰도 100%",
      "KB Pay 출석·퀴즈와 함께 돌리면 포인트리 합산 속도 2배",
      "수수료 없이 즉시 계좌 입금 가능",
    ],
    caution: "국민은행 계좌 또는 KB Pay 연동이 되어 있어야 포인트리 현금화가 가장 간편합니다.",
    tags: ["현금출금", "은행앱", "출석", "퀴즈"],
    isBeginnerPick: true,
  },
  {
    id: "shinhan-solpay",
    name: "신한 SOL페이 출석 · 쏠퀴즈",
    provider: "신한카드 / 신한은행",
    category: "quiz",
    monthlyMin: 2500,
    monthlyMax: 6000,
    dailyMinutes: 2,
    payoutType: "cash",
    payoutLabel: "현금 출금",
    minPayout: "마이신한포인트 1P=1원 즉시 계좌 출금",
    difficulty: "easy",
    bestTimeSlot: "morning",
    emoji: "🔷",
    accentBg: "bg-blue-700",
    badgeText: "야구·금융퀴즈",
    summary: "쏠퀴즈·OX퀴즈·출석체크로 마이신한포인트 적립 후 1원부터 현금 전환",
    howToSteps: [
      "신한 SOL페이/SOL뱅크에서 매일 '출석체크' + 'OX퀴즈' + '쏠퀴즈' 3종 참여",
      "카드 결제 시 발생하는 스탬프·랜덤박스 추가 수령",
      "마이신한포인트 → '포인트 전환' 메뉴에서 내 은행 계좌로 현금 입금",
    ],
    pros: [
      "퀴즈 난이도가 쉽고 1분 이내로 3가지 미션 완료 가능",
      "마이신한포인트는 현금 출금·카드대금 차감 모두 1:1 지원",
      "프로야구 시즌 쏠퀴즈 보너스 이벤트 풍부",
    ],
    caution: "출석/퀴즈 랜덤 지급 특성상 일별 편차(3P~1,000P)가 있습니다.",
    tags: ["현금출금", "퀴즈", "출석", "은행앱"],
  },
  {
    id: "balso-income",
    name: "발로소득 (일상 챌린지)",
    provider: "헥토이노베이션",
    category: "walk",
    monthlyMin: 3500,
    monthlyMax: 8000,
    dailyMinutes: 3,
    payoutType: "gifticon",
    payoutLabel: "기프티콘 교환",
    minPayout: "3,000코인 이상 커피·편의점·상품권 교환",
    difficulty: "easy",
    bestTimeSlot: "anytime",
    emoji: "🏃",
    accentBg: "bg-orange-500",
    badgeText: "일상 챌린지",
    summary: "걷기 + 물 마시기·양치하기 등 생활 습관 인증으로 일상지원금→코인 적립",
    howToSteps: [
      "매주 무료로 지급되는 '일상지원금'으로 원하는 습관 챌린지(걷기·기상 등) 신청",
      "하루 1,000보~10,000보 걸음 수 수령 및 챌린지 사진/버튼 인증",
      "적립된 코인으로 네이버페이 포인트권이나 커피·편의점 기프티콘 교환",
    ],
    pros: [
      "만보기 외에 생활 습관 챌린지 보상이 쏠쏠함",
      "UI가 직관적이고 챌린지 달성 재미가 높음",
      "네이버페이 상품권 등 실용적인 교환처 보유",
    ],
    caution: "현금 직접 출금은 불가하며 기프티콘/포인트권 교환 시 교환 비율(약 1.3~1.5배 코인)을 확인하세요.",
    tags: ["만보기", "습관챌린지", "기프티콘", "재미"],
  },
  {
    id: "cashwalk",
    name: "캐시워크 (잠금화면 만보기)",
    provider: "넛지헬스케어",
    category: "walk",
    monthlyMin: 3000,
    monthlyMax: 7500,
    dailyMinutes: 4,
    payoutType: "gifticon",
    payoutLabel: "기프티콘 교환",
    minPayout: "약 4,000~6,300캐시부터 카페·편의점 교환",
    difficulty: "easy",
    bestTimeSlot: "evening",
    emoji: "👟",
    accentBg: "bg-yellow-500",
    badgeText: "국민 만보기",
    summary: "100보당 1캐시(일 최대 100캐시) + 돈버는퀴즈로 커피값 만드는 대표 만보기",
    howToSteps: [
      "하루 10,000보 달성 후 자정(24:00) 전에 보물상자 터치해 100캐시 수령",
      "앱 내 '돈버는퀴즈' 참여로 회당 10~100캐시 추가 적립",
      "모은 캐시로 편의점·스타벅스·치킨 등 모바일 쿠폰 교환",
    ],
    pros: [
      "걸음 수 인식 안정성이 높고 제휴 기프티콘 종류가 가장 다양함",
      "돈버는퀴즈 정답 공유 커뮤니티가 활발해 추가 적립이 쉬움",
      "팀워크 챌린지 등 이벤트 보너스 빈번",
    ],
    caution: "1캐시 ≠ 1원(기프티콘 교환 시 약 1.4캐시 = 1원 비율)이며, 자정이 지나면 미수령 보물상자 걸음이 초기화됩니다.",
    tags: ["만보기", "퀴즈", "기프티콘", "대표앱"],
  },
  {
    id: "cashdoc-quiz",
    name: "캐시닥 (용돈퀴즈 · 가계부)",
    provider: "넛지헬스케어",
    category: "quiz",
    monthlyMin: 3500,
    monthlyMax: 9000,
    dailyMinutes: 5,
    payoutType: "gifticon",
    payoutLabel: "기프티콘 교환",
    minPayout: "캐시로 커피·편의점·상품권 교환 (캐시로또 포함)",
    difficulty: "easy",
    bestTimeSlot: "lunch",
    emoji: "🩺",
    accentBg: "bg-rose-500",
    badgeText: "퀴즈+로또",
    summary: "용돈퀴즈 + 소비 내역 연동 + 병원 영수증 인증으로 건강·자산관리와 앱테크 동시 해결",
    howToSteps: [
      "매일 올라오는 '용돈퀴즈' 정답 입력으로 랜덤 캐시 적립",
      "가계부/자산 연동 후 일일 출석 및 걸음 수 캐시로또 응모",
      "병원·약국 진료 내역이나 건강검진 연동 보너스 캐시 수령",
    ],
    pros: [
      "용돈퀴즈 출제 빈도가 높아 꾸준히 모으기 좋음",
      "무료 캐시로또 기능으로 매주 당첨 재미 제공",
      "실손보험 청구·건강검진 조회 등 실용 기능 겸비",
    ],
    caution: "캐시워크와 동일하게 현금 출금 대신 기프티콘 교환 방식이며, 캐시 대비 현금가치 비율을 확인하세요.",
    tags: ["퀴즈", "건강", "기프티콘", "가계부"],
  },
  {
    id: "okcashbag-oquiz",
    name: "OK캐쉬백 오퀴즈",
    provider: "SK플래닛",
    category: "quiz",
    monthlyMin: 3000,
    monthlyMax: 7500,
    dailyMinutes: 4,
    payoutType: "cash",
    payoutLabel: "현금 전환 가능",
    minPayout: "50,000P 이상 현금 상환 / 1P부터 제휴결제·네이버페이 전환",
    difficulty: "easy",
    bestTimeSlot: "lunch",
    emoji: "🎯",
    accentBg: "bg-red-600",
    badgeText: "정각 퀴즈",
    summary: "매시간 정각 열리는 오퀴즈 정답 맞히고 OK캐쉬백 포인트 적립",
    howToSteps: [
      "오전 10시~오후 8시 정각 알림에 맞춰 오퀴즈 1문제 풀이",
      "출석체크·오늘의 룰렛·만보기(오락)와 병행해 포인트 합산",
      "제휴처 즉시 결제 또는 네이버페이·신세계포인트 등 타사 포인트로 전환",
    ],
    pros: [
      "1P = 1원 가치 그대로 유지되며 제휴 사용처가 방대함",
      "선착순 퀴즈 성공 시 보너스 포인트 획득 가능",
      "다양한 포인트 교환(네이버페이·하나머니 등) 허브 역할",
    ],
    caution: "일부 인기 퀴즈는 정각 오픈 후 빠르게 마감되므로 알림 설정이 유리합니다.",
    tags: ["퀴즈", "포인트전환", "1대1가치", "출석"],
  },
  {
    id: "heypoll",
    name: "헤이폴 (간편 투표 · 설문)",
    provider: "SM C&C",
    category: "survey",
    monthlyMin: 3000,
    monthlyMax: 8500,
    dailyMinutes: 4,
    payoutType: "point",
    payoutLabel: "포인트 전환",
    minPayout: "100P부터 OK캐쉬백·해피포인트 전환 / 기프티콘",
    difficulty: "easy",
    bestTimeSlot: "lunch",
    emoji: "🗳️",
    accentBg: "bg-purple-600",
    badgeText: "10초 간편설문",
    summary: "출석체크 + 1문항 투표 + 짧은 리서치 설문으로 부담 없이 모으는 가벼운 설문 앱",
    howToSteps: [
      "매일 출석체크 및 1초 투표 콘텐츠 참여로 기본 포인트 적립",
      "3~5분짜리 짧은 서베이(100~1,500P) 알림 시 빠르게 응답",
      "100P 이상 모이면 OK캐쉬백/해피포인트로 바로 전환해 사용",
    ],
    pros: [
      "최소 전환 기준이 100P로 극도로 낮아 바로 체감 가능",
      "긴 설문이 부담스러운 초보자에게 딱 맞는 짧은 투표 중심",
      "UI가 깔끔하고 광고 팝업 스트레스가 적음",
    ],
    caution: "고액 설문 빈도는 전문 리서치(엠브레인 등) 대비 적으므로 보조 설문 앱으로 병행 추천합니다.",
    tags: ["설문조사", "투표", "초보추천", "저기준출금"],
    isBeginnerPick: true,
  },
  {
    id: "surveylink",
    name: "서베이링크 (고단가 리서치)",
    provider: "서베이링크",
    category: "survey",
    monthlyMin: 6000,
    monthlyMax: 18000,
    dailyMinutes: 8,
    payoutType: "cash",
    payoutLabel: "현금 출금",
    minPayout: "5,000원부터 본인 계좌 현금 이체",
    difficulty: "medium",
    bestTimeSlot: "evening",
    emoji: "📝",
    accentBg: "bg-cyan-600",
    badgeText: "5천원 현금화",
    summary: "최소 출금 5,000원으로 문턱이 낮은 고단가 온라인 설문조사 플랫폼",
    howToSteps: [
      "회원가입 후 기본 패널 프로파일 완료로 설문 매칭률 상승",
      "건당 300~2,500원 리서치 설문 참여 (스크리닝 탈락 시에도 소액 적립)",
      "5,000원 이상 적립되면 매월 정산일에 맞춰 계좌 현금 이체",
    ],
    pros: [
      "최소 현금 출금 기준이 5,000원으로 타 설문 앱 대비 낮음",
      "엠브레인과 함께 돌리면 설문 공백 시간을 크게 줄일 수 있음",
      "PC/모바일 웹과 앱 모두 쾌적하게 응답 가능",
    ],
    caution: "현금 이체 신청 후 지정된 정산 주기에 일괄 입금되므로 즉시 송금은 아닙니다.",
    tags: ["설문조사", "현금출금", "고수익", "5천원출금"],
  },
  {
    id: "cashcow-receipt",
    name: "캐시카우 (마트 · 편의점 영수증)",
    provider: "캐시카우",
    category: "receipt",
    monthlyMin: 2500,
    monthlyMax: 7000,
    dailyMinutes: 3,
    payoutType: "cash",
    payoutLabel: "현금 출금",
    minPayout: "5,000원 이상 계좌 현금 출금",
    difficulty: "easy",
    bestTimeSlot: "evening",
    emoji: "🐄",
    accentBg: "bg-lime-600",
    badgeText: "장보기 환급",
    summary: "마트·편의점·배달 영수증 스캔만으로 브랜드 캐시백 + 현금 출금",
    howToSteps: [
      "장보기 전 앱에서 보너스 적립 대상 품목(음료·과자·생활용품) 확인",
      "결제 후 종이/모바일 영수증을 카메라로 촬영해 업로드",
      "일반 영수증 기본 적립 + 지정 브랜드 추가 캐시백 모아 5,000원부터 현금 출금",
    ],
    pros: [
      "네이버 MY플레이스와 같은 영수증을 중복 활용해 2중 적립 가능",
      "현금 계좌 출금 지원 (5,000원부터)",
      "장보기 빈도가 높은 1인 가구·주부에게 특히 유리",
    ],
    caution: "결제일 기준 유효 기간(보통 7~14일 이내) 내 영수증만 인정되며 흐린 사진은 반려될 수 있습니다.",
    tags: ["영수증", "현금출금", "중복적립", "장보기"],
  },
  {
    id: "hpoint-hyundai",
    name: "H.Point (출석 · 퀴즈 · 영수증)",
    provider: "현대백화점그룹",
    category: "receipt",
    monthlyMin: 2000,
    monthlyMax: 5500,
    dailyMinutes: 2,
    payoutType: "point",
    payoutLabel: "현금성 포인트",
    minPayout: "100P부터 현대백화점·더현대·아울렛·제휴처 결제",
    difficulty: "easy",
    bestTimeSlot: "morning",
    emoji: "🛍️",
    accentBg: "bg-slate-800",
    badgeText: "퀴즈+걷기",
    summary: "매일 출석 룰렛 + 오늘의 퀴즈 + 포인트워크(걷기)로 백화점·온라인몰 1:1 결제",
    howToSteps: [
      "매일 출석 룰렛과 '오늘의 퀴즈'(5P) 30초 내 완료",
      "포인트워크 만보기 걸음 수 달성 후 젤리→H.Point 교환",
      "현대식품관·더현대닷컴·현대백화점 오프라인에서 현금처럼 사용",
    ],
    pros: [
      "앱이 쾌적하고 하루 2분 미만으로 루틴 완료 가능",
      "1P = 1원 가치로 현대백화점 계열 온·오프라인 사용 편리",
      "월간 미션 달성 시 추가 보너스 포인트 지급",
    ],
    caution: "계좌 현금 인출은 불가하며 현대백화점그룹 및 제휴처 결제 전용입니다.",
    tags: ["출석", "퀴즈", "만보기", "쇼핑포인트"],
  },
  {
    id: "kakaopay-benefit",
    name: "카카오페이 매일 모으기 · 출석",
    provider: "카카오페이",
    category: "attendance",
    monthlyMin: 2500,
    monthlyMax: 6500,
    dailyMinutes: 2,
    payoutType: "point",
    payoutLabel: "현금성 포인트",
    minPayout: "1원부터 온·오프라인 카카오페이 즉시 결제",
    difficulty: "easy",
    bestTimeSlot: "anytime",
    emoji: "💛",
    accentBg: "bg-amber-400",
    badgeText: "카카오 일상",
    summary: "카카오톡 안에서 출석체크·매일 모으기·만보기·결제 리워드로 페이포인트 적립",
    howToSteps: [
      "카카오톡 → 페이 → '혜택' 탭에서 매일 출석체크 및 퀴즈 참여",
      "클릭/구독형 간단 미션 및 만보기 걸음 리워드 수령",
      "모인 카카오페이포인트는 배달앱·편의점·쇼핑 결제 시 현금과 동일하게 차감",
    ],
    pros: [
      "별도 앱을 켜지 않고 카카오톡 안에서 바로 접근 가능",
      "사용처가 매우 넓고 1P = 1원 즉시 결제 가능",
      "결제 리워드(알 모으기)와 결합해 일상 적립 효율 높음",
    ],
    caution: "페이포인트는 송금/계좌 출금은 제한되며 결제 수단으로 사용해야 합니다.",
    tags: ["카카오페이", "출석", "초보추천", "즉시사용"],
    isBeginnerPick: true,
  },
  {
    id: "challengers-habit",
    name: "챌린저스 (습관 형성 상금)",
    provider: "화이트큐브",
    category: "finance",
    monthlyMin: 4000,
    monthlyMax: 15000,
    dailyMinutes: 5,
    payoutType: "cash",
    payoutLabel: "현금 출금",
    minPayout: "상금 3,000원 이상 수수료 없이 계좌 출금",
    difficulty: "hard",
    bestTimeSlot: "morning",
    emoji: "🔥",
    accentBg: "bg-pink-600",
    badgeText: "습관+상금",
    summary: "기상·운동·독서 등 2주 챌린지 100% 달성 시 예치금 전액 환급 + 추가 상금 분배",
    howToSteps: [
      "무료 이벤트 챌린지 또는 소액 예치금(1만~5만원) 챌린지 선택",
      "매일 정해진 인증샷 촬영(예: 기상·영양제·운동)으로 100% 달성 유지",
      "종료 후 예치금 100% 환급 + 미달성자 분배 상금·제휴 보너스 수령",
    ],
    pros: [
      "자기계발 습관 형성과 앱테크 수익을 동시에 얻는 구조",
      "브랜드 스폰서 무료 챌린지는 원금 손실 위험 없이 상금 획득 가능",
      "상금 계좌 출금 지원",
    ],
    caution: "유료 예치금 챌린지는 달성률 85% 미만 시 예치금이 차감되므로, 처음에는 무료 챌린지나 소액부터 시작하세요.",
    tags: ["습관챌린지", "현금출금", "자기계발", "고수익"],
  },
];

/**
 * 시간당 환산 효율 (원/시간) 및 등급 계산
 */
export function getAvgMonthly(item: AppTechItem): number {
  return Math.round((item.monthlyMin + item.monthlyMax) / 2);
}

export function getHourlyEfficiency(item: AppTechItem): number {
  const avgMonthly = getAvgMonthly(item);
  const monthlyHours = (item.dailyMinutes * 30) / 60;
  if (monthlyHours <= 0) return avgMonthly;
  return Math.round(avgMonthly / monthlyHours);
}

export function getEfficiencyGrade(item: AppTechItem): {
  grade: "S" | "A" | "B";
  label: string;
  colorClass: string;
} {
  const hourly = getHourlyEfficiency(item);
  if (hourly >= 5500) {
    return { grade: "S", label: "S급 초고효율", colorClass: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  }
  if (hourly >= 3500) {
    return { grade: "A", label: "A급 고효율", colorClass: "bg-blue-50 text-blue-700 border-blue-200" };
  }
  return { grade: "B", label: "B급 무난", colorClass: "bg-slate-100 text-slate-600 border-slate-200" };
}

export interface RoutinePreset {
  id: string;
  title: string;
  subtitle: string;
  emoji: string;
  badge: string;
  itemIds: string[];
}

export const ROUTINE_PRESETS: RoutinePreset[] = [
  {
    id: "commuter-5min",
    title: "직장인 출퇴근 6분 황금 루틴",
    subtitle: "피로도 최소! 출근길·점심시간 핵심 4종만 쏙",
    emoji: "🚇",
    badge: "가장 인기",
    itemIds: ["toss-benefit", "monimo-walk", "naver-pay-click", "kb-starbanking"],
  },
  {
    id: "cash-only",
    title: "100% 계좌 현금 출금 루틴",
    subtitle: "기프티콘 말고 내 통장으로 꽂히는 앱만 엄선",
    emoji: "💵",
    badge: "현금파 필수",
    itemIds: ["toss-benefit", "monimo-walk", "kb-starbanking", "shinhan-solpay", "embrain-panel"],
  },
  {
    id: "walking-health",
    title: "걸으면서 돈 버는 건강 루틴",
    subtitle: "하루 8,000보 걷기 1번으로 4개 앱 동시 적립",
    emoji: "👟",
    badge: "중복 적립",
    itemIds: ["toss-benefit", "monimo-walk", "wrist-doctor-9988", "balso-income"],
  },
  {
    id: "high-income",
    title: "월 5만원+ 집중 앱테크 풀코스",
    subtitle: "만보기·출석 + 영수증 + 고단가 설문 풀조합",
    emoji: "🚀",
    badge: "월 5만+ 목표",
    itemIds: [
      "toss-benefit",
      "monimo-walk",
      "naver-pay-click",
      "naver-myplace",
      "embrain-panel",
      "surveylink",
      "cashcow-receipt",
    ],
  },
];

export const SECRET_GUIDE_TIPS = [
  {
    title: "1. 만보기 4중 동시 적립 세팅법",
    desc: "같은 걸음 수 센서(Apple 건강 / Google 피트니스)를 공유하므로 토스·모니모·손목닥터9988·발로소득을 동시에 켜두면 1번 걸어서 4배로 적립됩니다.",
  },
  {
    title: "2. 영수증 2중 파밍 전략",
    desc: "마트·편의점 결제 영수증은 네이버 MY플레이스(카드내역 연동)와 캐시카우(사진 스캔)에 각각 등록하면 1번 소비로 포인트를 2번 돌려받습니다.",
  },
  {
    title: "3. 시급 3,000원 미만 저효율 앱 과감히 쳐내기",
    desc: "30초 광고를 강제로 보고 1~3원 주는 앱은 배터리·시간 손해입니다. 시급 환산 4,000원 이상(S/A급) 앱 5~6개에만 집중하는 것이 장기 생존 비결입니다.",
  },
  {
    title: "4. 앱테크 수익 세금 팩트체크",
    desc: "일반 포인트·기프티콘 적립은 비과세 범위이나, 좌담회 사례비·고액 경품(건당 5만원 초과)은 기타소득 원천징수(22%) 대상이 될 수 있으니 연말정산 시 참고하세요.",
  },
];

export function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
