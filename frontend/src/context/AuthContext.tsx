import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, getToken, setToken, clearToken } from "../lib/api";
import type { Profile } from "../types";

interface AuthContextValue {
  profile: Profile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  setProfile: (p: Profile) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    api
      .me()
      .then(({ profile }) => setProfileState(profile))
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  const setProfile = (p: Profile) => setProfileState(p);

  const login = async (email: string, password: string) => {
    const { token, profile } = await api.login({ email, password });
    setToken(token);
    setProfileState(profile);
  };

  const signup = async (name: string, email: string, password: string) => {
    const { token, profile } = await api.signup({ name, email, password });
    setToken(token);
    setProfileState(profile);
  };

  const logout = () => {
    clearToken();
    setProfileState(null);
  };

  return (
    <AuthContext.Provider value={{ profile, loading, login, signup, logout, setProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
