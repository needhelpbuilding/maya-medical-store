/* Client-side checks that mirror the CHECK constraints in the migration.
   They are for helpful messages only; Postgres enforces the real rules. */

export const clean = (s: string) => s.replace(/\s+/g, " ").trim();

export const len = (s: string, min: number, max: number) => {
  const n = clean(s).length;
  return n >= min && n <= max;
};

/** Rupees with up to two decimals. */
export const isMoney = (s: string) => /^\d{1,7}(\.\d{1,2})?$/.test(s.trim());

export const isQty = (s: string) => /^\d{1,8}$/.test(s.trim());

export const isGstin = (s: string) => s === "" || /^[0-9]{2}[A-Z0-9]{13}$/.test(s);

export const isPhone = (s: string) => s === "" || /^[0-9+ ()-]{7,20}$/.test(s);

export const isEmail = (s: string) => s === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s);

/** Six-digit authenticator code. */
export const isOtp = (s: string) => /^\d{6}$/.test(s);

export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export const PHOTO_TYPES: Record<string, "jpg" | "png" | "webp"> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Read the first bytes so a renamed file cannot pass as an image. */
export async function sniffImage(file: File): Promise<"jpg" | "png" | "webp" | null> {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50)
    return "webp";
  return null;
}
