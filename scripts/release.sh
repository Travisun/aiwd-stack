#!/usr/bin/env bash
# AIWD Stack · 版本化发版（docs/08 §5，tag 即发布审计日志）。
# 用法：./scripts/release.sh <version>   （例：1.2.0；tag 文案交互式输入，分类详录变动）
# 前置：四件套必须已全绿（本脚本只做提示与复核 tag 规范，四件套由 CI/人工执行）。
set -euo pipefail

VERSION="${1:?usage: release.sh <version>  (semver, 例 1.2.0)}"

if ! [[ "${VERSION}" =~ ^[0-9]+\.[0-9]+\.[0-9]+([-.][0-9A-Za-z.-]+)?$ ]]; then
  echo "[release] ERROR: not a valid semver: ${VERSION}" >&2
  exit 1
fi

BRANCH="$(git rev-parse --abbrev-ref HEAD)"
if [[ "${BRANCH}" != "main" ]]; then
  echo "[release] ERROR: 必须在 main 分支打发版 tag（当前 ${BRANCH}）" >&2
  exit 1
fi

# 未提交变更检查
if [[ -n "$(git status --porcelain)" ]]; then
  echo "[release] ERROR: 工作区有未提交变更，先 commit（任务边界提交纪律）" >&2
  exit 1
fi

echo "[release] version: v${VERSION}"
echo "[release] 现在输入 tag 文案（发布审计日志，分类详录全部变动，禁止裸 tag）。"
echo "[release] 以单独一行 END 结束输入："
MESSAGE="$(python3 -c 'import sys
lines=[]
for line in sys.stdin:
    if line.rstrip("\n")=="END": break
    lines.append(line)
print("".join(lines), end="")')"

echo "[release] four gates reminder: pnpm lint && pnpm tsc --noEmit && pnpm test && pnpm build"
read -r -p "[release] 四件套已全绿并已 commit/tag 前置确认？(yes/no) " CONFIRM
if [[ "${CONFIRM}" != "yes" ]]; then
  echo "[release] aborted." >&2
  exit 1
fi

git tag -a "v${VERSION}" -m "${MESSAGE}"
echo "[release] tag v${VERSION} created. push with: git push origin main --follow-tags"
