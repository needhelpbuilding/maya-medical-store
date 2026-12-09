"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState } from "react";
import { fetchPharmacists, fetchProducts, fetchProfile } from "@/lib/data";
import { dateOnly, matches, rupees } from "@/lib/format";
import { HOSPITAL } from "@/lib/site";
import { isConfigured, photoUrl } from "@/lib/supabase";
import { CATEGORIES, categoryLabel, type Category, type Pharmacist, type PharmacyProfile, type Product } from "@/lib/types";
import Approach from "./Approach";
import SiteFooter from "./SiteFooter";
import SiteHeader from "./SiteHeader";
import shared from "./shared.module.css";
import styles from "./Disclosure.module.css";

type Load = "loading" | "ready" | "error" | "offline";

const PAGE = 60;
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

  return (
    <>
      <SiteHeader />
      <main>
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={`${shared.container} ${styles.heroGrid}`}>
            <div>
              <p className={styles.eyebrow}>UPFSDA SELF-DISCLOSURE · मूल्य एवं स्टॉक विवरण</p>
              <h1 id="hero-title" className={styles.heroTitle}>
                Medicine prices,
                <br />
                openly shared.
              </h1>
              <p className={styles.heroLead}>
                See what every medicine, medical device and nutraceutical costs at our hospital pharmacy, what
                we pay for it, what is in stock this week, and who the registered pharmacists on duty are.
              </p>
              <div className={styles.heroActions}>
                <a href="#prices" className={`${shared.button} ${shared.navy}`}>
                  View the price list
                </a>
                <a href="#pharmacists" className={`${shared.button} ${shared.outlineAction}`}>
                  Our pharmacists
                </a>
              </div>
            </div>
            <figure className={styles.heroPhoto}>
              <img
                src="/brand/hospital-facade.webp"
                alt="Front of Maya Hospital and Multi-Speciality Centre, Lakhimpur Kheri"
                width={960}
                height={960}
                fetchPriority="high"
              />
              <figcaption>Maya Hospital, Lakhimpur Kheri</figcaption>
            </figure>
          </div>
        </section>

        <Metrics
          ready={state === "ready"}
          items={products.length}
          pharmacists={pharmacists.length}
          lastStock={lastStock}
        />

        <Approach />

        <PriceList products={products} state={state} />
        <StockList products={products} lastStock={lastStock} state={state} />
        <Pharmacists list={pharmacists} state={state} />
        <StoreDetails profile={profile} />

        <Notice />
      </main>
      <SiteFooter />
    </>
  );
}

/* ---------- Metrics (count up when scrolled into view) ---------- */

function useCountUp(target: number, run: boolean, ms = 1400) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!run) return;
    // Reduced motion: jump straight to the number on the first frame.
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run, ms]);
  return value;
}

function Metric({ target, run, suffix = "", label }: { target: number | null; run: boolean; suffix?: string; label: string }) {
  const n = useCountUp(target ?? 0, run && target !== null);
  return (
    <li className={styles.metric}>
      <span className={styles.metricValue}>
        {target === null ? "—" : `${n.toLocaleString("en-IN")}${suffix}`}
      </span>
      <span className={styles.metricLabel}>{label}</span>
    </li>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Metrics({ ready, items, pharmacists, lastStock }: { ready: boolean; items: number; pharmacists: number; lastStock: string | null }) {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const run = ready && seen;
  const stock = lastStock ? new Date(lastStock) : null;
  return (
    <section ref={ref} className={styles.metrics} aria-label="At a glance">
      <div className={shared.container}>
        <ul className={styles.metricList}>
          <Metric target={ready ? items : null} run={run} label="Items listed" />
          <Metric target={ready ? pharmacists : null} run={run} label="Registered pharmacists" />
          <Metric
            target={ready && stock ? stock.getDate() : null}
            run={run}
            suffix={stock ? ` ${MONTHS[stock.getMonth()]}` : ""}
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

function useFiltered(products: Product[]) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<Category | "all">("all");
  const [limit, setLimit] = useState(PAGE);
  const rows = useMemo(
    () =>
      products.filter(
        (p) => (cat === "all" || p.category === cat) && matches(query, p.brand_name, p.generic_name, p.manufacturer),
      ),
    [products, query, cat],
  );
  return {
    query,
    setQuery: (q: string) => {
      setQuery(q);
      setLimit(PAGE);
    },
    cat,
    setCat: (c: Category | "all") => {
      setCat(c);
      setLimit(PAGE);
    },
    rows,
    shown: rows.slice(0, limit),
    more: () => setLimit((l) => l + PAGE),
  };
}

function Toolbar({ id, f }: { id: string; f: ReturnType<typeof useFiltered> }) {
  return (
    <div className={styles.toolbar} data-no-print>
      <label className={styles.search}>
        <span className={shared.visuallyHidden}>Search by brand, generic name or manufacturer</span>
        <span className={styles.searchIcon} aria-hidden="true">
          ⌕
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
      <div className={styles.chips} role="group" aria-label="Filter by type">
        {[{ value: "all" as const, label: "All" }, ...CATEGORIES].map((c) => (
          <button
            key={c.value}
            type="button"
            className={styles.chip}
            aria-pressed={f.cat === c.value}
            onClick={() => f.setCat(c.value)}
          >
            {c.label}
          </button>
        ))}
      </div>
      <p className={styles.count} aria-live="polite">
        {f.rows.length.toLocaleString("en-IN")} {f.rows.length === 1 ? "item" : "items"}
      </p>
    </div>
  );
}

function ShowMore({ f }: { f: ReturnType<typeof useFiltered> }) {
  if (f.shown.length >= f.rows.length) return null;
  return (
    <div className={styles.moreRow} data-no-print>
      <button type="button" className={`${shared.button} ${shared.outlineAction}`} onClick={f.more}>
        Show more ({(f.rows.length - f.shown.length).toLocaleString("en-IN")} left)
      </button>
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

function PriceList({ products, state }: { products: Product[]; state: Load }) {
  const f = useFiltered(products);
  return (
    <section id="prices" className={styles.section} aria-labelledby="prices-title">
      <div className={shared.container}>
        <header className={styles.sectionHead}>
          <p className={styles.eyebrow}>PRICE LIST · मूल्य सूची</p>
          <h2 id="prices-title" className={styles.sectionTitle}>
            What we pay, and what you pay.
          </h2>
          <p className={styles.sectionLead}>
            In the format set by the Food Safety and Drug Administration, Uttar Pradesh.
          </p>
        </header>

        {state !== "ready" ? (
          <Status state={state} />
        ) : (
          <Toolbar id="prices" f={f} />
        )}

        {state !== "ready" ? null : f.rows.length === 0 ? (
          <Empty query={f.query} />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Manufacturer name</th>
                  <th scope="col">Brand name</th>
                  <th scope="col">Generic drug name</th>
                  <th scope="col">Pack</th>
                  <th scope="col" className={styles.num}>
                    PTR
                    <span>Price to Retail (Hospital)</span>
                  </th>
                  <th scope="col" className={styles.num}>
                    PTC
                    <span>Price to Consumer</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {f.shown.map((p) => (
                  <tr key={p.id}>
                    <td data-label="Manufacturer">{p.manufacturer}</td>
                    <td data-label="Brand" className={styles.brandCell}>
                      {p.brand_name}
                      {p.category !== "medicine" && <span className={styles.tag}>{categoryLabel(p.category)}</span>}
                    </td>
                    <td data-label="Generic">{p.generic_name}</td>
                    <td data-label="Pack">{p.pack_size || "—"}</td>
                    <td data-label="PTR" className={styles.num}>
                      {rupees(p.ptr)}
                    </td>
                    <td data-label="PTC" className={`${styles.num} ${styles.ptc}`}>
                      {rupees(p.ptc)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <ShowMore f={f} />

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
  const f = useFiltered(products);
  return (
    <section id="stock" className={`${styles.section} ${styles.sectionWash}`} aria-labelledby="stock-title">
      <div className={shared.container}>
        <header className={styles.sectionHead}>
          <p className={styles.eyebrow}>WEEKLY STOCK · स्टॉक विवरण (साप्ताहिक)</p>
          <h2 id="stock-title" className={styles.sectionTitle}>
            What is on the shelf this week.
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

        {state !== "ready" ? (
          <Status state={state} />
        ) : (
          <Toolbar id="stock" f={f} />
        )}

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
        <ShowMore f={f} />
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

function Pharmacists({ list, state }: { list: Pharmacist[]; state: Load }) {
  return (
    <section id="pharmacists" className={styles.section} aria-labelledby="pharmacists-title">
      <div className={shared.container}>
        <header className={styles.sectionHead}>
          <p className={styles.eyebrow}>PHARMACISTS · नियुक्त फार्मासिस्ट</p>
          <h2 id="pharmacists-title" className={styles.sectionTitle}>
            Registered pharmacists on our counter.
          </h2>
        </header>

        {state !== "ready" ? (
          <Status state={state} />
        ) : list.length === 0 ? (
          <p className={styles.empty}>Pharmacist details will be listed here shortly.</p>
        ) : (
          <ul className={styles.people}>
            {list.map((p) => {
              const src = photoUrl(p.photo_path);
              return (
                <li key={p.id} className={styles.person}>
                  {src ? (
                    <img className={styles.photo} src={src} alt={`Photo of ${p.name}`} width={120} height={140} loading="lazy" />
                  ) : (
                    <span className={styles.photo} aria-hidden="true">
                      {initials(p.name)}
                    </span>
                  )}
                  <div>
                    <p className={styles.personName}>{p.name}</p>
                    {p.qualification && <p className={styles.personMeta}>{p.qualification}</p>}
                    <p className={styles.reg}>
                      Registration no. <strong>{p.registration_number}</strong>
                    </p>
                    {p.shift && <p className={styles.personMeta}>{p.shift}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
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
    ["GSTIN", profile?.gstin ?? ""],
    ["Phone", profile?.phone || HOSPITAL.bookingPhone],
    ["Email", profile?.email ?? ""],
    ["Open", profile?.hours ?? ""],
  ];
  return (
    <section id="store" className={`${styles.section} ${styles.sectionWash}`} aria-labelledby="store-title">
      <div className={shared.container}>
        <header className={styles.sectionHead}>
          <p className={styles.eyebrow}>STORE DETAILS · फार्मेसी विवरण</p>
          <h2 id="store-title" className={styles.sectionTitle}>
            {name}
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
            This information is published under the direction of the Food Safety and Drug Administration, Uttar
            Pradesh (UPFSDA), for pharmacies serving hospital patients. It is a public-interest self-disclosure by
            the pharmacy, not a price-control order, and is updated regularly.
          </p>
          <p lang="hi">
            यह जानकारी खाद्य सुरक्षा एवं औषधि प्रशासन, उत्तर प्रदेश के निर्देशानुसार जनहित में फार्मेसी द्वारा
            स्वैच्छिक रूप से (Self-disclosure) प्रदर्शित की गई है। यह मूल्य नियंत्रण आदेश नहीं है।
          </p>
        </div>
      </div>
    </section>
  );
}
