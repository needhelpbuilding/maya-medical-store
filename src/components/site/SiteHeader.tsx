"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useState } from "react";
import { ASSETS, HOSPITAL, tel } from "@/lib/site";
import shared from "./shared.module.css";
import styles from "./SiteHeader.module.css";

const LINKS = [
  { label: "Price list", href: "/#prices" },
  { label: "Weekly stock", href: "/#stock" },
  { label: "Pharmacists", href: "/#pharmacists" },
  { label: "Store details", href: "/#store" },
];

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
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className={styles.navLink}>
                {l.label}
              </Link>
            ))}
          </div>

          <Link href="/#prices" className={`${shared.button} ${shared.navy} ${styles.cta}`}>
            Search medicines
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
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <Link href="/#prices" className={`${shared.button} ${shared.navy} ${styles.menuCta}`} onClick={() => setOpen(false)}>
            Search medicines
          </Link>
        </div>
      </nav>
    </div>
  );
}
