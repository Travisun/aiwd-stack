import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/shell/theme-toggle";

/**
 * 首页（RSC 骨架 + 设计系统示范）。
 * 首屏数据服务端查（lib/<domain>/queries.ts，server-only），以 props 下发 DTO —— docs/05 铁律 2。
 * 本页示范默认设计系统「暖纸感编辑风」的核心组件用法。
 */
export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* hero 装饰层：点阵 + 渐变光斑（reduced-motion 下自动静止） */}
      <div className="dot-grid pointer-events-none absolute inset-x-0 top-0 h-64 text-border" aria-hidden />
      <div
        className="glow-orb animate-drift-a pointer-events-none absolute -top-32 right-0 h-96 w-96 opacity-60 dark:opacity-25"
        aria-hidden
      />

      <header className="relative z-10 mx-auto flex max-w-4xl items-center justify-between px-6 pt-6">
        <span className="text-sm font-semibold tracking-tight">__PROJECT_NAME__</span>
        <ThemeToggle />
      </header>

      <section className="relative z-10 mx-auto max-w-4xl px-6 pb-24 pt-16">
        <Badge variant="accent" className="animate-micro-fade">
          AIWD Stack · 暖纸感编辑风
        </Badge>
        <h1 className="animate-micro-fade mt-4 text-4xl font-semibold tracking-tight">
          __PROJECT_NAME__
        </h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          AIWD Stack 脚手架就绪。改 AGENTS.md → 定 schema → 定领域模块 → 定 API →
          换 token 定制你的主题。下方组件即默认设计系统。
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/api/health">
              健康探针 <ArrowRight />
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="https://github.com/Travisun/aiwd-stack">范式文档</Link>
          </Button>
        </div>

        <div className="mt-16 grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="tabular-nums-mono text-2xl">四件套</CardTitle>
              <CardDescription>lint · tsc · vitest · build</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant="success">全绿方可发布</Badge>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="tabular-nums-mono text-2xl">分层</CardTitle>
              <CardDescription>app → lib → core → db</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant="warning">单向依赖</Badge>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="tabular-nums-mono text-2xl">队列事件</CardTitle>
              <CardDescription>pg-boss + 领域事件总线</CardDescription>
            </CardHeader>
            <CardContent>
              <Badge variant="destructive">幂等消费</Badge>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}
