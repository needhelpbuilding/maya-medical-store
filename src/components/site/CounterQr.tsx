"use client";
/* eslint-disable @next/next/no-img-element */

import { Camera, ChevronLeft, List, ScanLine } from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { ASSETS, siteUrl } from "@/lib/site";
import styles from "./CounterQr.module.css";

const NAVY = "#12314e";

const STEPS = [
  { title: "Open your camera", hindi: "कैमरा खोलें", Icon: Camera },
  { title: "Point at the code", hindi: "कोड पर रखें", Icon: ScanLine },
  { title: "See prices and stock", hindi: "दाम और स्टॉक देखें", Icon: List },
] as const;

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
          <ChevronLeft size={18} aria-hidden="true" />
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
                  <s.Icon size={26} strokeWidth={1.7} aria-hidden="true" />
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
