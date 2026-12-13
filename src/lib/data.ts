import { supabase } from "./supabase";
import type { AuditEntry, Pharmacist, PharmacyProfile, Product } from "./types";

const PRODUCT_COLS =
  "id, category, manufacturer, brand_name, generic_name, pack_size, ptr, ptc, stock_qty, stock_updated_at, is_listed, image_path, updated_at";
const PHARMACIST_COLS = "id, name, registration_number, qualification, shift, photo_path, is_active, sort_order, updated_at";

const PROFILE_COLS = "name, address, drug_license_no, gstin, phone, email, hours, stock_checked_at, updated_at";

const PAGE = 1000;

/** Every product the caller may see (RLS hides unlisted ones from the public). */
export async function fetchProducts(): Promise<Product[]> {
  const out: Product[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase()
      .from("products")
      .select(PRODUCT_COLS)
      .order("brand_name", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    const rows = (data ?? []).map((r) => ({ ...r, ptr: Number(r.ptr), ptc: Number(r.ptc) })) as Product[];
    out.push(...rows);
    if (rows.length < PAGE) return out;
  }
}

export async function fetchPharmacists(): Promise<Pharmacist[]> {
  const { data, error } = await supabase()
    .from("pharmacists")
    .select(PHARMACIST_COLS)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Pharmacist[];
}

export async function fetchProfile(): Promise<PharmacyProfile | null> {
  const read = (cols: string) => supabase().from("pharmacy_profile").select(cols).maybeSingle<PharmacyProfile>();
  let { data, error } = await read(`${PROFILE_COLS}, licence_holder`);
  // 42703 = no such column: the licence_holder migration has not been run on this database yet.
  if (error?.code === "42703") ({ data, error } = await read(PROFILE_COLS));
  if (error) throw error;
  return data as PharmacyProfile | null;
}

export async function fetchAudit(limit = 100): Promise<AuditEntry[]> {
  const { data, error } = await supabase()
    .from("audit_log")
    .select("id, occurred_at, actor_email, table_name, action, row_id, old_data, new_data")
    .order("occurred_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as AuditEntry[];
}

/** A message safe to show: never echo raw server internals to the screen. */
export function friendlyError(e: unknown): string {
  const err = e as { code?: string; message?: string; status?: number };
  if (err?.code === "42501" || err?.status === 401 || err?.status === 403)
    return "You are not allowed to do this. Sign out and sign in again.";
  if (err?.code === "23505") return "This already exists (duplicate registration number).";
  if (err?.code === "23514") return "One of the values is not allowed. Check the fields and try again.";
  if (err?.message?.includes("Failed to fetch")) return "Could not reach the server. Check the internet connection.";
  return "Something went wrong. Please try again.";
}
