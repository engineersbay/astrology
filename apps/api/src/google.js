import { AppError } from "./errors.js";

export function tokeninfoUrl(idToken, endpoint) {
  const url = new URL(endpoint);
  url.searchParams.set("id_token", idToken);
  return url.toString();
}

function isVerifiedEmail(value) {
  return value === true || value === "true";
}

export async function verifyGoogleIdToken(
  idToken,
  audience,
  fetchImpl = fetch,
  endpoint = "https://oauth2.googleapis.com/tokeninfo",
) {
  const res = await fetchImpl(tokeninfoUrl(idToken, endpoint));
  if (!res.ok) throw new AppError(401, "invalid_google_token");

  let body;
  try {
    body = await res.json();
  } catch {
    throw new AppError(401, "invalid_google_token");
  }

  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (body?.aud !== audience || !body?.sub || !email || !isVerifiedEmail(body.email_verified)) {
    throw new AppError(401, "invalid_google_token");
  }
  return { sub: body.sub, email };
}
