/**
 * Public Supabase settings. Both values are safe in the browser: the publishable key
 * only grants what Row Level Security allows. The service-role/secret key is never used
 * by the web app.
 */
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing Supabase settings. Copy .env.example to .env.local and fill in " +
        "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    );
  }
  // Catch common copy-paste mistakes (doubled https://, /rest/v1 suffix, placeholders) early.
  if (!/^https:\/\/[a-z0-9]{10,}\.supabase\.co$/.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(url)) {
    throw new Error(
      `NEXT_PUBLIC_SUPABASE_URL looks wrong: "${url}". It should look like https://abcdefghij.supabase.co with nothing after .co`,
    );
  }
  if (key.includes("xxxx")) throw new Error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is still the placeholder from .env.example.");
  return { url, key };
}
