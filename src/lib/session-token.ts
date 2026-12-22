import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "phoenix_session";
export const SESSION_MAX_AGE = 7 * 24 * 60 * 60;

export function getSessionSecret() {
  const secret = process.env.SESSION_SECRET?.trim();
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be configured in production.");
  }
  if (secret && process.env.NODE_ENV === "production" && secret.length < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters in production.");
  }
  return secret || "phoenix-local-development-secret-only";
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
