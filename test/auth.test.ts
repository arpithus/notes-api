import { beforeAll, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../src/auth/password.js";
import { signToken, verifyToken } from "../src/auth/jwt.js";

beforeAll(() => {
  process.env.JWT_SECRET = "test-secret";
});

describe("password hashing", () => {
  it("verifies the correct password and rejects a wrong one", async () => {
    const stored = await hashPassword("correct horse battery staple");
    expect(stored.startsWith("scrypt:")).toBe(true);
    await expect(
      verifyPassword("correct horse battery staple", stored),
    ).resolves.toBe(true);
    await expect(verifyPassword("wrong", stored)).resolves.toBe(false);
  });

  it("uses a fresh salt each time and rejects malformed stored values", async () => {
    const [a, b] = await Promise.all([
      hashPassword("same"),
      hashPassword("same"),
    ]);
    expect(a).not.toBe(b);
    await expect(verifyPassword("same", "not-a-hash")).resolves.toBe(false);
  });
});

describe("JWT", () => {
  it("round-trips a signed token", () => {
    const token = signToken({ id: 7, email: "arpit@example.com" });
    const payload = verifyToken(token);
    expect(payload?.sub).toBe(7);
    expect(payload?.email).toBe("arpit@example.com");
  });

  it("rejects tampered and malformed tokens", () => {
    const token = signToken({ id: 7, email: "arpit@example.com" });
    const [header, , signature] = token.split(".");
    const forgedPayload = Buffer.from(
      JSON.stringify({ sub: 1, email: "x@example.com", exp: 9999999999 }),
    ).toString("base64url");
    expect(verifyToken(`${header}.${forgedPayload}.${signature}`)).toBeNull();
    expect(verifyToken("not-a-token")).toBeNull();
    expect(verifyToken("")).toBeNull();
  });
});

describe("JWT expiry and secret", () => {
  it("rejects an expired token", () => {
    const token = signToken({ id: 7, email: "arpit@example.com" });
    const realNow = Date.now;
    // Tokens live for 7 days; jump 8 days ahead so exp is in the past.
    Date.now = () => realNow() + 8 * 24 * 60 * 60 * 1000;
    try {
      expect(verifyToken(token)).toBeNull();
    } finally {
      Date.now = realNow;
    }
  });

  it("rejects a token verified with a different secret", () => {
    const token = signToken({ id: 7, email: "arpit@example.com" });
    process.env.JWT_SECRET = "a-different-secret";
    try {
      expect(verifyToken(token)).toBeNull();
    } finally {
      process.env.JWT_SECRET = "test-secret";
    }
  });
});
