import { describe, expect, it } from "vitest";
import { isValidEmail } from "@/lib/checkout";

describe("isValidEmail", () => {
  it("accepts a normal address and trims spaces", () => {
    expect(isValidEmail(" test@example.com ")).toBe(true);
  });

  it("rejects malformed addresses", () => {
    expect(isValidEmail("not-an-email")).toBe(false);
    expect(isValidEmail("a@b")).toBe(false);
  });
});
