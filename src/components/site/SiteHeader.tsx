"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { matches } from "@/lib/format";
import type { Product } from "@/lib/types";
import { ASSETS, HOSPITAL, tel } from "@/lib/site";
import { useScrollLock } from "@/lib/useScrollLock";
import shared from "./shared.module.css";
import styles from "./SiteHeader.module.css";

const LINKS = [
  { label: "Hospital", href: HOSPITAL.website, external: true },
  { label: "Weekly stock", href: "/#stock" },
];

/** Fired on window when the header search runs; the price list listens for it. */
export const SEARCH_EVENT = "mms:search";

function runSearch(query: string) {
  window.dispatchEvent(new CustomEvent<string>(SEARCH_EVENT, { detail: query.trim() }));
  document.getElementById("prices")?.scrollIntoView({ behavior: "smooth", block: "start" });
  history.replaceState(null, "", "#prices");
}

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M4 20c0-3.6 3.6-6 8-6s8 2.4 8 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

type Suggestion = { id: string; name: string; sub: string };

function useSuggestions(query: string, products: Product[]): Suggestion[] {
  return useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    const seen = new Set<string>();
    const out: Suggestion[] = [];
    for (const p of products) {
      if (!matches(q, p.brand_name, p.generic_name, p.manufacturer)) continue;
      const key = p.brand_name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ id: p.id, name: p.brand_name, sub: `${p.generic_name} · ${p.manufacturer}` });
      if (out.length === 6) break;
    }
    return out;
  }, [query, products]);
}

function SearchForm({
  id,
  products,
  className,
  onDone,
}: {
  id: string;
  products: Product[];
  className?: string;
  onDone?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const list = useSuggestions(query, products);
  const open = focused && list.length > 0;
  const listId = `${id}-suggestions`;

  const run = (q: string) => {
    runSearch(q);
    setFocused(false);
    setActive(-1);
    inputRef.current?.blur();
    onDone?.();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(active >= 0 && list[active] ? list[active].name : query);
    if (active >= 0 && list[active]) setQuery(list[active].name);
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && list.length) {
      e.preventDefault();
      setFocused(true);
      setActive((i) => (i + 1) % list.length);
    } else if (e.key === "ArrowUp" && list.length) {
      e.preventDefault();
      setActive((i) => (i <= 0 ? list.length - 1 : i - 1));
    } else if (e.key === "Escape") {
      setFocused(false);
      setActive(-1);
    }
  };

  return (
    <form
      role="search"
      className={`${styles.search} ${className ?? ""}`}
      data-expanded={focused ? "true" : undefined}
      onSubmit={submit}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setFocused(false);
          setActive(-1);
        }
      }}
    >
      <label htmlFor={id} className={shared.visuallyHidden}>
        Search medicines
      </label>
      <input
        ref={inputRef}
        id={id}
        type="search"
        className={styles.searchInput}
        placeholder="Search medicines"
        autoComplete="off"
        maxLength={80}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(-1);
        }}
        onKeyDown={onKeyDown}
      />
      <button type="submit" className={`${styles.searchButton} square-keep`} aria-label="Search">
        <SearchIcon />
      </button>
      <ul id={listId} role="listbox" className={styles.suggest} hidden={!open} aria-label="Suggestions">
        {list.map((s, i) => (
          <li
            key={s.id}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setActive(i)}
            onClick={() => {
              setQuery(s.name);
              run(s.name);
            }}
          >
            <span className={styles.suggestName}>{s.name}</span>
            <span className={styles.suggestSub}>{s.sub}</span>
          </li>
        ))}
      </ul>
    </form>
  );
}

/** The lander's header (utility bar + nav), carrying the medical store's links. */
export default function SiteHeader({ products = [] }: { products?: Product[] }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div role="banner" className={styles.header} data-no-print>
      <div className={styles.utilityBar}>
        <div className={`${shared.container} ${styles.utilityInner}`}>
          <p className={styles.utilityLeft}>{HOSPITAL.addressLine}</p>
          <p className={styles.utilityRight}>
            FOR{" "}
            <a href={tel(HOSPITAL.emergencyPhone)} className={styles.utilityUnderline}>
              EMERGENCY SERVICES
            </a>{" "}
            CONTACT ON:{" "}
            <a href={tel(HOSPITAL.emergencyPhone)} className={styles.utilityPhone}>
              {HOSPITAL.emergencyPhone}
            </a>
          </p>
        </div>
      </div>

      <nav className={styles.nav} aria-label="Main">
        <div className={`${shared.container} ${styles.navInner}`}>
          <Link href="/" className={styles.brand} aria-label="Maya Medical Store home">
            <img className={styles.emblem} src={ASSETS.emblem} alt="" width={45} height={52} />
            <span className={styles.wordmark}>
              <span className={styles.wordmarkTitle}>Maya Medical Store</span>
              <span className={styles.wordmarkSub}>MAYA HOSPITAL AND MULTISPECIALITY CENTRE</span>
            </span>
          </Link>

          <div className={`${styles.cta} ${styles.searchSlot}`}>
            <SearchForm id="nav-search" products={products} />
          </div>

          <div className={styles.links}>
            {LINKS.map((l) =>
              l.external ? (
                <a key={l.href} href={l.href} className={styles.navLink}>
                  {l.label}
                </a>
              ) : (
                <Link key={l.href} href={l.href} className={styles.navLink}>
                  {l.label}
                </Link>
              ),
            )}
          </div>

          <Link href="/admin" className={styles.login} aria-label="Admin login" title="Admin login">
            <UserIcon />
          </Link>

          <button
            type="button"
            className={`${styles.menuToggle} square-keep`}
            aria-expanded={open}
            aria-controls="site-mobile-menu"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <span className={styles.menuBars} />
          </button>
        </div>

        <div
          id="site-mobile-menu"
          className={styles.mobileMenu}
          data-open={open}
          hidden={!open}
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className={styles.menuTop}>
            <Link href="/" className={styles.brand} onClick={() => setOpen(false)} aria-label="Maya Medical Store home">
              <img className={styles.emblem} src={ASSETS.emblem} alt="" width={45} height={52} />
              <span className={styles.wordmark}>
                <span className={styles.wordmarkTitle}>Maya Medical Store</span>
                <span className={styles.wordmarkSub}>MAYA HOSPITAL AND MULTISPECIALITY CENTRE</span>
              </span>
            </Link>
            <button
              ref={closeRef}
              type="button"
              className={`${styles.menuClose} square-keep`}
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className={styles.menuBody}>
            <SearchForm id="menu-search" products={products} onDone={() => setOpen(false)} />
            {LINKS.map((l) =>
              l.external ? (
                <a key={l.href} href={l.href} className={styles.menuLink}>
                  {l.label}
                </a>
              ) : (
                <Link key={l.href} href={l.href} className={styles.menuLink} onClick={() => setOpen(false)}>
                  {l.label}
                </Link>
              ),
            )}
            <Link href="/admin" className={`${styles.menuLink} ${styles.menuLogin}`} onClick={() => setOpen(false)}>
              <UserIcon />
              Admin login
            </Link>
          </div>
        </div>
      </nav>
    </div>
  );
}
