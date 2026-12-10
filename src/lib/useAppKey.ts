"use client";
import { useMemo } from "react";
import { usePersistent } from "./usePersistent";

/** Cabeçalho com a senha do app (APP_PASSWORD), igual ao usado no Radar. */
export function useApiHeaders() {
  const [appKey] = usePersistent<string>("vw.appkey", "");
  return useMemo(() => { const h: Record<string, string> = {}; if (appKey) h["x-app-key"] = appKey; return h; }, [appKey]);
}
