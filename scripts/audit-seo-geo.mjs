#!/usr/bin/env node
/**
 * AIWD Stack · 每页 SEO/GEO 标准化审计（docs/07 §3，checklists/seo-geo-per-page.md）
 * 用法：node scripts/audit-seo-geo.mjs <base-url> [--json]
 * 逐页抓取并输出 pass/warn/fail + 记分；任何 fail 退出码 1（CI 可挂门禁）。
 */
import { URL } from "node:url";

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  console.error("[audit] 需要 playwright：在目标项目内运行（pnpm dlx playwright install chromium），");
  console.error("[audit] 或先在本仓库执行 `npm i playwright` 后重试。");
  process.exit(2);
}

const args = process.argv.slice(2);
const baseUrl = args.find((a) => !a.startsWith("--"));
const asJson = args.includes("--json");

if (!baseUrl) {
  console.error("usage: node scripts/audit-seo-geo.mjs <base-url> [--json]");
  process.exit(2);
}

const OUT = 15000;
const results = [];
let totalPass = 0, totalWarn = 0, totalFail = 0, totalNa = 0;

function add(page, id, level, detail) {
  results.push({ page, id, level, detail });
  if (level === "pass") totalPass++;
  else if (level === "warn") totalWarn++;
  else if (level === "fail") totalFail++;
  else totalNa++;
}

const statusOk = (s) => s >= 200 && s < 300;

async function auditPage(browser, pageUrl, depth = 0) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const label = new URL(pageUrl).pathname + new URL(pageUrl).search;
  try {
    const res = await page.goto(pageUrl, { waitUntil: "domcontentloaded", timeout: OUT });
    const status = res?.status() ?? 0;
    const finalUrl = page.url();
    // A1 状态码与重定向
    if (!statusOk(status)) add(label, "A1", "fail", `status ${status}`);
    else if (finalUrl !== pageUrl) add(label, "A1", "warn", `redirected to ${finalUrl}`);
    else add(label, "A1", "pass", `status ${status}`);

    const html = await page.content();
    const meta = await page.evaluate(() => {
      const q = (sel) => document.querySelector(sel);
      const all = (sel) => [...document.querySelectorAll(sel)];
      return {
        title: document.title,
        titleLen: document.title.length,
        description: q('meta[name="description"]')?.content ?? null,
        descLen: q('meta[name="description"]')?.content?.length ?? 0,
        robots: q('meta[name="robots"]')?.content ?? null,
        canonical: q('link[rel="canonical"]')?.href ?? null,
        h1Count: all("h1").length,
        headings: all("h1,h2,h3,h4,h5,h6").map((h) => Number(h.tagName[1])),
        imgNoAlt: all("img").filter((i) => !i.hasAttribute("alt")).length,
        imgTotal: all("img").length,
        lang: document.documentElement.lang || null,
        charset: document.characterSet,
        ogTitle: q('meta[property="og:title"]')?.content ?? null,
        ogImage: q('meta[property="og:image"]')?.content ?? null,
        ogUrl: q('meta[property="og:url"]')?.content ?? null,
        twitterCard: q('meta[name="twitter:card"]')?.content ?? null,
        jsonld: all('script[type="application/ld+json"]').length,
        viewport: !!q('meta[name="viewport"]'),
        textLen: (document.body?.innerText ?? "").trim().split(/\s+/).filter(Boolean).length,
        wordCountZh: (document.body?.innerText ?? "").replace(/\s/g, "").length,
      };
    });

    // B 元数据与内容
    if (meta.titleLen >= 10 && meta.titleLen <= 65) add(label, "B1", "pass", `title ${meta.titleLen}c`);
    else if (meta.titleLen === 0) add(label, "B1", "fail", "title missing");
    else add(label, "B1", "warn", `title length ${meta.titleLen} outside 10-65`);

    if (meta.descLen === 0) add(label, "B2", "fail", "meta description missing");
    else if (meta.descLen >= 50 && meta.descLen <= 160) add(label, "B2", "pass", `description ${meta.descLen}c`);
    else add(label, "B2", "warn", `description length ${meta.descLen} outside 50-160`);

    if (meta.h1Count === 1) add(label, "B3", "pass", "exactly one h1");
    else add(label, "B3", "warn", `${meta.h1Count} h1 elements`);

    const jump = meta.headings.some((h, i) => i > 0 && h - meta.headings[i - 1] > 1);
    add(label, "B4", jump ? "warn" : "pass", jump ? "heading level jump detected" : "no heading jump");

    if (meta.imgTotal === 0) add(label, "B5", "na", "no images");
    else {
      const cov = 1 - meta.imgNoAlt / meta.imgTotal;
      add(label, "B5", cov >= 1 ? "pass" : cov >= 0.9 ? "warn" : "fail", `alt coverage ${(cov * 100).toFixed(0)}%`);
    }

    add(label, "B6", meta.lang && meta.charset ? "pass" : "fail", `lang=${meta.lang} charset=${meta.charset}`);

    // C 社交与结构化
    add(label, "C1", meta.ogTitle && meta.ogImage && meta.ogUrl ? "pass" : "warn", "OG completeness");
    add(label, "C2", meta.twitterCard ? "pass" : "warn", `twitter:card=${meta.twitterCard ?? "missing"}`);
    if (meta.jsonld > 0) {
      const ldOk = await page.evaluate(() =>
        [...document.querySelectorAll('script[type="application/ld+json"]')].every((s) => {
          try { JSON.parse(s.textContent); return true; } catch { return false; }
        }),
      );
      add(label, "C3", ldOk ? "pass" : "warn", `${meta.jsonld} JSON-LD blocks, parse ${ldOk ? "ok" : "failed"}`);
    } else add(label, "C3", "warn", "no JSON-LD");

    // A2/A3
    const noindex = meta.robots?.toLowerCase().includes("noindex");
    add(label, "A2", noindex ? "fail" : "pass", `robots meta=${meta.robots ?? "(none)"}`);
    if (meta.canonical) {
      const selfRef = new URL(meta.canonical).href === new URL(finalUrl).href;
      add(label, "A3", selfRef ? "pass" : "warn", `canonical=${meta.canonical}${selfRef ? "" : " (not self-referencing)"}`);
    } else add(label, "A3", "fail", "canonical missing");

    // A5 URL 结构
    const u = new URL(finalUrl);
    const urlIssues = [
      u.pathname !== u.pathname.toLowerCase() && "uppercase in path",
      /session|sid=/i.test(u.search) && "session id in query",
      u.searchParams.size >= 4 && `${u.searchParams.size} query params`,
      u.pathname.length >= 120 && "path >= 120c",
    ].filter(Boolean);
    add(label, "A5", urlIssues.length ? "warn" : "pass", urlIssues.join("; ") || "url structure ok");

    // D5 可引用性（正文量）
    const words = meta.textLen + meta.wordCountZh;
    add(label, "D5", words >= 80 ? "pass" : "warn", `~${words} words visible text`);

    // E1 viewport
    add(label, "E1", meta.viewport ? "pass" : "fail", "viewport");

    // 递归抓同源内部链接（首页深 1 层，采样前 8 个）
    if (depth === 0 && statusOk(status)) {
      const links = await page.evaluate(() =>
        [...document.querySelectorAll("a[href]")]
          .map((a) => a.href)
          .filter((h) => { try { const x = new URL(h); return x.origin === location.origin && !h.includes("#") && !x.pathname.startsWith("/api/"); } catch { return false; } })
          .slice(0, 8),
      );
      for (const l of [...new Set(links)]) await auditPage(browser, l, depth + 1);
    }
  } catch (err) {
    add(label, "A1", "fail", `fetch error: ${String(err.message ?? err)}`);
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch();
try {
  await auditPage(browser, baseUrl);
} finally {
  await browser.close();
}

const score = (totalPass + totalWarn * 0.5) / (totalPass + totalWarn + totalFail || 1);

if (asJson) {
  console.log(JSON.stringify({ baseUrl, score, totals: { pass: totalPass, warn: totalWarn, fail: totalFail, na: totalNa }, results }, null, 2));
} else {
  for (const r of results) console.log(`[${r.level.toUpperCase().padEnd(4)}] ${r.page} ${r.id} — ${r.detail}`);
  console.log(`\nscore: ${(score * 100).toFixed(1)}  (pass ${totalPass} / warn ${totalWarn} / fail ${totalFail} / na ${totalNa})`);
  console.log(totalFail === 0 ? "AUDIT PASS" : `AUDIT FAIL: ${totalFail} failing item(s) must be fixed before delivery`);
}

process.exit(totalFail === 0 ? 0 : 1);
