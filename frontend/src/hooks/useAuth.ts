/**
 * Foresight — useAuth Hook wrapper
 * =================================
 * Integrates auth store state with API login, register, and token management.
 */

"use client";

import { useState, useCallback } from "react";
import { useAuthStore } from "@/store/auth";
import { authApi } from "@/lib/api";

export function useAuth() {
  const store = useAuthStore();
  const [error, setError] = useState<string | null>(null);

  const login = async (email: string, password: string) => {
    store.setLoading(true);
    setError(null);
    try {
      const res = await authApi.login(email, password);
      const { access_token, user } = res.data;
      
      store.setAuth(user, access_token);
      store.setLoading(false);
    } catch (err: any) {
      const msg = err.response?.data?.detail || "Login failed. Check credentials.";
      setError(msg);
      store.setLoading(false);
      throw new Error(msg);
    }
  };

  const register = async (email: string, password: string, username: string, fullName?: string) => {
    store.setLoading(true);
    setError(null);
    try {
      const res = await authApi.register(email, password, username, fullName);
      const { access_token, user } = res.data;

      store.setAuth(user, access_token);
      store.setLoading(false);
    } catch (err: any) {
      const msg = err.response?.data?.detail || "Registration failed. Try again.";
      setError(msg);
      store.setLoading(false);
      throw new Error(msg);
    }
  };

  const logout = useCallback(async () => {
    store.setLoading(true);
    try {
      await authApi.logout();
    } catch {
      // Graceful logout degradation if server is unreachable
    } finally {
      store.clearAuth();
      setError(null);
    }
  }, [store]);

  const loadUser = useCallback(async () => {
    store.setLoading(true);
    try {
      // 1. Silent token refresh (reads httpOnly cookie server-side)
      const refreshRes = await authApi.refresh();
      const { access_token } = refreshRes.data;

      // 2. Temporarily set token in Zustand so /me profile query works
      store.setAuth({ id: "", email: "", username: "", full_name: "", role: "", is_active: true, is_verified: true, created_at: "" }, access_token);

      // 3. Fetch user profile using the new access token
      const meRes = await authApi.me();
      store.setAuth(meRes.data, access_token);
      store.setLoading(false);
      return true;
    } catch {
      store.clearAuth();
      store.setLoading(false);
      return false;
    }
  }, [store]);

  return {
    user: store.user,
    token: store.accessToken,
    isLoading: store.isLoading,
    error,
    login,
    register,
    logout,
    loadUser,
    clearError: () => setError(null),
  };
}
