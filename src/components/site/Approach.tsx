/* eslint-disable @next/next/no-img-element */
import styles from "./Approach.module.css";

/** The Maya Hospital lander's navy "approach" band (founder portrait + three points), in pharmacy words. */
const POINTS = [
  { n: "01", title: "Genuine medicines", body: "Sourced from licensed manufacturers and distributors." },
  { n: "02", title: "Qualified pharmacists", body: "Registered professionals guide every purchase." },
  { n: "03", title: "Fair, open pricing", body: "Purchase and sale prices published for every item." },
];

export default function Approach() {
  return (
    <section id="approach" className={styles.section} aria-labelledby="approach-title">
      <div className={styles.field}>
        <div className={styles.frame}>
          <img className={styles.ellipseTop} src="/brand/ellipse-approach.svg" alt="" width={413} height={413} />
          <img className={styles.ellipseBottom} src="/brand/ellipse-approach.svg" alt="" width={413} height={413} />

          <div className={styles.copy}>
            <h2 id="approach-title" className={styles.title}>
              Care you can{" "}
              <br />
              rely on.
            </h2>
            <p className={styles.lead}>
              The pharmacy of Maya Hospital, Lakhimpur Kheri, held to{" "}
              <br />
              the same standards of care, safety and trust as our wards.
            </p>

            <ol className={styles.principles}>
              {POINTS.map((p) => (
                <li key={p.n} className={styles.principle}>
                  <span className={styles.rule} aria-hidden="true" />
                  <span className={styles.number}>{p.n}</span>
                  <h3 className={styles.principleTitle}>{p.title}</h3>
                  <p className={styles.principleBody}>{p.body}</p>
                </li>
              ))}
            </ol>
          </div>

          <img
            className={styles.doctor}
            src="/brand/approach-doctor.png"
            alt="Founder of Maya Hospital in a white coat with a stethoscope"
            width={418}
            height={523}
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
}
