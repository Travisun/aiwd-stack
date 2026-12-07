/**
 * 进程引导（Next.js instrumentation 约定入口）：
 * 仅在 Node.js runtime 且 server 侧执行一次；startWorkers 每进程幂等。
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { startWorkers } = await import("./core/workers");
  await startWorkers();
}
