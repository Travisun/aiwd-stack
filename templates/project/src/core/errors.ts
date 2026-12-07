/**
 * 统一错误契约（{error, code}）：
 * 业务错误一律 throw AppError(message, status, code)，由 withApi 捕获序列化。
 * 禁止各路由自造错误形状 —— docs/04 契约纪律。
 */

export class AppError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status = 500, code = "internal_error") {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
  }
}

export function toErrorResponse(err: unknown): { status: number; body: { error: string; code: string } } {
  if (err instanceof AppError) {
    return { status: err.status, body: { error: err.message, code: err.code } };
  }
  // 未知错误不泄漏内部细节
  console.error("[unhandled]", err);
  return { status: 500, body: { error: "Internal server error", code: "internal_error" } };
}
