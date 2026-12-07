import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AppError, toErrorResponse } from "@/core/errors";

/**
 * API 契约层（docs/04）：
 * withApi —— Origin 同源校验 + 统一错误出口；
 * ok —— 成功响应；parseWith —— zod 校验（422 validation_failed）。
 * 管理端需求出现时扩展 withAdmin（ADMIN_TOKEN），不在 handler 内散写。
 */

type Handler = (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<NextResponse>;

export function withApi(handler: Handler): Handler {
  return async (req, ctx) => {
    try {
      // 同源校验：带 Origin 的写请求必须同源（CSRF 第一道闸）
      const origin = req.headers.get("origin");
      if (origin) {
        const allowed = new Set<string>([process.env.APP_URL ?? "", req.nextUrl.origin]);
        if (!allowed.has(origin)) {
          throw new AppError("Origin not allowed", 403, "origin_not_allowed");
        }
      }
      return await handler(req, ctx);
    } catch (err) {
      const { status, body } = toErrorResponse(err);
      return NextResponse.json(body, { status });
    }
  };
}

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data as object, { status });
}

/** zod 校验出口：失败 422 validation_failed */
export function parseWith<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new AppError("Validation failed", 422, "validation_failed");
  }
  return result.data;
}

export async function jsonBody(req: NextRequest): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new AppError("Invalid JSON body", 400, "invalid_body");
  }
}
