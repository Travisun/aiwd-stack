"use client";

/**
 * 唯一浏览器 fetch 传输层（ESLint 守卫组件内禁止裸 fetch）。
 * 错误契约：ApiClientError(message, status, code)，code 映射 i18n 文案。
 */

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

async function parseResponse<T>(res: Response, schema: { parse: (data: unknown) => T }): Promise<T> {
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new ApiClientError("Invalid response body", res.status, "invalid_response");
  }
  if (!res.ok) {
    const err = body as { error?: string; code?: string };
    throw new ApiClientError(err.error ?? "Request failed", res.status, err.code ?? "unknown");
  }
  return schema.parse(body);
}

export async function getJson<T>(url: string, schema: { parse: (data: unknown) => T }): Promise<T> {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  return parseResponse(res, schema);
}

export async function postJson<T>(
  url: string,
  payload: unknown,
  schema: { parse: (data: unknown) => T },
): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(payload),
  });
  return parseResponse(res, schema);
}
