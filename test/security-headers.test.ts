import { describe, expect, it, vi } from "vitest";
import { securityHeaders } from "../src/middleware/security-headers.js";

describe("securityHeaders", () => {
  it("sets the API security headers and calls next", () => {
    const set = vi.fn();
    const next = vi.fn();
    securityHeaders({} as never, { set } as never, next);
    expect(set).toHaveBeenCalledWith("X-Content-Type-Options", "nosniff");
    expect(set).toHaveBeenCalledWith("X-Frame-Options", "DENY");
    expect(set).toHaveBeenCalledWith(
      "Content-Security-Policy",
      "default-src 'none'; frame-ancestors 'none'",
    );
    expect(set).toHaveBeenCalledWith("Referrer-Policy", "no-referrer");
    expect(set).toHaveBeenCalledWith(
      "Cross-Origin-Resource-Policy",
      "same-origin",
    );
    expect(set).toHaveBeenCalledWith("Cache-Control", "no-store");
    expect(next).toHaveBeenCalledOnce();
  });
});
