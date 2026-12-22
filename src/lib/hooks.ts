import { useEffect, useState } from 'react';

export function useMediaQuery(query: string): boolean {
  const get = () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(query).matches;
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia(query); const on = () => setMatches(mq.matches);
    on(); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

/** Small UI-only preference (e.g. which side-panel sections are open). Stored apart from workspace data. */
export function usePersistentState<T extends object>(key: string, initial: T): [T, (patch: Partial<T>) => void] {
  const [value, setValue] = useState<T>(() => {
    try { const raw = localStorage.getItem(key); return raw ? { ...initial, ...(JSON.parse(raw) as Partial<T>) } : initial; } catch { return initial; }
  });
  const patch = (change: Partial<T>) => setValue(old => {
    const next = { ...old, ...change };
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage may be disabled */ }
    return next;
  });
  return [value, patch];
}
