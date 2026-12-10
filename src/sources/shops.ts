/**
 * Olin Shop training times, from the copy the shop tracker extension publishes.
 *
 * The training sheet is on Olin's SharePoint behind an Olin login, so the site can't read it.
 * The extension (extensions/shop-tracker) reads it in someone's signed-in Chrome, strips the
 * sign-up names, and pushes a JSON copy to the shop-feed branch of this repo: on every change,
 * and every half hour otherwise. GitHub serves that file to any site.
 *
 * There is no bundled fallback: sign-ups change daily, so an old copy would mislead. The last
 * good copy is kept in the browser instead, and shown as saved when the feed can't be reached.
 */
import { readFeed, type ShopFeed } from '../lib/trainings';
import type { CampusNow } from '../lib/time';

/** Change this, and the repo in the extension's settings, if the repo moves. */
export const FEED_URL =
  'https://raw.githubusercontent.com/marashex/fiber/shop-feed/shop-trainings.json';

/**
 * The training sheet itself, for when the copy isn't there. It needs an Olin login, so it opens
 * in its own tab. It can't be framed in the page: the sharing link is Olin-only, Microsoft's
 * sign-in page won't load inside a frame, and Firefox and Safari keep the SharePoint login out of
 * frames on other sites anyway. From the link in extensions/shop-tracker/background.js.
 */
export const SHEET_URL =
  'https://olincollege.sharepoint.com/:x:/s/OlinShopTraining/IQDf9LLiHHqgR4JiiC_QMfiBAdj0zKo83EK_hW6NapdCNag?e=PsGzwp';

const TIMEOUT_MS = 8_000;
/** GitHub holds the file for five minutes anyway. */
const FRESH_MS = 2 * 60_000;
const MIN_REFETCH_MS = 20_000;
/** The extension publishes at least every half hour. Older than this, someone's Chrome is off. */
export const STALE_MS = 75 * 60_000;
const SAVED_KEY = 'oneliner.shops.feed';

export type ShopsResult =
  /** "live" was just loaded. "saved" is this browser's last good copy. */
  | { source: 'live' | 'saved'; feed: ShopFeed; loadedAt: number }
  /** Couldn't load it and nothing saved. */
  | { source: 'none' };

let cache: { at: number; feed: ShopFeed } | null = null;

async function fetchFeed(): Promise<ShopFeed> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(FEED_URL, { signal: controller.signal, cache: 'no-cache' });
    if (!response.ok) throw new Error(`feed answered ${response.status}`);
    const feed = readFeed(await response.json());
    if (!feed) throw new Error('feed has an unexpected shape');
    return feed;
  } finally {
    clearTimeout(timer);
  }
}

function saved(): { at: number; feed: ShopFeed } | null {
  try {
    const raw = globalThis.localStorage?.getItem(SAVED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: unknown; body?: unknown };
    const feed = readFeed(parsed.body);
    return feed && typeof parsed.at === 'number' ? { at: parsed.at, feed } : null;
  } catch {
    return null;
  }
}

function save(at: number, feed: ShopFeed) {
  try {
    // Stored in the feed's own shape, so readFeed can check it again on the way out.
    const body = {
      version: 1,
      checkedAt: new Date(feed.checkedAt).toISOString(),
      changedAt: new Date(feed.changedAt).toISOString(),
      tabs: feed.tabs,
    };
    globalThis.localStorage?.setItem(SAVED_KEY, JSON.stringify({ at, body }));
  } catch {
    // Storage is off or full. Nothing to keep, then.
  }
}

export async function loadShops(
  _now: CampusNow,
  options: { force?: boolean } = {}
): Promise<ShopsResult> {
  const age = cache ? Date.now() - cache.at : Infinity;
  if (cache && age < (options.force ? MIN_REFETCH_MS : FRESH_MS))
    return { source: 'live', feed: cache.feed, loadedAt: cache.at };
  try {
    const feed = await fetchFeed();
    cache = { at: Date.now(), feed };
    save(cache.at, feed);
    return { source: 'live', feed, loadedAt: cache.at };
  } catch {
    if (cache) return { source: 'live', feed: cache.feed, loadedAt: cache.at };
    const kept = saved();
    return kept ? { source: 'saved', feed: kept.feed, loadedAt: kept.at } : { source: 'none' };
  }
}
