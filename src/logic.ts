/**
 * The swiping rules, with no photo library or screen access so they can be unit tested.
 * Photos come in the order of their group; `index` points at the top card.
 */
import type { Meta, Photo } from './photos';

export type Dir = -1 | 1; // -1 is left (delete), 1 is right (keep)
export type Decision = { id: string; dir: Dir };

export const ROUND = 30; // the To delete screen comes up after this many swipes

export type Deck = {
  photos: Photo[];
  index: number;
  history: Decision[]; // decisions in this round
  /** Tapped on the To delete screen: a tap keeps a normal photo, and deletes a favorite (favorites are kept by default) */
  flipped: ReadonlySet<string>;
};

/** Is this photo a favorite? */
export type IsFavorite = (id: string) => boolean;
export const noFavorite: IsFavorite = () => false;

export const emptyDeck: Deck = { photos: [], index: 0, history: [], flipped: new Set() };

export type SwipeResult = {
  deck: Deck;
  /** The round is over: it reached its size (ROUND, or fewer when the free photos for today run out), or there are no photos left */
  roundOver: boolean;
};

export function swipe(d: Deck, dir: Dir, hasMore: boolean, size = ROUND): SwipeResult | null {
  const p = d.photos[d.index];
  if (!p) return null;
  const history = [...d.history, { id: p.id, dir }];
  const index = d.index + 1;
  const ranOut = index >= d.photos.length && !hasMore;
  return { deck: { ...d, history, index }, roundOver: history.length >= size || ranOut };
}

export function undo(d: Deck): { deck: Deck; restored: Decision } | null {
  const last = d.history[d.history.length - 1];
  if (!last) return null;
  const flipped = new Set(d.flipped);
  flipped.delete(last.id);
  return { deck: { ...d, history: d.history.slice(0, -1), index: d.index - 1, flipped }, restored: last };
}

export function flip(d: Deck, id: string): Deck {
  const flipped = new Set(d.flipped);
  if (flipped.has(id)) flipped.delete(id);
  else flipped.add(id);
  return { ...d, flipped };
}

/** Will this photo be kept? Favorites are kept by default; a tap reverses the choice */
export function isKept(d: Deck, id: string, fav: IsFavorite): boolean {
  return fav(id) !== d.flipped.has(id);
}

/** Photos swiped left in this round, including the ones kept afterwards */
export function pendingOf(d: Deck): Photo[] {
  const byId = new Map(d.photos.map((p) => [p.id, p]));
  return d.history.filter((h) => h.dir === -1).map((h) => byId.get(h.id)).filter((p): p is Photo => !!p);
}

/** Photos that will really be deleted */
export function toDeleteOf(d: Deck, fav: IsFavorite): Photo[] {
  return pendingOf(d).filter((p) => !isKept(d, p.id, fav));
}

/** After photos are deleted from the library, drop them from the list and move `index` back to match */
export function removePhotos(d: Deck, gone: ReadonlySet<string>): Deck {
  const before = d.photos.slice(0, d.index).filter((p) => gone.has(p.id)).length;
  return {
    ...d,
    photos: d.photos.filter((p) => !gone.has(p.id)),
    index: d.index - before,
    history: d.history.filter((h) => !gone.has(h.id)),
  };
}

export function startRound(d: Deck): Deck {
  return { ...d, history: [], flipped: new Set() };
}

export type RoundStats = { deleted: number; kept: number; rescued: number; total: number };

export function roundStats(d: Deck, deleted: number, fav: IsFavorite): RoundStats {
  const left = d.history.filter((h) => h.dir === -1).length;
  return {
    deleted,
    kept: d.history.length - left,
    rescued: pendingOf(d).filter((p) => isKept(d, p.id, fav)).length,
    total: d.history.length,
  };
}

/**
 * Photos already swiped (kept ones; deleted ones leave the library). Stored by ID, not by date, so a photo that
 * shows up later is never skipped: one added to a limited selection, or the rest of the library after switching
 * from some photos to all photos, even when it is older than the photos already swiped.
 */
export function seenAfter(d: Deck, prev: readonly string[], deleted: ReadonlySet<string> = new Set()): string[] {
  const ids = new Set(prev);
  for (const h of d.history) ids.add(h.id);
  for (const id of deleted) ids.delete(id);
  return [...ids];
}

/** Leave out the photos already swiped */
export function dropSeen(photos: Photo[], seen: ReadonlySet<string>): Photo[] {
  return seen.size ? photos.filter((x) => !seen.has(x.id)) : photos;
}

/**
 * How much space deleting frees up: originals on the phone and photos only in iCloud are counted separately.
 * Deleted photos stay in Recently Deleted for 30 days; the space comes back once that is emptied.
 */
export type Space = { phone: number; cloud: number };

export const noSpace: Space = { phone: 0, cloud: 0 };

export function spaceOf(list: { id: string }[], sizes: Record<string, Meta>): Space {
  return list.reduce<Space>((s, p) => {
    const z = sizes[p.id];
    if (!z) return s;
    return z.onPhone ? { ...s, phone: s.phone + z.bytes } : { ...s, cloud: s.cloud + z.bytes };
  }, noSpace);
}

export function addSpace(a: Space, b: Space): Space {
  return { phone: a.phone + b.phone, cloud: a.cloud + b.cloud };
}

/**
 * Ask for a rating after this many rounds (the system rating prompt; iOS decides how often it appears).
 * Round 2, not 3: on the first day the third round uses up the free photos, and asking then would land on top of that.
 */
export const REVIEW_AT_ROUND = 2;

export function shouldAskReview(roundsDone: number): boolean {
  return roundsDone === REVIEW_AT_ROUND;
}

/**
 * Free photos a day before the one-time unlock: three rounds on the first day so people can see what it does,
 * then one round a day. Counted in photos, not rounds, so a short round (a small limited selection) uses only
 * what it swiped.
 */
export const FREE_FIRST_DAY = 3 * ROUND;
export const FREE_PER_DAY = ROUND;

/** Free photos left today. Only finished rounds count; a round given up halfway is not saved and does not count */
export function freeLeftToday(firstDay: string, day: string, swipedToday: number): number {
  const allowed = firstDay === day ? FREE_FIRST_DAY : FREE_PER_DAY;
  return Math.max(0, allowed - swipedToday);
}

/** Size of the next round: a full round once unlocked, otherwise no more than the free photos left */
export function roundSize(unlocked: boolean, freeLeft: number): number {
  return unlocked ? ROUND : Math.min(ROUND, freeLeft);
}

// ---- Groups ----
// All photos is free with the daily limit; the other groups come with the unlock.

export type Group = 'all' | 'screenshots' | 'videos' | 'month';
export const GROUPS: readonly Group[] = ['all', 'screenshots', 'videos', 'month'];

/** What to ask the photo library for, in the order the group is swiped */
export type GroupQuery = {
  mediaType: ('photo' | 'video')[];
  mediaSubtypes?: 'screenshot';
  createdAfter?: number;
  sortBy: ['creationTime' | 'duration', boolean]; // true is ascending
};

/** Start of the month `now` is in, in local time */
export function monthStart(now: Date): number {
  return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
}

export function groupQuery(g: Group, now: Date): GroupQuery {
  switch (g) {
    case 'screenshots': // the oldest are the most likely to be done with
      return { mediaType: ['photo'], mediaSubtypes: 'screenshot', sortBy: ['creationTime', true] };
    case 'videos': // the longest take the most space
      return { mediaType: ['video'], sortBy: ['duration', false] };
    case 'month': // just back from a trip or an event: start with the newest
      return { mediaType: ['photo', 'video'], createdAfter: monthStart(now), sortBy: ['creationTime', false] };
    default: // the newest first: the latest shots are the easiest to judge
      return { mediaType: ['photo', 'video'], sortBy: ['creationTime', false] };
  }
}

export function groupLocked(g: Group, unlocked: boolean): boolean {
  return g !== 'all' && !unlocked;
}
