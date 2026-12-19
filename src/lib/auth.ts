import { cookies } from "next/headers";
import {
  createSessionToken,
  getSessionSecret,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE,
  verifySessionToken,
} from "@/lib/session-token";

export interface SessionData {
  userId: string;
  username: string;
  discriminator: string;
  avatar: string;
  accessToken: string;
}

export async function createSession(data: SessionData): Promise<string> {
  return createSessionToken(
    data as unknown as Record<string, unknown>,
    getSessionSecret()
  );
}

export async function getSession(): Promise<SessionData | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token, getSessionSecret());
  return payload ? (payload as unknown as SessionData) : null;
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
