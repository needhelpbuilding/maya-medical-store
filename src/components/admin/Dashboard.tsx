"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { fetchAudit, fetchPharmacists, fetchProducts, fetchProfile, friendlyError } from "@/lib/data";
import { dateOnly, dateTime, daysSince, matches, rupees } from "@/lib/format";
import { ASSETS } from "@/lib/site";
import { PHOTO_BUCKET, photoUrl, productImageUrl, supabase } from "@/lib/supabase";
import { CATEGORIES, categoryLabel, type AuditEntry, type Category, type Pharmacist, type PharmacyProfile, type Product, type ProfileInput } from "@/lib/types";
import { clean, isEmail, isGstin, isPhone, len } from "@/lib/validate";
import shared from "@/components/site/shared.module.css";
import header from "@/components/site/SiteHeader.module.css";
import Pagination, { RECORDS_PER_PAGE, usePages } from "@/components/ui/Pagination";
import Select from "@/components/ui/Select";
import ConfirmDialog from "./ConfirmDialog";
import { FieldError, TextField, flow } from "./FlowShell";
import PharmacistFlow from "./PharmacistFlow";
import ProductFlow from "./ProductFlow";
import styles from "./Admin.module.css";

type Tab = "products" | "pharmacists" | "store" | "activity";

const TABS: { key: Tab; label: string }[] = [
  { key: "products", label: "Price list & stock" },
  { key: "pharmacists", label: "Pharmacists" },
  { key: "store", label: "Store details" },
  { key: "activity", label: "Activity log" },
];

type Editing =
  | { kind: "product"; item: Product | null }
  | { kind: "pharmacist"; item: Pharmacist | null }
  | { kind: "delete-product"; item: Product }
  | { kind: "delete-pharmacist"; item: Pharmacist }
  | null;

export default function Dashboard({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const [tab, setTab] = useState<Tab>("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [pharmacists, setPharmacists] = useState<Pharmacist[]>([]);
  const [profile, setProfile] = useState<PharmacyProfile | null>(null);
  const [loadError, setLoadError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [toast, setToast] = useState("");

  const reload = useCallback(async () => {
    try {
      const [p, ph, pr] = await Promise.all([fetchProducts(), fetchPharmacists(), fetchProfile()]);
      setProducts(p);
      setPharmacists(ph);
      setProfile(pr);
      setLoadError("");
    } catch (e) {
      setLoadError(friendlyError(e));
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load
    reload();
  }, [reload]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 4000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const deleteProduct = async (p: Product) => {
    const { data, error } = await supabase().from("products").delete().eq("id", p.id).select("id");
    if (error) throw error;
    if (!data?.length) throw new Error("not-deleted");
    setToast(`${p.brand_name} deleted.`);
    await reload();
  };

  const deletePharmacist = async (p: Pharmacist) => {
    const { data, error } = await supabase().from("pharmacists").delete().eq("id", p.id).select("id");
    if (error) throw error;
    if (!data?.length) throw new Error("not-deleted");
    if (p.photo_path) await supabase().storage.from(PHOTO_BUCKET).remove([p.photo_path]);
    setToast(`${p.name} deleted.`);
    await reload();
  };

  return (
    <div className={styles.dash}>
      <div role="banner" className={header.header}>
        <div className={header.utilityBar}>
          <div className={`${shared.container} ${header.utilityInner}`}>
            <p className={`${header.utilityLeft} ${styles.ribbonLeft}`}>MAYA MEDICAL STORE · ADMIN</p>
            <p className={`${header.utilityRight} ${styles.ribbonRight}`}>
              <span className={styles.ribbonLabel}>SIGNED IN AS </span>
              <span className={`${header.utilityPhone} ${styles.ribbonEmail}`}>{email.toUpperCase()}</span>
            </p>
          </div>
        </div>
        <nav className={header.nav} aria-label="Admin">
          <div className={`${shared.container} ${header.navInner} ${styles.navInner}`}>
            <Link href="/" className={`${header.brand} ${styles.brand}`} aria-label="Public page">
              <img className={header.emblem} src={ASSETS.emblem} alt="" width={45} height={52} />
              <span className={header.wordmark}>
                <span className={header.wordmarkTitle}>Maya Medical Store</span>
                <span className={header.wordmarkSub}>MAYA HOSPITAL AND MULTISPECIALITY CENTRE</span>
              </span>
            </Link>
            <div className={styles.navActions}>
              <Link href="/" target="_blank" rel="noopener" className={styles.navLink} aria-label="View public page (opens in a new tab)">
                <ExternalIcon />
                <span>View public page</span>
              </Link>
              <button type="button" className={`${styles.navBtn} square-keep`} onClick={onSignOut} aria-label="Sign out">
                <SignOutIcon />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </nav>
      </div>

      <main className={shared.container}>
        <div className={styles.tabsBar}>
        <div className={styles.tabs} role="tablist" aria-label="Sections">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              id={`tab-${t.key}`}
              aria-selected={tab === t.key}
              aria-controls={`panel-${t.key}`}
              className={styles.tab}
              onClick={(e) => {
                setTab(t.key);
                e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        </div>

        {loadError && (
          <p className={styles.banner} role="alert">
            {loadError}
          </p>
        )}

        <section id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className={styles.panel}>
          {!loaded ? (
            <p className={styles.muted}>Loading…</p>
          ) : tab === "products" ? (
            <ProductsPanel
              products={products}
              profile={profile}
              onAdd={() => setEditing({ kind: "product", item: null })}
              onEdit={(item) => setEditing({ kind: "product", item })}
              onDelete={(item) => setEditing({ kind: "delete-product", item })}
              onStockChecked={async () => {
                const { error } = await supabase()
                  .from("pharmacy_profile")
                  .update({ stock_checked_at: new Date().toISOString() })
                  .eq("id", true);
                setToast(error ? friendlyError(error) : "Stock marked as checked today.");
                await reload();
              }}
            />
          ) : tab === "pharmacists" ? (
            <PharmacistsPanel
              list={pharmacists}
              onAdd={() => setEditing({ kind: "pharmacist", item: null })}
              onEdit={(item) => setEditing({ kind: "pharmacist", item })}
              onDelete={(item) => setEditing({ kind: "delete-pharmacist", item })}
            />
          ) : tab === "store" ? (
            <StorePanel
              profile={profile}
              onSaved={async () => {
                setToast("Store details saved.");
                await reload();
              }}
            />
          ) : (
            <ActivityPanel />
          )}
        </section>
      </main>

      {toast && (
        <p className={styles.toast} role="status">
          {toast}
        </p>
      )}

      {editing?.kind === "product" && (
        <ProductFlow product={editing.item} onClose={() => setEditing(null)} onSaved={reload} />
      )}
      {editing?.kind === "pharmacist" && (
        <PharmacistFlow pharmacist={editing.item} onClose={() => setEditing(null)} onSaved={reload} />
      )}
      {editing?.kind === "delete-product" && (
        <ConfirmDialog
          title={`Delete ${editing.item.brand_name}?`}
          body="It will be removed from the public price list and stock page. The deletion is recorded in the activity log."
          confirmWord={editing.item.brand_name}
          onCancel={() => setEditing(null)}
          onConfirm={() => deleteProduct(editing.item)}
        />
      )}
      {editing?.kind === "delete-pharmacist" && (
        <ConfirmDialog
          title={`Delete ${editing.item.name}?`}
          body="Their details and photo will be removed from the public page. The deletion is recorded in the activity log."
          confirmWord={editing.item.registration_number}
          onCancel={() => setEditing(null)}
          onConfirm={() => deletePharmacist(editing.item)}
        />
      )}
    </div>
  );
}

function ExternalIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 4h6v6" />
      <path d="M20 4l-9 9" />
      <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

function SignOutIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
      <path d="M10 17l-5-5 5-5" />
      <path d="M5 12h11" />
    </svg>
  );
}

function Thumb({ path }: { path: string | null }) {
  const src = productImageUrl(path);
  return src ? (
    <img className={styles.thumb} src={src} alt="" width={44} height={44} loading="lazy" />
  ) : (
    <span className={styles.thumb} aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="7" width="16" height="13" rx="2" />
        <path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M12 11v5M9.5 13.5h5" />
      </svg>
    </span>
  );
}

/* ---------- Price list & stock ---------- */

function ProductsPanel({
  products,
  profile,
  onAdd,
  onEdit,
  onDelete,
  onStockChecked,
}: {
  products: Product[];
  profile: PharmacyProfile | null;
  onAdd: () => void;
  onEdit: (p: Product) => void;
  onDelete: (p: Product) => void;
  onStockChecked: () => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<Category | "all" | "hidden">("all");
  const [checking, setChecking] = useState(false);

  const rows = useMemo(
    () =>
      products.filter(
        (p) =>
          (cat === "all" || (cat === "hidden" ? !p.is_listed : p.category === cat)) &&
          matches(query, p.brand_name, p.generic_name, p.manufacturer),
      ),
    [products, query, cat],
  );
  const pages = usePages(rows, RECORDS_PER_PAGE);
  const top = useRef<HTMLDivElement>(null);
  const stale = daysSince(profile?.stock_checked_at) > 7;

  return (
    <>
      <div className={styles.panelHead}>
        <div>
          <h1 className={styles.panelTitle}>Price list & stock</h1>
          <p className={styles.muted}>
            {products.length.toLocaleString("en-IN")} items · stock last checked {dateOnly(profile?.stock_checked_at)}
          </p>
        </div>
        <div className={styles.headActions}>
          <button
            type="button"
            className={`${shared.button} ${shared.outlineAction} square-keep`}
            disabled={checking}
            onClick={async () => {
              setChecking(true);
              await onStockChecked();
              setChecking(false);
            }}
          >
            {checking ? "Saving…" : "Mark stock checked today"}
          </button>
          <button type="button" className={`${shared.button} ${shared.navy} square-keep`} onClick={onAdd}>
            + Add item
          </button>
        </div>
      </div>

      {stale && (
        <p className={styles.banner} role="status">
          The UPFSDA direction asks for stock details every week. Update quantities, then mark stock as checked.
        </p>
      )}

      <div ref={top} className={`${styles.toolbar} ${styles.listTop}`}>
        <label className={styles.search}>
          <span className={shared.visuallyHidden}>Search items</span>
          <input
            type="search"
            value={query}
            placeholder="Search brand, generic or company"
            maxLength={80}
            onChange={(e) => {
              setQuery(e.target.value);
              pages.setPage(1);
            }}
          />
        </label>
        <Select
          label="Show"
          className={styles.select}
          value={cat}
          options={[
            { value: "all", label: "All items" },
            ...CATEGORIES.map((c) => ({ value: c.value, label: c.label })),
            { value: "hidden", label: "Hidden from public" },
          ]}
          onChange={(v) => {
            setCat(v);
            pages.setPage(1);
          }}
        />
        <p className={styles.count} aria-live="polite">
          {rows.length.toLocaleString("en-IN")} {rows.length === 1 ? "item" : "items"}
        </p>
      </div>

      {rows.length === 0 ? (
        <p className={styles.empty}>{products.length ? "Nothing matches this search." : "No items yet. Add the first one."}</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={`${styles.table} ${styles.stack}`}>
            <thead>
              <tr>
                <th scope="col">Brand</th>
                <th scope="col">Generic</th>
                <th scope="col">Manufacturer</th>
                <th scope="col" className={styles.num}>PTR</th>
                <th scope="col" className={styles.num}>PTC</th>
                <th scope="col" className={styles.num}>Stock</th>
                <th scope="col">Stock date</th>
                <th scope="col"><span className={shared.visuallyHidden}>Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {pages.shown.map((p) => (
                <tr key={p.id} data-hidden={!p.is_listed || undefined}>
                  <td className={`${styles.strong} ${styles.cellMain}`}>
                    <span className={styles.itemCell}>
                      <Thumb path={p.image_path} />
                      <span>
                        {p.brand_name}
                        <span className={styles.sub}>
                          {categoryLabel(p.category)}
                          {p.pack_size && ` · ${p.pack_size}`}
                          {!p.is_listed && " · Hidden"}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td data-label="Generic">{p.generic_name}</td>
                  <td data-label="Manufacturer">{p.manufacturer}</td>
                  <td data-label="PTR" className={styles.num}>{rupees(p.ptr)}</td>
                  <td data-label="PTC" className={`${styles.num} ${styles.strong}`}>{rupees(p.ptc)}</td>
                  <td data-label="Stock" className={styles.num}>{p.stock_qty.toLocaleString("en-IN")}</td>
                  <td data-label="Stock date" className={`${styles.nowrap} ${daysSince(p.stock_updated_at) > 7 ? styles.old : ""}`}>{dateOnly(p.stock_updated_at)}</td>
                  <td className={`${styles.actions} ${styles.cellActions}`}>
                    <button type="button" className={`${styles.linkBtn} square-keep`} onClick={() => onEdit(p)} aria-label={`Edit ${p.brand_name}`}>
                      Edit
                    </button>
                    <button type="button" className={`${styles.linkBtn} ${styles.danger} square-keep`} onClick={() => onDelete(p)} aria-label={`Delete ${p.brand_name}`}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination pages={pages} label="Price list and stock" top={top} />
    </>
  );
}

/* ---------- Pharmacists ---------- */

function PharmacistsPanel({
  list,
  onAdd,
  onEdit,
  onDelete,
}: {
  list: Pharmacist[];
  onAdd: () => void;
  onEdit: (p: Pharmacist) => void;
  onDelete: (p: Pharmacist) => void;
}) {
  return (
    <>
      <div className={styles.panelHead}>
        <div>
          <h1 className={styles.panelTitle}>Pharmacists</h1>
          <p className={styles.muted}>Name, registration number and photo of every pharmacist on the counter.</p>
        </div>
        <button type="button" className={`${shared.button} ${shared.navy} square-keep`} onClick={onAdd}>
          + Add pharmacist
        </button>
      </div>
      {list.length === 0 ? (
        <p className={styles.empty}>No pharmacists yet. The order requires at least one.</p>
      ) : (
        <ul className={styles.people}>
          {list.map((p) => {
            const src = photoUrl(p.photo_path);
            return (
              <li key={p.id} className={styles.person} data-hidden={!p.is_active || undefined}>
                {src ? (
                  <img className={styles.personPhoto} src={src} alt="" width={104} height={124} />
                ) : (
                  <span className={styles.personPhoto} aria-hidden="true">
                    No photo
                  </span>
                )}
                <div className={styles.personBody}>
                  <p className={styles.personName}>{p.name}</p>
                  <p className={styles.sub}>Reg. no. {p.registration_number}</p>
                  <p className={styles.sub}>{[p.qualification, p.shift].filter(Boolean).join(" · ")}</p>
                  {!p.is_active && <p className={styles.sub}>Hidden from the public page</p>}
                  <div className={styles.personActions}>
                    <button type="button" className={`${styles.linkBtn} square-keep`} onClick={() => onEdit(p)}>
                      Edit
                    </button>
                    <button type="button" className={`${styles.linkBtn} ${styles.danger} square-keep`} onClick={() => onDelete(p)}>
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

/* ---------- Store details ---------- */

function StorePanel({ profile, onSaved }: { profile: PharmacyProfile | null; onSaved: () => Promise<void> }) {
  const [d, setD] = useState<ProfileInput>(() => ({
    name: profile?.name ?? "",
    address: profile?.address ?? "",
    drug_license_no: profile?.drug_license_no ?? "",
    licence_holder: profile?.licence_holder ?? "",
    gstin: profile?.gstin ?? "",
    phone: profile?.phone ?? "",
    email: profile?.email ?? "",
    hours: profile?.hours ?? "",
  }));
  const hasHolder = profile?.licence_holder !== undefined;
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (patch: Partial<ProfileInput>) => setD((s) => ({ ...s, ...patch }));

  const errors = {
    name: !len(d.name, 2, 120),
    address: !len(d.address, 0, 400),
    licence: !len(d.drug_license_no, 0, 120),
    holder: !len(d.licence_holder ?? "", 0, 120),
    gstin: !isGstin(d.gstin.trim().toUpperCase()),
    phone: !isPhone(d.phone.trim()),
    email: !isEmail(d.email.trim()),
    hours: !len(d.hours, 0, 120),
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (Object.values(errors).some(Boolean)) {
      setTried(true);
      return;
    }
    setBusy(true);
    setError("");
    const input: ProfileInput = {
      name: clean(d.name),
      address: clean(d.address),
      drug_license_no: clean(d.drug_license_no),
      // Older databases do not have this column until the migration is run.
      ...(hasHolder ? { licence_holder: clean(d.licence_holder ?? "") } : {}),
      gstin: d.gstin.trim().toUpperCase(),
      phone: d.phone.trim(),
      email: d.email.trim().toLowerCase(),
      hours: clean(d.hours),
    };
    const { data, error: err } = await supabase().from("pharmacy_profile").update(input).eq("id", true).select("name");
    setBusy(false);
    if (err || !data?.length) {
      setError(err ? friendlyError(err) : "Not saved: your session lost permission. Sign in again.");
      return;
    }
    await onSaved();
  };

  return (
    <form className={styles.storeForm} onSubmit={submit} noValidate>
      <div className={styles.panelHead}>
        <div>
          <h1 className={styles.panelTitle}>Store details</h1>
          <p className={styles.muted}>Shown on the public page. Last updated {dateTime(profile?.updated_at)}.</p>
        </div>
      </div>
      <TextField id="s-name" label="Pharmacy name" value={d.name} onChange={(v) => set({ name: v })} maxLength={120} error="Enter the pharmacy name." showError={tried && errors.name} i={0} />
      <TextField id="s-address" label="Address" value={d.address} onChange={(v) => set({ address: v })} maxLength={400} error="Keep the address under 400 characters." showError={tried && errors.address} i={0} />
      <div className={flow.pair}>
        <TextField id="s-licence" label="Drug licence number(s)" value={d.drug_license_no} onChange={(v) => set({ drug_license_no: v })} maxLength={120} placeholder="Form 20 / Form 21" error="Keep this under 120 characters." showError={tried && errors.licence} i={0} />
        {hasHolder && (
          <TextField id="s-holder" label="Licence holder's name" value={d.licence_holder ?? ""} onChange={(v) => set({ licence_holder: v })} maxLength={120} placeholder="As written on the licence" error="Keep this under 120 characters." showError={tried && errors.holder} i={0} />
        )}
        <TextField id="s-gstin" label="GSTIN" value={d.gstin} onChange={(v) => set({ gstin: v.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 15) })} spellCheck={false} placeholder="09ABCDE1234F1Z5" error="A GSTIN has 15 characters, starting with 2 digits." showError={tried && errors.gstin} i={0} />
        <TextField id="s-phone" label="Phone" type="tel" value={d.phone} onChange={(v) => set({ phone: v })} maxLength={20} placeholder="+91 …" error="Enter a valid phone number." showError={tried && errors.phone} i={0} />
        <TextField id="s-email" label="Email" type="email" value={d.email} onChange={(v) => set({ email: v })} maxLength={254} error="Enter a valid email." showError={tried && errors.email} i={0} />
      </div>
      <TextField id="s-hours" label="Opening hours" value={d.hours} onChange={(v) => set({ hours: v })} maxLength={120} placeholder="Open 24 hours" error="Keep this under 120 characters." showError={tried && errors.hours} i={0} />
      <FieldError id="store-error" show={Boolean(error)}>
        {error}
      </FieldError>
      <div className={styles.formActions}>
        <button type="submit" className={`${flow.primary} square-keep`} disabled={busy} data-busy={busy || undefined}>
          {busy && <span className={flow.spinner} aria-hidden="true" />}
          {busy ? "Saving" : "Save store details"}
        </button>
      </div>
    </form>
  );
}

/* ---------- Activity log ---------- */

const IGNORE = new Set(["updated_at", "updated_by", "stock_updated_at", "created_at"]);

function describe(e: AuditEntry): string {
  const row = (e.new_data ?? e.old_data ?? {}) as Record<string, unknown>;
  const name = String(row.brand_name ?? row.name ?? "Store details");
  if (e.action !== "UPDATE" || !e.old_data || !e.new_data) return name;
  const changed = Object.keys(e.new_data).filter(
    (k) => !IGNORE.has(k) && JSON.stringify(e.new_data?.[k]) !== JSON.stringify(e.old_data?.[k]),
  );
  return changed.length ? `${name} — ${changed.map((k) => k.replace(/_/g, " ")).join(", ")}` : name;
}

const ACTION = { INSERT: "Added", UPDATE: "Edited", DELETE: "Deleted" } as const;
const TABLE: Record<string, string> = { products: "Item", pharmacists: "Pharmacist", pharmacy_profile: "Store" };

function ActivityPanel() {
  const [rows, setRows] = useState<AuditEntry[] | null>(null);
  const [error, setError] = useState("");
  const pages = usePages(rows ?? [], RECORDS_PER_PAGE);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    fetchAudit(200)
      .then(setRows)
      .catch((e) => setError(friendlyError(e)));
  }, []);
  return (
    <>
      <div ref={top} className={`${styles.panelHead} ${styles.listTop}`}>
        <div>
          <h1 className={styles.panelTitle}>Activity log</h1>
          <p className={styles.muted}>Every change, who made it and when. Entries cannot be edited or deleted.</p>
        </div>
      </div>
      {error && <p className={styles.banner}>{error}</p>}
      {!rows ? (
        <p className={styles.muted}>Loading…</p>
      ) : rows.length === 0 ? (
        <p className={styles.empty}>No changes yet.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={`${styles.table} ${styles.stack}`}>
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Who</th>
                <th scope="col">What</th>
                <th scope="col">Change</th>
              </tr>
            </thead>
            <tbody>
              {pages.shown.map((e) => (
                <tr key={e.id}>
                  <td className={`${styles.nowrap} ${styles.cellMain}`}>{dateTime(e.occurred_at)}</td>
                  <td data-label="Who" className={styles.breakAll}>{e.actor_email ?? "—"}</td>
                  <td data-label="What" className={styles.nowrap}>
                    <span>
                      <span className={styles.action} data-action={e.action}>
                        {ACTION[e.action]}
                      </span>{" "}
                      {TABLE[e.table_name] ?? e.table_name}
                    </span>
                  </td>
                  <td data-label="Change">{describe(e)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination pages={pages} label="Activity log" top={top} />
    </>
  );
}
