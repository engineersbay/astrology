import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { loadConfig } from "../../src/config.js";
import { connectionConfig } from "../../src/connection-config.js";
import { createCorsMiddleware, parseCorsOrigins } from "../../src/cors.js";
import { isDirectRun } from "../../src/direct-run.js";
import { loadEnvFile } from "../../src/env-file.js";
import { AppError } from "../../src/errors.js";
import { tokeninfoUrl, verifyGoogleIdToken } from "../../src/google.js";
import { handleError } from "../../src/app.js";
import { parseClientInput, readIdToken } from "../../src/input.js";
import { signSession, verifySession } from "../../src/tokens.js";

test("signSession round-trips and rejects bad tokens", () => {
  const now = Date.parse("2026-01-01T00:00:00Z");
  const token = signSession({ sub: 7, email: "a@example.com" }, "secret", now);
  assert.deepEqual(verifySession(token, "secret", now), {
    sub: 7,
    email: "a@example.com",
    exp: Math.floor(now / 1000) + 60 * 60 * 24 * 7,
  });
  assert.equal(verifySession(token, "other", now), null);
  assert.equal(verifySession(token, "secret", now + 8 * 24 * 60 * 60 * 1000), null);
  assert.equal(verifySession("nope", "secret", now), null);
  assert.equal(verifySession("a.b", "secret", now), null);
  assert.equal(verifySession("a..c", "secret", now), null);
  assert.equal(verifySession(token, "", now), null);
  assert.equal(verifySession(undefined, "secret", now), null);
  assert.throws(() => signSession({ sub: 1, email: "a@example.com" }, ""), /auth_secret_missing/);
});

test("verifySession rejects a signed body that is not a usable payload", () => {
  const secret = "secret";
  function signed(body) {
    const header = Buffer.from(JSON.stringify({ alg: "HS256" })).toString("base64url");
    const encoded = Buffer.from(body).toString("base64url");
    const signature = createHmac("sha256", secret).update(`${header}.${encoded}`).digest("base64url");
    return `${header}.${encoded}.${signature}`;
  }
  assert.equal(verifySession(signed("not-json"), secret), null);
  assert.equal(verifySession(signed("null"), secret), null);
  assert.equal(verifySession(signed(JSON.stringify({ email: "a@example.com", exp: 9_999_999_999 })), secret), null);
  assert.equal(verifySession(signed(JSON.stringify({ sub: "", email: "a@example.com", exp: 9_999_999_999 })), secret), null);
  assert.equal(verifySession(signed(JSON.stringify({ sub: 1, email: "", exp: 9_999_999_999 })), secret), null);
  assert.equal(verifySession(signed(JSON.stringify({ sub: 1, email: "a@example.com", exp: "soon" })), secret), null);
});

test("tokeninfo URL and Google token checks", async () => {
  assert.equal(
    tokeninfoUrl("abc.def", "https://oauth2.googleapis.com/tokeninfo"),
    "https://oauth2.googleapis.com/tokeninfo?id_token=abc.def",
  );

  async function jsonResponse(body, ok = true) {
    return {
      ok,
      async json() {
        if (body === Symbol.for("bad")) throw new Error("nope");
        return body;
      },
    };
  }

  const fetchOk = async () =>
    jsonResponse({ aud: "client", sub: "sub-1", email: " A@Example.com ", email_verified: true });
  assert.deepEqual(await verifyGoogleIdToken("tok", "client", fetchOk, "https://example.test/tokeninfo"), {
    sub: "sub-1",
    email: "a@example.com",
  });

  const fetchString = async () =>
    jsonResponse({ aud: "client", sub: "sub-1", email: "a@example.com", email_verified: "true" });
  assert.equal((await verifyGoogleIdToken("tok", "client", fetchString)).email, "a@example.com");

  await assert.rejects(
    verifyGoogleIdToken("tok", "client", async () => jsonResponse({}, false)),
    (err) => err instanceof AppError && err.code === "invalid_google_token",
  );
  await assert.rejects(
    verifyGoogleIdToken("tok", "client", async () => jsonResponse(Symbol.for("bad"))),
    (err) => err.code === "invalid_google_token",
  );
  for (const body of [
    { aud: "other", sub: "sub-1", email: "a@example.com", email_verified: true },
    { aud: "client", email: "a@example.com", email_verified: true },
    { aud: "client", sub: "sub-1", email_verified: true },
    { aud: "client", sub: "sub-1", email: "a@example.com", email_verified: false },
    { aud: "client", sub: "sub-1", email: "a@example.com", email_verified: "false" },
  ]) {
    await assert.rejects(verifyGoogleIdToken("tok", "client", async () => jsonResponse(body)));
  }
});

test("parseCorsOrigins and middleware", () => {
  assert.deepEqual(parseCorsOrigins(" http://localhost:5175, ,https://app.example "), [
    "http://localhost:5175",
    "https://app.example",
  ]);
  assert.deepEqual(parseCorsOrigins("", { devDefaults: true }), [
    "http://localhost:5175",
    "http://127.0.0.1:5175",
  ]);
  assert.deepEqual(parseCorsOrigins(undefined, { devDefaults: false }), []);

  const middleware = createCorsMiddleware(["http://localhost:5175"]);
  const allowed = mockRes();
  let next = 0;
  middleware(mockReq("http://localhost:5175", "GET"), allowed, () => next++);
  assert.equal(allowed.headers["Access-Control-Allow-Origin"], "http://localhost:5175");
  assert.equal(next, 1);

  const blocked = mockRes();
  middleware(mockReq("https://evil.example", "GET"), blocked, () => next++);
  assert.equal(blocked.headers["Access-Control-Allow-Origin"], undefined);
  assert.equal(next, 2);

  const preflight = mockRes();
  let preflightNext = 0;
  middleware(mockReq("http://localhost:5175", "OPTIONS"), preflight, () => preflightNext++);
  assert.equal(preflight.statusCode, 204);
  assert.equal(preflight.headers["Access-Control-Allow-Methods"], "GET, POST, PUT, DELETE, OPTIONS");
  assert.equal(preflightNext, 0);

  const bare = mockRes();
  middleware(mockReq(undefined, "POST"), bare, () => next++);
  assert.equal(next, 3);
});

test("loadConfig reads preview settings and withholds production defaults", () => {
  const dev = loadConfig({ PORT: "10000", SEED_USER_EMAIL: "  A@B.com  " });
  assert.equal(dev.port, 10000);
  assert.equal(dev.authSecret, "dev-only-auth-secret");
  assert.equal(dev.seedUserEmail, "a@b.com");
  assert.deepEqual(dev.corsOrigins, ["http://localhost:5175", "http://127.0.0.1:5175"]);
  assert.equal(dev.serviceName, "astro-office-api");

  const prod = loadConfig({ NODE_ENV: "production", PORT: "nope", DATABASE_URL: "mysql://x" });
  assert.equal(prod.port, 3001);
  assert.equal(prod.authSecret, "");
  assert.deepEqual(prod.corsOrigins, []);
  assert.equal(prod.databaseUrl, "mysql://x");
  assert.equal(prod.googleTokeninfoUrl, "https://oauth2.googleapis.com/tokeninfo");
});

test("connectionConfig parses a TiDB URL and rejects bad ones", () => {
  const remote = connectionConfig("mysql://user:p%40ss@gateway.example.com:4000/astro_office");
  assert.equal(remote.host, "gateway.example.com");
  assert.equal(remote.port, 4000);
  assert.equal(remote.user, "user");
  assert.equal(remote.password, "p@ss");
  assert.equal(remote.database, "astro_office");
  assert.equal(remote.ssl.rejectUnauthorized, true);

  const local = connectionConfig("mysql://root@127.0.0.1/astro_office");
  assert.equal(local.port, 3306);
  assert.equal(local.ssl, undefined);
  assert.equal(local.password, "");

  assert.throws(() => connectionConfig("not a url"), /not a valid URL/);
  assert.throws(() => connectionConfig("https://example.com/db"), /mysql:\/\//);
  assert.throws(() => connectionConfig("mysql://user@example.com"), /database name/);
});

test("input parsers trim and reject empty or oversized values", () => {
  assert.deepEqual(readIdToken({ idToken: "  tok  " }), { value: "tok" });
  assert.deepEqual(readIdToken({}), { error: "id_token_required" });
  assert.deepEqual(readIdToken({ idToken: 1 }), { error: "id_token_required" });
  assert.deepEqual(parseClientInput({ name: "  Asha  ", place: " Pune ", notes: " n " }), {
    value: {
      name: "Asha",
      place: "Pune",
      notes: "n",
      dob: "",
      tob: "",
      lat: null,
      lng: null,
      tz: "+05:30",
      gender: "",
      fatherName: "",
      motherName: "",
      chartStyle: "north",
      ayanamsa: "lahiri",
      groupName: "",
    },
  });
  assert.equal(parseClientInput({}).error, "name_required");
  assert.equal(parseClientInput({ name: "x".repeat(256) }).error, "name_too_long");
  assert.equal(parseClientInput({ name: "A", place: "p".repeat(256) }).error, "place_too_long");
  assert.equal(parseClientInput({ name: "A", notes: "n".repeat(2001) }).error, "notes_too_long");
  assert.equal(parseClientInput({ name: "A", place: 4, notes: 5 }).value.place, "");
  assert.equal(parseClientInput({ name: "A", dob: "d".repeat(33) }).error, "dob_too_long");
  assert.equal(parseClientInput({ name: "A", lng: "x" }).error, "lng_invalid");
});

test("loadEnvFile fills missing keys and leaves existing ones", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "astro-env-"));
  const file = path.join(dir, ".env");
  writeFileSync(file, "\n# comment\nNOEQ\n=missing\nAUTH_SECRET=\"quoted\"\nPORT=3001\nKEEP=from-file\n");
  const env = { KEEP: "already" };
  assert.equal(loadEnvFile(file, env), true);
  assert.equal(env.AUTH_SECRET, "quoted");
  assert.equal(env.PORT, "3001");
  assert.equal(env.KEEP, "already");
  assert.equal(loadEnvFile(path.join(dir, "missing.env"), env), false);
  assert.equal(loadEnvFile("", env), false);
});

test("isDirectRun matches the entry script URL", () => {
  const entry = "/tmp/index.js";
  assert.equal(isDirectRun(pathToFileURL(entry).href, ["node", entry]), true);
  assert.equal(isDirectRun("https://other", ["node", entry]), false);
  assert.equal(isDirectRun(pathToFileURL(entry).href, ["node"]), false);
});

test("handleError writes API errors and forwards one that already started", () => {
  const appErr = new AppError(403, "not_onboarded");
  const res = mockRes();
  handleError(appErr, {}, res, () => {});
  assert.equal(res.statusCode, 403);
  assert.deepEqual(res.body, { error: "not_onboarded" });

  const parseRes = mockRes();
  const parseErr = new SyntaxError("bad");
  parseErr.type = "entity.parse.failed";
  handleError(parseErr, {}, parseRes, () => {});
  assert.equal(parseRes.statusCode, 400);

  const boom = mockRes();
  handleError(new Error("boom"), {}, boom, () => {});
  assert.equal(boom.statusCode, 500);
  assert.deepEqual(boom.body, { error: "internal" });

  let forwarded = null;
  const started = { headersSent: true };
  handleError(new Error("late"), {}, started, (err) => {
    forwarded = err;
  });
  assert.equal(forwarded.message, "late");
});

function mockReq(origin, method) {
  return {
    method,
    get(name) {
      if (name === "origin") return origin;
      return undefined;
    },
  };
}

function mockRes() {
  return {
    headersSent: false,
    headers: {},
    statusCode: 200,
    body: undefined,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
    end() {
      this.ended = true;
    },
  };
}
