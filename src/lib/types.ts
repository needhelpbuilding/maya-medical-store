export type Category = "medicine" | "medical_device" | "nutraceutical";

export const CATEGORIES: { value: Category; label: string; hi: string }[] = [
  { value: "medicine", label: "Medicine", hi: "औषधि" },
  { value: "medical_device", label: "Medical device", hi: "मेडिकल डिवाइस" },
  { value: "nutraceutical", label: "Nutraceutical", hi: "न्यूट्रास्युटिकल" },
];

export const categoryLabel = (c: Category) => CATEGORIES.find((x) => x.value === c)?.label ?? c;

export interface Product {
  id: string;
  category: Category;
  manufacturer: string;
  brand_name: string;
  generic_name: string;
  pack_size: string;
  ptr: number;
  ptc: number;
  stock_qty: number;
  stock_updated_at: string;
  is_listed: boolean;
  image_path: string | null;
  updated_at: string;
}

export type ProductInput = Pick<
  Product,
  "category" | "manufacturer" | "brand_name" | "generic_name" | "pack_size" | "ptr" | "ptc" | "stock_qty" | "is_listed" | "image_path"
>;

export interface Pharmacist {
  id: string;
  name: string;
  registration_number: string;
  qualification: string;
  shift: string;
  photo_path: string | null;
  is_active: boolean;
  sort_order: number;
  updated_at: string;
}

export type PharmacistInput = Pick<
  Pharmacist,
  "name" | "registration_number" | "qualification" | "shift" | "photo_path" | "is_active" | "sort_order"
>;

export interface PharmacyProfile {
  name: string;
  address: string;
  drug_license_no: string;
  /** Missing until migration 20261213000000 has been run. */
  licence_holder?: string;
  gstin: string;
  phone: string;
  email: string;
  hours: string;
  stock_checked_at: string | null;
  updated_at: string;
}

export type ProfileInput = Omit<PharmacyProfile, "stock_checked_at" | "updated_at">;

export interface AuditEntry {
  id: number;
  occurred_at: string;
  actor_email: string | null;
  table_name: string;
  action: "INSERT" | "UPDATE" | "DELETE";
  row_id: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
}
