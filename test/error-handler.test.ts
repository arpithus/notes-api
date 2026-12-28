import { describe, expect, it, vi } from "vitest";
import { errorHandler } from "../src/middleware/error-handler.js";

function mockRes(headersSent = false) {
  const res = {
    headersSent,
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  return res;
}

describe("errorHandler", () => {
  it("answers a malformed-JSON SyntaxError with 400 JSON", () => {
    const res = mockRes();
    errorHandler(new SyntaxError("Unexpected token"), {} as never, res as never, vi.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: "Malformed JSON body" });
  });

  it("keeps a numeric 4xx status from the error", () => {
    const res = mockRes();
    const err = Object.assign(new Error("too large"), { status: 413 });
    errorHandler(err, {} as never, res as never, vi.fn());
    expect(res.status).toHaveBeenCalledWith(413);
  });

  it("answers unknown errors with a generic 500 and logs the real one", () => {
    const res = mockRes();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    errorHandler(new Error("db password is hunter2"), {} as never, res as never, vi.fn());
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: "Internal server error" });
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it("delegates to next when headers are already sent", () => {
    const res = mockRes(true);
    const next = vi.fn();
    const err = new Error("late failure");
    errorHandler(err, {} as never, res as never, next);
    expect(next).toHaveBeenCalledWith(err);
    expect(res.status).not.toHaveBeenCalled();
  });
});
