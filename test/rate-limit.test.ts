import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NextFunction, Request, Response } from "express";
import { rateLimit } from "../src/middleware/rate-limit.js";

function mockExchange(ip: string) {
  const req = { ip } as Request;
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    set(name: string, value: string) {
      this.headers[name] = value;
      return this;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
  const next = vi.fn() as NextFunction;
  return { req, res: res as unknown as Response & typeof res, next };
}

describe("rateLimit middleware", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-24T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("calls next() for requests under the limit", () => {
    const limiter = rateLimit({ windowMs: 60_000, max: 2 });
    const { req, res, next } = mockExchange("203.0.113.1");

    limiter(req, res, next);
    limiter(req, res, next);

    expect(next).toHaveBeenCalledTimes(2);
    expect(res.statusCode).toBe(200);
  });

  it("responds 429 with Retry-After over the limit and does not call next()", () => {
    const limiter = rateLimit({ windowMs: 60_000, max: 1 });
    const { req, res, next } = mockExchange("203.0.113.1");

    limiter(req, res, next);
    limiter(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.statusCode).toBe(429);
    expect(res.body).toEqual({
      error: "Too many requests, try again later",
    });
    expect(res.headers["Retry-After"]).toBe("60");
  });

  it("tracks different IPs in separate buckets", () => {
    const limiter = rateLimit({ windowMs: 60_000, max: 1 });
    const first = mockExchange("203.0.113.1");
    const second = mockExchange("203.0.113.2");

    limiter(first.req, first.res, first.next);
    limiter(first.req, first.res, first.next);
    limiter(second.req, second.res, second.next);

    expect(first.res.statusCode).toBe(429);
    expect(second.next).toHaveBeenCalledTimes(1);
    expect(second.res.statusCode).toBe(200);
  });

  it("resets the bucket after the window expires", () => {
    const limiter = rateLimit({ windowMs: 60_000, max: 1 });
    const { req, res, next } = mockExchange("203.0.113.1");

    limiter(req, res, next);
    limiter(req, res, next);
    expect(res.statusCode).toBe(429);

    vi.advanceTimersByTime(60_001);
    const afterWindow = mockExchange("203.0.113.1");
    limiter(afterWindow.req, afterWindow.res, afterWindow.next);

    expect(afterWindow.next).toHaveBeenCalledTimes(1);
    expect(afterWindow.res.statusCode).toBe(200);
  });
});
