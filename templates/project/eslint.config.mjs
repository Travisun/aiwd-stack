import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // agent 并行工作区（AGENTS.md「并行会话 Git 协作」约定位置）与本地 AI 工具状态
    ".worktrees/**",
    ".next-diag/**",
    ".next-test/**",
    ".next-dev/**",
  ]),
  {
    rules: {
      // "_前缀 = 有意保留的占位参数"
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // 前端数据流守卫（docs/frontend-architecture.md 铁律 1）：
    // 浏览器侧组件/页面禁止直接 fetch —— 读取用 TanStack Query
    // （apiQueryOptions + useQuery），请求用 @/lib/client/api。
    files: ["src/components/**/*.{ts,tsx}", "src/app/**/*.{ts,tsx}"],
    ignores: ["src/app/api/**/*.ts"],
    rules: {
      "no-restricted-globals": [
        "error",
        {
          name: "fetch",
          message:
            "禁止直接 fetch：读取用 useQuery(apiQueryOptions(...))，请求用 @/lib/client/api 的 postJson/requestSafe 系列",
        },
      ],
    },
  },
]);

export default eslintConfig;
