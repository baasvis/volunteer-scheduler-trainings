import { describe, expect, it } from "bun:test";
import { gateDecision } from "./basic-auth";

const header = (s: string) => `Basic ${btoa(s)}`;

describe("gateDecision", () => {
  const env = { PREVIEW_GATE: "on", PREVIEW_PASSWORD: "lilac" };

  it("is off for a normal deployment", () => {
    expect(gateDecision({}, "/admin", null)).toBe("open");
  });

  it("locks everything but health checks while the password is missing", () => {
    const locked = { PREVIEW_GATE: "on" };
    expect(gateDecision(locked, "/", header("desering:x"))).toBe("locked");
    expect(gateDecision(locked, "/healthz", null)).toBe("locked");
    expect(gateDecision(locked, "/health/ready", null)).toBe("open");
  });

  it("turns on by itself when a password is set", () => {
    expect(gateDecision({ PREVIEW_PASSWORD: "lilac" }, "/", null)).toBe("deny");
  });

  it("lets in exactly the configured user and password", () => {
    expect(gateDecision(env, "/", header("desering:lilac"))).toBe("allow");
    expect(
      gateDecision({ ...env, PREVIEW_USER: "anna" }, "/", header("anna:lilac")),
    ).toBe("allow");
    expect(
      gateDecision(
        { ...env, PREVIEW_PASSWORD: "a:b" },
        "/",
        header("desering:a:b"),
      ),
    ).toBe("allow");
    expect(gateDecision(env, "/", header("desering:lilac "))).toBe("deny");
    expect(gateDecision(env, "/", header("other:lilac"))).toBe("deny");
  });

  it("lets visitors in on their own password, beside the owner's", () => {
    const shared = { ...env, PREVIEW_VISITOR_PASSWORD: "tulip" };
    expect(gateDecision(shared, "/", header("desering:tulip"))).toBe("allow");
    expect(gateDecision(shared, "/", header("desering:lilac"))).toBe("allow");
    expect(gateDecision(shared, "/", header("desering:rose"))).toBe("deny");
    expect(gateDecision(env, "/", header("desering:"))).toBe("deny");
  });

  it("refuses missing, malformed or non-Basic headers", () => {
    expect(gateDecision(env, "/", null)).toBe("deny");
    expect(gateDecision(env, "/", "Bearer abc")).toBe("deny");
    expect(gateDecision(env, "/", "Basic !!!")).toBe("deny");
  });
});
