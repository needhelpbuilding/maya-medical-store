"use client";

import { useState, type FormEvent } from "react";
import { friendlyError } from "@/lib/data";
import { rupees } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import { CATEGORIES, categoryLabel, type Category, type Product, type ProductInput } from "@/lib/types";
import { clean, isMoney, isQty, len } from "@/lib/validate";
import FlowShell, { Arrow, Check, FieldError, Heading, Lead, Nav, PrimaryButton, TextField, flow, focusFirstInvalid, rv } from "./FlowShell";
import styles from "./Admin.module.css";

const CRUMBS = ["Product", "Prices", "Stock", "Review", "Saved"];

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

const toInput = (d: Draft): ProductInput => ({
  category: d.category,
  manufacturer: clean(d.manufacturer),
  brand_name: clean(d.brand_name),
  generic_name: clean(d.generic_name),
  pack_size: clean(d.pack_size),
  ptr: Number(d.ptr),
  ptc: Number(d.ptc),
  stock_qty: Number(d.stock_qty || 0),
  is_listed: d.is_listed,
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
  const [d, setD] = useState<Draft>(() => fromProduct(product));
  const [step, setStep] = useState(1);
  const [dir, setDir] = useState<"fwd" | "back">("fwd");
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const editing = Boolean(product);

  const set = (patch: Partial<Draft>) => setD((s) => ({ ...s, ...patch }));
  const go = (n: number) => {
    setDir(n > step ? "fwd" : "back");
    setStep(n);
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    setSaveError("");
    const input = toInput(d);
    const db = supabase().from("products");
    const res = product
      ? await db.update(input).eq("id", product.id).eq("updated_at", product.updated_at).select("id")
      : await db.insert(input).select("id");
    setBusy(false);
    if (res.error) {
      setSaveError(friendlyError(res.error));
      return;
    }
    if (!res.data?.length) {
      setSaveError("Not saved: this item was changed by someone else, or your session lost permission. Close and reload.");
      return;
    }
    onSaved();
    go(5);
  };

  const shell = (children: React.ReactNode) => (
    <FlowShell
      label={editing ? "Edit item" : "Add item"}
      crumbRoot={editing ? "Edit item" : "Add item"}
      crumb={CRUMBS[step - 1]}
      step={step}
      total={5}
      onExit={onClose}
      view={step}
      dir={dir}
      portal
    >
      {children}
    </FlowShell>
  );

  if (step === 1) return shell(<StepProduct d={d} set={set} next={() => go(2)} />);
  if (step === 2) return shell(<StepPrices d={d} set={set} back={() => go(1)} next={() => go(3)} />);
  if (step === 3) return shell(<StepStock d={d} set={set} back={() => go(2)} next={() => go(4)} />);
  if (step === 4)
    return shell(
      <>
        <Heading n={4} crumb={CRUMBS[3]}>
          Check before saving
        </Heading>
        <Lead>This is how the item will appear on the public price list.</Lead>

        <div className={flow.summary} {...rv(2)}>
          <div className={flow.summaryHead}>
            <p className={flow.cardEyebrow}>{categoryLabel(d.category)}</p>
            <button type="button" className={`${flow.textLink} ${flow.editLink} square-keep`} onClick={() => go(1)}>
              Edit product
            </button>
          </div>
          <p className={flow.summaryName}>{clean(d.brand_name)}</p>
          <p className={flow.summaryDept}>{clean(d.generic_name)}</p>
          <p className={flow.summaryPlace}>
            {clean(d.manufacturer)}
            {d.pack_size && ` · ${clean(d.pack_size)}`}
          </p>
        </div>

        <div className={flow.split}>
          <div className={flow.patientCard} {...rv(3)}>
            <p className={flow.cardEyebrow}>Prices</p>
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
            <button type="button" className={`${flow.textLink} ${styles.cardLink} square-keep`} onClick={() => go(2)}>
              Edit prices
            </button>
          </div>
          <div className={flow.patientCard} {...rv(4)}>
            <p className={flow.cardEyebrow}>Stock</p>
            <p className={styles.reviewBig}>{Number(d.stock_qty || 0).toLocaleString("en-IN")}</p>
            <p className={flow.noteSm}>{d.is_listed ? "Shown on the public list" : "Hidden from the public list"}</p>
            <button type="button" className={`${flow.textLink} ${styles.cardLink} square-keep`} onClick={() => go(3)}>
              Edit stock
            </button>
          </div>
        </div>

        <FieldError id="save-error" show={Boolean(saveError)}>
          {saveError}
        </FieldError>

        <Nav onBack={() => go(3)} i={5}>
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
          Prices{"  "}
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
      <Heading n={2} crumb={CRUMBS[1]}>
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
      <Heading n={3} crumb={CRUMBS[2]}>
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
