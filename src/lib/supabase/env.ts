export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !key) return null;
  if (!/^https?:\/\//i.test(url)) return null;
  // Ignore placeholder values from .env.example.
  if (url.includes("your-supabase-project-url") || key.includes("your-supabase-anon-key")) {
    return null;
  }

  return { url, key };
}

export function hasSupabaseEnv() {
  return getSupabaseEnv() !== null;
}
