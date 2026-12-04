// @vitest-environment node
import type { D1Database } from "@cloudflare/workers-types";
import type { APIEvent } from "filesystem-routing/api";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as logoutPost } from "../routes/api/auth/logout.ts";
import { GET as meGet } from "../routes/api/auth/me.ts";
import {
  CF_ACCESS_COOKIE_NAME,
  CF_ACCESS_JWT_HEADER,
  CF_ACCESS_LOGOUT_URL,
  bytesToBase64Url,
  clearJwksCache,
  decodeBase64UrlJson,
  encodeBase64UrlJson,
  extractCloudflareAccessJwt,
  isAllowedAdminEmail,
  parseCookies,
  requireAdmin,
  serializeCookie,
  verifyCloudflareAccessJwt,
  verifySameOrigin,
} from "./auth.ts";

const TEAM_DOMAIN = "albatross-test.cloudflareaccess.com";
const TEST_AUD = "aud-tag-albatross-admin-001";
const TEST_KID = "test-rsa-key-1";

let signingKeyPair: CryptoKeyPair;
let publicJwk: JsonWebKey & { kid: string };

async function signRs256Jwt(
  privateKey: CryptoKey,
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
): Promise<string> {
  const headerB64 = encodeBase64UrlJson(header);
  const payloadB64 = encodeBase64UrlJson(payload);
  const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", privateKey, signingInput);
  const signatureB64 = bytesToBase64Url(new Uint8Array(signature));
  return `${headerB64}.${payloadB64}.${signatureB64}`;
}

function createMockD1(): D1Database {
  const statement = {
    bind: vi.fn().mockReturnThis(),
    raw: vi.fn().mockResolvedValue([]),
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

function createJwksFetchMock(keys: readonly (JsonWebKey & { kid?: string })[]) {
  return vi.fn<typeof fetch>().mockImplementation(async () => Response.json({ keys }));
}

beforeAll(async () => {
  signingKeyPair = await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["sign", "verify"],
  );

  const exported = await crypto.subtle.exportKey("jwk", signingKeyPair.publicKey);
  publicJwk = { ...exported, kid: TEST_KID };
});

beforeEach(() => {
  clearJwksCache();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("auth encoding, cookie, and allowlist helpers", () => {
  it("round-trips base64url JSON payloads", () => {
    const encoded = encodeBase64UrlJson({ alg: "RS256", kid: TEST_KID });
    expect(decodeBase64UrlJson<{ alg: string; kid: string }>(encoded)).toEqual({
      alg: "RS256",
      kid: TEST_KID,
    });
    expect(decodeBase64UrlJson("not-valid-base64!!!")).toBeNull();
  });

  it("matches admin emails case-insensitively with whitespace trimmed", () => {
    const allowlist = ["  Founder@Albatross-Society.org ", "ops@albatross-society.org"];
    expect(isAllowedAdminEmail("founder@albatross-society.org", allowlist)).toBe(true);
    expect(isAllowedAdminEmail("  OPS@ALBATROSS-SOCIETY.ORG  ", allowlist)).toBe(true);
    expect(isAllowedAdminEmail("guest@example.com", allowlist)).toBe(false);
    expect(isAllowedAdminEmail("   ", allowlist)).toBe(false);
  });

  it("parses and serializes cookies safely", () => {
    const parsed = parseCookies(
      `${CF_ACCESS_COOKIE_NAME}=tok%2B123; theme=dark; empty=; malformed=%E0%A4%A`,
    );
    expect(parsed[CF_ACCESS_COOKIE_NAME]).toBe("tok+123");
    expect(parsed.theme).toBe("dark");
    expect(parsed.empty).toBe("");
    expect(parsed.malformed).toBe("%E0%A4%A");
    expect(parseCookies(null)).toEqual({});

    const header = serializeCookie(CF_ACCESS_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "Lax",
      path: "/",
      maxAge: 0,
      secure: true,
    });
    expect(header).toBe(
      `${CF_ACCESS_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure`,
    );
  });

  it("extracts JWT from Cf-Access-Jwt-Assertion header first, falling back to CF_Authorization cookie", () => {
    const bothReq = new Request("https://albatross-society.org/api/auth/me", {
      headers: {
        [CF_ACCESS_JWT_HEADER]: "header-jwt",
        Cookie: `${CF_ACCESS_COOKIE_NAME}=cookie-jwt`,
      },
    });
    expect(extractCloudflareAccessJwt(bothReq)).toBe("header-jwt");

    const cookieOnlyReq = new Request("https://albatross-society.org/api/auth/me", {
      headers: {
        Cookie: `${CF_ACCESS_COOKIE_NAME}=cookie-jwt`,
      },
    });
    expect(extractCloudflareAccessJwt(cookieOnlyReq)).toBe("cookie-jwt");

    const noneReq = new Request("https://albatross-society.org/api/auth/me");
    expect(extractCloudflareAccessJwt(noneReq)).toBeNull();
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

describe("verifyCloudflareAccessJwt", () => {
  const now = 1_800_000_000;

  it("verifies a valid RS256 JWT against JWKS and caches certs", async () => {
    const token = await signRs256Jwt(
      signingKeyPair.privateKey,
      { alg: "RS256", kid: TEST_KID, typ: "JWT" },
      {
        iss: `https://${TEAM_DOMAIN}`,
        aud: [TEST_AUD],
        exp: now + 3600,
        nbf: now - 10,
        sub: "cf-sub-1",
        email: "Founder@Albatross-Society.org",
        name: "Christoph Stach",
      },
    );

    const mockFetch = createJwksFetchMock([publicJwk]);

    const first = await verifyCloudflareAccessJwt({
      token,
      teamDomain: TEAM_DOMAIN,
      aud: TEST_AUD,
      fetchFn: mockFetch,
      nowSeconds: now,
    });
    expect(first).toEqual({
      email: "founder@albatross-society.org",
      sub: "cf-sub-1",
      name: "Christoph Stach",
    });

    const second = await verifyCloudflareAccessJwt({
      token,
      teamDomain: TEAM_DOMAIN,
      aud: TEST_AUD,
      fetchFn: mockFetch,
      nowSeconds: now,
    });
    expect(second).toEqual(first);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(
      `https://${TEAM_DOMAIN}/cdn-cgi/access/certs`,
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("refreshes JWKS once on unknown kid cache miss", async () => {
    const rotatedKeyPair = await crypto.subtle.generateKey(
      {
        name: "RSASSA-PKCS1-v1_5",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["sign", "verify"],
    );
    const rotatedPublicJwk = {
      ...(await crypto.subtle.exportKey("jwk", rotatedKeyPair.publicKey)),
      kid: "rotated-key-2",
    };

    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ keys: [publicJwk] }))
      .mockResolvedValueOnce(Response.json({ keys: [publicJwk, rotatedPublicJwk] }));

    const token = await signRs256Jwt(
      rotatedKeyPair.privateKey,
      { alg: "RS256", kid: "rotated-key-2" },
      {
        iss: `https://${TEAM_DOMAIN}`,
        aud: TEST_AUD,
        exp: now + 3600,
        sub: "cf-sub-2",
        email: "ops@albatross-society.org",
      },
    );

    const verified = await verifyCloudflareAccessJwt({
      token,
      teamDomain: TEAM_DOMAIN,
      aud: TEST_AUD,
      fetchFn: mockFetch,
      nowSeconds: now,
    });

    expect(verified).toEqual({
      email: "ops@albatross-society.org",
      sub: "cf-sub-2",
      name: "ops@albatross-society.org",
    });
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it("rejects tampered signatures", async () => {
    const token = await signRs256Jwt(
      signingKeyPair.privateKey,
      { alg: "RS256", kid: TEST_KID },
      {
        iss: `https://${TEAM_DOMAIN}`,
        aud: [TEST_AUD],
        exp: now + 3600,
        sub: "cf-sub-1",
        email: "admin@albatross-society.org",
      },
    );

    const [headerB64, payloadB64, signatureB64] = token.split(".");
    const tamperedPayload = encodeBase64UrlJson({
      iss: `https://${TEAM_DOMAIN}`,
      aud: [TEST_AUD],
      exp: now + 3600,
      sub: "cf-sub-1",
      email: "attacker@evil.example",
    });
    const tamperedToken = `${headerB64}.${tamperedPayload}.${signatureB64}`;
    expect(tamperedToken).not.toBe(`${headerB64}.${payloadB64}.${signatureB64}`);

    const result = await verifyCloudflareAccessJwt({
      token: tamperedToken,
      teamDomain: TEAM_DOMAIN,
      aud: TEST_AUD,
      fetchFn: createJwksFetchMock([publicJwk]),
      nowSeconds: now,
    });
    expect(result).toBeNull();
  });

  it("rejects wrong aud, wrong iss, expired exp, future nbf, non-RS256 alg, and missing email", async () => {
    const mockFetch = createJwksFetchMock([publicJwk]);

    const wrongAudToken = await signRs256Jwt(
      signingKeyPair.privateKey,
      { alg: "RS256", kid: TEST_KID },
      {
        iss: `https://${TEAM_DOMAIN}`,
        aud: ["other-aud"],
        exp: now + 3600,
        email: "admin@albatross-society.org",
      },
    );
    expect(
      await verifyCloudflareAccessJwt({
        token: wrongAudToken,
        teamDomain: TEAM_DOMAIN,
        aud: TEST_AUD,
        fetchFn: mockFetch,
        nowSeconds: now,
      }),
    ).toBeNull();

    const wrongIssToken = await signRs256Jwt(
      signingKeyPair.privateKey,
      { alg: "RS256", kid: TEST_KID },
      {
        iss: "https://other-team.cloudflareaccess.com",
        aud: [TEST_AUD],
        exp: now + 3600,
        email: "admin@albatross-society.org",
      },
    );
    expect(
      await verifyCloudflareAccessJwt({
        token: wrongIssToken,
        teamDomain: TEAM_DOMAIN,
        aud: TEST_AUD,
        fetchFn: mockFetch,
        nowSeconds: now,
      }),
    ).toBeNull();

    const expiredToken = await signRs256Jwt(
      signingKeyPair.privateKey,
      { alg: "RS256", kid: TEST_KID },
      {
        iss: `https://${TEAM_DOMAIN}`,
        aud: [TEST_AUD],
        exp: now - 1,
        email: "admin@albatross-society.org",
      },
    );
    expect(
      await verifyCloudflareAccessJwt({
        token: expiredToken,
        teamDomain: TEAM_DOMAIN,
        aud: TEST_AUD,
        fetchFn: mockFetch,
        nowSeconds: now,
      }),
    ).toBeNull();

    const futureNbfToken = await signRs256Jwt(
      signingKeyPair.privateKey,
      { alg: "RS256", kid: TEST_KID },
      {
        iss: `https://${TEAM_DOMAIN}`,
        aud: [TEST_AUD],
        exp: now + 3600,
        nbf: now + 120,
        email: "admin@albatross-society.org",
      },
    );
    expect(
      await verifyCloudflareAccessJwt({
        token: futureNbfToken,
        teamDomain: TEAM_DOMAIN,
        aud: TEST_AUD,
        fetchFn: mockFetch,
        nowSeconds: now,
      }),
    ).toBeNull();

    const wrongAlgToken = await signRs256Jwt(
      signingKeyPair.privateKey,
      { alg: "HS256", kid: TEST_KID },
      {
        iss: `https://${TEAM_DOMAIN}`,
        aud: [TEST_AUD],
        exp: now + 3600,
        email: "admin@albatross-society.org",
      },
    );
    expect(
      await verifyCloudflareAccessJwt({
        token: wrongAlgToken,
        teamDomain: TEAM_DOMAIN,
        aud: TEST_AUD,
        fetchFn: mockFetch,
        nowSeconds: now,
      }),
    ).toBeNull();

    const missingEmailToken = await signRs256Jwt(
      signingKeyPair.privateKey,
      { alg: "RS256", kid: TEST_KID },
      {
        iss: `https://${TEAM_DOMAIN}`,
        aud: [TEST_AUD],
        exp: now + 3600,
        sub: "cf-sub-no-email",
      },
    );
    expect(
      await verifyCloudflareAccessJwt({
        token: missingEmailToken,
        teamDomain: TEAM_DOMAIN,
        aud: TEST_AUD,
        fetchFn: mockFetch,
        nowSeconds: now,
      }),
    ).toBeNull();
  });
});

describe("requireAdmin", () => {
  it("returns 403 on CSRF mismatch and 503 when DB is missing", async () => {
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
  });

  it("allows localhost dev fallback only when CF Access is unconfigured on localhost/127.0.0.1, and fails closed with 503 on remote hosts", async () => {
    const d1 = createMockD1();

    const localDefault = await requireAdmin({
      request: new Request("http://localhost:5173/api/auth/me"),
      env: { DB: d1 },
    });
    expect(localDefault.ok).toBe(true);
    if (localDefault.ok) {
      expect(localDefault.user).toEqual({
        id: "dev-local",
        email: "admin@localhost",
        name: "Local Dev Admin",
        avatarUrl: null,
      });
    }

    const loopbackCustom = await requireAdmin({
      request: new Request("http://127.0.0.1:5173/api/auth/me"),
      env: { DB: d1, DEV_ADMIN_EMAIL: "dev@albatross-society.org" },
    });
    expect(loopbackCustom.ok).toBe(true);
    if (loopbackCustom.ok) {
      expect(loopbackCustom.user.email).toBe("dev@albatross-society.org");
    }

    const remoteUnconfigured = await requireAdmin({
      request: new Request("https://albatross-society.org/api/auth/me"),
      env: { DB: d1 },
    });
    expect(remoteUnconfigured.ok).toBe(false);
    if (!remoteUnconfigured.ok) {
      expect(remoteUnconfigured.response.status).toBe(503);
    }

    const partialConfigLocal = await requireAdmin({
      request: new Request("http://localhost:5173/api/auth/me"),
      env: { DB: d1, CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN },
    });
    expect(partialConfigLocal.ok).toBe(false);
    if (!partialConfigLocal.ok) {
      expect(partialConfigLocal.response.status).toBe(503);
    }
  });

  it("verifies JWT from header or CF_Authorization cookie and enforces optional ADMIN_EMAILS allowlist", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({ keys: [publicJwk] }),
    );

    const d1 = createMockD1();
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const validToken = await signRs256Jwt(
      signingKeyPair.privateKey,
      { alg: "RS256", kid: TEST_KID },
      {
        iss: `https://${TEAM_DOMAIN}`,
        aud: [TEST_AUD],
        exp,
        sub: "cf-user-1",
        email: "admin@albatross-society.org",
        name: "Admin User",
      },
    );

    const unauth = await requireAdmin({
      request: new Request("https://albatross-society.org/api/auth/me"),
      env: {
        DB: d1,
        CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
        CF_ACCESS_AUD: TEST_AUD,
      },
    });
    expect(unauth.ok).toBe(false);
    if (!unauth.ok) {
      expect(unauth.response.status).toBe(401);
    }

    const fromCookie = await requireAdmin({
      request: new Request("https://albatross-society.org/api/auth/me", {
        headers: { Cookie: `${CF_ACCESS_COOKIE_NAME}=${validToken}` },
      }),
      env: {
        DB: d1,
        CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
        CF_ACCESS_AUD: TEST_AUD,
      },
    });
    expect(fromCookie.ok).toBe(true);
    if (fromCookie.ok) {
      expect(fromCookie.user).toEqual({
        id: "cf-user-1",
        email: "admin@albatross-society.org",
        name: "Admin User",
        avatarUrl: null,
      });
    }

    const deniedByAllowlist = await requireAdmin({
      request: new Request("https://albatross-society.org/api/auth/me", {
        headers: { [CF_ACCESS_JWT_HEADER]: validToken },
      }),
      env: {
        DB: d1,
        CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
        CF_ACCESS_AUD: TEST_AUD,
        ADMIN_EMAILS: "founder@albatross-society.org",
      },
    });
    expect(deniedByAllowlist.ok).toBe(false);
    if (!deniedByAllowlist.ok) {
      expect(deniedByAllowlist.response.status).toBe(403);
    }

    const allowedByAllowlist = await requireAdmin({
      request: new Request("https://albatross-society.org/api/auth/me", {
        headers: { [CF_ACCESS_JWT_HEADER]: validToken },
      }),
      env: {
        DB: d1,
        CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
        CF_ACCESS_AUD: TEST_AUD,
        ADMIN_EMAILS: "founder@albatross-society.org, admin@albatross-society.org",
      },
    });
    expect(allowedByAllowlist.ok).toBe(true);
  });
});

describe("auth API routes", () => {
  it("rejects cross-origin POST /api/auth/logout and clears CF_Authorization cookie with appropriate logoutUrl", async () => {
    const forbidden = (await logoutPost({
      request: new Request("https://albatross-society.org/api/auth/logout", {
        method: "POST",
        headers: { Origin: "https://evil.example" },
      }),
    })) as Response;
    expect(forbidden.status).toBe(403);

    const prodLogout = (await logoutPost({
      request: new Request("https://albatross-society.org/api/auth/logout", {
        method: "POST",
        headers: { Origin: "https://albatross-society.org" },
      }),
      env: {
        CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
        CF_ACCESS_AUD: TEST_AUD,
      },
    })) as Response;
    expect(prodLogout.status).toBe(200);
    expect(await prodLogout.json()).toEqual({ ok: true, logoutUrl: CF_ACCESS_LOGOUT_URL });
    expect(prodLogout.headers.get("set-cookie")).toContain(`${CF_ACCESS_COOKIE_NAME}=;`);
    expect(prodLogout.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(prodLogout.headers.get("set-cookie")).toContain("Secure");

    const localLogout = (await logoutPost({
      request: new Request("http://localhost:5173/api/auth/logout", {
        method: "POST",
        headers: { Origin: "http://localhost:5173" },
      }),
      env: {},
    })) as Response;
    expect(localLogout.status).toBe(200);
    expect(await localLogout.json()).toEqual({ ok: true, logoutUrl: "/admin/login" });
  });

  it("returns 200 with admin user on GET /api/auth/me when authenticated via Cloudflare Access JWT", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({ keys: [publicJwk] }),
    );

    const token = await signRs256Jwt(
      signingKeyPair.privateKey,
      { alg: "RS256", kid: TEST_KID },
      {
        iss: `https://${TEAM_DOMAIN}`,
        aud: [TEST_AUD],
        exp: Math.floor(Date.now() / 1000) + 3600,
        sub: "cf-founder-1",
        email: "founder@albatross-society.org",
        name: "Founder",
      },
    );

    const response = (await meGet({
      request: new Request("https://albatross-society.org/api/auth/me", {
        headers: { [CF_ACCESS_JWT_HEADER]: token },
      }),
      env: {
        DB: createMockD1(),
        CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
        CF_ACCESS_AUD: TEST_AUD,
      },
    })) as Response;

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      user: {
        id: "cf-founder-1",
        email: "founder@albatross-society.org",
        name: "Founder",
        avatarUrl: null,
      },
    });
  });
});
