"use client";

import { useState, type RefObject } from "react";
import styles from "./Pagination.module.css";

/** Cards: 12 divides evenly into 2, 3 and 4 columns, so every full page is a full grid. */
export const CARDS_PER_PAGE = 12;
export const RECORDS_PER_PAGE = 10;

/** Splits a list into pages. A shorter list (after a search) never leaves the reader on an empty page. */
export function usePages<T>(rows: T[], size: number) {
  const [wanted, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.min(wanted, pageCount);
  const start = (page - 1) * size;
  return { page, pageCount, setPage, size, total: rows.length, shown: rows.slice(start, start + size) };
}

/** First, last, and the current page with its neighbours; null marks a gap. */
function pageItems(page: number, count: number): (number | null)[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const from = Math.max(2, Math.min(page - 1, count - 4));
  const to = Math.min(count - 1, Math.max(page + 1, 5));
  const items: (number | null)[] = [1];
  if (from > 2) items.push(null);
  for (let n = from; n <= to; n++) items.push(n);
  if (to < count - 1) items.push(null);
  items.push(count);
  return items;
}

function Arrow({ back }: { back?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={back ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const num = (n: number) => n.toLocaleString("en-IN");

export default function Pagination({
  pages,
  label,
  top,
}: {
  pages: Pick<ReturnType<typeof usePages>, "page" | "pageCount" | "setPage" | "size" | "total">;
  /** What is being paged, e.g. "Price list". */
  label: string;
  /** Start of the list: a new page is read from here. */
  top: RefObject<HTMLElement | null>;
}) {
  const { page, pageCount, setPage, size, total } = pages;
  if (total === 0) return null;

  const go = (n: number) => {
    if (n < 1 || n > pageCount || n === page) return;
    setPage(n);
    top.current?.scrollIntoView({ block: "start", behavior: "instant" });
  };

  return (
    <div className={styles.root} data-no-print>
      <p className={styles.summary} role="status">
        Showing {num((page - 1) * size + 1)}–{num(Math.min(page * size, total))} of {num(total)}
      </p>
      {pageCount > 1 && (
        <nav className={styles.nav} aria-label={`${label} pages`}>
          {/* aria-disabled, not disabled: focus stays here when the last page is reached. */}
          <button
            type="button"
            className={`${styles.step} square-keep`}
            aria-disabled={page === 1}
            onClick={() => go(page - 1)}
          >
            <Arrow back />
            Previous
          </button>
          <ol className={styles.numbers}>
            {pageItems(page, pageCount).map((n, i) =>
              n === null ? (
                <li key={`gap-${i}`} className={styles.gap} aria-hidden="true">
                  …
                </li>
              ) : (
                <li key={n}>
                  <button
                    type="button"
                    className={`${styles.number} square-keep`}
                    aria-label={`Page ${n}`}
                    aria-current={n === page ? "page" : undefined}
                    onClick={() => go(n)}
                  >
                    {num(n)}
                  </button>
                </li>
              ),
            )}
          </ol>
          <p className={styles.compact}>
            Page {num(page)} of {num(pageCount)}
          </p>
          <button
            type="button"
            className={`${styles.step} square-keep`}
            aria-disabled={page === pageCount}
            onClick={() => go(page + 1)}
          >
            Next
            <Arrow />
          </button>
        </nav>
      )}
    </div>
  );
}
