"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { fetchPharmacists, fetchProducts, fetchProfile } from "@/lib/data";
import { dateOnly, matches, rupees } from "@/lib/format";
import { HOSPITAL } from "@/lib/site";
import { useScrollLock } from "@/lib/useScrollLock";
import { isConfigured, photoUrl, productImageUrl } from "@/lib/supabase";
import {
  CATEGORIES,
  categoryLabel,
  type Category,
  type Pharmacist,
  type PharmacyProfile,
  type Product,
} from "@/lib/types";
import Pagination, { CARDS_PER_PAGE, RECORDS_PER_PAGE, usePages } from "@/components/ui/Pagination";
import Approach from "./Approach";
import ContactCard from "./ContactCard";
import SiteFooter from "./SiteFooter";
import SiteHeader, { SEARCH_EVENT } from "./SiteHeader";
import shared from "./shared.module.css";
import styles from "./Disclosure.module.css";

type Load = "loading" | "ready" | "error" | "offline";

const LOW_STOCK = 10;

export default function Disclosure() {
  const [state, setState] = useState<Load>(isConfigured ? "loading" : "offline");
  const [products, setProducts] = useState<Product[]>([]);
  const [pharmacists, setPharmacists] = useState<Pharmacist[]>([]);
  const [profile, setProfile] = useState<PharmacyProfile | null>(null);

  useEffect(() => {
    if (!isConfigured) return;
    let live = true;
    Promise.all([fetchProducts(), fetchPharmacists(), fetchProfile()])
      .then(([p, ph, pr]) => {
        if (!live) return;
        // RLS already hides these from visitors; filter too, so a signed-in
        // admin viewing this page sees exactly what the public sees.
        setProducts(p.filter((x) => x.is_listed));
        setPharmacists(ph.filter((x) => x.is_active));
        setProfile(pr);
        setState("ready");
      })
      .catch(() => live && setState("error"));
    return () => {
      live = false;
    };
  }, []);

  const lastStock = useMemo(() => {
    const latest = products.reduce<string | null>(
      (m, p) => (!m || p.stock_updated_at > m ? p.stock_updated_at : m),
      null,
    );
    const checked = profile?.stock_checked_at ?? null;
    if (!checked) return latest;
    if (!latest) return checked;
    return checked > latest ? checked : latest;
  }, [products, profile]);

  // The pharmacist section, its hero link and its count appear only once
  // at least one active pharmacist has been added.
  const hasPharmacists = state === "ready" && pharmacists.length > 0;

  return (
    <>
      <SiteHeader products={products} />
      <main>
        <section className={styles.hero} aria-labelledby="hero-title">
          {/* The hospital itself, as the backdrop. */}
          <div className={`${shared.container} ${styles.heroInner}`}>
            <div>
              <h1 id="hero-title" className={styles.heroTitle}>
                Maya Medical Store
                <br />
                price list and stock
              </h1>
              <p className={styles.heroLead}>
                Prices of medicines, medical devices and nutraceuticals sold at the Maya Hospital pharmacy
                {hasPharmacists ? ", the weekly stock, and the registered pharmacists" : " and the weekly stock"}, published
                as directed by UPFSDA.
              </p>
              <div className={styles.heroActions}>
                <a href="#prices" className={`${shared.button} ${shared.navy}`}>
                  View the price list
                </a>
                {hasPharmacists && (
                  <a href="#pharmacists" className={`${shared.button} ${shared.outlineAction}`}>
                    Our pharmacists
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        <Metrics
          ready={state === "ready"}
          items={products.length}
          pharmacists={hasPharmacists ? pharmacists.length : null}
          lastStock={lastStock}
        />

        <PriceList products={products} state={state} />
        <StockList products={products} lastStock={lastStock} state={state} />
        {hasPharmacists && <Pharmacists list={pharmacists} />}
        <Approach />
        <StoreDetails profile={profile} />

        <Notice />
      </main>
      <SiteFooter />
    </>
  );
}

/* ---------- Metrics ---------- */

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <li className={styles.metric}>
      <span className={styles.metricValue}>{value}</span>
      <span className={styles.metricLabel}>{label}</span>
    </li>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Metrics({
  ready,
  items,
  pharmacists,
  lastStock,
}: {
  ready: boolean;
  items: number;
  pharmacists: number | null;
  lastStock: string | null;
}) {
  const stock = lastStock ? new Date(lastStock) : null;
  const cols = pharmacists === null ? 2 : 3;
  return (
    <section className={styles.metrics} aria-label="At a glance">
      <div className={shared.container}>
        <ul className={styles.metricList} style={{ "--cols": cols } as CSSProperties}>
          <Metric value={ready ? items.toLocaleString("en-IN") : "—"} label="Items listed" />
          {pharmacists !== null && <Metric value={String(pharmacists)} label="Registered pharmacists" />}
          <Metric
            value={ready && stock ? `${stock.getDate()} ${MONTHS[stock.getMonth()]}` : "—"}
            label="Stock last updated"
          />
        </ul>
      </div>
    </section>
  );
}

function Status({ state }: { state: Load }) {
  const text =
    state === "loading"
      ? "Loading the latest price list…"
      : state === "offline"
        ? "The price list is not connected yet. Please ask at the pharmacy counter."
        : "We could not load the price list right now. Please refresh, or ask at the pharmacy counter.";
  return (
    <p className={styles.status} role={state === "error" ? "alert" : "status"} aria-busy={state === "loading"}>
      {state === "loading" && <span className={styles.spinner} aria-hidden="true" />}
      {text}
    </p>
  );
}

/* ---------- Search + category filter ---------- */

function useFiltered(products: Product[], size: number, listen = false) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<Category | "all">("all");

  // Items matching the search, before the type filter: the dialog counts these.
  const searched = useMemo(
    () => products.filter((p) => matches(query, p.brand_name, p.generic_name, p.manufacturer)),
    [products, query],
  );
  const rows = useMemo(() => (cat === "all" ? searched : searched.filter((p) => p.category === cat)), [searched, cat]);
  const pages = usePages(rows, size);
  const { setPage } = pages;

  // The navbar's "Search medicines" bar searches this list.
  useEffect(() => {
    if (!listen) return;
    const onSearch = (e: Event) => {
      setQuery((e as CustomEvent<string>).detail ?? "");
      setCat("all");
      setPage(1);
    };
    window.addEventListener(SEARCH_EVENT, onSearch);
    return () => window.removeEventListener(SEARCH_EVENT, onSearch);
  }, [listen, setPage]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: searched.length };
    for (const p of searched) c[p.category] = (c[p.category] ?? 0) + 1;
    return c;
  }, [searched]);
  return {
    query,
    setQuery: (q: string) => {
      setQuery(q);
      setPage(1);
    },
    cat,
    setCat: (c: Category | "all") => {
      setCat(c);
      setPage(1);
    },
    rows,
    counts,
    pages,
    shown: pages.shown,
  };
}

function FunnelIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 5h16l-6.2 7.4v5.4l-3.6 1.8v-7.2L4 5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** "Filter" button that opens a dialog for choosing the product type. */
function FilterButton({ id, f }: { id: string; f: ReturnType<typeof useFiltered> }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  useScrollLock(open);
  const active = f.cat !== "all";
  const label = active ? CATEGORIES.find((c) => c.value === f.cat)?.label : null;

  const show = () => {
    ref.current?.showModal();
    setOpen(true);
  };
  const close = () => ref.current?.close();

  return (
    <>
      <button
        type="button"
        className={`${styles.filterButton} square-keep`}
        aria-haspopup="dialog"
        aria-controls={`${id}-filter`}
        data-active={active ? "true" : undefined}
        onClick={show}
      >
        <FunnelIcon />
        <span>{label ? `Filter: ${label}` : "Filter"}</span>
      </button>

      <dialog
        id={`${id}-filter`}
        ref={ref}
        className={styles.filterDialog}
        aria-labelledby={`${id}-filter-title`}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className={styles.filterHead}>
          <div>
            <h3 id={`${id}-filter-title`} className={styles.filterTitle}>
              Filter items
            </h3>
            <p className={styles.filterSub}>Show one type of product{f.query ? " in your search" : ""}.</p>
          </div>
          <button type="button" className={`${styles.filterClose} square-keep`} aria-label="Close" onClick={close}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <fieldset className={styles.filterGroup}>
          <legend className={shared.visuallyHidden}>Type of product</legend>
          {[{ value: "all" as const, label: "All items" }, ...CATEGORIES].map((c) => (
            <label key={c.value} className={styles.filterOption}>
              <input
                className={styles.filterRadio}
                type="radio"
                name={`${id}-type`}
                checked={f.cat === c.value}
                onChange={() => f.setCat(c.value)}
              />
              <span className={styles.filterDot} aria-hidden="true" />
              <span className={styles.filterLabel}>{c.label}</span>
              <span className={styles.filterCount}>{(f.counts[c.value] ?? 0).toLocaleString("en-IN")}</span>
            </label>
          ))}
        </fieldset>
        <div className={styles.filterFoot}>
          <button
            type="button"
            className={`${styles.filterClear} square-keep`}
            onClick={() => f.setCat("all")}
            disabled={!active}
          >
            Clear
          </button>
          <button type="button" className={`${styles.filterApply} square-keep`} onClick={close}>
            Show {f.rows.length.toLocaleString("en-IN")} {f.rows.length === 1 ? "item" : "items"}
          </button>
        </div>
      </dialog>
    </>
  );
}

function Toolbar({ id, f, center }: { id: string; f: ReturnType<typeof useFiltered>; center?: boolean }) {
  return (
    <div className={`${styles.toolbar} ${center ? styles.toolbarCenter : ""}`} data-no-print>
      <label className={styles.search}>
        <span className={shared.visuallyHidden}>Search by brand, generic name or manufacturer</span>
        <span className={styles.searchIcon} aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
            <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </span>
        <input
          id={`${id}-search`}
          type="search"
          value={f.query}
          placeholder="Search brand, generic name or company"
          autoComplete="off"
          maxLength={80}
          onChange={(e) => f.setQuery(e.target.value)}
        />
      </label>
      <FilterButton id={id} f={f} />
      <p className={styles.count} aria-live="polite">
        {f.rows.length.toLocaleString("en-IN")} {f.rows.length === 1 ? "item" : "items"}
      </p>
    </div>
  );
}

function Empty({ query }: { query: string }) {
  return (
    <p className={styles.empty}>
      {query ? `Nothing matches “${query}”. Try the generic (salt) name.` : "No items listed yet."}
    </p>
  );
}

/* ---------- Price list ---------- */

function PackIcon() {
  return (
    <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect x="9" y="14" width="30" height="26" rx="4" stroke="currentColor" strokeWidth="2" />
      <path d="M15 14V10a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4" stroke="currentColor" strokeWidth="2" />
      <path d="M24 21v12M18 27h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** One price-list item, shown like a store product: image, names, then the two prices. */
function ProductCard({ p }: { p: Product }) {
  const img = productImageUrl(p.image_path);
  return (
    <li className={styles.product}>
      <div className={styles.productMedia}>
        {img ? (
          <img src={img} alt={`${p.brand_name} pack`} width={320} height={240} loading="lazy" decoding="async" />
        ) : (
          <span className={styles.productPlaceholder}>
            <PackIcon />
          </span>
        )}
      </div>
      <div className={styles.productBody}>
        <h3 className={styles.productName}>{p.brand_name}</h3>
        <p className={styles.productGeneric}>{p.generic_name}</p>
        <p className={styles.productMeta}>
          {[p.category !== "medicine" ? categoryLabel(p.category) : "", p.manufacturer, p.pack_size]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <dl className={styles.productPrices}>
          <div>
            <dt>
              PTR <span>Price to Retail</span>
            </dt>
            <dd>{rupees(p.ptr)}</dd>
          </div>
          <div className={styles.productPtc}>
            <dt>
              PTC <span>Price to Consumer</span>
            </dt>
            <dd>{rupees(p.ptc)}</dd>
          </div>
        </dl>
      </div>
    </li>
  );
}

function PriceList({ products, state }: { products: Product[]; state: Load }) {
  const f = useFiltered(products, CARDS_PER_PAGE, true);
  const top = useRef<HTMLDivElement>(null);
  return (
    <section id="prices" className={styles.section} aria-labelledby="prices-title">
      <div className={shared.container}>
        <header className={styles.sectionHead}>
          <h2 id="prices-title" className={styles.sectionTitle}>
            Price list
          </h2>
          <p className={styles.sectionLead}>
            Manufacturer, brand, generic name, PTR and PTC for each item, in the UPFSDA format.
          </p>
        </header>

        <div ref={top} className={styles.listTop}>
          <Toolbar id="prices" f={f} />
        </div>

        {state !== "ready" ? (
          <Status state={state} />
        ) : f.rows.length === 0 ? (
          <Empty query={f.query} />
        ) : (
          <ul className={styles.productGrid}>
            {f.shown.map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </ul>
        )}
        {state === "ready" && <Pagination pages={f.pages} label="Price list" top={top} />}

        <dl className={styles.definitions}>
          <div>
            <dt>PTR · Price to Retail (Hospital)</dt>
            <dd>The rate at which the hospital pharmacy buys the item from the manufacturer or marketer.</dd>
          </div>
          <div>
            <dt>PTC · Price to Consumer</dt>
            <dd>The price the hospital pharmacy charges the patient for the item.</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

/* ---------- Weekly stock ---------- */

function stockStatus(qty: number) {
  if (qty <= 0) return { label: "Out of stock", tone: "out" };
  if (qty <= LOW_STOCK) return { label: "Low stock", tone: "low" };
  return { label: "In stock", tone: "in" };
}

function StockList({ products, lastStock, state }: { products: Product[]; lastStock: string | null; state: Load }) {
  const f = useFiltered(products, RECORDS_PER_PAGE);
  const top = useRef<HTMLDivElement>(null);
  return (
    <section id="stock" className={`${styles.section} ${styles.sectionWash}`} aria-labelledby="stock-title">
      <div className={shared.container}>
        <header className={styles.sectionHead}>
          <h2 id="stock-title" className={styles.sectionTitle}>
            Weekly stock
          </h2>
          <p className={styles.sectionLead}>
            {lastStock && (
              <>
                Stock last updated on <strong>{dateOnly(lastStock)}</strong>.{" "}
              </>
            )}
            Quantities change through the day; please confirm at the counter.
          </p>
        </header>
      </div>

      <div ref={top} className={`${styles.stockWide} ${styles.listTop}`}>
        {state !== "ready" ? <Status state={state} /> : <Toolbar id="stock" f={f} center />}
        {state !== "ready" ? null : f.rows.length === 0 ? (
          <Empty query={f.query} />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Brand name</th>
                  <th scope="col">Generic drug name</th>
                  <th scope="col">Pack</th>
                  <th scope="col" className={styles.num}>
                    Quantity
                  </th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {f.shown.map((p) => {
                  const s = stockStatus(p.stock_qty);
                  return (
                    <tr key={p.id}>
                      <td data-label="Brand" className={styles.brandCell}>
                        {p.brand_name}
                      </td>
                      <td data-label="Generic">{p.generic_name}</td>
                      <td data-label="Pack">{p.pack_size || "—"}</td>
                      <td data-label="Quantity" className={styles.num}>
                        {p.stock_qty.toLocaleString("en-IN")}
                      </td>
                      <td data-label="Status">
                        <span className={styles.stock} data-tone={s.tone}>
                          {s.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {state === "ready" && <Pagination pages={f.pages} label="Weekly stock" top={top} />}
      </div>
    </section>
  );
}

/* ---------- Pharmacists ---------- */

const initials = (name: string) =>
  name
    .replace(/^(dr|mr|mrs|ms)\.?\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

function Pharmacists({ list }: { list: Pharmacist[] }) {
  return (
    <section id="pharmacists" className={styles.section} aria-labelledby="pharmacists-title">
      <div className={shared.container}>
        <header className={styles.sectionHead}>
          <h2 id="pharmacists-title" className={styles.sectionTitle}>
            Pharmacists
          </h2>
          <p className={styles.sectionLead}>Registered pharmacists on duty at the counter.</p>
        </header>

        <ul className={styles.people}>
          {list.map((p) => {
            const src = photoUrl(p.photo_path);
            return (
              <li key={p.id} className={styles.person}>
                <div className={styles.personMedia}>
                  {src ? (
                    <img src={src} alt={`Photo of ${p.name}`} width={320} height={320} loading="lazy" decoding="async" />
                  ) : (
                    <span className={styles.initials} aria-hidden="true">
                      {initials(p.name)}
                    </span>
                  )}
                </div>
                <div className={styles.personBody}>
                  <h3 className={styles.personName}>{p.name}</h3>
                  {p.qualification && <p className={styles.personMeta}>{p.qualification}</p>}
                  <dl className={styles.personFacts}>
                    <div>
                      <dt>Registration no.</dt>
                      <dd>{p.registration_number}</dd>
                    </div>
                    {p.shift && (
                      <div>
                        <dt>Shift</dt>
                        <dd>{p.shift}</dd>
                      </div>
                    )}
                  </dl>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Store details ---------- */

function StoreDetails({ profile }: { profile: PharmacyProfile | null }) {
  // Until the store's own details are entered, show the hospital's.
  const name = profile?.name || "Maya Medical Store";
  const rows: [string, string][] = [
    ["Pharmacy", name],
    ["Address", profile?.address || HOSPITAL.fullAddress],
    ["Drug licence no.", profile?.drug_license_no ?? ""],
    ["Licence holder", profile?.licence_holder ?? ""],
    ["GSTIN", profile?.gstin ?? ""],
    ["Phone", profile?.phone || HOSPITAL.bookingPhone],
    ["Email", profile?.email ?? ""],
    ["Open", profile?.hours ?? ""],
  ];
  return (
    <section id="store" className={`${styles.section} ${styles.sectionWash}`} aria-labelledby="store-title">
      <div className={shared.container}>
        <header className={styles.sectionHead}>
          <h2 id="store-title" className={styles.sectionTitle}>
            Store details
          </h2>
        </header>
        <dl className={styles.details}>
          {rows
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
        </dl>
        <div className={styles.contactWrap}>
          <ContactCard />
        </div>
      </div>
    </section>
  );
}

/* ---------- Order notice ---------- */

function Notice() {
  return (
    <section className={styles.notice} aria-labelledby="notice-title">
      <div className={shared.container}>
        <div className={styles.noticeCard}>
          <h2 id="notice-title" className={styles.noticeTitle}>
            About this page
          </h2>
          <p>
            This information is published under the direction of the Food Safety and Drug Administration, Uttar Pradesh
            (UPFSDA), for pharmacies serving hospital patients. It is a public-interest self-disclosure by the pharmacy,
            not a price-control order, and is updated regularly.
          </p>
          <p lang="hi">
            यह जानकारी खाद्य सुरक्षा एवं औषधि प्रशासन, उत्तर प्रदेश के निर्देशानुसार जनहित में फार्मेसी द्वारा स्वैच्छिक रूप से
            (Self-disclosure) प्रदर्शित की गई है। यह मूल्य नियंत्रण आदेश नहीं है।
          </p>
        </div>
      </div>
    </section>
  );
}
