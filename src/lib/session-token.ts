import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "phoenix_session";
export const SESSION_MAX_AGE = 7 * 24 * 60 * 60;

export function getSessionSecret() {
  return process.env.SESSION_SECRET?.trim() || "fallback-secret-change-me";
}

export async function createSessionToken(
  data: Record<string, unknown>,
  secret: string
) {
  return new SignJWT(data)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(new Uint8Array(Array.from(new TextEncoder().encode(secret))));
}

export async function verifySessionToken(
  token: string | undefined | null,
  secret: string
) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(
      token,
      new Uint8Array(Array.from(new TextEncoder().encode(secret)))
    );
    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
}
