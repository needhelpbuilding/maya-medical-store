"use client";

import { useCallback, useEffect, useState } from "react";
import { isConfigured, supabase } from "@/lib/supabase";
import { LoginScreen, MfaEnrollScreen, MfaVerifyScreen, NotAdminScreen, StatusScreen } from "./AuthScreens";
import Dashboard from "./Dashboard";
import { useIdleSignOut } from "./useIdleSignOut";

type Phase = "loading" | "offline" | "signedOut" | "enroll" | "verify" | "notAdmin" | "ready";

/**
 * Admin gate. The steps here only decide which screen to show; the real
 * protection is in Postgres: writes need an admin_users row AND a session
 * verified with the authenticator (aal2), whatever this page does.
 */
export default function AdminApp() {
  const [phase, setPhase] = useState<Phase>(isConfigured ? "loading" : "offline");
  const [email, setEmail] = useState("");

  const evaluate = useCallback(async () => {
    const auth = supabase().auth;
    const { data: userData } = await auth.getUser(); // validated by the server, not just read from storage
    const user = userData.user;
    if (!user) {
      setPhase("signedOut");
      return;
    }
    setEmail(user.email ?? "");

    const { data: adminRow, error } = await supabase()
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error || !adminRow) {
      setPhase("notAdmin");
      return;
    }

    const { data: aal } = await auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel === "aal2") setPhase("ready");
    else if (aal?.nextLevel === "aal2") setPhase("verify");
    else setPhase("enroll");
  }, []);

  const signOut = useCallback(async () => {
    await supabase().auth.signOut({ scope: "local" });
    setEmail("");
    setPhase("signedOut");
  }, []);

  useEffect(() => {
    if (!isConfigured) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial auth check
    evaluate();
    const { data } = supabase().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") setPhase("signedOut");
    });
    return () => data.subscription.unsubscribe();
  }, [evaluate]);

  useIdleSignOut(phase === "ready" || phase === "verify" || phase === "enroll", signOut);

  switch (phase) {
    case "offline":
      return (
        <StatusScreen
          title="Not connected"
          body="Supabase is not configured for this site. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
        />
      );
    case "loading":
      return <StatusScreen title="Checking your session" body="One moment…" />;
    case "signedOut":
      return <LoginScreen onSignedIn={evaluate} />;
    case "notAdmin":
      return <NotAdminScreen onSignOut={signOut} />;
    case "enroll":
      return <MfaEnrollScreen onVerified={evaluate} onSignOut={signOut} />;
    case "verify":
      return <MfaVerifyScreen onVerified={evaluate} onSignOut={signOut} />;
    case "ready":
      return <Dashboard email={email} onSignOut={signOut} />;
  }
}
