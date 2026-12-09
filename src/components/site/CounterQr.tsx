"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { ASSETS, siteUrl } from "@/lib/site";
import styles from "./CounterQr.module.css";

const NAVY = "#12314e";

const STEPS = [
  { title: "Open your camera", hindi: "कैमरा खोलें", icon: "camera" },
  { title: "Point at the code", hindi: "कोड पर रखें", icon: "scan" },
  { title: "See prices and stock", hindi: "दाम और स्टॉक देखें", icon: "list" },
] as const;

function StepIcon({ name }: { name: (typeof STEPS)[number]["icon"] }) {
  const common = { width: 26, height: 26, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true } as const;
  if (name === "camera")
    return (
      <svg {...common}>
        <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5v-9Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <circle cx="12" cy="13" r="3.2" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  if (name === "scan")
    return (
      <svg {...common}>
        <path d="M4 9V5h4M16 5h4v4M20 15v4h-4M8 19H4v-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M7 12h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg {...common}>
      <path d="M9 7h10M9 12h10M9 17h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M5 7h.01M5 12h.01M5 17h.01" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Printable counter poster. The UPFSDA direction asks pharmacies to show the
 * website address prominently at the counter and offer it by QR code.
 */
export default function CounterQr() {
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState("");
  const [png, setPng] = useState("");

  useEffect(() => {
    const u = siteUrl();
    const opts = { margin: 0, errorCorrectionLevel: "H" as const, color: { dark: NAVY, light: "#ffffff" } };
    Promise.all([QRCode.toString(u, { ...opts, type: "svg" }), QRCode.toDataURL(u, { ...opts, margin: 2, width: 1200 })])
      .then(([svg, dataUrl]) => {
        setUrl(u);
        setQr(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
        setPng(dataUrl);
      })
      .catch(() => setUrl(u));
  }, []);

  const host = url.replace(/^https?:\/\//, "");

  return (
    <main className={styles.page}>
      <div className={styles.toolbar} data-no-print>
        <Link href="/" className={styles.back}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back to the price list
        </Link>
        <div className={styles.actions}>
          {png && (
            <a className={`${styles.action} ${styles.actionOutline}`} href={png} download="maya-medical-store-qr.png">
              Download QR
            </a>
          )}
          <button type="button" className={`${styles.action} ${styles.actionSolid}`} onClick={() => window.print()}>
            Print poster
          </button>
        </div>
      </div>

      <article className={styles.poster} aria-label="Counter poster">
        <header className={styles.top}>
          <img className={styles.ellipse} src="/brand/ellipse-approach.svg" alt="" />
          <div className={styles.brand}>
            <img src={ASSETS.emblemWhite} alt="" width={50} height={58} />
            <p>
              <span className={styles.title}>Maya Medical Store</span>
              <span className={styles.sub}>MAYA HOSPITAL AND MULTISPECIALITY CENTRE</span>
            </p>
          </div>
          <h1 className={styles.heading}>
            Scan to see medicine prices,
            <br /> stock and our pharmacists
          </h1>
          <p className={styles.hindi} lang="hi">
            दवाओं के दाम, स्टॉक और फार्मासिस्ट की जानकारी के लिए स्कैन करें
          </p>
        </header>

        <div className={styles.body}>
          <div className={styles.frame}>
            <span className={styles.corner} data-pos="tl" />
            <span className={styles.corner} data-pos="tr" />
            <span className={styles.corner} data-pos="bl" />
            <span className={styles.corner} data-pos="br" />
            <div className={styles.qr}>
              {qr ? <img src={qr} alt={`QR code for ${host}`} width={300} height={300} /> : <span className={styles.qrWait} />}
              {qr && (
                <span className={styles.qrBadge}>
                  <img src={ASSETS.emblem} alt="" width={40} height={46} />
                </span>
              )}
            </div>
          </div>

          <p className={styles.url}>{host || " "}</p>

          <ol className={styles.steps}>
            {STEPS.map((s, i) => (
              <li key={s.title} className={styles.step}>
                <span className={styles.stepIcon}>
                  <StepIcon name={s.icon} />
                </span>
                <span className={styles.stepText}>
                  <span className={styles.stepNum}>{i + 1}</span>
                  {s.title}
                  <span className={styles.stepHindi} lang="hi">
                    {s.hindi}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>

        <footer className={styles.bottom}>
          <p>Price list in the format directed by the Food Safety and Drug Administration, Uttar Pradesh.</p>
          <p className={styles.bottomPlace}>
            <strong>Maya Medical Store</strong>, inside Maya Hospital, Meerpur, Lakhimpur Kheri 262701
          </p>
        </footer>
      </article>
    </main>
  );
}
