"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ASSETS } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import { useScrollLock } from "@/lib/useScrollLock";
import styles from "./Login.module.css";

/* ---------- Card frame shared by every sign-in screen ---------- */

function AuthCard({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useScrollLock();
  useEffect(() => {
    if (!document.activeElement || document.activeElement === document.body) headingRef.current?.focus();
  }, []);
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.card}>
          <div className={styles.brand}>
            <img className={styles.emblem} src={ASSETS.emblem} alt="" width={54} height={62} />
            <p className={styles.wordmark}>
              <span className={styles.wordmarkTitle}>Maya Medical Store</span>
              <span className={styles.wordmarkSub}>MAYA HOSPITAL AND MULTISPECIALITY CENTRE</span>
            </p>
          </div>
          <h1 ref={headingRef} className={styles.title} tabIndex={-1}>
            {title}
          </h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          {children}
        </div>
      </main>
      <p className={styles.footer}>
        <Link href="/">← Back to the public price list</Link>
      </p>
    </div>
  );
}

function Submit({ busy, disabled, children, busyText }: { busy: boolean; disabled?: boolean; children: ReactNode; busyText: string }) {
  return (
    <button type="submit" className={`${styles.submit} square-keep`} disabled={busy || disabled} aria-busy={busy || undefined}>
      {busy && <span className={styles.spinner} aria-hidden="true" />}
      {busy ? busyText : children}
    </button>
  );
}

/* ---------- Email and password ---------- */

const LOCK_KEY = "mms-login-failures";

/** Local back-off after repeated failures (Supabase also rate-limits server-side). */
function readFailures(): { n: number; until: number } {
  try {
    return JSON.parse(sessionStorage.getItem(LOCK_KEY) ?? "") as { n: number; until: number };
  } catch {
    return { n: 0, until: 0 };
  }
}

export function LoginScreen({ onSignedIn }: { onSignedIn: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [wait, setWait] = useState(0);

  useEffect(() => {
    const tick = () => setWait(Math.max(0, Math.ceil((readFailures().until - Date.now()) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const errors = {
    email: !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim()),
    password: password.length < 8,
  };
  const bad = (k: keyof typeof errors) => tried && errors[k];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || wait > 0) return;
    if (errors.email || errors.password) {
      setTried(true);
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
      return;
    }
    setBusy(true);
    setError("");
    const { error: err } = await supabase().auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    setBusy(false);
    if (err) {
      const f = readFailures();
      const n = f.n + 1;
      const until = n >= 5 ? Date.now() + Math.min(15 * 60, 30 * 2 ** (n - 5)) * 1000 : 0;
      sessionStorage.setItem(LOCK_KEY, JSON.stringify({ n, until }));
      setPassword("");
      // Same message for every failure: never reveal whether the email exists.
      setError(
        err.status === 429
          ? "Too many attempts. Please wait a few minutes and try again."
          : "That email and password do not match an admin account.",
      );
      return;
    }
    sessionStorage.removeItem(LOCK_KEY);
    setPassword("");
    onSignedIn();
  };

  return (
    <AuthCard title="Admin sign in" subtitle="Manage the price list, stock and pharmacists.">
      <form className={styles.form} onSubmit={submit} noValidate>
        <label htmlFor="login-email" className={styles.label}>
          Email
        </label>
        <div className={styles.inputWrap}>
          <input
            id="login-email"
            className={styles.input}
            type="email"
            inputMode="email"
            autoComplete="username"
            spellCheck={false}
            maxLength={254}
            placeholder="name@mayahospital.care"
            value={email}
            aria-invalid={bad("email") || undefined}
            aria-describedby={bad("email") ? "login-email-error" : undefined}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        {bad("email") && (
          <p id="login-email-error" className={styles.fieldError}>
            Enter the email address of your admin account.
          </p>
        )}

        <label htmlFor="login-password" className={styles.label}>
          Password
        </label>
        <div className={styles.inputWrap}>
          <input
            id="login-password"
            className={`${styles.input} ${styles.withToggle}`}
            type={show ? "text" : "password"}
            autoComplete="current-password"
            maxLength={128}
            placeholder="Your password"
            value={password}
            aria-invalid={bad("password") || undefined}
            aria-describedby={bad("password") ? "login-password-error" : undefined}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            className={`${styles.toggle} square-keep`}
            aria-label={show ? "Hide password" : "Show password"}
            aria-pressed={show}
            onClick={() => setShow((v) => !v)}
          >
            {show ? "Hide" : "Show"}
          </button>
        </div>
        {bad("password") && (
          <p id="login-password-error" className={styles.fieldError}>
            Passwords are at least 8 characters.
          </p>
        )}

        {error && (
          <p className={styles.alert} role="alert">
            {error}
          </p>
        )}
        {wait > 0 && (
          <p className={styles.alert} role="status">
            Too many failed attempts. Try again in {wait}s.
          </p>
        )}

        <Submit busy={busy} disabled={wait > 0} busyText="Signing in…">
          Sign in
        </Submit>
      </form>
    </AuthCard>
  );
}

/* ---------- Not an admin ---------- */

export function NotAdminScreen({ onSignOut }: { onSignOut: () => void }) {
  return (
    <AuthCard title="No access" subtitle="This account cannot manage the store. Ask the hospital administrator to add you as a pharmacy admin.">
      <button type="button" className={`${styles.submit} square-keep`} onClick={onSignOut}>
        Sign out
      </button>
    </AuthCard>
  );
}

/* ---------- Plain status screen ---------- */

export function StatusScreen({ title, body }: { title: string; body: string }) {
  return <AuthCard title={title} subtitle={body} />;
}
