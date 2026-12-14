/* eslint-disable @next/next/no-img-element */
import shared from "./shared.module.css";
import styles from "./ContactCard.module.css";

/** The Maya Hospital lander's contact card (photo, address, rating, map). Keep in sync with the lander. */
const MAP_EMBED =
  "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d14100.050083903603!2d80.8001152!3d27.9322614!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x399f350fb65b566f%3A0x8c02da13a15cebc4!2sMAYA%20Hospital%20and%20Multi-speciality%20Centre!5e0!3m2!1sen!2sin!4v1797229321444!5m2!1sen!2sin";

export default function ContactCard() {
  return (
    <div className={styles.contactCard}>
      <div className={styles.place}>
        <div className={styles.facade}>
          <img
            src="/brand/hospital-facade.webp"
            alt="Maya Hospital & Multi Speciality Centre building entrance in Meerpur"
            width={960}
            height={960}
            loading="lazy"
          />
        </div>
        <div className={styles.placeCaption}>
          <p className={styles.placeName}>Maya Hospital and Multispeciality Centre</p>
          <img className={styles.placePin} src="/brand/caption-pin.svg" alt="" width={19.0796} height={22} />
          <p className={styles.placeAddress}>Meerpur, Lakhimpur Kheri, 262701</p>
          <div className={`${shared.rating} ${styles.placeRating}`}>
            <div className={shared.stars} aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} className={shared.star}>
                  <img src="/brand/star.svg" alt="" width={15.2169} height={14.4721} />
                </span>
              ))}
            </div>
            <p className={`${shared.ratingText} ${styles.placeRatingText}`}>
              <span className={shared.visuallyHidden}>Rated </span>5.0 stars on Justdial
            </p>
          </div>
        </div>
      </div>

      <iframe
        className={styles.map}
        src={MAP_EMBED}
        title="Map of Maya Hospital, Meerpur, Lakhimpur Kheri"
        loading="lazy"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}
