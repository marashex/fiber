/**
 * Starred training times on the shops tab. Kept in the browser's storage, so they are still
 * there next time. Only the times' keys are stored.
 */

import { useSyncExternalStore } from 'react';

const STARS_KEY = 'oneliner.shops.starred';

let starred: ReadonlySet<string> = loadStars();
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function loadStars(): ReadonlySet<string> {
  try {
    const saved = globalThis.localStorage?.getItem(STARS_KEY);
    const keys: unknown = saved ? JSON.parse(saved) : [];
    return new Set(Array.isArray(keys) ? keys.filter((k) => typeof k === 'string') : []);
  } catch {
    return new Set();
  }
}

export function toggleStar(key: string) {
  const next = new Set(starred);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  starred = next;
  try {
    globalThis.localStorage?.setItem(STARS_KEY, JSON.stringify([...next]));
  } catch {
    // Storage is off or full. The star still holds until the page closes.
  }
  for (const listener of listeners) listener();
}

export function useStars(): ReadonlySet<string> {
  return useSyncExternalStore(
    subscribe,
    () => starred,
    () => starred
  );
}
