"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";

const POLL_MS = 4000;

/** Replace complete server snapshots; never merge messages by their body or append a poll twice. */
export function usePolledData<T>(initial: T, path: string) {
  const [data, setData] = useState(initial);
  const requests = useRef({ issued: 0, applied: 0 });
  const refresh = useCallback(async () => {
    const state = requests.current;
    const request = ++state.issued;
    const next = await api<T>("GET", path).catch(() => null);
    // An older poll must not overwrite a refresh made after a successful send/upload.
    if (next !== null && request > state.applied) {
      state.applied = request;
      setData(next);
    }
  }, [path]);

  useEffect(() => {
    const state = requests.current;
    const visibleRefresh = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const timer = setInterval(visibleRefresh, POLL_MS);
    document.addEventListener("visibilitychange", visibleRefresh);
    return () => {
      state.applied = ++state.issued;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", visibleRefresh);
    };
  }, [refresh]);

  return { data, refresh };
}
