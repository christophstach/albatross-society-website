// @vitest-environment node
import type { D1Database } from "@cloudflare/workers-types";
import type { APIEvent } from "filesystem-routing/api";
import { describe, expect, it, vi } from "vitest";
import type { AppDb } from "../db/client.ts";
import { GET as googleAuthGet } from "../routes/api/auth/google.ts";
import { POST as logoutPost } from "../routes/api/auth/logout.ts";
import { GET as meGet } from "../routes/api/auth/me.ts";
import {
  OAUTH_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  buildGoogleAuthUrl,
  createPkceChallenge,
  decodeBase64UrlJson,
  encodeBase64UrlJson,
  exchangeGoogleCode,
  fetchGoogleUserInfo,
  generateRandomToken,
  getAdminSession,
  isAllowedAdminEmail,
  parseCookies,
  requireAdmin,
  serializeCookie,
  sha256Hex,
  verifySameOrigin,
} from "./auth.ts";

function createMockD1ForSession(rawRow: readonly unknown[] | null): D1Database {
  const statement = {
    bind: vi.fn().mockReturnThis(),
    raw: vi.fn().mockResolvedValue(rawRow ? [rawRow] : []),
    all: vi.fn().mockResolvedValue({ results: [], success: true, meta: {} }),
    first: vi.fn().mockResolvedValue(null),
    run: vi.fn().mockResolvedValue({ results: [], success: true, meta: {} }),
  };

  return {
    prepare: vi.fn().mockReturnValue(statement),
    dump: vi.fn(),
    batch: vi.fn(),
    exec: vi.fn(),
  } as unknown as D1Database;
}

describe("auth WebCrypto helpers", () => {
  it("computes SHA-256 hex digest accurately", async () => {
    const hash = await sha256Hex("hello");
    expect(hash).toBe("2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824");
  });

  it("computes RFC 7636 PKCE S256 challenge accurately", async () => {
    const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    const challenge = await createPkceChallenge(verifier);
    expect(challenge).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });

  it("generates unique base64url random tokens", () => {
    const first = generateRandomToken(32);
    const second = generateRandomToken(32);
    expect(first).not.toBe(second);
    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("round-trips base64url JSON payloads", () => {
    const encoded = encodeBase64UrlJson({ state: "abc", codeVerifier: "xyz" });
    expect(decodeBase64UrlJson<{ state: string; codeVerifier: string }>(encoded)).toEqual({
      state: "abc",
      codeVerifier: "xyz",
    });
    expect(decodeBase64UrlJson("not-valid-base64!!!")).toBeNull();
  });
});

describe("isAllowedAdminEmail", () => {
  it("matches case-insensitively with whitespace trimmed", () => {
    const allowlist = ["  Founder@Albatross-Society.org ", "ops@albatross-society.org"];
    expect(isAllowedAdminEmail("founder@albatross-society.org", allowlist)).toBe(true);
    expect(isAllowedAdminEmail("  OPS@ALBATROSS-SOCIETY.ORG  ", allowlist)).toBe(true);
    expect(isAllowedAdminEmail("guest@example.com", allowlist)).toBe(false);
    expect(isAllowedAdminEmail("   ", allowlist)).toBe(false);
  });
});

describe("cookie helpers", () => {
  it("parses cookie headers and decodes values", () => {
    const parsed = parseCookies(
      `${SESSION_COOKIE_NAME}=tok%2B123; theme=dark; empty=; malformed=%E0%A4%A`,
    );
    expect(parsed[SESSION_COOKIE_NAME]).toBe("tok+123");
    expect(parsed.theme).toBe("dark");
    expect(parsed.empty).toBe("");
    expect(parsed.malformed).toBe("%E0%A4%A");
    expect(parseCookies(null)).toEqual({});
  });

  it("serializes cookies with security attributes", () => {
    const header = serializeCookie(SESSION_COOKIE_NAME, "abc/123", {
      httpOnly: true,
      sameSite: "Lax",
      path: "/",
      maxAge: 600,
      secure: true,
    });
    expect(header).toBe(
      `${SESSION_COOKIE_NAME}=abc%2F123; Path=/; Max-Age=600; HttpOnly; SameSite=Lax; Secure`,
    );

    const insecure = serializeCookie(OAUTH_COOKIE_NAME, "state-1", {
      httpOnly: true,
      sameSite: "Lax",
      path: "/api/auth",
      maxAge: 600,
      secure: false,
    });
    expect(insecure).not.toContain("Secure");
  });
});

describe("verifySameOrigin", () => {
  it("allows safe HTTP methods without Origin header", () => {
    expect(verifySameOrigin(new Request("https://albatross-society.org/api/auth/me"))).toBe(true);
    expect(
      verifySameOrigin(
        new Request("https://albatross-society.org/api/auth/me", { method: "HEAD" }),
      ),
    ).toBe(true);
    expect(
      verifySameOrigin(
        new Request("https://albatross-society.org/api/auth/me", { method: "OPTIONS" }),
      ),
    ).toBe(true);
  });

  it("enforces matching Origin on mutating methods", () => {
    expect(
      verifySameOrigin(
        new Request("https://albatross-society.org/api/auth/logout", {
          method: "POST",
          headers: { Origin: "https://albatross-society.org" },
        }),
      ),
    ).toBe(true);

    expect(
      verifySameOrigin(
        new Request("https://albatross-society.org/api/auth/logout", {
          method: "POST",
          headers: { Origin: "https://evil.example" },
        }),
      ),
    ).toBe(false);

    expect(
      verifySameOrigin(
        new Request("https://albatross-society.org/api/auth/logout", {
          method: "DELETE",
        }),
      ),
    ).toBe(false);
  });
});

describe("Google OAuth helpers", () => {
  it("builds Google OAuth 2.0 authorization URL with PKCE S256", () => {
    const rawUrl = buildGoogleAuthUrl({
      clientId: "client-123",
      redirectUri: "https://albatross-society.org/api/auth/callback",
      state: "state-xyz",
      codeChallenge: "challenge-abc",
    });

    const parsed = new URL(rawUrl);
    expect(parsed.origin + parsed.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(parsed.searchParams.get("client_id")).toBe("client-123");
    expect(parsed.searchParams.get("redirect_uri")).toBe(
      "https://albatross-society.org/api/auth/callback",
    );
    expect(parsed.searchParams.get("response_type")).toBe("code");
    expect(parsed.searchParams.get("scope")).toBe("openid email profile");
    expect(parsed.searchParams.get("state")).toBe("state-xyz");
    expect(parsed.searchParams.get("code_challenge")).toBe("challenge-abc");
    expect(parsed.searchParams.get("code_challenge_method")).toBe("S256");
  });

  it("exchanges authorization code for access token", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        access_token: "ya29.mock-token",
        token_type: "Bearer",
        expires_in: 3600,
      }),
    );

    const token = await exchangeGoogleCode({
      code: "auth-code",
      codeVerifier: "verifier-1",
      clientId: "client-id",
      clientSecret: "client-secret",
      redirectUri: "https://albatross-society.org/api/auth/callback",
      fetchFn: mockFetch,
    });

    expect(token.access_token).toBe("ya29.mock-token");
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("fetches Google userinfo", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        sub: "google-sub-1",
        email: "admin@albatross-society.org",
        email_verified: true,
        name: "Admin User",
        picture: "https://lh3.googleusercontent.com/avatar",
      }),
    );

    const profile = await fetchGoogleUserInfo("ya29.mock-token", mockFetch);
    expect(profile).toEqual({
      sub: "google-sub-1",
      email: "admin@albatross-society.org",
      email_verified: true,
      name: "Admin User",
      picture: "https://lh3.googleusercontent.com/avatar",
    });
  });
});

describe("session lookup and requireAdmin", () => {
  it("returns null for expired sessions in getAdminSession", async () => {
    const expiredDate = new Date(Date.now() - 60_000);
    const mockDb = {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  sessionId: "sess-expired",
                  expiresAt: expiredDate,
                  userId: "user-1",
                  email: "admin@albatross-society.org",
                  name: "Admin",
                  avatarUrl: null,
                },
              ]),
            }),
          }),
        }),
      }),
    } as unknown as AppDb;

    const request = new Request("https://albatross-society.org/api/auth/me", {
      headers: { Cookie: `${SESSION_COOKIE_NAME}=valid-looking-token` },
    });

    const session = await getAdminSession(request, mockDb);
    expect(session).toBeNull();
  });

  it("returns 403 on CSRF mismatch, 503 when DB is missing, 401 when unauthenticated, and ok when valid", async () => {
    const csrfEvent: APIEvent = {
      request: new Request("https://albatross-society.org/api/admin/journeys", {
        method: "POST",
        headers: { Origin: "https://attacker.example" },
      }),
    };
    const csrfResult = await requireAdmin(csrfEvent);
    expect(csrfResult.ok).toBe(false);
    if (!csrfResult.ok) {
      expect(csrfResult.response.status).toBe(403);
    }

    const noDbEvent: APIEvent = {
      request: new Request("https://albatross-society.org/api/auth/me"),
    };
    const noDbResult = await requireAdmin(noDbEvent);
    expect(noDbResult.ok).toBe(false);
    if (!noDbResult.ok) {
      expect(noDbResult.response.status).toBe(503);
    }

    const unauthEvent: APIEvent = {
      request: new Request("https://albatross-society.org/api/auth/me"),
      env: { DB: createMockD1ForSession(null) },
    };
    const unauthResult = await requireAdmin(unauthEvent);
    expect(unauthResult.ok).toBe(false);
    if (!unauthResult.ok) {
      expect(unauthResult.response.status).toBe(401);
    }

    const futureMs = Date.now() + 3_600_000;
    const validD1 = createMockD1ForSession([
      "sess-1",
      futureMs,
      "user-1",
      "admin@albatross-society.org",
      "Admin User",
      "https://example.com/avatar.png",
    ]);
    const validEvent: APIEvent = {
      request: new Request("https://albatross-society.org/api/auth/me", {
        headers: { Cookie: `${SESSION_COOKIE_NAME}=session-token-123` },
      }),
      env: { DB: validD1 },
    };
    const validResult = await requireAdmin(validEvent);
    expect(validResult.ok).toBe(true);
    if (validResult.ok) {
      expect(validResult.user).toEqual({
        id: "user-1",
        email: "admin@albatross-society.org",
        name: "Admin User",
        avatarUrl: "https://example.com/avatar.png",
      });
    }
  });
});

describe("auth API routes", () => {
  it("redirects to /admin/login?error=not_configured when Google OAuth env vars are missing", async () => {
    const response = (await googleAuthGet({
      request: new Request("https://albatross-society.org/api/auth/google"),
      env: {},
    })) as Response;

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/admin/login?error=not_configured");
  });

  it("starts Google OAuth flow and sets HttpOnly OAuth state cookie", async () => {
    const response = (await googleAuthGet({
      request: new Request("https://albatross-society.org/api/auth/google"),
      env: {
        GOOGLE_CLIENT_ID: "test-client-id",
        GOOGLE_CLIENT_SECRET: "test-client-secret",
      },
    })) as Response;

    expect(response.status).toBe(302);
    const location = response.headers.get("location");
    expect(location).toContain("https://accounts.google.com/o/oauth2/v2/auth");
    const setCookie = response.headers.get("set-cookie");
    expect(setCookie).toContain(`${OAUTH_COOKIE_NAME}=`);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Path=/api/auth");
    expect(setCookie).toContain("Secure");
  });

  it("rejects cross-origin POST /api/auth/logout and clears session cookie on same-origin", async () => {
    const forbidden = (await logoutPost({
      request: new Request("https://albatross-society.org/api/auth/logout", {
        method: "POST",
        headers: { Origin: "https://evil.example" },
      }),
    })) as Response;
    expect(forbidden.status).toBe(403);

    const ok = (await logoutPost({
      request: new Request("https://albatross-society.org/api/auth/logout", {
        method: "POST",
        headers: { Origin: "https://albatross-society.org" },
      }),
    })) as Response;
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ ok: true });
    expect(ok.headers.get("set-cookie")).toContain(`${SESSION_COOKIE_NAME}=;`);
    expect(ok.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("returns 200 with admin user on GET /api/auth/me when authenticated", async () => {
    const futureMs = Date.now() + 3_600_000;
    const validD1 = createMockD1ForSession([
      "sess-2",
      futureMs,
      "user-2",
      "founder@albatross-society.org",
      "Founder",
      null,
    ]);

    const response = (await meGet({
      request: new Request("https://albatross-society.org/api/auth/me", {
        headers: { Cookie: `${SESSION_COOKIE_NAME}=valid-token` },
      }),
      env: { DB: validD1 },
    })) as Response;

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      user: {
        id: "user-2",
        email: "founder@albatross-society.org",
        name: "Founder",
        avatarUrl: null,
      },
    });
  });
});
