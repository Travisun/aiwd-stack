#!/usr/bin/env node
/**
 * AIWD Stack · Apple Design UI 审计（docs/11，checklists/apple-design-audit.md）
 * 静态扫描 src/ 反模式。用法：node scripts/audit-ui-apple.mjs <src-dir> [--json]
 * 覆盖：token 纪律（硬编码色值）、reduced-motion、aria、alert/confirm、
 *       阴影滥用、圆角档位、数字等宽。人工四象限走查仍不可替代。
 */
import { readdirSync, statSync, readFileSync } from "node:fs";
import { join, extname } from "node:path";

const args = process.argv.slice(2);
const srcDir = args.find((a) => !a.startsWith("--")) ?? "src";
const asJson = args.includes("--json");

const CODE_EXTS = new Set([".ts", ".tsx", ".css"]);
const SKIP_DIRS = new Set(["node_modules", ".next", ".worktrees", "dist", "out"]);

const findings = [];
let scanned = 0;

function push(level, rule, loc, msg) {
  findings.push({ level, rule, loc, msg });
}

function auditCssFile(p, lines) {
  const whole = lines.join("\n");
  if (whole.includes("@keyframes") && !whole.includes("prefers-reduced-motion")) {
    push("fail", "D3", p, "CSS 含 @keyframes 但无 prefers-reduced-motion 防护（docs/11 Deference）");
  }
}

function auditLine(p, line, ln, context) {
  const loc = `${p}:${ln}`;
  const isTsx = extname(p) === ".tsx" || extname(p) === ".ts";
  // globals.css 是 token 单源（圆角/阴影/色值的定义源头），豁免 D1/D2/D4 反模式检查；
  // 其他自定义 CSS 仍受约束。D3（keyframes 无 reduced-motion 防护）对所有 CSS 生效。
  const isTokenLayer = p.endsWith("globals.css");

  // D4/C4 token 纪律：TSX 中硬编码 hex / rgb 颜色（token 层 globals.css 豁免）
  if (isTsx) {
    if (/#[0-9a-fA-F]{3,8}\b/.test(line) && !/\/\/|https?:/.test(line)) {
      push("fail", "D4", loc, "硬编码 hex 色值（应消费 token）");
    } else if (/rgba?\(\s*\d/.test(line)) {
      push("warn", "D4", loc, "rgba() 硬编码（应消费 token / oklch alpha）");
    }
  }

  // D2 圆角档位：非 token 圆角（CSS 语法与 TSX 内联 camelCase 都查；token 层豁免）
  if (!isTokenLayer && (/border-radius:\s*\d/.test(line) || (isTsx && /borderRadius:\s*\d/.test(line)))) {
    push("warn", "D2", loc, "border-radius 硬编码（应用 --radius 档位）");
  }

  // D1 阴影纪律：自定义 box-shadow（应走 --shadow-float，仅浮层；token 层豁免）
  if (!isTokenLayer && /box-shadow:/.test(line) && !/var\(--shadow/.test(line)) {
    push("warn", "D1", loc, "自定义 box-shadow（浮层才允许，且应走 token）");
  }
  if (isTsx && /boxShadow:\s*["'`]/.test(line) && !/shadow-float/.test(line)) {
    push("warn", "D1", loc, "内联 boxShadow（浮层才允许，且应走 token）");
  }

  // P4 原生对话框反模式
  if (/window\.alert\(|window\.confirm\(|window\.prompt\(/.test(line)) {
    push("fail", "P4", loc, "原生 alert/confirm/prompt（应用设计过的空态/确认对话框）");
  }

  // P5 aria：跨行扫描 JSX button 块（简化启发式：同块 4 行内无 aria 且无可见文本）
  if (isTsx && /<button\b/.test(line)) {
    const block = context.join("\n");
    const hasAria = /aria-label|aria-labelledby/.test(block);
    const hasText = />[^<>{}\s]/.test(block.replace(/<[^>]*>/g, ">"));
    const closes = /<\/button>/.test(block);
    if (closes && !hasAria && !hasText) {
      push("warn", "P5", loc, "疑似纯图标 button 缺 aria-label（docs/11 P5）");
    }
  }

  // C2 数字等宽（启发式：toLocaleString/toFixed 附近无 tabular）
  if (/toLocaleString\(|toFixed\(/.test(line) && !/tabular/.test(context.join(""))) {
    push("warn", "C2", loc, "数字展示建议套 tabular-nums-mono（docs/11 Clarity）");
  }
}

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (!SKIP_DIRS.has(entry)) walk(p);
      continue;
    }
    if (!CODE_EXTS.has(extname(p))) continue;
    scanned++;
    const lines = readFileSync(p, "utf8").split("\n");
    if (extname(p) === ".css") auditCssFile(p, lines);

    lines.forEach((line, i) => {
      const context = lines.slice(Math.max(0, i - 2), i + 4);
      auditLine(p, line, i + 1, context);
    });
  }
}

walk(srcDir);

const fails = findings.filter((f) => f.level === "fail");
const warns = findings.filter((f) => f.level === "warn");

if (asJson) {
  console.log(JSON.stringify({ srcDir, scanned, totals: { fail: fails.length, warn: warns.length }, findings }, null, 2));
} else {
  for (const f of findings) console.log(`[${f.level.toUpperCase().padEnd(4)}] ${f.rule} ${f.loc} — ${f.msg}`);
  console.log(`\nscanned ${scanned} files · fail ${fails.length} · warn ${warns.length}`);
  console.log(
    fails.length === 0
      ? "AUDIT PASS（静态项全过；人工四象限走查见 checklists/apple-design-audit.md）"
      : `AUDIT FAIL: ${fails.length} 个阻断项`,
  );
}

process.exit(fails.length === 0 ? 0 : 1);
