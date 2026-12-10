/**
 * Where the phone is, for the distances on the food and study tabs.
 *
 * The position never leaves the phone. It is only used here, to measure against the building
 * points in data/places.json.
 *
 * Nothing is asked for until the person taps the line that offers distances. After that the
 * permission is remembered by the phone, so distances show up on their own.
 *
 * One store for the whole app, so every tab shares one answer and one timer.
 */

import * as Location from 'expo-location';
import { AppState, type NativeEventSubscription } from 'react-native';

import type { Point } from '@/lib/geo';

export type LocationState =
  /** Have not looked yet. */
  | { status: 'checking' }
  /** No permission. `canAsk` is false once the phone will not show the prompt again. */
  | { status: 'off'; canAsk: boolean }
  /** Allowed, waiting for the first fix. */
  | { status: 'finding' }
  | { status: 'on'; point: Point }
  /** Allowed, but the fix is too vague to measure a walk across campus with. */
  | { status: 'rough' }
  /** Allowed, but no fix came back. */
  | { status: 'failed' };

/** A fix less sure than this (in meters) is a neighborhood, not a position. */
const ROUGH_METERS = 250;
const FIX_TIMEOUT_MS = 15_000;
/** A fix that takes longer than this gets a "finding where you are" line. */
const SLOW_MS = 1_200;
/** While the app is open, look again this often, so the numbers keep up with a walk. */
const REFRESH_MS = 60_000;
/** A fix older than this is dropped if a new one cannot be had. */
const STALE_MS = 10 * 60_000;

let state: LocationState = { status: 'checking' };
let fixedAt = 0;
const listeners = new Set<() => void>();

function set(next: LocationState) {
  const unchanged =
    next.status === state.status &&
    (next.status !== 'on' ||
      (state.status === 'on' &&
        next.point.lat === state.point.lat &&
        next.point.lon === state.point.lon)) &&
    (next.status !== 'off' || (state.status === 'off' && next.canAsk === state.canAsk));
  if (unchanged) return;
  state = next;
  for (const listener of listeners) listener();
}

function fromFix(fix: Location.LocationObject): LocationState {
  const { latitude, longitude, accuracy } = fix.coords;
  if (accuracy != null && accuracy > ROUGH_METERS) return { status: 'rough' };
  fixedAt = Date.now();
  return { status: 'on', point: { lat: latitude, lon: longitude } };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timed out')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

let finding: Promise<void> | null = null;

/**
 * Get a fix. Assumes permission is already granted.
 *
 * `asked` is true when the person just tapped to turn distances on. Then the screen says
 * it is looking straight away, and Android may offer to switch on better accuracy. A quiet
 * refresh does neither: it only speaks up if it is slow, and it never opens a dialog.
 */
function find(asked = false): Promise<void> {
  if (finding) return finding;
  finding = (async () => {
    const sayFinding = () => {
      if (state.status !== 'on') set({ status: 'finding' });
    };
    const slow = asked ? null : setTimeout(sayFinding, SLOW_MS);
    if (asked) sayFinding();
    try {
      // A recent fix can show at once. The fresh one replaces it when it arrives.
      const recent = await Location.getLastKnownPositionAsync({
        maxAge: 2 * 60_000,
        requiredAccuracy: 100,
      }).catch(() => null);
      if (recent) set(fromFix(recent));
      const fresh = await withTimeout(
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
          mayShowUserSettingsDialog: asked,
        }),
        FIX_TIMEOUT_MS
      );
      set(fromFix(fresh));
    } catch {
      // Keep a recent position on screen. Drop one that is old enough to mislead.
      if (state.status !== 'on' || Date.now() - fixedAt > STALE_MS) set({ status: 'failed' });
    } finally {
      if (slow) clearTimeout(slow);
    }
  })().finally(() => {
    finding = null;
  });
  return finding;
}

/** Look at the permission without asking for it, and get a fix if it is already granted. */
async function check(): Promise<void> {
  try {
    const permission = await Location.getForegroundPermissionsAsync();
    if (permission.granted) return await find();
    set({ status: 'off', canAsk: permission.canAskAgain });
  } catch {
    // Some browsers cannot report the permission. Asking still works there.
    set({ status: 'off', canAsk: true });
  }
}

/** Ask for permission. Only call this from a tap. */
export async function enableLocation(): Promise<void> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.granted) return await find(true);
    set({ status: 'off', canAsk: permission.canAskAgain });
  } catch {
    set({ status: 'failed' });
  }
}

/** Look again now. For pull-to-refresh. Never shows the permission prompt. */
export function refreshLocation(): Promise<void> {
  return check();
}

let appState: NativeEventSubscription | null = null;
let timer: ReturnType<typeof setInterval> | null = null;

function start() {
  void check();
  // Coming back from Settings is how a denied permission gets turned on.
  appState = AppState.addEventListener('change', (next) => {
    if (next === 'active') void check();
  });
  timer = setInterval(() => {
    if (state.status === 'on' && AppState.currentState === 'active') void find();
  }, REFRESH_MS);
}

function stop() {
  appState?.remove();
  appState = null;
  if (timer) clearInterval(timer);
  timer = null;
}

/** For useSyncExternalStore. The store only runs while something is listening. */
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (listeners.size === 1) start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stop();
  };
}

export function getLocation(): LocationState {
  return state;
}
