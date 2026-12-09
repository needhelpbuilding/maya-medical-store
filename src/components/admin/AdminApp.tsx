"use client";

import { useCallback, useEffect, useState } from "react";
import { isConfigured, supabase } from "@/lib/supabase";
import { LoginScreen, NotAdminScreen, StatusScreen } from "./AuthScreens";
import Dashboard from "./Dashboard";
import { useIdleSignOut } from "./useIdleSignOut";

type Phase = "loading" | "offline" | "signedOut" | "notAdmin" | "ready";

/**
 * Admin gate: email + password. The steps here only decide which screen to
 * show; the real protection is in Postgres: writes need an admin_users row,
 * whatever this page does.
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

    setPhase("ready");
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

  useIdleSignOut(phase === "ready", signOut);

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
    case "ready":
      return <Dashboard email={email} onSignOut={signOut} />;
  }
}
