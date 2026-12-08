#!/usr/bin/env python3
"""
Apps in Toss 공식 에셋 생성 스크립트 (apptech-hub):
- 로고 규격: 600 x 600 px PNG (RGB 모드, 투명 채널 금지, 직각 채움)
- 스크린샷 규격: 636 x 1048 px PNG 3장 (RGB 모드)
"""

import os
from PIL import Image, ImageDraw, ImageFont

ASSETS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../assets"))
os.makedirs(ASSETS_DIR, exist_ok=True)


def get_font(size):
    candidates = [
        "/System/Library/Fonts/AppleSDGothicNeo.ttc",
        "/System/Library/Fonts/Supplemental/AppleGothic.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
    ]
    for font_path in candidates:
        if os.path.exists(font_path):
            try:
                return ImageFont.truetype(font_path, size)
            except Exception:
                continue
    return ImageFont.load_default()


def generate_logo():
    logo_path = os.path.join(ASSETS_DIR, "logo_600x600.png")
    img = Image.new("RGB", (600, 600), color=(37, 99, 235))  # #2563EB Toss Cobalt Blue
    draw = ImageDraw.Draw(img)

    # Inner rounded card
    draw.rounded_rectangle([42, 42, 558, 558], radius=56, fill=(29, 78, 216))

    # Stacked golden coins illustration
    # Shadow
    draw.ellipse([180, 355, 420, 415], fill=(23, 58, 165))
    # Bottom coin
    draw.ellipse([180, 315, 420, 385], fill=(217, 119, 6), outline=(180, 83, 9), width=4)
    draw.ellipse([180, 295, 420, 365], fill=(245, 158, 11), outline=(217, 119, 6), width=4)
    # Middle coin
    draw.ellipse([180, 255, 420, 325], fill=(217, 119, 6), outline=(180, 83, 9), width=4)
    draw.ellipse([180, 235, 420, 305], fill=(251, 191, 36), outline=(217, 119, 6), width=4)
    # Top coin
    draw.ellipse([180, 195, 420, 265], fill=(217, 119, 6), outline=(180, 83, 9), width=4)
    draw.ellipse([180, 175, 420, 245], fill=(253, 224, 71), outline=(234, 179, 8), width=4)
    draw.ellipse([212, 188, 388, 232], outline=(217, 119, 6), width=3)

    # Won symbol on top coin
    coin_font = get_font(44)
    draw.text((300, 208), "₩", fill=(180, 83, 9), font=coin_font, anchor="mm")

    # Green upward check badge
    draw.ellipse([365, 118, 455, 208], fill=(16, 185, 129), outline=(255, 255, 255), width=6)
    draw.line([(390, 163), (406, 179), (434, 147)], fill=(255, 255, 255), width=9, joint="curve")

    # Sparkles
    for cx, cy, r in [(125, 155, 9), (485, 255, 7), (130, 340, 7), (470, 360, 8)]:
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(191, 219, 254))

    # Title text
    title_font = get_font(48)
    sub_font = get_font(26)
    draw.text((300, 468), "앱테크 정보통", fill=(255, 255, 255), font=title_font, anchor="mm")
    draw.text((300, 518), "매일 루틴 & 시급 효율 계산", fill=(191, 219, 254), font=sub_font, anchor="mm")

    img.save(logo_path, format="PNG")
    print(f"✅ 로고 생성 완료: {logo_path} (600x600 RGB)")


def draw_mock_screenshot(filename, header_tag, headline, subline, accent, cards):
    path = os.path.join(ASSETS_DIR, filename)
    img = Image.new("RGB", (636, 1048), color=(242, 244, 246))  # Toss BG #F2F4F6
    draw = ImageDraw.Draw(img)

    f_tag = get_font(22)
    f_head = get_font(38)
    f_sub = get_font(22)
    f_card_t = get_font(26)
    f_card_s = get_font(20)
    f_badge = get_font(18)

    # Top header banner
    draw.rectangle([0, 0, 636, 300], fill=accent)
    draw.rounded_rectangle([36, 52, 250, 92], radius=20, fill=(255, 255, 255))
    draw.text((143, 72), header_tag, fill=accent, font=f_tag, anchor="mm")
    draw.text((36, 130), headline, fill=(255, 255, 255), font=f_head)
    draw.text((36, 198), subline, fill=(219, 234, 254), font=f_sub)

    # White summary card overlapping banner
    y = 258
    for title, desc, right_txt, badge_bg, badge_fg in cards:
        draw.rounded_rectangle([28, y, 608, y + 158], radius=28, fill=(255, 255, 255))
        draw.text((54, y + 34), title, fill=(25, 31, 40), font=f_card_t)
        draw.text((54, y + 80), desc, fill=(107, 118, 132), font=f_card_s)
        draw.rounded_rectangle([54, y + 114, 230, y + 144], radius=12, fill=badge_bg)
        draw.text((142, y + 129), right_txt, fill=badge_fg, font=f_badge, anchor="mm")
        y += 178

    # Bottom footer bar
    draw.rounded_rectangle([28, 956, 608, 1020], radius=22, fill=accent)
    draw.text((318, 988), "앱테크 정보통 · 매일 돈 버는 루틴 시작하기", fill=(255, 255, 255), font=f_sub, anchor="mm")

    img.save(path, format="PNG")
    print(f"✅ 스크린샷 생성 완료: {path} (636x1048 RGB)")


def generate_screenshots():
    draw_mock_screenshot(
        "screenshot_1.png",
        "2026 검증 18종",
        "시급 효율 높은 앱테크",
        "현금 출금 · 만보기 · 설문 한눈에 비교",
        (37, 99, 235),
        [
            ("토스 혜택 · 만보기", "하루 2분 · 1원부터 수수료 없이 출금", "월 3,500~9,000원", (236, 253, 245), (4, 120, 87)),
            ("모니모 (걷기·기상 챌린지)", "하루 1분 · 시급 효율 최상위권", "월 4,000~8,500원", (239, 246, 255), (29, 78, 216)),
            ("네이버페이 클릭 · 출석", "하루 3분 · 온·오프라인 즉시 결제", "월 4,000~10,000원", (236, 253, 245), (4, 120, 87)),
            ("엠브레인 패널파워", "고단가 리서치 설문 · 1만원 현금 출금", "월 8,000~25,000원", (245, 243, 255), (109, 40, 217)),
        ],
    )
    draw_mock_screenshot(
        "screenshot_2.png",
        "매일 출석 체크",
        "시간대별 나만의 루틴",
        "출근·점심·퇴근 3단계 원클릭 완료 & 연속 스트릭",
        (15, 23, 42),
        [
            ("출근 · 아침 루틴 (2/2 완료)", "토스 만보기 · 모니모 기상 인증 완료", "오늘 +480원 적립", (236, 253, 245), (4, 120, 87)),
            ("점심 · 짬짬이 루틴 (1/1 완료)", "네이버페이 클릭·출석 3분 완료", "연속 7일 달성 중", (254, 243, 199), (180, 83, 9)),
            ("퇴근 · 취침 전 루틴", "MY플레이스 영수증 · 손목닥터 8천보", "자정 전 체크 권장", (239, 246, 255), (29, 78, 216)),
            ("1초 추천 프리셋 4종", "직장인 6분 / 100% 현금 / 걷기 중복", "원클릭 루틴 적용", (243, 244, 246), (55, 65, 81)),
        ],
    )
    draw_mock_screenshot(
        "screenshot_3.png",
        "맞춤 수익 시뮬레이터",
        "하루 10분 투자하면?",
        "시간당 효율 최적화 조합 & 연간 누적 수익 계산",
        (5, 150, 105),
        [
            ("예상 월 평균 수익", "월 28,500원 · 연간 약 34.2만원 누적", "매달 커피 6잔 절약", (236, 253, 245), (4, 120, 87)),
            ("시급 환산 효율 분석", "하루 10분 투자 기준 시급 5,700원+", "S급 효율 4종 포함", (239, 246, 255), (29, 78, 216)),
            ("만보기 4중 동시 적립 팁", "1번 걷기로 토스·모니모·손목닥터 동시", "시크릿 4대 공략", (254, 243, 199), (180, 83, 9)),
            ("현실 팩트체크 제공", "캐시 환산비율·최소 출금 조건 투명 공개", "과장 없는 실전 정보", (243, 244, 246), (55, 65, 81)),
        ],
    )


if __name__ == "__main__":
    generate_logo()
    generate_screenshots()
