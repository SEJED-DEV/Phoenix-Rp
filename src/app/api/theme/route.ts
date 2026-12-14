import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_THEME,
  THEME_COOKIE,
  VISITOR_COOKIE,
  isTheme,
  type Theme,
} from "@/lib/theme";

const ONE_YEAR = 60 * 60 * 24 * 365;

function cookieOptions() {
  return {
    path: "/",
    sameSite: "lax" as const,
    maxAge: ONE_YEAR,
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
  };
}

function readVisitorId(request: NextRequest, bodyVisitorId?: unknown): { id: string; isNew: boolean } {
  const fromCookie = request.cookies.get(VISITOR_COOKIE)?.value;
  if (fromCookie && fromCookie.length >= 8 && fromCookie.length <= 128) {
    return { id: fromCookie, isNew: false };
  }
  const fromHeader = request.headers.get("x-visitor-id");
  if (fromHeader && fromHeader.length >= 8 && fromHeader.length <= 128) {
    return { id: fromHeader, isNew: false };
  }
  const fromQuery = request.nextUrl.searchParams.get("visitorId");
  if (fromQuery && fromQuery.length >= 8 && fromQuery.length <= 128) {
    return { id: fromQuery, isNew: false };
  }
  if (typeof bodyVisitorId === "string" && bodyVisitorId.length >= 8 && bodyVisitorId.length <= 128) {
    return { id: bodyVisitorId, isNew: false };
  }
  return { id: crypto.randomUUID(), isNew: true };
}

async function readThemeFromDb(visitorId: string): Promise<Theme | null> {
  try {
    const supabase = await createClient();
    if (!supabase) return null;
    const { data, error } = await supabase
      .from("theme_preferences")
      .select("theme")
      .eq("visitor_id", visitorId)
      .maybeSingle();

    if (error || !data) return null;
    return isTheme(data.theme) ? data.theme : null;
  } catch {
    return null;
  }
}

async function saveThemeToDb(visitorId: string, theme: Theme): Promise<boolean> {
  try {
    const supabase = await createClient();
    if (!supabase) return false;
    const { error } = await supabase.from("theme_preferences").upsert(
      {
        visitor_id: visitorId,
        theme,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "visitor_id" }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const { id: visitorId, isNew } = readVisitorId(request);
  const cookieTheme = request.cookies.get(THEME_COOKIE)?.value;
  const dbTheme = await readThemeFromDb(visitorId);

  const theme: Theme = dbTheme ?? (isTheme(cookieTheme) ? cookieTheme : DEFAULT_THEME);

  // If cookie exists but DB was missing, backfill DB (best effort).
  if (!dbTheme && isTheme(cookieTheme)) {
    await saveThemeToDb(visitorId, cookieTheme);
  }

  const res = NextResponse.json({ theme, visitorId, persisted: dbTheme !== null });
  if (isNew) {
    res.cookies.set(VISITOR_COOKIE, visitorId, cookieOptions());
  }
  // Keep the theme cookie in sync with the DB value.
  res.cookies.set(THEME_COOKIE, theme, cookieOptions());
  return res;
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { theme?: unknown; visitorId?: unknown } | null;
  const theme = body?.theme;

  if (!isTheme(theme)) {
    return NextResponse.json({ error: "Invalid theme" }, { status: 400 });
  }

  const { id: visitorId, isNew } = readVisitorId(request, body?.visitorId);
  const saved = await saveThemeToDb(visitorId, theme);

  const res = NextResponse.json({ theme, visitorId, saved });
  if (isNew) {
    res.cookies.set(VISITOR_COOKIE, visitorId, cookieOptions());
  }
  res.cookies.set(THEME_COOKIE, theme, cookieOptions());
  return res;
}
