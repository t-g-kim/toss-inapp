#!/bin/zsh
# 더블클릭하면 퀴즈 정답을 지금 다시 수집합니다.
cd "$(dirname "$0")"
/opt/homebrew/bin/node collect.mjs
echo ""
echo "완료! 대시보드를 새로고침하세요. (이 창은 닫아도 됩니다)"
