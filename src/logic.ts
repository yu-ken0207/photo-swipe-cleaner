/**
 * The swiping rules, with no photo library or screen access so they can be unit tested.
 * Photos are sorted oldest first; `index` points at the top card.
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
  /** The round is over: it reached ROUND swipes, or there are no photos left */
  roundOver: boolean;
};

export function swipe(d: Deck, dir: Dir, hasMore: boolean): SwipeResult | null {
  const p = d.photos[d.index];
  if (!p) return null;
  const history = [...d.history, { id: p.id, dir }];
  const index = d.index + 1;
  const ranOut = index >= d.photos.length && !hasMore;
  return { deck: { ...d, history, index }, roundOver: history.length >= ROUND || ranOut };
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
 * Where to continue next time: the time the last swiped photo was taken, plus the photos from that same
 * moment already swiped, so photos taken in the same millisecond do not come up twice.
 */
export type Progress = { afterTime: number; seenAtTime: string[] };

export function progressAfter(d: Deck, prev: Progress | null): Progress | null {
  const done = d.photos.slice(0, d.index);
  if (done.length === 0) return prev;
  const afterTime = done[done.length - 1].creationTime;
  const seen = done.filter((p) => p.creationTime === afterTime).map((p) => p.id);
  const carry = prev && prev.afterTime === afterTime ? prev.seenAtTime : [];
  return { afterTime, seenAtTime: [...new Set([...carry, ...seen])] };
}

/** When continuing, drop the photos from that moment that were already swiped */
export function dropSeen(photos: Photo[], p: Progress | null): Photo[] {
  if (!p) return photos;
  const seen = new Set(p.seenAtTime);
  return photos.filter((x) => !(x.creationTime === p.afterTime && seen.has(x.id)) && x.creationTime >= p.afterTime);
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

/** Ask for a rating after this many rounds (the system rating prompt; iOS decides how often it appears) */
export const REVIEW_AT_ROUND = 3;

export function shouldAskReview(roundsDone: number): boolean {
  return roundsDone === REVIEW_AT_ROUND;
}

/** Free rounds a day before the one-time unlock: more on the first day so people can see what it does */
export const FREE_ROUNDS_FIRST_DAY = 3;
export const FREE_ROUNDS_PER_DAY = 1;

/** Free rounds left today. Only finished rounds count; a round given up halfway is not saved and does not count */
export function freeRoundsLeft(firstDay: string, day: string, roundsToday: number): number {
  const allowed = firstDay === day ? FREE_ROUNDS_FIRST_DAY : FREE_ROUNDS_PER_DAY;
  return Math.max(0, allowed - roundsToday);
}
