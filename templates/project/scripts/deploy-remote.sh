#!/usr/bin/env bash
# 远程部署脚本（AIWD Stack 标准）：APP_VERSION 从 git describe 派生，
# 唯一事实源 = git tag。用法：scripts/deploy-remote.sh <ssh-alias> <remote-repo-path>
set -euo pipefail

REMOTE_ALIAS="${1:?usage: deploy-remote.sh <ssh-alias> <remote-path>}"
REMOTE_PATH="${2:?usage: deploy-remote.sh <ssh-alias> <remote-path>}"

APP_VERSION="$(git describe --tags --always)"
echo "[deploy] APP_VERSION=${APP_VERSION}"

echo "[deploy] pushing code to ${REMOTE_ALIAS}:${REMOTE_PATH}"
git push "${REMOTE_ALIAS}":main HEAD:main

echo "[deploy] building and starting remote stack"
ssh "${REMOTE_ALIAS}" "cd ${REMOTE_PATH} && \
  APP_VERSION=${APP_VERSION} docker compose -f docker-compose.prod.yml build && \
  APP_VERSION=${APP_VERSION} docker compose -f docker-compose.prod.yml up -d"

echo "[deploy] health check"
for i in $(seq 1 12); do
  if ssh "${REMOTE_ALIAS}" "curl -fsS http://127.0.0.1:${APP_PORT:-3000}/api/health" ; then
    echo "[deploy] healthy — version ${APP_VERSION} deployed"
    exit 0
  fi
  echo "[deploy] waiting for health (${i}/12)…"
  sleep 5
done
echo "[deploy] FAILED: health check did not pass" >&2
exit 1
