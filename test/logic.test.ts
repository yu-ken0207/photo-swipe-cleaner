import {
  ROUND,
  addSpace,
  spaceOf,
  dropSeen,
  emptyDeck,
  pendingOf,
  progressAfter,
  removePhotos,
  roundStats,
  startRound,
  swipe,
  toDeleteOf,
  flip,
  isKept,
  noFavorite,
  shouldAskReview,
  undo,
  type Deck,
} from '../src/logic';
import type { Photo } from '../src/photos';

const photo = (n: number, t = n * 1000): Photo => ({
  id: `p${n}`,
  uri: `ph://p${n}`,
  isVideo: false,
  width: 100,
  height: 100,
  creationTime: t,
  duration: 0,
  live: false,
});
const deckOf = (n: number): Deck => ({ ...emptyDeck, photos: Array.from({ length: n }, (_, i) => photo(i + 1)) });

/** 依序滑，'L' 刪除、'R' 留下 */
function play(d: Deck, moves: string, hasMore = true): Deck {
  for (const m of moves) {
    const r = swipe(d, m === 'L' ? -1 : 1, hasMore);
    if (!r) throw new Error('沒有照片可以滑');
    d = r.deck;
  }
  return d;
}

describe('滑動', () => {
  test('往左記成待刪除、往右留下，位置往後', () => {
    const d = play(deckOf(5), 'LRL');
    expect(d.index).toBe(3);
    expect(pendingOf(d).map((p) => p.id)).toEqual(['p1', 'p3']);
  });

  test('滿 30 張這一輪就結束', () => {
    let d = deckOf(40);
    d = play(d, 'R'.repeat(ROUND - 1));
    const r = swipe(d, 1, true)!;
    expect(r.roundOver).toBe(true);
  });

  test('照片滑完、也沒有下一頁時，不滿 30 張也結束', () => {
    const d = play(deckOf(3), 'RR', false);
    expect(swipe(d, -1, false)!.roundOver).toBe(true);
  });

  test('還有下一頁沒載入時，清單滑到底不算結束', () => {
    const d = play(deckOf(3), 'RR', true);
    expect(swipe(d, -1, true)!.roundOver).toBe(false);
  });

  test('沒有照片時不能滑', () => {
    expect(swipe(emptyDeck, 1, false)).toBeNull();
  });
});

describe('回上一張', () => {
  test('退回一張，並告訴畫面從哪個方向飛回來', () => {
    const d = play(deckOf(5), 'RL');
    const r = undo(d)!;
    expect(r.deck.index).toBe(1);
    expect(r.restored).toEqual({ id: 'p2', dir: -1 });
    expect(pendingOf(r.deck)).toHaveLength(0);
  });

  test('這一輪還沒滑就不能回上一張', () => {
    expect(undo(deckOf(3))).toBeNull();
  });

  test('救回之後又回上一張，救回的標記一起拿掉', () => {
    let d = play(deckOf(5), 'L');
    d = flip(d, 'p1');
    const r = undo(d)!;
    expect(r.deck.flipped.has('p1')).toBe(false);
  });
});

describe('待刪除與救回', () => {
  test('救回的不會被刪，再點一次改回刪除', () => {
    let d = play(deckOf(5), 'LLR');
    d = flip(d, 'p2');
    expect(toDeleteOf(d, noFavorite).map((p) => p.id)).toEqual(['p1']);
    d = flip(d, 'p2');
    expect(toDeleteOf(d, noFavorite).map((p) => p.id)).toEqual(['p1', 'p2']);
  });

  test('結算數字：刪除、留下、救回', () => {
    let d = play(deckOf(6), 'LLRRL');
    d = flip(d, 'p5');
    expect(roundStats(d, 2, noFavorite)).toEqual({ deleted: 2, kept: 2, rescued: 1, total: 5 });
  });

  test('新的一輪清空決定和救回', () => {
    let d = play(deckOf(5), 'LR');
    d = flip(d, 'p1');
    d = startRound(d);
    expect(d.history).toEqual([]);
    expect(d.flipped.size).toBe(0);
    expect(d.index).toBe(2);
  });
});

describe('刪除之後', () => {
  test('刪掉的從清單拿掉，位置往前，最上面還是同一張', () => {
    const d = play(deckOf(6), 'LRL');
    const top = d.photos[d.index].id;
    const after = removePhotos(d, new Set(['p1', 'p3']));
    expect(after.photos.map((p) => p.id)).toEqual(['p2', 'p4', 'p5', 'p6']);
    expect(after.index).toBe(1);
    expect(after.photos[after.index].id).toBe(top);
  });
});

describe('記住滑到哪裡', () => {
  test('記住最後一張滑過的拍攝時間', () => {
    const d = play(deckOf(5), 'RRR');
    expect(progressAfter(d, null)).toEqual({ afterTime: 3000, seenAtTime: ['p3'] });
  });

  test('還沒滑就沿用之前的進度', () => {
    const prev = { afterTime: 5, seenAtTime: ['x'] };
    expect(progressAfter(deckOf(3), prev)).toBe(prev);
  });

  test('同一毫秒拍的照片：記住滑過的，接著滑時只出現沒滑過的', () => {
    const photos = [photo(1, 1000), photo(2, 2000), photo(3, 2000), photo(4, 2000), photo(5, 3000)];
    const d = play({ ...emptyDeck, photos }, 'RR'); // 滑過 p1、p2
    const p = progressAfter(d, null)!;
    expect(p).toEqual({ afterTime: 2000, seenAtTime: ['p2'] });
    // 重新打開時，相簿從 afterTime - 1 開始回傳（含同時間的照片）
    expect(dropSeen(photos.slice(1), p).map((x) => x.id)).toEqual(['p3', 'p4', 'p5']);
  });

  test('同一時間點跨兩輪，滑過的累積起來', () => {
    const photos = [photo(1, 2000), photo(2, 2000), photo(3, 2000)];
    let d = play({ ...emptyDeck, photos }, 'R');
    const p1 = progressAfter(d, null);
    d = play(startRound(d), 'R');
    expect(progressAfter(d, p1)!.seenAtTime.sort()).toEqual(['p1', 'p2']);
  });

  test('沒有進度時全部保留', () => {
    const photos = [photo(1), photo(2)];
    expect(dropSeen(photos, null)).toBe(photos);
  });
});

describe('能空出多少空間', () => {
  test('手機上的原檔和只在 iCloud 的分開算，沒讀到大小的不算', () => {
    const sizes = { a: { bytes: 100, onPhone: true, favorite: false }, b: { bytes: 40, onPhone: false, favorite: false }, c: { bytes: 5, onPhone: true, favorite: false } };
    expect(spaceOf([{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'x' }], sizes)).toEqual({ phone: 105, cloud: 40 });
  });

  test('相加', () => {
    expect(addSpace({ phone: 1, cloud: 2 }, { phone: 10, cloud: 20 })).toEqual({ phone: 11, cloud: 22 });
  });
});

describe('喜好照片', () => {
  const fav = (id: string) => id === 'p2';
  function leftAll(n: number) {
    let d = { ...emptyDeck, photos: Array.from({ length: n }, (_, i) => photo(i + 1)) };
    for (let i = 0; i < n; i++) d = swipe(d, -1, false)!.deck;
    return d;
  }

  test('往左滑的喜好照片預設救回，不會被刪', () => {
    const d = leftAll(3);
    expect(isKept(d, 'p2', fav)).toBe(true);
    expect(toDeleteOf(d, fav).map((p) => p.id)).toEqual(['p1', 'p3']);
  });

  test('喜好照片點一下改成刪除，一般照片點一下救回', () => {
    let d = leftAll(3);
    d = flip(d, 'p2');
    d = flip(d, 'p3');
    expect(toDeleteOf(d, fav).map((p) => p.id)).toEqual(['p1', 'p2']);
  });

  test('救回數包含預設救回的喜好照片', () => {
    expect(roundStats(leftAll(3), 2, fav).rescued).toBe(1);
  });
});

describe('評分', () => {
  test('只在第 3 輪結算時請使用者評分', () => {
    expect([1, 2, 3, 4, 10].map(shouldAskReview)).toEqual([false, false, true, false, false]);
  });
});
