/**
 * The training sheet someone opened on the shops tab, and their starred times.
 *
 * The sheet comes from a file picked on this device. It is read in the browser, never sent
 * anywhere, and only kept in memory, so it is gone when the page closes. Stars are kept in the
 * browser's storage, so they are still there next time.
 *
 * One store for the whole app, so switching tabs doesn't drop the file.
 */

import { useSyncExternalStore } from 'react';

import { parseWorkbook, type SheetTab } from '@/lib/xlsx';

export type SheetState =
  | { status: 'none' }
  | { status: 'reading'; fileName: string }
  | { status: 'failed'; fileName: string }
  | { status: 'read'; fileName: string; openedAt: Date; tabs: SheetTab[] };

const STARS_KEY = 'oneliner.shops.starred';

let sheet: SheetState = { status: 'none' };
/** The sheet that was open before a newer file failed to read, so it can stay on screen. */
let failedOver: Extract<SheetState, { status: 'read' }> | null = null;
let starred: ReadonlySet<string> = loadStars();
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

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

/** Ask for an .xlsx file and read it. Only call this from a tap: browsers require one. */
export function openSheetFile() {
  if (typeof document === 'undefined') return;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  input.onchange = () => {
    const file = input.files?.[0];
    if (file) void readFile(file);
  };
  input.click();
}

async function readFile(file: File) {
  const before = sheet;
  sheet = { status: 'reading', fileName: file.name };
  emit();
  try {
    const tabs = await parseWorkbook(await file.arrayBuffer());
    sheet = tabs.length
      ? { status: 'read', fileName: file.name, openedAt: new Date(), tabs }
      : { status: 'failed', fileName: file.name };
  } catch {
    // Keep a sheet that was already open on screen. The failure is said above it.
    sheet = { status: 'failed', fileName: file.name };
  }
  if (sheet.status !== 'failed') failedOver = null;
  else if (before.status === 'read') failedOver = before;
  emit();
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
  emit();
}

export function useSheet() {
  const state = useSyncExternalStore(
    subscribe,
    () => sheet,
    () => sheet
  );
  const previous = useSyncExternalStore(
    subscribe,
    () => failedOver,
    () => failedOver
  );
  return { state, previous };
}

export function useStars(): ReadonlySet<string> {
  return useSyncExternalStore(
    subscribe,
    () => starred,
    () => starred
  );
}
