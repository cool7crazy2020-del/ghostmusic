import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import type { Profile } from "@/lib/battle/types";

interface AuthContextValue {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId: string | undefined) => {
    if (!userId) { setProfile(null); return; }
    const { data } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    setProfile(data);
  }, []);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      await loadProfile(data.session?.user.id);
      if (active) setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      setSession(nextSession);
      void loadProfile(nextSession?.user.id);
      setLoading(false);
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, [loadProfile]);

  const refreshProfile = useCallback(async () => { await loadProfile(session?.user.id); }, [loadProfile, session?.user.id]);
  const updateDisplayName = useCallback(async (name: string) => {
    if (!session?.user.id) throw new Error("Sign in to edit your profile");
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 30) throw new Error("Use a display name between 2 and 30 characters");
    const { error } = await supabase.from("profiles").update({ display_name: trimmed }).eq("id", session.user.id);
    if (error) throw error;
    await refreshProfile();
  }, [refreshProfile, session?.user.id]);

  const value = useMemo(() => ({ session, profile, loading, refreshProfile, updateDisplayName }), [session, profile, loading, refreshProfile, updateDisplayName]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
