import {
  freeRoundsLeft,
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

/** Swipe in order: 'L' deletes, 'R' keeps */
function play(d: Deck, moves: string, hasMore = true): Deck {
  for (const m of moves) {
    const r = swipe(d, m === 'L' ? -1 : 1, hasMore);
    if (!r) throw new Error('no photo left to swipe');
    d = r.deck;
  }
  return d;
}

describe('swiping', () => {
  test('left marks for deletion, right keeps, and the position moves on', () => {
    const d = play(deckOf(5), 'LRL');
    expect(d.index).toBe(3);
    expect(pendingOf(d).map((p) => p.id)).toEqual(['p1', 'p3']);
  });

  test('the round ends at ROUND swipes', () => {
    let d = deckOf(40);
    d = play(d, 'R'.repeat(ROUND - 1));
    const r = swipe(d, 1, true)!;
    expect(r.roundOver).toBe(true);
  });

  test('the round ends early when photos run out and there is no next page', () => {
    const d = play(deckOf(3), 'RR', false);
    expect(swipe(d, -1, false)!.roundOver).toBe(true);
  });

  test('reaching the end of the list is not the end while another page is left', () => {
    const d = play(deckOf(3), 'RR', true);
    expect(swipe(d, -1, true)!.roundOver).toBe(false);
  });

  test('cannot swipe without photos', () => {
    expect(swipe(emptyDeck, 1, false)).toBeNull();
  });
});

describe('undo', () => {
  test('goes back one photo and says which side it flies in from', () => {
    const d = play(deckOf(5), 'RL');
    const r = undo(d)!;
    expect(r.deck.index).toBe(1);
    expect(r.restored).toEqual({ id: 'p2', dir: -1 });
    expect(pendingOf(r.deck)).toHaveLength(0);
  });

  test('nothing to undo before the first swipe of a round', () => {
    expect(undo(deckOf(3))).toBeNull();
  });

  test('undoing a rescued photo also clears its rescue mark', () => {
    let d = play(deckOf(5), 'L');
    d = flip(d, 'p1');
    const r = undo(d)!;
    expect(r.deck.flipped.has('p1')).toBe(false);
  });
});

describe('to delete and rescue', () => {
  test('a rescued photo is not deleted; another tap marks it again', () => {
    let d = play(deckOf(5), 'LLR');
    d = flip(d, 'p2');
    expect(toDeleteOf(d, noFavorite).map((p) => p.id)).toEqual(['p1']);
    d = flip(d, 'p2');
    expect(toDeleteOf(d, noFavorite).map((p) => p.id)).toEqual(['p1', 'p2']);
  });

  test('summary counts: deleted, kept, rescued', () => {
    let d = play(deckOf(6), 'LLRRL');
    d = flip(d, 'p5');
    expect(roundStats(d, 2, noFavorite)).toEqual({ deleted: 2, kept: 2, rescued: 1, total: 5 });
  });

  test('a new round clears decisions and rescues', () => {
    let d = play(deckOf(5), 'LR');
    d = flip(d, 'p1');
    d = startRound(d);
    expect(d.history).toEqual([]);
    expect(d.flipped.size).toBe(0);
    expect(d.index).toBe(2);
  });
});

describe('after deleting', () => {
  test('deleted photos leave the list and the same photo stays on top', () => {
    const d = play(deckOf(6), 'LRL');
    const top = d.photos[d.index].id;
    const after = removePhotos(d, new Set(['p1', 'p3']));
    expect(after.photos.map((p) => p.id)).toEqual(['p2', 'p4', 'p5', 'p6']);
    expect(after.index).toBe(1);
    expect(after.photos[after.index].id).toBe(top);
  });
});

describe('remembering the place', () => {
  test('remembers when the last swiped photo was taken', () => {
    const d = play(deckOf(5), 'RRR');
    expect(progressAfter(d, null)).toEqual({ afterTime: 3000, seenAtTime: ['p3'] });
  });

  test('keeps the earlier progress when nothing was swiped', () => {
    const prev = { afterTime: 5, seenAtTime: ['x'] };
    expect(progressAfter(deckOf(3), prev)).toBe(prev);
  });

  test('photos from the same millisecond: only the ones not swiped come back', () => {
    const photos = [photo(1, 1000), photo(2, 2000), photo(3, 2000), photo(4, 2000), photo(5, 3000)];
    const d = play({ ...emptyDeck, photos }, 'RR'); // p1 and p2 swiped
    const p = progressAfter(d, null)!;
    expect(p).toEqual({ afterTime: 2000, seenAtTime: ['p2'] });
    // On reopening, the library returns photos from afterTime - 1, including that same moment
    expect(dropSeen(photos.slice(1), p).map((x) => x.id)).toEqual(['p3', 'p4', 'p5']);
  });

  test('swiped photos add up when one moment spans two rounds', () => {
    const photos = [photo(1, 2000), photo(2, 2000), photo(3, 2000)];
    let d = play({ ...emptyDeck, photos }, 'R');
    const p1 = progressAfter(d, null);
    d = play(startRound(d), 'R');
    expect(progressAfter(d, p1)!.seenAtTime.sort()).toEqual(['p1', 'p2']);
  });

  test('keeps everything when there is no progress', () => {
    const photos = [photo(1), photo(2)];
    expect(dropSeen(photos, null)).toBe(photos);
  });
});

describe('space to free up', () => {
  test('phone and iCloud are counted separately; unknown sizes are left out', () => {
    const sizes = { a: { bytes: 100, onPhone: true, favorite: false }, b: { bytes: 40, onPhone: false, favorite: false }, c: { bytes: 5, onPhone: true, favorite: false } };
    expect(spaceOf([{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'x' }], sizes)).toEqual({ phone: 105, cloud: 40 });
  });

  test('adds up', () => {
    expect(addSpace({ phone: 1, cloud: 2 }, { phone: 10, cloud: 20 })).toEqual({ phone: 11, cloud: 22 });
  });
});

describe('favorites', () => {
  const fav = (id: string) => id === 'p2';
  function leftAll(n: number) {
    let d = { ...emptyDeck, photos: Array.from({ length: n }, (_, i) => photo(i + 1)) };
    for (let i = 0; i < n; i++) d = swipe(d, -1, false)!.deck;
    return d;
  }

  test('a favorite swiped left is kept by default', () => {
    const d = leftAll(3);
    expect(isKept(d, 'p2', fav)).toBe(true);
    expect(toDeleteOf(d, fav).map((p) => p.id)).toEqual(['p1', 'p3']);
  });

  test('a tap deletes a favorite and rescues a normal photo', () => {
    let d = leftAll(3);
    d = flip(d, 'p2');
    d = flip(d, 'p3');
    expect(toDeleteOf(d, fav).map((p) => p.id)).toEqual(['p1', 'p2']);
  });

  test('the rescued count includes favorites kept by default', () => {
    expect(roundStats(leftAll(3), 2, fav).rescued).toBe(1);
  });
});

describe('rating prompt', () => {
  test('asks only after the third round', () => {
    expect([1, 2, 3, 4, 10].map(shouldAskReview)).toEqual([false, false, true, false, false]);
  });
});

describe('free rounds', () => {
  test('three on the first day, then one a day', () => {
    expect(freeRoundsLeft('2026-12-5', '2026-12-5', 0)).toBe(3);
    expect(freeRoundsLeft('2026-12-5', '2026-12-5', 2)).toBe(1);
    expect(freeRoundsLeft('2026-12-5', '2026-12-5', 3)).toBe(0);
    expect(freeRoundsLeft('2026-12-5', '2026-12-6', 0)).toBe(1);
    expect(freeRoundsLeft('2026-12-5', '2026-12-6', 1)).toBe(0);
  });

  test('never below zero', () => {
    expect(freeRoundsLeft('2026-12-5', '2026-12-6', 5)).toBe(0);
  });
});
