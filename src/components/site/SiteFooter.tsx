/* eslint-disable @next/next/no-img-element */
import { Star } from "lucide-react";
import { ASSETS, HOSPITAL, tel } from "@/lib/site";
import shared from "./shared.module.css";
import styles from "./SiteFooter.module.css";

/*
 * The Maya Hospital lander's footer, copied as-is (markup, copy and styles from
 * lander/src/components/lander/LanderFooter.*). Its links lead to the hospital
 * site, where those sections live. Keep in sync with the lander.
 */

const H = HOSPITAL.website;
const JUSTDIAL = "https://jsdl.in/DT-99V4R2A1WW9";
const FULL_ADDRESS =
  "556, Maya HOSPITAL & Multispeciality Center, Near Children's Academy School, Aira Road Near Children's Academy Meerpur, Meerpur, Lakhimpur Kheri-262701, Uttar Pradesh";
const DEPARTMENTS = ["Cardiology", "Neurology", "Orthopaedics", "Paediatrics", "General medicine", "Diagnostics"];

const FOOTER_COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Explore",
    links: [
      { label: "About Maya Hospital", href: `${H}/#approach` },
      { label: "Our doctors", href: `${H}/doctors` },
      { label: "Our approach", href: `${H}/#approach` },
      { label: "Recognition", href: `${H}/#recognition` },
      { label: "Careers", href: `${H}/#contact` },
      { label: "Social", href: JUSTDIAL },
    ],
  },
  {
    title: "Departments",
    links: DEPARTMENTS.map((name) => ({ label: name, href: `${H}/departments` })),
  },
  {
    title: "For patients",
    links: [
      { label: "Book an appointment", href: `${H}/#book` },
      { label: "Preparing for your visit", href: `${H}/#patient-guide` },
      { label: "Patient stories", href: `${H}/#patient-stories` },
      { label: "Maya Hospital app", href: `${H}/#app` },
      { label: "Contact & location", href: `${H}/#contact` },
      { label: "Medical store QR code", href: "/qr" },
    ],
  },
];

export default function SiteFooter() {
  return (
    <div role="contentinfo" className={styles.footer} data-no-print>
      <div className={shared.container}>
        <div className={styles.top}>
          <div className={styles.about}>
            <div className={styles.brand}>
              <img className={styles.emblem} src={ASSETS.emblemWhite} alt="" width={43} height={50} />
              <p className={styles.wordmark}>
                <span className={styles.wordmarkTitle}>Maya Hospital</span>
                <span className={styles.wordmarkSub}>AND MULTI-SPECIALITY CENTRE</span>
              </p>
            </div>
            <p className={styles.tagline}>
              Thoughtful care.{" "}
              <br />
              A more reassuring journey.
            </p>

            <address className={styles.contact}>
              <div className={styles.contactRow}>
                <img className={styles.contactIcon} src={ASSETS.locationPin} alt="" width={24} height={24} />
                <div>
                  <p className={styles.contactLabel}>Address:</p>
                  <p className={styles.address}>{FULL_ADDRESS}</p>
                </div>
              </div>

              <div className={`${styles.contactRow} ${styles.emergencyRow}`}>
                <img className={styles.contactIcon} src={ASSETS.emergencyPhone} alt="" width={24} height={24} />
                <div>
                  <p className={styles.contactLabel}>
                    24×7 Emergency (<span className={styles.hindi} lang="hi">अस्पताल हेल्पलाइन</span>):
                  </p>
                  <a className={styles.emergencyPhone} href={tel(HOSPITAL.emergencyPhone)}>
                    {HOSPITAL.emergencyPhone}
                  </a>
                  <p className={styles.opd}>
                    <span>OPD and reception:</span>
                    <a href={tel(HOSPITAL.bookingPhone)}>{HOSPITAL.bookingPhone}</a>
                    <a href={tel(HOSPITAL.secondaryPhone)}>{HOSPITAL.secondaryPhone}</a>
                  </p>
                </div>
              </div>
            </address>

            <div className={styles.pills}>
              <a className={`${styles.pill} ${styles.pillSolid}`} href={JUSTDIAL} target="_blank" rel="noopener noreferrer">
                JUSTDIAL PROFILE 5.0
                <Star size={14} fill="currentColor" aria-hidden="true" />
              </a>
              <a className={`${styles.pill} ${styles.pillOutline}`} href={tel(HOSPITAL.bookingPhone)}>
                CONTACT US
              </a>
            </div>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <nav key={col.title} className={styles.column} aria-label={col.title}>
              <p className={styles.columnTitle}>{col.title}</p>
              <ul className={styles.columnList}>
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a className={styles.columnLink} href={link.href}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className={styles.bottom}>
          <p className={styles.legal}>MAYA HOSPITAL AND MULTISPECIALITY CENTRE | ALL RIGHTS RESERVED</p>
          <p className={styles.credit}>
            Built with Love and Care by{" "}
            <a href="https://needhelpbuilding.com" target="_blank" rel="noopener noreferrer">
              Team NHB
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
