import { describe, expect, it } from "vitest";
import {
  createNoteSchema,
  listQuerySchema,
  updateNoteSchema,
} from "../src/notes/schemas.js";

describe("createNoteSchema", () => {
  it("trims the title and defaults body to empty", () => {
    expect(createNoteSchema.parse({ title: "  hello  " })).toEqual({
      title: "hello",
      body: "",
    });
  });

  it("rejects an empty or over-long title", () => {
    expect(createNoteSchema.safeParse({ title: "   " }).success).toBe(false);
    expect(
      createNoteSchema.safeParse({ title: "x".repeat(201) }).success,
    ).toBe(false);
  });
});

describe("updateNoteSchema", () => {
  it("accepts a partial update", () => {
    expect(updateNoteSchema.parse({ body: "new body" })).toEqual({
      body: "new body",
    });
  });

  it("rejects an empty update", () => {
    expect(updateNoteSchema.safeParse({}).success).toBe(false);
  });
});

describe("listQuerySchema", () => {
  it("applies defaults and coerces numeric strings", () => {
    expect(listQuerySchema.parse({})).toEqual({
      limit: 20,
      offset: 0,
      sort: "updated",
    });
    expect(listQuerySchema.parse({ limit: "5", offset: "10" })).toMatchObject({
      limit: 5,
      offset: 10,
    });
  });

  it("rejects out-of-range limit/offset and unknown sort", () => {
    expect(listQuerySchema.safeParse({ limit: "0" }).success).toBe(false);
    expect(listQuerySchema.safeParse({ limit: "101" }).success).toBe(false);
    expect(listQuerySchema.safeParse({ offset: "-1" }).success).toBe(false);
    expect(listQuerySchema.safeParse({ sort: "title" }).success).toBe(false);
  });
});
