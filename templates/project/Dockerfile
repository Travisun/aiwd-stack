# ============================================================
# __PROJECT_NAME__ 生产镜像（多阶段：deps → build → runner）
# AIWD Stack 标准：node:24-alpine、非 root app 用户、
# runner 拷贝面按「运行期 import 图完整性」显式枚举、next start 启动。
# ============================================================

FROM node:24-alpine AS deps
WORKDIR /app
RUN npm install -g pnpm@12.3.4
# 先拷依赖清单与 pnpm 配置（workspace 构建白名单），最大化层缓存
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM node:24-alpine AS build
WORKDIR /app
RUN npm install -g pnpm@12.3.4
COPY --from=deps /app/node_modules ./node_modules
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json next.config.ts postcss.config.mjs drizzle.config.ts ./
COPY src ./src
COPY drizzle ./drizzle
COPY public ./public
ENV NEXT_TELEMETRY_DISABLED=1
# APP_VERSION 由 deploy-remote.sh 从 git describe 派生注入
ARG APP_VERSION=dev
ENV APP_VERSION=$APP_VERSION
RUN pnpm build

FROM node:24-alpine AS runner
WORKDIR /app
RUN npm install -g pnpm@12.3.4 \
  && addgroup -S app && adduser -S app -G app
ENV NODE_ENV=production \
  NEXT_TELEMETRY_DISABLED=1 \
  PORT=__PORT__
# 运行期 import 图显式枚举：子集拷贝随依赖演进漂移会断裂；
# 若有运行期 fs 读取的数据目录（如 src/content），必须在此显式 COPY，勿漏
COPY --from=build --chown=app:app /app/.next ./.next
COPY --from=build --chown=app:app /app/public ./public
COPY --from=build --chown=app:app /app/node_modules ./node_modules
COPY --from=build --chown=app:app /app/drizzle ./drizzle
COPY --from=build --chown=app:app /app/src/db ./src/db
COPY --from=build --chown=app:app /app/tsconfig.json /app/next.config.ts /app/drizzle.config.ts /app/postcss.config.mjs ./
COPY --from=build --chown=app:app /app/package.json ./package.json
USER app
EXPOSE __PORT__
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||__PORT__)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["pnpm", "start"]
