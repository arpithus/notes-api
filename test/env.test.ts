import { describe, expect, it } from "vitest";
import { parseEnv } from "../src/env.js";

const valid = {
  DATABASE_URL: "postgres://user:pass@localhost:5432/notes",
  JWT_SECRET: "a-secret-that-is-long-enough",
};

describe("parseEnv", () => {
  it("defaults PORT to 3000 and coerces a string PORT", () => {
    expect(parseEnv(valid).PORT).toBe(3000);
    expect(parseEnv({ ...valid, PORT: "8080" }).PORT).toBe(8080);
  });

  it("lists every missing/invalid variable at once", () => {
    expect(() => parseEnv({ PORT: "not-a-port" })).toThrow(/PORT/);
    expect(() => parseEnv({ PORT: "not-a-port" })).toThrow(/DATABASE_URL/);
    expect(() => parseEnv({ PORT: "not-a-port" })).toThrow(/JWT_SECRET/);
  });

  it("rejects a non-postgres DATABASE_URL and a short JWT_SECRET", () => {
    expect(() => parseEnv({ ...valid, DATABASE_URL: "mysql://localhost/db" })).toThrow(
      /DATABASE_URL/,
    );
    expect(() => parseEnv({ ...valid, JWT_SECRET: "short" })).toThrow(/JWT_SECRET/);
  });

  it("rejects out-of-range ports", () => {
    expect(() => parseEnv({ ...valid, PORT: "0" })).toThrow(/PORT/);
    expect(() => parseEnv({ ...valid, PORT: "70000" })).toThrow(/PORT/);
  });
});
