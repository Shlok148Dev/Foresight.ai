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
  const user = useAuthStore(s => s.user);
  const token = useAuthStore(s => s.accessToken);
  const isLoading = useAuthStore(s => s.isLoading);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    const { setLoading, setAuth } = useAuthStore.getState();
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.login(email, password);
      const { access_token, user: userData } = res.data;
      
      setAuth(userData, access_token);
      setLoading(false);
    } catch (err: any) {
      const msg = err.response?.data?.detail || "Login failed. Check credentials.";
      setError(msg);
      setLoading(false);
      throw new Error(msg);
    }
  }, []);

  const register = useCallback(async (email: string, password: string, username: string, fullName?: string) => {
    const { setLoading, setAuth } = useAuthStore.getState();
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.register(email, password, username, fullName);
      const { access_token, user: userData } = res.data;

      setAuth(userData, access_token);
      setLoading(false);
    } catch (err: any) {
      const msg = err.response?.data?.detail || "Registration failed. Try again.";
      setError(msg);
      setLoading(false);
      throw new Error(msg);
    }
  }, []);

  const logout = useCallback(async () => {
    const { setLoading, clearAuth } = useAuthStore.getState();
    setLoading(true);
    try {
      await authApi.logout();
    } catch {
      // Graceful logout degradation if server is unreachable
    } finally {
      clearAuth();
      setError(null);
    }
  }, []);

  const loadUser = useCallback(async () => {
    const { setLoading, setAuth, clearAuth } = useAuthStore.getState();
    setLoading(true);
    try {
      // 1. Silent token refresh (reads httpOnly cookie server-side)
      const refreshRes = await authApi.refresh();
      const { access_token } = refreshRes.data;

      // 2. Temporarily set token in Zustand so /me profile query works
      setAuth({ id: "", email: "", username: "", full_name: "", role: "", is_active: true, is_verified: true, created_at: "" }, access_token);

      // 3. Fetch user profile using the new access token
      const meRes = await authApi.me();
      setAuth(meRes.data, access_token);
      setLoading(false);
      return true;
    } catch {
      clearAuth();
      setLoading(false);
      return false;
    }
  }, []);

  return {
    user,
    token,
    isLoading,
    error,
    login,
    register,
    logout,
    loadUser,
    clearError: useCallback(() => setError(null), []),
  };
}
