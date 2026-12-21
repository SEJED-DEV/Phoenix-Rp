"use client";

import { useEffect, useState } from "react";

export type AuthUser = {
  id: string;
  username: string;
  avatar: string;
  roles?: { id: string; name: string; color: string }[];
  permissions?: string[];
  isStaff?: boolean;
  isOwner?: boolean;
};

type AuthState =
  | { loading: true; user: null }
  | { loading: false; user: AuthUser | null };

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ loading: true, user: null });

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as { authenticated?: boolean; user?: AuthUser };
      })
      .then((data) => {
        if (cancelled) return;
        if (data?.authenticated && data.user) setState({ loading: false, user: data.user });
        else setState({ loading: false, user: null });
      })
      .catch(() => {
        if (!cancelled) setState({ loading: false, user: null });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
