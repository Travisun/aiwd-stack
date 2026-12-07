import { describe, it, expect } from "vitest";
import { AppError, toErrorResponse } from "./errors";

describe("errors 契约", () => {
  it("AppError 序列化为 {error, code}", () => {
    const { status, body } = toErrorResponse(new AppError("bad input", 400, "invalid_url"));
    expect(status).toBe(400);
    expect(body).toEqual({ error: "bad input", code: "invalid_url" });
  });

  it("未知错误不泄漏内部细节", () => {
    const { status, body } = toErrorResponse(new Error("secret internal detail"));
    expect(status).toBe(500);
    expect(body).toEqual({ error: "Internal server error", code: "internal_error" });
  });
});
