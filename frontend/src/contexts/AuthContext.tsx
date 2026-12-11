import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, tokenStorage } from "../services/api";
import { User } from "../types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    preferred_language?: string;
    username?: string;
  }) => Promise<void>;
  launchDemoSandbox: () => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async () => {
    const token = tokenStorage.getAccess();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get("/auth/me");
      setUser(res.data.data.user);
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const res = await api.post("/auth/login", { email, password });
    const { access_token, refresh_token, user: userData } = res.data.data;
    tokenStorage.setTokens(access_token, refresh_token);
    setUser(userData);
  };

  const register = async (payload: { name: string; email: string; password: string; preferred_language?: string; username?: string }) => {
    const res = await api.post("/auth/register", payload);
    const { access_token, refresh_token, user: userData } = res.data.data;
    tokenStorage.setTokens(access_token, refresh_token);
    setUser(userData);
  };

  const launchDemoSandbox = async () => {
    const res = await api.post("/auth/demo-sandbox");
    const { access_token, refresh_token, user: userData } = res.data.data;
    tokenStorage.setTokens(access_token, refresh_token);
    setUser(userData);
  };

  const logout = async () => {
    try {
      if (tokenStorage.getAccess()) {
        await api.post("/auth/logout");
      }
    } catch {
      // Ignore network errors on logout cleanup
    } finally {
      tokenStorage.clear();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, launchDemoSandbox, logout, refreshUser, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};
