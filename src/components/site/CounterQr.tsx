"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { ASSETS, siteUrl } from "@/lib/site";
import styles from "./CounterQr.module.css";

/**
 * Printable counter poster. The UPFSDA direction asks pharmacies to show the
 * website address prominently at the counter and offer it by QR code.
 */
export default function CounterQr() {
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState("");

  useEffect(() => {
    const u = siteUrl();
    QRCode.toString(u, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#12314e", light: "#ffffff" } })
      .then((svg) => {
        setUrl(u);
        setQr(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
      })
      .catch(() => setUrl(u));
  }, []);

  return (
    <main className={styles.page}>
      <div className={styles.toolbar} data-no-print>
        <Link href="/" className={styles.back}>
          ← Back to the price list
        </Link>
        <button type="button" className={styles.print} onClick={() => window.print()}>
          Print poster
        </button>
      </div>

      <article className={styles.poster}>
        <div className={styles.brand}>
          <img src={ASSETS.emblem} alt="" width={54} height={62} />
          <p>
            <span className={styles.title}>Maya Medical Store</span>
            <span className={styles.sub}>MAYA HOSPITAL AND MULTISPECIALITY CENTRE</span>
          </p>
        </div>

        <h1 className={styles.heading}>
          Scan to see medicine prices, stock and our pharmacists
        </h1>
        <p className={styles.hindi} lang="hi">
          दवाओं के दाम, स्टॉक और फार्मासिस्ट की जानकारी के लिए स्कैन करें
        </p>

        <div className={styles.qr}>
          {qr ? <img src={qr} alt={`QR code for ${url}`} width={320} height={320} /> : <span className={styles.qrWait} />}
        </div>

        <p className={styles.url}>{url.replace(/^https?:\/\//, "")}</p>
        <p className={styles.note}>
          Price list in the format directed by the Food Safety and Drug Administration, Uttar Pradesh.
        </p>
      </article>
    </main>
  );
}
