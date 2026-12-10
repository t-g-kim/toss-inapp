# 앱테크 대시보드

개인용 앱테크 정보 페이지. `index.html`을 브라우저로 열어서 사용한다.

## 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 대시보드 (퀴즈 정답 · 데일리 체크리스트 · 수익 기록/차트) |
| `collect.mjs` | 퀴즈 정답 수집기 (위키트리 뉴스 사이트맵 → 오늘/어제 정답 기사 파싱) |
| `data.js` | 수집 결과 (자동 생성, 직접 수정하지 말 것) |
| `refresh.command` | 더블클릭하면 지금 즉시 재수집 |
| `com.tgkim.apptech.collect.plist` | launchd 등록용 (설치본은 `~/Library/LaunchAgents/`) |
| `collect.log` | 수집 로그 |

## 자동 갱신

launchd가 매일 **07:30 / 12:00 / 18:00** + 로그인 시 1회 `collect.mjs`를 실행한다.

```sh
# 상태 확인
launchctl list | grep apptech
# 해제
launchctl bootout gui/$(id -u)/com.tgkim.apptech.collect
# 재등록
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.tgkim.apptech.collect.plist
```

## 데이터 저장

- 체크리스트 항목/완료 상태, 수익 기록은 모두 브라우저 **localStorage**에 저장된다
  (같은 브라우저로 열어야 유지됨). 체크 상태는 날짜가 바뀌면 자동 리셋.
- 수집 대상 퀴즈를 바꾸려면 `collect.mjs`의 `QUIZZES` 배열을 수정.

## 출처·주의

- 퀴즈 정답 출처: 위키트리(wikitree.co.kr) 기사. 개인 비상업 용도로만 사용하고
  대시보드는 각 정답에 출처 링크를 표시한다.
- 문제/정답은 운영사가 수시로 바꾸므로 입력 전 앱에서 확인할 것.
