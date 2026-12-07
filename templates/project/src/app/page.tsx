import Link from "next/link";

/**
 * 首页（RSC 骨架）。首屏数据服务端查（lib/<domain>/queries.ts，server-only），
 * 以 props 下发 DTO —— docs/05 铁律 2。
 */
export default function HomePage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="mx-auto max-w-2xl px-6 py-24">
        <h1 className="text-3xl font-semibold tracking-tight">__PROJECT_NAME__</h1>
        <p className="mt-3 text-muted-foreground">
          AIWD Stack 脚手架就绪。从这里开始：改 AGENTS.md → 定 schema → 定领域模块 → 定 API → 定 UI token。
        </p>
        <div className="mt-8 flex gap-4">
          <Link href="/api/health" className="text-primary underline underline-offset-4">
            /api/health
          </Link>
        </div>
      </section>
    </main>
  );
}
