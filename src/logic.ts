/**
 * 滑動整理的純邏輯（不碰相簿、不碰畫面），方便單元測試。
 * 照片依拍攝時間由舊到新排；index 指向最上面那張。
 */
import type { Meta, Photo } from './photos';

export type Dir = -1 | 1; // -1 往左＝刪除，1 往右＝留下
export type Decision = { id: string; dir: Dir };

export const ROUND = 30; // 每滑 30 張進一次「待刪除」

export type Deck = {
  photos: Photo[];
  index: number;
  history: Decision[]; // 這一輪的決定
  /** 待刪除裡被點過的：一般照片點了是救回，喜好照片（預設救回）點了是改成刪除 */
  flipped: ReadonlySet<string>;
};

/** 這張是不是喜好照片 */
export type IsFavorite = (id: string) => boolean;
export const noFavorite: IsFavorite = () => false;

export const emptyDeck: Deck = { photos: [], index: 0, history: [], flipped: new Set() };

export type SwipeResult = {
  deck: Deck;
  /** 這一輪結束了（滿 30 張，或照片滑完） */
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

/** 待刪除裡這張要留下嗎：喜好照片預設留下，點過就反過來 */
export function isKept(d: Deck, id: string, fav: IsFavorite): boolean {
  return fav(id) !== d.flipped.has(id);
}

/** 這一輪往左滑的照片（含被救回的） */
export function pendingOf(d: Deck): Photo[] {
  const byId = new Map(d.photos.map((p) => [p.id, p]));
  return d.history.filter((h) => h.dir === -1).map((h) => byId.get(h.id)).filter((p): p is Photo => !!p);
}

/** 真的要刪的照片（扣掉救回的） */
export function toDeleteOf(d: Deck, fav: IsFavorite): Photo[] {
  return pendingOf(d).filter((p) => !isKept(d, p.id, fav));
}

/** 照片從相簿刪掉後，從清單拿掉，index 跟著往前 */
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
 * 下次打開要從哪裡接著滑：記住滑過的最後一張的拍攝時間，
 * 以及同一個時間點已經滑過的照片（避免同一毫秒拍的照片重複出現）。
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

/** 接著滑時，把同一時間點已經滑過的拿掉 */
export function dropSeen(photos: Photo[], p: Progress | null): Photo[] {
  if (!p) return photos;
  const seen = new Set(p.seenAtTime);
  return photos.filter((x) => !(x.creationTime === p.afterTime && seen.has(x.id)) && x.creationTime >= p.afterTime);
}

/**
 * 刪掉照片能空出多少：手機上的原檔和只在 iCloud 的分開算。
 * 刪掉的照片會先進「最近刪除」放 30 天，清空後才會真的空出來。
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

/** 第幾輪結算時請使用者評分（系統的評分視窗，之後由系統控制次數） */
export const REVIEW_AT_ROUND = 3;

export function shouldAskReview(roundsDone: number): boolean {
  return roundsDone === REVIEW_AT_ROUND;
}
