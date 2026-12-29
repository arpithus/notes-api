import { describe, expect, it, vi } from "vitest";
import { createShutdownHandler } from "../src/shutdown.js";

describe("createShutdownHandler", () => {
  it("closes the server before the pool, then exits 0", async () => {
    const order: string[] = [];
    const exit = vi.fn();
    const shutdown = createShutdownHandler({
      closeServer: async () => void order.push("server"),
      closePool: async () => void order.push("pool"),
      log: () => {},
      exit,
    });
    await shutdown("SIGTERM");
    expect(order).toEqual(["server", "pool"]);
    expect(exit).toHaveBeenCalledWith(0);
  });

  it("exits 1 when closing fails", async () => {
    const exit = vi.fn();
    const shutdown = createShutdownHandler({
      closeServer: async () => {
        throw new Error("boom");
      },
      closePool: async () => {},
      log: () => {},
      exit,
    });
    await shutdown("SIGINT");
    expect(exit).toHaveBeenCalledWith(1);
  });

  it("a second signal forces exit instead of shutting down twice", async () => {
    const exit = vi.fn();
    let release!: () => void;
    const shutdown = createShutdownHandler({
      closeServer: () => new Promise<void>((resolve) => (release = resolve)),
      closePool: async () => {},
      log: () => {},
      exit,
    });
    const first = shutdown("SIGTERM");
    await shutdown("SIGTERM");
    expect(exit).toHaveBeenCalledWith(1);
    release();
    await first;
  });
});
