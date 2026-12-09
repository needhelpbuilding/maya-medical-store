"use client";

import { useEffect, useRef, useState } from "react";
import { useScrollLock } from "@/lib/useScrollLock";
import styles from "./Camera.module.css";

/**
 * Live camera for laptops and desktops (phones use their own camera app
 * through the file input instead, which gives better focus and flash).
 * The stream is stopped as soon as the dialog closes.
 */
export default function CameraCapture({ onCapture, onClose }: { onCapture: (photo: Blob) => void; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useScrollLock(true);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    let cancelled = false;

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("This browser cannot open the camera. Choose a photo from your files instead.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => undefined);
        }
        setReady(true);
      } catch (e) {
        const name = (e as { name?: string })?.name;
        setError(
          name === "NotAllowedError" || name === "SecurityError"
            ? "Camera access is blocked. Allow the camera for this site in the browser's address bar, or choose a photo from your files."
            : name === "NotFoundError" || name === "OverconstrainedError"
              ? "No camera was found on this device. Choose a photo from your files instead."
              : name === "NotReadableError"
                ? "The camera is being used by another app. Close it and try again."
                : "Could not open the camera. Choose a photo from your files instead.",
        );
      }
    })();

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  const capture = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || busy) return;
    setBusy(true);
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.92));
    setBusy(false);
    if (!blob) {
      setError("Could not take the photo. Try again.");
      return;
    }
    onCapture(blob);
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="camera-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className={styles.head}>
        <h2 id="camera-title" className={styles.title}>
          Take a photo of the pack
        </h2>
        <button type="button" className={`${styles.close} square-keep`} onClick={onClose} aria-label="Close camera">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <div className={styles.stage}>
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : (
          <>
            <video ref={videoRef} className={styles.video} playsInline muted autoPlay aria-label="Camera preview" />
            {!ready && <p className={styles.wait}>Opening the camera…</p>}
            <span className={styles.frame} aria-hidden="true" />
          </>
        )}
      </div>

      <p className={styles.hint}>Hold the pack inside the frame, on a plain surface, in good light.</p>

      <div className={styles.actions}>
        <button type="button" className={`${styles.ghost} square-keep`} onClick={onClose}>
          Cancel
        </button>
        <button type="button" className={`${styles.shoot} square-keep`} onClick={capture} disabled={!ready || busy || Boolean(error)}>
          <CameraIcon />
          {busy ? "Taking…" : "Take photo"}
        </button>
      </div>
    </dialog>
  );
}

export function CameraIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
      <circle cx="12" cy="13" r="3.5" />
    </svg>
  );
}

export function ImageIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <circle cx="9.5" cy="9.5" r="1.5" />
      <path d="M20 15l-4.5-4.5L6 20" />
    </svg>
  );
}
