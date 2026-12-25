import { describe, expect, it, vi } from "vitest";
import { requestLog } from "../src/middleware/request-log.js";

function mockReqRes(headers: Record<string, string> = {}) {
  const req = {
    method: "GET",
    originalUrl: "/health",
    get: (name: string) => headers[name.toLowerCase()],
  } as never;
  const set = vi.fn();
  const on = vi.fn();
  const res = { set, on, statusCode: 200 } as never;
  return { req, res, set, on };
}

describe("requestLog", () => {
  it("generates a request id and echoes it on the response", () => {
    const { req, res, set } = mockReqRes();
    const next = vi.fn();
    requestLog(req, res, next);
    expect((req as { id?: string }).id).toMatch(/^[0-9a-f-]{36}$/);
    expect(set).toHaveBeenCalledWith(
      "X-Request-Id",
      (req as { id?: string }).id,
    );
    expect(next).toHaveBeenCalledOnce();
  });

  it("honours a sane incoming X-Request-Id", () => {
    const { req, res } = mockReqRes({ "x-request-id": "abc-123_XYZ" });
    requestLog(req, res, vi.fn());
    expect((req as { id?: string }).id).toBe("abc-123_XYZ");
  });

  it("replaces an unsafe incoming X-Request-Id", () => {
    const { req, res } = mockReqRes({ "x-request-id": "bad id\ninjected" });
    requestLog(req, res, vi.fn());
    expect((req as { id?: string }).id).not.toBe("bad id\ninjected");
    expect((req as { id?: string }).id).toMatch(/^[0-9a-f-]{36}$/);
  });
});
