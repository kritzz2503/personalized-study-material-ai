import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { fetchProfile } from "../lib/profileService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [loaded, setLoaded] = useState({ userId: null, data: null });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setSessionReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const user = session?.user ?? null;
  const userId = user?.id ?? null;

  const refreshProfile = useCallback(async () => {
    if (!userId) return null;
    const data = await fetchProfile(userId);
    setLoaded({ userId, data });
    return data;
  }, [userId]);

  useEffect(() => {
    if (userId) refreshProfile();
  }, [userId, refreshProfile]);

  const profileReady = !userId || loaded.userId === userId;
  const profile = userId && loaded.userId === userId ? loaded.data : null;
  const role = profile?.role === "teacher" ? "teacher" : "student";
  const loading = !sessionReady || !profileReady;

  const value = { session, user, profile, role, loading, refreshProfile };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}