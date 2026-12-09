"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { friendlyError } from "@/lib/data";
import styles from "./Admin.module.css";

/**
 * Destructive-action dialog. The admin types the item's name (or
 * registration number) to confirm, so nothing is deleted by a stray click.
 */
export default function ConfirmDialog({
  title,
  body,
  confirmWord,
  onCancel,
  onConfirm,
}: {
  title: string;
  body: string;
  confirmWord: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const ok = typed.trim().toLowerCase() === confirmWord.trim().toLowerCase();

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true);
    setError("");
    try {
      await onConfirm();
      onCancel();
    } catch (err) {
      setBusy(false);
      setError(
        (err as Error)?.message === "not-deleted"
          ? "Not deleted: it may already be gone, or your session lost permission. Reload and try again."
          : friendlyError(err),
      );
    }
  };

  return createPortal(
    <div className={styles.scrim} onMouseDown={(e) => e.target === e.currentTarget && !busy && onCancel()}>
      <form className={styles.dialog} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-body" onSubmit={submit}>
        <h2 id="confirm-title" className={styles.dialogTitle}>
          {title}
        </h2>
        <p id="confirm-body" className={styles.dialogBody}>
          {body}
        </p>
        <label htmlFor="confirm-input" className={styles.dialogLabel}>
          Type <strong>{confirmWord}</strong> to confirm
        </label>
        <input
          ref={inputRef}
          id="confirm-input"
          className={styles.dialogInput}
          value={typed}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => setTyped(e.target.value)}
        />
        {error && (
          <p className={styles.dialogError} role="alert">
            {error}
          </p>
        )}
        <div className={styles.dialogActions}>
          <button type="button" className={`${styles.ghostBtn} square-keep`} onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className={`${styles.dangerBtn} square-keep`} disabled={!ok || busy}>
            {busy ? "Deleting…" : "Delete"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
