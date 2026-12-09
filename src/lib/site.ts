/** Static facts about the hospital, from the Maya Hospital lander. */
export const HOSPITAL = {
  name: "Maya Hospital and Multi-Speciality Centre",
  addressLine: "MAYA HOSPITAL AND MULTISPECIALITY CENTRE, LAKHIMPUR KHERI, 262701",
  fullAddress:
    "556, Maya Hospital & Multispeciality Center, Near Children's Academy School, Aira Road, Meerpur, Lakhimpur Kheri-262701, Uttar Pradesh",
  emergencyPhone: "+91 9839752108",
  bookingPhone: "+91 9161103325",
  secondaryPhone: "+91 7897576583",
  website: "https://mayahospital.care",
};

export const tel = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

export const ASSETS = {
  emblem: "/brand/maya-emblem.png",
  emblemWhite: "/brand/emblem-white.png",
  chevron: "/brand/chevron-down.svg",
  locationPin: "/brand/location-pin.svg",
  emergencyPhone: "/brand/emergency-phone.svg",
  monogramTile: "/brand/monogram-pattern-tile.png",
};

/** The address printed on the counter QR. */
export function siteUrl(): string {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "https://medicalstore.mayahospital.care";
}
