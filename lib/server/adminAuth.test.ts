import { describe, expect, it } from "vitest";
import { ADMIN_COOKIE, adminCookie, adminToken, isAdmin, passwordMatches } from "@/lib/server/adminAuth";

describe("admin auth", () => {
  it("matches only the configured password", () => {
    expect(passwordMatches("secret", "secret")).toBe(true);
    expect(passwordMatches("wrong", "secret")).toBe(false);
    expect(passwordMatches("", undefined)).toBe(false);
  });

  it("accepts the cookie made from the current password only", () => {
    const cookies = { [ADMIN_COOKIE]: adminToken("secret") };
    expect(isAdmin(cookies, "secret")).toBe(true);
    expect(isAdmin(cookies, "changed")).toBe(false);
    expect(isAdmin({}, "secret")).toBe(false);
    expect(isAdmin({ [ADMIN_COOKIE]: "forged" }, "secret")).toBe(false);
  });

  it("builds an HttpOnly, SameSite=Strict cookie; logout clears it", () => {
    expect(adminCookie("secret")).toMatch(/^bb_admin=[0-9a-f]{64}; Path=\/; HttpOnly; SameSite=Strict; Max-Age=604800/);
    expect(adminCookie(null)).toContain("Max-Age=0");
  });
});
