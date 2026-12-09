"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ASSETS } from "@/lib/site";
import { useScrollLock } from "@/lib/useScrollLock";
import styles from "./Flow.module.css";

/**
 * The booking flow's full-screen frame from the Maya Hospital lander: brand,
 * crumb, exit, progress track, one question per screen, navy footer.
 * Used for admin sign-in and for every add / edit flow.
 */
export default function FlowShell({
  label,
  crumbRoot,
  crumb,
  step,
  total,
  onExit,
  exitText = "Exit",
  view,
  dir = "fwd",
  portal = false,
  children,
}: {
  label: string;
  crumbRoot: string;
  crumb: string;
  step: number;
  total: number;
  onExit?: () => void;
  exitText?: string;
  /** Changes re-run the step reveal animation. */
  view: string | number;
  dir?: "fwd" | "back";
  /** Render over the page as a modal dialog. */
  portal?: boolean;
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  // The flow fills exactly one screen: the page behind never scrolls.
  useScrollLock();

  // Focus the step heading whenever the step changes.
  useEffect(() => {
    const id = requestAnimationFrame(() =>
      rootRef.current?.querySelector<HTMLElement>("[data-step-heading]")?.focus({ preventScroll: true }),
    );
    mainRef.current?.scrollTo({ top: 0 });
    return () => cancelAnimationFrame(id);
  }, [view]);

  // As a dialog: make the page behind inert, restore focus on close.
  useEffect(() => {
    if (!portal) return;
    const returnTo = document.activeElement as HTMLElement | null;
    const node = rootRef.current;
    const inerted: Element[] = [];
    Array.from(document.body.children).forEach((el) => {
      if (node && el.contains(node)) return;
      if (el.hasAttribute("inert") || el.tagName === "SCRIPT") return;
      el.setAttribute("inert", "");
      inerted.push(el);
    });
    return () => {
      inerted.forEach((el) => el.removeAttribute("inert"));
      returnTo?.focus?.({ preventScroll: true });
    };
  }, [portal]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && onExit && !e.defaultPrevented) {
      e.preventDefault();
      onExit();
    }
  };

  const ui = (
    <div
      ref={rootRef}
      className={styles.overlay}
      data-booking-root=""
      role={portal ? "dialog" : undefined}
      aria-modal={portal || undefined}
      aria-label={label}
      onKeyDown={onKeyDown}
    >
      <div className={styles.page}>
        <div className={styles.bar}>
          <div className={styles.barInner}>
            <div className={styles.brand}>
              <img className={styles.emblem} src={ASSETS.emblem} alt="" width={45} height={52} />
              <p className={styles.wordmark}>
                <span className={styles.wordmarkTitle}>Maya Medical Store</span>
                <span className={styles.wordmarkSub}>MAYA HOSPITAL AND MULTISPECIALITY CENTRE</span>
              </p>
            </div>

            <p className={styles.crumb}>
              {crumbRoot}
              {"  /  "}
              <span key={crumb} className={styles.crumbLabel}>
                {crumb}
              </span>
            </p>

            {onExit && (
              <button type="button" className={`${styles.exit} square-keep`} onClick={onExit}>
                {exitText}
                {"  "}
                <span aria-hidden="true">×</span>
              </button>
            )}
          </div>

          <div
            className={styles.track}
            role="progressbar"
            aria-label={`Step ${step} of ${total}`}
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={step}
          >
            <div className={styles.segments}>
              {Array.from({ length: total }, (_, i) => (
                <span
                  key={i}
                  className={styles.seg}
                  data-state={i + 1 < step ? "done" : i + 1 === step ? "current" : undefined}
                />
              ))}
            </div>
          </div>
        </div>

        <main ref={mainRef} className={styles.main}>
          <div className={styles.frame}>
            <div className={styles.column}>
              <div key={view} className={styles.stage} data-dir={dir}>
                {children}
              </div>
            </div>
          </div>
        </main>

        <div className={styles.footer} role="contentinfo">
          <div className={styles.footerInner}>
            <p>Changes are checked and recorded by the server. Every edit is kept in the activity log.</p>
            <p>Signed sessions end when this tab closes or after 15 minutes idle.</p>
          </div>
        </div>
      </div>
    </div>
  );

  return portal ? createPortal(ui, document.body) : ui;
}

/* ---------- Building blocks shared by every step ---------- */

/** Props that stagger an element into view when its step mounts. */
export const rv = (i: number) => ({ "data-reveal": "", style: { "--i": i } as CSSProperties });

export const Arrow = () => (
  <span className={styles.arrow} aria-hidden="true">
    →
  </span>
);

export function Heading({ n, crumb, children, i = 0 }: { n: number; crumb: string; children: ReactNode; i?: number }) {
  return (
    <div className={styles.titleRow} {...rv(i)}>
      <span className={styles.index} aria-hidden="true">
        {String(n).padStart(2, "0")}
        {"  "}
        <Arrow />
        <span className={styles.indexCrumb}>{crumb}</span>
      </span>
      <h2 className={`${styles.title} ${styles.titleSm}`} data-step-heading="" tabIndex={-1}>
        {children}
      </h2>
    </div>
  );
}

export function Lead({ children, i = 1 }: { children: ReactNode; i?: number }) {
  return (
    <p className={styles.lead} {...rv(i)}>
      {children}
    </p>
  );
}

export function PrimaryButton({
  children,
  width = 240,
  type = "button",
  onClick,
  busy,
  disabled,
  i,
}: {
  children: ReactNode;
  width?: number;
  type?: "button" | "submit";
  onClick?: () => void;
  busy?: boolean;
  disabled?: boolean;
  i: number;
}) {
  return (
    <button
      type={type}
      className={`${styles.primary} square-keep`}
      style={{ "--w": `${width}px`, "--i": i } as CSSProperties}
      data-reveal=""
      onClick={onClick}
      disabled={busy || disabled}
      aria-busy={busy || undefined}
      data-busy={busy || undefined}
    >
      {busy && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Nav({ onBack, backText = "Back", i, children }: { onBack?: () => void; backText?: string; i: number; children: ReactNode }) {
  return (
    <div className={styles.nav}>
      {onBack ? (
        <button type="button" className={`${styles.back} square-keep`} onClick={onBack} {...rv(i)}>
          <span className={styles.backArrow} aria-hidden="true">
            ←
          </span>{" "}
          {backText}
        </button>
      ) : (
        <span />
      )}
      {children}
    </div>
  );
}

export function FieldError({ id, show, children }: { id: string; show: boolean; children: ReactNode }) {
  if (!show) return null;
  return (
    <p id={id} className={styles.error} role="alert">
      {children}
    </p>
  );
}

/** Label + brand input surface + error, wired for screen readers. */
export function TextField({
  id,
  label,
  value,
  onChange,
  error,
  showError,
  i,
  prefix,
  placeholder,
  ...input
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  showError?: boolean;
  i: number;
  prefix?: string;
  placeholder?: string;
  type?: string;
  inputMode?: "text" | "numeric" | "decimal" | "email" | "tel";
  autoComplete?: string;
  maxLength?: number;
  autoFocus?: boolean;
  spellCheck?: boolean;
}) {
  const bad = Boolean(showError && error);
  return (
    <div {...rv(i)}>
      <label htmlFor={id} className={`${styles.fieldLabel} ${styles.fieldLabelSpaced}`}>
        {label}
      </label>
      <div className={styles.field} data-invalid={bad || undefined}>
        {prefix && (
          <span className={styles.prefix} aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          id={id}
          className={styles.input}
          value={value}
          placeholder={placeholder}
          aria-invalid={bad || undefined}
          aria-describedby={bad ? `${id}-error` : undefined}
          onChange={(e) => onChange(e.target.value)}
          {...input}
        />
      </div>
      <FieldError id={`${id}-error`} show={bad}>
        {error}
      </FieldError>
    </div>
  );
}

export function Check({
  checked,
  onChange,
  children,
  i,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
  i: number;
}) {
  return (
    <label className={styles.consent} {...rv(i)}>
      <input className={styles.srInput} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className={styles.consentBox} aria-hidden="true">
        <span className={styles.consentTick}>✓</span>
      </span>
      <span>{children}</span>
    </label>
  );
}

export function focusFirstInvalid() {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>("[data-booking-root] [aria-invalid='true']")?.focus();
  });
}

export { styles as flow };
