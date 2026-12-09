/* eslint-disable @next/next/no-img-element */
import type { PharmacyProfile } from "@/lib/types";
import { ASSETS, HOSPITAL, tel } from "@/lib/site";
import shared from "./shared.module.css";
import styles from "./SiteFooter.module.css";

const COLUMNS = [
  {
    title: "Disclosure",
    links: [
      { label: "Price list", href: "/#prices" },
      { label: "Weekly stock", href: "/#stock" },
      { label: "Pharmacists", href: "/#pharmacists" },
      { label: "Store details", href: "/#store" },
    ],
  },
  {
    title: "Maya Hospital",
    links: [
      { label: "Hospital website", href: HOSPITAL.website },
      { label: "Our doctors", href: `${HOSPITAL.website}/doctors` },
      { label: "Departments", href: `${HOSPITAL.website}/departments` },
      { label: "Counter QR", href: "/qr" },
    ],
  },
];

export default function SiteFooter({ profile }: { profile: PharmacyProfile | null }) {
  const phone = profile?.phone || HOSPITAL.bookingPhone;
  return (
    <div role="contentinfo" className={styles.footer} data-no-print>
      <div className={shared.container}>
        <div className={styles.top}>
          <div className={styles.about}>
            <div className={styles.brand}>
              <img className={styles.emblem} src={ASSETS.emblemWhite} alt="" width={43} height={50} />
              <p className={styles.wordmark}>
                <span className={styles.wordmarkTitle}>Maya Medical Store</span>
                <span className={styles.wordmarkSub}>MAYA HOSPITAL AND MULTISPECIALITY CENTRE</span>
              </p>
            </div>
            <p className={styles.tagline}>
              Fair prices, openly shared.
              <br />
              <span lang="hi">सही दाम, खुली जानकारी।</span>
            </p>

            <address className={styles.contact}>
              <div className={styles.contactRow}>
                <img className={styles.contactIcon} src={ASSETS.locationPin} alt="" width={24} height={24} />
                <div>
                  <p className={styles.contactLabel}>Address:</p>
                  <p className={styles.address}>{profile?.address || HOSPITAL.fullAddress}</p>
                </div>
              </div>

              <div className={`${styles.contactRow} ${styles.emergencyRow}`}>
                <img className={styles.contactIcon} src={ASSETS.emergencyPhone} alt="" width={24} height={24} />
                <div>
                  <p className={styles.contactLabel}>
                    Medical store (<span className={styles.hindi} lang="hi">मेडिकल स्टोर</span>):
                  </p>
                  <a className={styles.emergencyPhone} href={tel(phone)}>
                    {phone}
                  </a>
                  <p className={styles.opd}>
                    24×7 Emergency: <a href={tel(HOSPITAL.emergencyPhone)}>{HOSPITAL.emergencyPhone}</a>
                  </p>
                </div>
              </div>
            </address>
          </div>

          {COLUMNS.map((col) => (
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
          <p className={styles.legal}>MAYA MEDICAL STORE | MAYA HOSPITAL AND MULTISPECIALITY CENTRE</p>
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
