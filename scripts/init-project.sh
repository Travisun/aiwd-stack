#!/usr/bin/env bash
# AIWD Stack 脚手架：从 templates/project 创建新项目。
# 用法：./scripts/init-project.sh <project-name> <target-path> [dev-port]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STACK_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

PROJECT_NAME="${1:?usage: init-project.sh <project-name> <target-path> [dev-port]}"
TARGET_PATH="${2:?usage: init-project.sh <project-name> <target-path> [dev-port]}"
DEV_PORT="${3:-3000}"

if [[ -e "${TARGET_PATH}" ]]; then
  echo "[init] ERROR: target path already exists: ${TARGET_PATH}" >&2
  exit 1
fi

echo "[init] creating ${PROJECT_NAME} at ${TARGET_PATH} (dev port ${DEV_PORT})"
mkdir -p "${TARGET_PATH}"
cp -R "${STACK_ROOT}/templates/project/." "${TARGET_PATH}/"

# 占位符替换（单一事实源：端口/项目名三处同步由模板保证）
if command -v sed >/dev/null 2>&1; then
  if sed --version >/dev/null 2>&1; then SED_INPLACE=(sed -i); else SED_INPLACE=(sed -i ""); fi
  find "${TARGET_PATH}" -type f \( -name "*.json" -o -name "*.ts" -o -name "*.tsx" -o -name "*.yml" -o -name "*.yaml" -o -name "*.md" -o -name "Dockerfile" -o -name ".env.example" \) -print0 |
    while IFS= read -r -d '' f; do
      "${SED_INPLACE[@]}" "s/__PROJECT_NAME__/${PROJECT_NAME}/g; s/__PORT__/${DEV_PORT}/g" "${f}"
    done
else
  echo "[init] ERROR: sed not found" >&2
  exit 1
fi

chmod +x "${TARGET_PATH}/scripts/deploy-remote.sh"

# 创建本地 .env（.env.example 即默认可用的本地值；生产另行覆盖）
if [[ ! -f "${TARGET_PATH}/.env" ]]; then
  cp "${TARGET_PATH}/.env.example" "${TARGET_PATH}/.env"
  echo "[init] created .env from .env.example (local defaults)"
fi

# 生成 lockfile：Dockerfile 的 COPY pnpm-lock.yaml 与 --frozen-lockfile 依赖它
# （没有 lockfile 的 docker build 必失败 —— 单一事实源：依赖图一旦定下即入库）
cd "${TARGET_PATH}"
if command -v pnpm >/dev/null 2>&1; then
  echo "[init] running pnpm install (generates pnpm-lock.yaml)…"
  pnpm install
  # 生成初始迁移（db:migrate 依赖 drizzle/meta/_journal.json，缺它必失败）
  echo "[init] generating initial drizzle migration…"
  pnpm db:generate
else
  echo "[init] WARNING: pnpm not found — run 'pnpm install && pnpm db:generate' manually" >&2
  echo "[init] WARNING: (Dockerfile requires pnpm-lock.yaml; db:migrate requires drizzle/ initial migration)" >&2
fi

# git 初始化 + 首次提交（模板原样入库，方便 diff 追溯范式变更）
git init -q
git add -A
git commit -qm "chore: scaffold ${PROJECT_NAME} from AIWD Stack

- 分层骨架 app → lib → core → db（docs/01）
- 队列门面 + 领域事件总线（core/queue,events,sinks,workers）
- API 契约层（withApi/ok/parseWith + 统一 {error,code} 出口）
- 安全默认（IP 桶限流 / 安全响应头 / 回环绑定 / HSTS 条件下发）
- SEO/GEO 基线（robots.ts / sitemap.ts / metadata 单源）
- Docker 三形态 + migrate one-shot + healthcheck
- AGENTS.md 总纲（唯一事实源）+ docs 领域文档模板"

echo ""
echo "[init] done. Next steps:"
echo "  cd ${TARGET_PATH}"
echo "  docker compose up -d      # PostgreSQL @127.0.0.1:5434"
echo "  pnpm install"
echo "  cp .env.example .env"
echo "  pnpm db:migrate"
echo "  pnpm dev                  # http://localhost:${DEV_PORT}"
echo ""
echo "  ⚠ .env.production 填正式域名 APP_URL（构建期兜底，防预渲染 localhost 污染，docs/08 §4）"
echo ""
echo "  Then customize (first week): AGENTS.md → schema → domain lib → API → UI tokens"
echo "  See ${STACK_ROOT}/docs/12-scaffold.md"
