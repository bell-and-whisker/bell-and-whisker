import { useEffect, useState } from "react";

const cache = new Map<string, Promise<unknown>>();

/** Load a feature module once, on first use. A failed load can be retried. */
export function loadFeature<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const hit = cache.get(key) as Promise<T> | undefined;
  if (hit) return hit;
  const pending = loader().catch((error: unknown) => {
    cache.delete(key);
    throw error;
  });
  cache.set(key, pending);
  return pending;
}

export function useFeature<T>(active: boolean, key: string, loader: () => Promise<T>): T | null {
  const [mod, setMod] = useState<T | null>(null);
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    void loadFeature(key, loader).then((value) => {
      if (!cancelled) setMod(value);
    });
    return () => {
      cancelled = true;
    };
  }, [active, key]);
  return mod;
}
