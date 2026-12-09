"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { friendlyError } from "@/lib/data";
import { PHOTO_BUCKET, photoUrl, supabase } from "@/lib/supabase";
import type { Pharmacist, PharmacistInput } from "@/lib/types";
import { MAX_PHOTO_BYTES, PHOTO_TYPES, clean, len, sniffImage } from "@/lib/validate";
import FlowShell, { Arrow, Check, FieldError, Heading, Lead, Nav, PrimaryButton, TextField, flow, focusFirstInvalid, rv } from "./FlowShell";
import styles from "./Admin.module.css";

const CRUMBS = ["Details", "Photo", "Review", "Saved"];

interface Draft {
  name: string;
  registration_number: string;
  qualification: string;
  shift: string;
  is_active: boolean;
  sort_order: string;
}

/** Add or edit a pharmacist. The photo is uploaded only when saving. */
export default function PharmacistFlow({
  pharmacist,
  onClose,
  onSaved,
}: {
  pharmacist: Pharmacist | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = Boolean(pharmacist);
  const [id] = useState(() => pharmacist?.id ?? crypto.randomUUID());
  const [d, setD] = useState<Draft>({
    name: pharmacist?.name ?? "",
    registration_number: pharmacist?.registration_number ?? "",
    qualification: pharmacist?.qualification ?? "",
    shift: pharmacist?.shift ?? "",
    is_active: pharmacist?.is_active ?? true,
    sort_order: String(pharmacist?.sort_order ?? 0),
  });
  const [file, setFile] = useState<{ blob: File; ext: "jpg" | "png" | "webp" } | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [step, setStep] = useState(1);
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");

  const preview = useMemo(() => (file ? URL.createObjectURL(file.blob) : null), [file]);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);
  const currentPhoto = removePhoto ? null : preview ?? photoUrl(pharmacist?.photo_path ?? null);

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
    const oldPath = pharmacist?.photo_path ?? null;
    let photo_path: string | null = removePhoto ? null : oldPath;

    try {
      if (file) {
        const path = `${id}/${crypto.randomUUID()}.${file.ext}`;
        const { error } = await client.storage.from(PHOTO_BUCKET).upload(path, file.blob, {
          contentType: file.blob.type,
          cacheControl: "31536000",
          upsert: false,
        });
        if (error) throw error;
        photo_path = path;
      }

      const input: PharmacistInput = {
        name: clean(d.name),
        registration_number: clean(d.registration_number).toUpperCase(),
        qualification: clean(d.qualification),
        shift: clean(d.shift),
        photo_path,
        is_active: d.is_active,
        sort_order: Number(d.sort_order) || 0,
      };
      const db = client.from("pharmacists");
      const res = pharmacist
        ? await db.update(input).eq("id", pharmacist.id).eq("updated_at", pharmacist.updated_at).select("id")
        : await db.insert({ id, ...input }).select("id");
      if (res.error) throw res.error;
      if (!res.data?.length) {
        if (file && photo_path) await client.storage.from(PHOTO_BUCKET).remove([photo_path]);
        setSaveError("Not saved: this record was changed by someone else, or your session lost permission. Close and reload.");
        setBusy(false);
        return;
      }
      // The old photo is no longer referenced.
      if (oldPath && oldPath !== photo_path) await client.storage.from(PHOTO_BUCKET).remove([oldPath]);
    } catch (e) {
      if (file && photo_path && photo_path !== oldPath) await client.storage.from(PHOTO_BUCKET).remove([photo_path]);
      setSaveError(friendlyError(e));
      setBusy(false);
      return;
    }
    setBusy(false);
    onSaved();
    go(4);
  };

  const shell = (children: React.ReactNode) => (
    <FlowShell
      label={editing ? "Edit pharmacist" : "Add pharmacist"}
      crumbRoot={editing ? "Edit pharmacist" : "Add pharmacist"}
      crumb={CRUMBS[step - 1]}
      step={step}
      total={4}
      onExit={onClose}
      view={step}
      dir={dir}
      portal
    >
      {children}
    </FlowShell>
  );

  if (step === 1) return shell(<StepDetails d={d} set={set} next={() => go(2)} />);

  if (step === 2)
    return shell(
      <StepPhoto
        current={currentPhoto}
        hasPhoto={Boolean(currentPhoto)}
        onPick={(f) => {
          setFile(f);
          setRemovePhoto(false);
        }}
        onRemove={() => {
          setFile(null);
          setRemovePhoto(true);
        }}
        active={d.is_active}
        setActive={(v) => set({ is_active: v })}
        back={() => go(1)}
        next={() => go(3)}
      />,
    );

  if (step === 3)
    return shell(
      <>
        <Heading n={3} crumb={CRUMBS[2]}>
          Check before saving
        </Heading>
        <Lead>This is how the pharmacist will appear on the public page.</Lead>
        <div className={`${flow.summary} ${styles.personSummary}`} {...rv(2)}>
          {currentPhoto ? (
            <img className={styles.personPhoto} src={currentPhoto} alt="" width={104} height={124} />
          ) : (
            <span className={styles.personPhoto} aria-hidden="true">
              No photo
            </span>
          )}
          <div>
            <div className={flow.summaryHead}>
              <p className={flow.cardEyebrow}>{d.is_active ? "Shown on the public page" : "Hidden from the public page"}</p>
              <button type="button" className={`${flow.textLink} ${flow.editLink} square-keep`} onClick={() => go(1)}>
                Edit details
              </button>
            </div>
            <p className={flow.summaryName}>{clean(d.name)}</p>
            <p className={flow.summaryDept}>Registration no. {clean(d.registration_number).toUpperCase()}</p>
            <p className={flow.summaryPlace}>{[clean(d.qualification), clean(d.shift)].filter(Boolean).join(" · ") || "—"}</p>
          </div>
        </div>
        <FieldError id="save-error" show={Boolean(saveError)}>
          {saveError}
        </FieldError>
        <Nav onBack={() => go(2)} i={3}>
          <PrimaryButton onClick={save} busy={busy} width={240} i={4}>
            {busy ? "Saving" : editing ? "Save changes" : "Add pharmacist"}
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
        {editing ? "Changes saved" : "Pharmacist added"}
      </h2>
      <Lead i={2}>{clean(d.name)}’s details are saved.</Lead>
      <Nav i={3}>
        <PrimaryButton onClick={onClose} i={4}>
          Back to the list{"  "}
          <Arrow />
        </PrimaryButton>
      </Nav>
    </>,
  );
}

function StepDetails({ d, set, next }: { d: Draft; set: (p: Partial<Draft>) => void; next: () => void }) {
  const [tried, setTried] = useState(false);
  const errors = {
    name: !len(d.name, 2, 120),
    reg: !len(d.registration_number, 2, 60),
    qual: !len(d.qualification, 0, 80),
    shift: !len(d.shift, 0, 80),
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
        Who is the pharmacist?
      </Heading>
      <Lead>As registered with the UP State Pharmacy Council.</Lead>
      <TextField id="ph-name" label="Full name" value={d.name} onChange={(v) => set({ name: v })} maxLength={120} autoComplete="off" placeholder="e.g. Rakesh Kumar" error="Enter the full name (2–120 characters)." showError={tried && errors.name} i={2} />
      <div className={flow.pair}>
        <TextField id="ph-reg" label="Registration number" value={d.registration_number} onChange={(v) => set({ registration_number: v })} maxLength={60} autoComplete="off" spellCheck={false} placeholder="e.g. UP-12345" error="Enter the registration number." showError={tried && errors.reg} i={3} />
        <TextField id="ph-qual" label="Qualification (optional)" value={d.qualification} onChange={(v) => set({ qualification: v })} maxLength={80} placeholder="e.g. D.Pharm" error="Keep this under 80 characters." showError={tried && errors.qual} i={4} />
      </div>
      <div className={flow.pair}>
        <TextField id="ph-shift" label="Duty hours (optional)" value={d.shift} onChange={(v) => set({ shift: v })} maxLength={80} placeholder="e.g. 8 AM – 8 PM" error="Keep this under 80 characters." showError={tried && errors.shift} i={5} />
        <TextField id="ph-order" label="Order on the page" inputMode="numeric" value={d.sort_order} onChange={(v) => set({ sort_order: v.replace(/\D/g, "").slice(0, 3) })} placeholder="0" i={6} />
      </div>
      <Nav i={7}>
        <PrimaryButton type="submit" width={220} i={8}>
          Photo{"  "}
          <Arrow />
        </PrimaryButton>
      </Nav>
    </form>
  );
}

function StepPhoto({
  current,
  hasPhoto,
  onPick,
  onRemove,
  active,
  setActive,
  back,
  next,
}: {
  current: string | null;
  hasPhoto: boolean;
  onPick: (f: { blob: File; ext: "jpg" | "png" | "webp" }) => void;
  onRemove: () => void;
  active: boolean;
  setActive: (v: boolean) => void;
  back: () => void;
  next: () => void;
}) {
  const [error, setError] = useState("");

  const pick = async (f: File | undefined) => {
    setError("");
    if (!f) return;
    if (!PHOTO_TYPES[f.type]) return setError("Use a JPG, PNG or WebP photo.");
    if (f.size > MAX_PHOTO_BYTES) return setError("The photo must be 2 MB or smaller.");
    const real = await sniffImage(f);
    if (!real || real !== PHOTO_TYPES[f.type]) return setError("This file is not a real image. Choose another photo.");
    onPick({ blob: f, ext: real });
  };

  return (
    <>
      <Heading n={2} crumb={CRUMBS[1]}>
        Add a clear, recent photo
      </Heading>
      <Lead>A passport-style photo works best. JPG, PNG or WebP, up to 2 MB.</Lead>
      <div className={styles.photoRow} {...rv(2)}>
        {current ? (
          <img className={styles.personPhoto} src={current} alt="Selected photo" width={104} height={124} />
        ) : (
          <span className={styles.personPhoto} aria-hidden="true">
            No photo
          </span>
        )}
        <div className={styles.photoActions}>
          <label className={`${styles.upload} square-keep`}>
            <input
              className={flow.srInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                pick(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {hasPhoto ? "Choose a different photo" : "Choose a photo"}
          </label>
          {hasPhoto && (
            <button type="button" className={`${flow.textLink} square-keep`} onClick={onRemove}>
              Remove photo
            </button>
          )}
        </div>
      </div>
      <FieldError id="photo-error" show={Boolean(error)}>
        {error}
      </FieldError>
      <Check checked={active} onChange={setActive} i={3}>
        Show this pharmacist on the public page
      </Check>
      <Nav onBack={back} i={4}>
        <PrimaryButton onClick={next} width={220} i={5}>
          Review{"  "}
          <Arrow />
        </PrimaryButton>
      </Nav>
    </>
  );
}
