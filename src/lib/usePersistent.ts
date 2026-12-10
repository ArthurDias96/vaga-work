"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** useState que se guarda no localStorage (só no navegador do usuário). */
export function usePersistent<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw != null) setValue(JSON.parse(raw) as T);
    } catch {
      /* storage indisponível: segue com o valor inicial */
    }
    setReady(true);
  }, [key]);

  useEffect(() => {
    if (!ready) return;
    if (first.current) { first.current = false; return; }
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* cheio ou bloqueado */ }
  }, [key, value, ready]);

  const update = useCallback((v: T | ((prev: T) => T)) => setValue(v), []);
  return [value, update, ready] as const;
}
