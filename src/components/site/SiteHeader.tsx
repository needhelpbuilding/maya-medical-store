"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ASSETS, HOSPITAL, tel } from "@/lib/site";
import shared from "./shared.module.css";
import styles from "./SiteHeader.module.css";

const LINKS = [
  { label: "Hospital", href: HOSPITAL.website, external: true },
  { label: "Weekly stock", href: "/#stock" },
  { label: "Pharmacists", href: "/#pharmacists" },
  { label: "Store details", href: "/#store" },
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

function LoginIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10 16l4-4-4-4M14 12H4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SearchForm({ id, className, onDone }: { id: string; className?: string; onDone?: () => void }) {
  const [query, setQuery] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    runSearch(query);
    onDone?.();
  };
  return (
    <form role="search" className={`${styles.search} ${className ?? ""}`} onSubmit={submit}>
      <label htmlFor={id} className={shared.visuallyHidden}>
        Search medicines
      </label>
      <input
        id={id}
        type="search"
        className={styles.searchInput}
        placeholder="Search medicines"
        autoComplete="off"
        maxLength={80}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <button type="submit" className={`${styles.searchButton} square-keep`} aria-label="Search">
        <SearchIcon />
      </button>
    </form>
  );
}

/** The lander's header (utility bar + nav), carrying the medical store's links. */
export default function SiteHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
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

          <SearchForm id="nav-search" className={styles.cta} />

          <Link href="/admin" className={styles.login} aria-label="Admin login" title="Admin login">
            <LoginIcon />
          </Link>

          <button
            type="button"
            className={`${styles.menuToggle} square-keep`}
            aria-expanded={open}
            aria-controls="site-mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span className={styles.menuBars} data-open={open} />
          </button>
        </div>

        <div id="site-mobile-menu" className={styles.mobileMenu} data-open={open} hidden={!open}>
          <SearchForm id="menu-search" onDone={() => setOpen(false)} />
          {LINKS.map((l) =>
            l.external ? (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ) : (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ),
          )}
          <Link href="/admin" className={styles.menuLogin} onClick={() => setOpen(false)}>
            <LoginIcon />
            Admin login
          </Link>
        </div>
      </nav>
    </div>
  );
}
