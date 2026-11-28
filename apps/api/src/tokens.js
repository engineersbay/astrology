import { createHmac, timingSafeEqual } from "node:crypto";

const WEEK_SECONDS = 60 * 60 * 24 * 7;

function encodeJson(value) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function sign(data, secret) {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

export function signSession(payload, secret, nowMs = Date.now()) {
  if (!secret) {
    const err = new Error("auth_secret_missing");
    err.code = "auth_secret_missing";
    throw err;
  }
  const header = encodeJson({ alg: "HS256", typ: "JWT" });
  const body = encodeJson({
    sub: payload.sub,
    email: payload.email,
    exp: Math.floor(nowMs / 1000) + WEEK_SECONDS,
  });
  const data = `${header}.${body}`;
  return `${data}.${sign(data, secret)}`;
}

export function verifySession(token, secret, nowMs = Date.now()) {
  if (!secret || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;
  if (!header || !body || !signature) return null;
  const expected = sign(`${header}.${body}`, secret);
  const actualBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }
  let claims;
  try {
    claims = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (claims == null || typeof claims !== "object") return null;
  if (claims.sub === undefined || claims.sub === null || claims.sub === "") return null;
  if (typeof claims.email !== "string" || claims.email.length === 0) return null;
  if (typeof claims.exp !== "number" || claims.exp <= Math.floor(nowMs / 1000)) return null;
  return { sub: claims.sub, email: claims.email, exp: claims.exp };
}
