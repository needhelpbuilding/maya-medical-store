"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { friendlyError } from "@/lib/data";
import { rupees } from "@/lib/format";
import { PRODUCT_BUCKET, productImageUrl, supabase } from "@/lib/supabase";
import { CATEGORIES, categoryLabel, type Category, type Product, type ProductInput } from "@/lib/types";
import { MAX_SOURCE_BYTES, toProductJpeg } from "@/lib/image";
import { MAX_PHOTO_BYTES, clean, isMoney, isQty, len } from "@/lib/validate";
import CameraCapture, { CameraIcon, ImageIcon } from "./CameraCapture";
import FlowShell, { Arrow, Check, FieldError, Heading, Lead, Nav, PrimaryButton, TextField, flow, focusFirstInvalid, rv } from "./FlowShell";
import styles from "./Admin.module.css";

const CRUMBS = ["Product", "Photo", "Prices", "Stock", "Review", "Saved"];

interface Draft {
  category: Category;
  manufacturer: string;
  brand_name: string;
  generic_name: string;
  pack_size: string;
  ptr: string;
  ptc: string;
  stock_qty: string;
  is_listed: boolean;
}

const fromProduct = (p: Product | null): Draft => ({
  category: p?.category ?? "medicine",
  manufacturer: p?.manufacturer ?? "",
  brand_name: p?.brand_name ?? "",
  generic_name: p?.generic_name ?? "",
  pack_size: p?.pack_size ?? "",
  ptr: p ? p.ptr.toFixed(2) : "",
  ptc: p ? p.ptc.toFixed(2) : "",
  stock_qty: p ? String(p.stock_qty) : "",
  is_listed: p?.is_listed ?? true,
});

const toInput = (d: Draft, image_path: string | null): ProductInput => ({
  category: d.category,
  manufacturer: clean(d.manufacturer),
  brand_name: clean(d.brand_name),
  generic_name: clean(d.generic_name),
  pack_size: clean(d.pack_size),
  ptr: Number(d.ptr),
  ptc: Number(d.ptc),
  stock_qty: Number(d.stock_qty || 0),
  is_listed: d.is_listed,
  image_path,
});

/** Add or edit one price-list item, one question per screen. */
export default function ProductFlow({
  product,
  onClose,
  onSaved,
}: {
  product: Product | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [id, setId] = useState(() => product?.id ?? crypto.randomUUID());
  const [d, setD] = useState<Draft>(() => fromProduct(product));
  const [file, setFile] = useState<{ blob: File; ext: "jpg" | "png" | "webp" } | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [step, setStep] = useState(1);
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const editing = Boolean(product);

  const preview = useMemo(() => (file ? URL.createObjectURL(file.blob) : null), [file]);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);
  const currentImage = removeImage ? null : preview ?? productImageUrl(product?.image_path ?? null);

  const set = (patch: Partial<Draft>) => setD((s) => ({ ...s, ...patch }));
  const go = (n: number) => {
    setDir(n > step ? "fwd" : "back");
    setStep(n);
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    setSaveError("");
    const client = supabase();
    const oldPath = product?.image_path ?? null;
    let image_path: string | null = removeImage ? null : oldPath;

    try {
      if (file) {
        const path = `${id}/${crypto.randomUUID()}.${file.ext}`;
        const { error } = await client.storage.from(PRODUCT_BUCKET).upload(path, file.blob, {
          contentType: file.blob.type,
          cacheControl: "31536000",
          upsert: false,
        });
        if (error) throw error;
        image_path = path;
      }
      const input = toInput(d, image_path);
      const db = client.from("products");
      const res = product
        ? await db.update(input).eq("id", product.id).eq("updated_at", product.updated_at).select("id")
        : await db.insert({ id, ...input }).select("id");
      if (res.error) throw res.error;
      if (!res.data?.length) {
        if (file && image_path) await client.storage.from(PRODUCT_BUCKET).remove([image_path]);
        setSaveError("Not saved: this item was changed by someone else, or your session lost permission. Close and reload.");
        setBusy(false);
        return;
      }
      // The old image is no longer referenced.
      if (oldPath && oldPath !== image_path) await client.storage.from(PRODUCT_BUCKET).remove([oldPath]);
    } catch (e) {
      if (file && image_path && image_path !== oldPath) await client.storage.from(PRODUCT_BUCKET).remove([image_path]);
      setSaveError(friendlyError(e));
      setBusy(false);
      return;
    }
    setBusy(false);
    onSaved();
    go(6);
  };

  const shell = (children: React.ReactNode) => (
    <FlowShell
      label={editing ? "Edit item" : "Add item"}
      crumbRoot={editing ? "Edit item" : "Add item"}
      crumb={CRUMBS[step - 1]}
      step={step}
      total={6}
      onExit={onClose}
      view={step}
      dir={dir}
      portal
    >
      {children}
    </FlowShell>
  );

  if (step === 1) return shell(<StepProduct d={d} set={set} next={() => go(2)} />);
  if (step === 2)
    return shell(
      <StepImage
        current={currentImage}
        onPick={(f) => {
          setFile(f);
          setRemoveImage(false);
        }}
        onRemove={() => {
          setFile(null);
          setRemoveImage(true);
        }}
        back={() => go(1)}
        next={() => go(3)}
      />,
    );
  if (step === 3) return shell(<StepPrices d={d} set={set} back={() => go(2)} next={() => go(4)} />);
  if (step === 4) return shell(<StepStock d={d} set={set} back={() => go(3)} next={() => go(5)} />);
  if (step === 5)
    return shell(
      <>
        <Heading n={5} crumb={CRUMBS[4]}>
          Check before saving
        </Heading>
        <Lead>This is how the item will appear on the public price list.</Lead>

        <div className={`${flow.summary} ${styles.productSummary}`} {...rv(2)}>
          {currentImage ? (
            <img className={styles.productPhoto} src={currentImage} alt="" width={160} height={120} />
          ) : (
            <span className={styles.productPhoto} aria-hidden="true">
              No photo
            </span>
          )}
          <div>
            <div className={`${flow.summaryHead} ${styles.headEnd}`}>
              <button type="button" className={`${flow.textLink} ${flow.editLink} square-keep`} onClick={() => go(1)}>
                Edit product
              </button>
            </div>
            <p className={flow.summaryName}>{clean(d.brand_name)}</p>
            <p className={flow.summaryDept}>{clean(d.generic_name)}</p>
            <p className={flow.summaryPlace}>
              {categoryLabel(d.category)} · {clean(d.manufacturer)}
              {d.pack_size && ` · ${clean(d.pack_size)}`}
            </p>
          </div>
        </div>

        <div className={flow.split}>
          <div className={flow.patientCard} {...rv(3)}>
            <dl className={styles.reviewPrices}>
              <div>
                <dt>PTR · to retail (hospital)</dt>
                <dd>{rupees(Number(d.ptr))}</dd>
              </div>
              <div>
                <dt>PTC · to consumer</dt>
                <dd>{rupees(Number(d.ptc))}</dd>
              </div>
            </dl>
            <button type="button" className={`${flow.textLink} ${styles.cardLink} square-keep`} onClick={() => go(3)}>
              Edit prices
            </button>
          </div>
          <div className={flow.patientCard} {...rv(4)}>
            <p className={styles.reviewBig}>{Number(d.stock_qty || 0).toLocaleString("en-IN")}</p>
            <p className={flow.noteSm}>In stock · {d.is_listed ? "shown on the public list" : "hidden from the public list"}</p>
            <button type="button" className={`${flow.textLink} ${styles.cardLink} square-keep`} onClick={() => go(4)}>
              Edit stock
            </button>
          </div>
        </div>

        <FieldError id="save-error" show={Boolean(saveError)}>
          {saveError}
        </FieldError>

        <Nav onBack={() => go(4)} i={5}>
          <PrimaryButton onClick={save} busy={busy} width={240} i={6}>
            {busy ? "Saving" : editing ? "Save changes" : "Add to price list"}
          </PrimaryButton>
        </Nav>
      </>,
    );

  return shell(
    <>
      <div className={flow.success} {...rv(0)}>
        <span className={flow.successTick} aria-hidden="true">
          ✓
        </span>
      </div>
      <h2 className={`${flow.title} ${flow.titleSm} ${flow.confirmedTitle}`} data-step-heading="" tabIndex={-1} {...rv(1)}>
        {editing ? "Changes saved" : "Added to the price list"}
      </h2>
      <Lead i={2}>
        {clean(d.brand_name)} is {d.is_listed ? "now live on the public page" : "saved but hidden from the public page"}.
      </Lead>
      <Nav i={3}>
        {!editing && (
          <button
            type="button"
            className={`${flow.back} square-keep`}
            onClick={() => {
              setD(fromProduct(null));
              setId(crypto.randomUUID());
              setFile(null);
              setRemoveImage(false);
              go(1);
            }}
            {...rv(3)}
          >
            Add another
          </button>
        )}
        <PrimaryButton onClick={onClose} i={4}>
          Back to the list{"  "}
          <Arrow />
        </PrimaryButton>
      </Nav>
    </>,
  );
}

type StepArgs = { d: Draft; set: (p: Partial<Draft>) => void; back?: () => void; next: () => void };

function StepProduct({ d, set, next }: StepArgs) {
  const [tried, setTried] = useState(false);
  const errors = {
    brand: !len(d.brand_name, 1, 120),
    generic: !len(d.generic_name, 2, 300),
    maker: !len(d.manufacturer, 2, 120),
    pack: !len(d.pack_size, 0, 60),
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (Object.values(errors).some(Boolean)) {
      setTried(true);
      focusFirstInvalid();
      return;
    }
    next();
  };
  return (
    <form className={flow.form} onSubmit={submit} noValidate>
      <Heading n={1} crumb={CRUMBS[0]}>
        What are you listing?
      </Heading>
      <div className={flow.chips} role="radiogroup" aria-label="Type" {...rv(1)}>
        {CATEGORIES.map((c) => (
          <label key={c.value} className={`${flow.chip} ${flow.choice}`}>
            <input
              className={flow.srInput}
              type="radio"
              name="category"
              checked={d.category === c.value}
              onChange={() => set({ category: c.value })}
            />
            {c.label}
          </label>
        ))}
      </div>

      <TextField id="p-brand" label="Brand name" value={d.brand_name} onChange={(v) => set({ brand_name: v })} maxLength={120} placeholder="e.g. Dolo 650" error="Enter the brand name (up to 120 characters)." showError={tried && errors.brand} i={2} />
      <TextField id="p-generic" label="Generic drug name (salt)" value={d.generic_name} onChange={(v) => set({ generic_name: v })} maxLength={300} placeholder="e.g. Paracetamol 650 mg" error="Enter the generic name (2–300 characters)." showError={tried && errors.generic} i={3} />
      <div className={flow.pair}>
        <TextField id="p-maker" label="Manufacturer / marketer" value={d.manufacturer} onChange={(v) => set({ manufacturer: v })} maxLength={120} placeholder="e.g. Micro Labs Ltd" error="Enter the manufacturer (2–120 characters)." showError={tried && errors.maker} i={4} />
        <TextField id="p-pack" label="Pack (optional)" value={d.pack_size} onChange={(v) => set({ pack_size: v })} maxLength={60} placeholder="e.g. Strip of 15 tablets" error="Keep the pack under 60 characters." showError={tried && errors.pack} i={5} />
      </div>

      <Nav i={6}>
        <PrimaryButton type="submit" width={220} i={7}>
          Photo{"  "}
          <Arrow />
        </PrimaryButton>
      </Nav>
    </form>
  );
}

function StepPrices({ d, set, back, next }: StepArgs) {
  const [tried, setTried] = useState(false);
  const errors = { ptr: !isMoney(d.ptr), ptc: !isMoney(d.ptc) };
  const ptr = Number(d.ptr);
  const ptc = Number(d.ptc);
  const valid = !errors.ptr && !errors.ptc;
  const margin = valid && ptr > 0 ? ((ptc - ptr) / ptr) * 100 : null;

  const money = (v: string) => v.replace(/[^\d.]/g, "").replace(/^(\d*\.?\d{0,2}).*$/, "$1").slice(0, 10);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) {
      setTried(true);
      focusFirstInvalid();
      return;
    }
    set({ ptr: ptr.toFixed(2), ptc: ptc.toFixed(2) });
    next();
  };
  return (
    <form className={flow.form} onSubmit={submit} noValidate>
      <Heading n={3} crumb={CRUMBS[2]}>
        Set the two prices
      </Heading>
      <Lead>PTR is what the hospital pharmacy pays the manufacturer. PTC is what the patient pays.</Lead>
      <div className={flow.pair}>
        <TextField id="p-ptr" label="PTR · Price to Retail (Hospital)" prefix="₹" inputMode="decimal" value={d.ptr} onChange={(v) => set({ ptr: money(v) })} placeholder="0.00" error="Enter an amount like 42.50." showError={tried && errors.ptr} i={2} />
        <TextField id="p-ptc" label="PTC · Price to Consumer" prefix="₹" inputMode="decimal" value={d.ptc} onChange={(v) => set({ ptc: money(v) })} placeholder="0.00" error="Enter an amount like 55.00." showError={tried && errors.ptc} i={3} />
      </div>

      {valid && (
        <p className={`${flow.selectedRow} ${styles.marginRow}`} {...rv(4)}>
          <span className={flow.selectedLabel}>Difference</span>
          <span className={flow.selectedValue}>
            {rupees(ptc - ptr)}
            {margin !== null && ` (${margin.toFixed(1)}%)`}
          </span>
          <span />
        </p>
      )}
      {valid && ptc < ptr && (
        <p className={flow.error} role="status">
          PTC is lower than PTR — the item will be sold below cost. Check the figures.
        </p>
      )}

      <Nav onBack={back} i={5}>
        <PrimaryButton type="submit" width={220} i={6}>
          Stock{"  "}
          <Arrow />
        </PrimaryButton>
      </Nav>
    </form>
  );
}

function StepStock({ d, set, back, next }: StepArgs) {
  const [tried, setTried] = useState(false);
  const bad = d.stock_qty !== "" && !isQty(d.stock_qty);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (bad) {
      setTried(true);
      focusFirstInvalid();
      return;
    }
    next();
  };
  return (
    <form className={flow.form} onSubmit={submit} noValidate>
      <Heading n={4} crumb={CRUMBS[3]}>
        How many are in stock this week?
      </Heading>
      <Lead>Count in the same unit as the pack above. Updating this records today as the stock date.</Lead>
      <div className={flow.pair}>
        <TextField id="p-qty" label="Quantity in stock" inputMode="numeric" value={d.stock_qty} onChange={(v) => set({ stock_qty: v.replace(/\D/g, "").slice(0, 8) })} placeholder="0" error="Enter a whole number." showError={tried && bad} i={2} />
        <span />
      </div>
      <Check checked={d.is_listed} onChange={(v) => set({ is_listed: v })} i={3}>
        Show this item on the public price list and stock page
      </Check>
      <Nav onBack={back} i={4}>
        <PrimaryButton type="submit" width={220} i={5}>
          Review{"  "}
          <Arrow />
        </PrimaryButton>
      </Nav>
    </form>
  );
}

function StepImage({
  current,
  onPick,
  onRemove,
  back,
  next,
}: {
  current: string | null;
  onPick: (f: { blob: File; ext: "jpg" | "png" | "webp" }) => void;
  onRemove: () => void;
  back: () => void;
  next: () => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState(false);
  // Phones and tablets open their own camera app (better focus and flash);
  // laptops and desktops get the in-page camera.
  const [phone] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);

  const use = async (src: Blob | undefined) => {
    setError("");
    if (!src) return;
    if (src.size > MAX_SOURCE_BYTES) return setError("This photo is too large to open. Choose a smaller one.");
    setBusy(true);
    try {
      const jpeg = await toProductJpeg(src);
      if (jpeg.size > MAX_PHOTO_BYTES) throw new Error("too-big");
      onPick({ blob: jpeg, ext: "jpg" });
    } catch {
      setError("This file could not be opened as a photo. Take a new photo, or choose a JPG, PNG or WebP image.");
    } finally {
      setBusy(false);
    }
  };

  const fileInput = (captureCamera: boolean) => (
    <input
      className={flow.srInput}
      type="file"
      accept="image/*"
      {...(captureCamera ? { capture: "environment" as const } : {})}
      disabled={busy}
      onChange={(e) => {
        use(e.target.files?.[0]);
        e.target.value = "";
      }}
    />
  );

  return (
    <>
      <Heading n={2} crumb={CRUMBS[1]}>
        Add a product photo
      </Heading>
      <Lead>Optional. Take a photo of the pack, or choose one you already have. Large photos are made smaller automatically.</Lead>
      <div className={styles.photoRow} {...rv(2)}>
        <div className={styles.photoPreview} aria-busy={busy || undefined}>
          {current ? (
            <img src={current} alt="Selected product photo" width={240} height={180} />
          ) : (
            <span aria-hidden="true">No photo yet</span>
          )}
          {busy && <span className={styles.photoBusy}>Preparing photo…</span>}
        </div>
        <div className={styles.photoActions}>
          <div className={styles.photoButtons}>
            {phone ? (
              <label className={`${styles.upload} ${styles.uploadPrimary} square-keep`}>
                {fileInput(true)}
                <CameraIcon />
                {current ? "Take a new photo" : "Take photo"}
              </label>
            ) : (
              <button type="button" className={`${styles.upload} ${styles.uploadPrimary} square-keep`} disabled={busy} onClick={() => setCamera(true)}>
                <CameraIcon />
                {current ? "Take a new photo" : "Take photo"}
              </button>
            )}
            <label className={`${styles.upload} square-keep`}>
              {fileInput(false)}
              <ImageIcon />
              {phone ? "Choose from gallery" : "Choose from files"}
            </label>
          </div>
          {current && (
            <button type="button" className={`${flow.textLink} square-keep`} onClick={onRemove}>
              Remove photo
            </button>
          )}
          <p className={styles.photoTip}>Place the pack on a plain surface in good light, with the name in the middle. The edges may be trimmed to fit the card.</p>
        </div>
      </div>
      <FieldError id="image-error" show={Boolean(error)}>
        {error}
      </FieldError>
      {camera && (
        <CameraCapture
          onClose={() => setCamera(false)}
          onCapture={(photo) => {
            setCamera(false);
            use(photo);
          }}
        />
      )}
      <Nav onBack={back} i={3}>
        <PrimaryButton onClick={next} width={220} i={4}>
          Prices{"  "}
          <Arrow />
        </PrimaryButton>
      </Nav>
    </>
  );
}
