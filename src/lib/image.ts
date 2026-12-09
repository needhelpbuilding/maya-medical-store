/**
 * Product photos are redrawn in the browser before upload: any photo the
 * browser can open (camera, gallery, files) becomes a JPEG of at most
 * 1200 px on the long side, usually 150–400 KB. Redrawing also drops the
 * camera's EXIF data (location, device) and anything hidden in the file.
 */

/** Largest original we try to open (phone cameras stay well under this). */
export const MAX_SOURCE_BYTES = 30 * 1024 * 1024;

const MAX_SIDE = 1200;
const QUALITY = 0.85;

export async function toProductJpeg(src: Blob): Promise<File> {
  const url = URL.createObjectURL(src);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w0 = img.naturalWidth;
    const h0 = img.naturalHeight;
    if (!w0 || !h0) throw new Error("empty-image");
    const scale = Math.min(1, MAX_SIDE / Math.max(w0, h0));
    const w = Math.max(1, Math.round(w0 * scale));
    const h = Math.max(1, Math.round(h0 * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no-canvas");
    ctx.fillStyle = "#ffffff"; // transparent PNGs get a white background
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode-failed"))), "image/jpeg", QUALITY),
    );
    return new File([blob], "product.jpg", { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(url);
  }
}
