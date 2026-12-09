import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** `supabase start` serves a local stack on http://127.0.0.1:54321; allowed only in `next dev`. */
const isLocalDev = process.env.NODE_ENV === "development" && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(url);

/** False until the Supabase URL and anon key are set (see .env.example). */
export const isConfigured = (/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) || isLocalDev) && anonKey.length > 20;

/** sessionStorage when available: closing the tab ends the admin session. */
function tabStorage() {
  if (typeof window === "undefined") return undefined;
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}

let client: SupabaseClient | null = null;

/**
 * The one Supabase client for the browser. It holds only the public anon key;
 * what it may read or write is decided by row-level security in Postgres.
 */
export function supabase(): SupabaseClient {
  if (!isConfigured) throw new Error("Supabase is not configured.");
  if (!client) {
    client = createClient(url, anonKey, {
      auth: {
        storage: tabStorage(),
        storageKey: "maya-medical-store-auth",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }
  return client;
}

export const PHOTO_BUCKET = "pharmacist-photos";

export function photoUrl(path: string | null): string | null {
  if (!path || !isConfigured) return null;
  return supabase().storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

export const PRODUCT_BUCKET = "product-images";

export function productImageUrl(path: string | null): string | null {
  if (!path || !isConfigured) return null;
  return supabase().storage.from(PRODUCT_BUCKET).getPublicUrl(path).data.publicUrl;
}
