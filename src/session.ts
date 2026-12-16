import { useCallback, useEffect, useRef, useState } from 'react';
import { countGroup, deletePhotos, getMeta, loadPage, onLibraryChange, type Meta } from './photos';
import {
  ROUND,
  addSpace,
  noSpace,
  spaceOf,
  dropSeen,
  emptyDeck,
  pendingOf,
  removePhotos,
  roundStats,
  startRound as resetRound,
  swipe as swipeDeck,
  toDeleteOf,
  flip as flipDeck,
  seenAfter,
  freeLeftToday,
  roundSize,
  isKept as keptIn,
  undo as undoDeck,
  groupLocked,
  GROUPS,
  type Group,
  type Deck,
  type Dir,
  type IsFavorite,
  type Space,
} from './logic';
import { loadSaved, today, writeSaved, type Saved } from './progress';
import { startPurchases } from './purchase';
import { maybeAskReview } from './review';

export { ROUND };

export type Phase = 'home' | 'swipe' | 'pending' | 'done' | 'unlock' | 'privacy';

export type RoundResult = { saved: Space; deleted: number; kept: number; rescued: number; seconds: number; total: number };

export function useSession() {
  const [phase, setPhase] = useState<Phase>('home');
  const [deck, setDeck] = useState<Deck>(emptyDeck);
  const [base, setBase] = useState(0); // photos swiped in earlier sessions; they are left out of the list
  const [total, setTotal] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [metas, setMetas] = useState<Record<string, Meta>>({});
  const [savedToday, setSavedToday] = useState<Space>(noSpace);
  const [rounds, setRounds] = useState(0);
  const [lastRound, setLastRound] = useState<RoundResult | null>(null);
  const [enterFrom, setEnterFrom] = useState<{ id: string; dir: Dir } | undefined>();
  const [deleting, setDeleting] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [swipedToday, setSwipedToday] = useState(0);
  const [size, setSize] = useState(ROUND); // size of the round being swiped
  const [firstDay, setFirstDay] = useState(today());
  const [day, setDay] = useState(today());
  const [group, setGroup] = useState<Group>('all');
  const [counts, setCounts] = useState<Record<Group, number>>({ all: 0, screenshots: 0, videos: 0, month: 0 });

  const cursor = useRef<string | undefined>(undefined);
  const hasNext = useRef(true);
  const loading = useRef(false);
  const generation = useRef(0); // bumped by every reload, so a page read for an older list is thrown away
  const seen = useRef<string[]>([]);
  const seenSet = useRef<ReadonlySet<string>>(new Set());
  const roundStartedAt = useRef(Date.now());
  const saved = useRef<Saved | null>(null);
  const boughtThisLaunch = useRef(false);
  const groupRef = useRef<Group>('all');

  /** Change some saved fields and write the file */
  const persist = useCallback((patch: Partial<Saved>) => {
    if (!saved.current) return;
    saved.current = { ...saved.current, ...patch };
    writeSaved(saved.current);
  }, []);

  const markUnlocked = useCallback(() => {
    boughtThisLaunch.current = true;
    setUnlocked(true);
    persist({ unlocked: true });
  }, [persist]);

  // Ask the store at launch: brings back an earlier purchase, or one a parent approved later
  useEffect(() => startPurchases(markUnlocked), [markUnlocked]);

  const loadMore = useCallback(async () => {
    if (loading.current || !hasNext.current) return;
    const gen = generation.current;
    loading.current = true;
    try {
      // Skip over pages that were all swiped before, so a long run of seen photos does not end the list
      let items: typeof deck.photos = [];
      do {
        const page = await loadPage(groupRef.current, cursor.current, seenSet.current.size ? 200 : 60);
        if (gen !== generation.current) return; // a reload started meanwhile; it reads the list again
        cursor.current = page.cursor;
        hasNext.current = page.hasNext;
        items = dropSeen(page.items, seenSet.current);
        // In a group, photos swiped before are only known as they come up; count them as done
        const dropped = page.items.length - items.length;
        if (groupRef.current !== 'all' && dropped > 0) setBase((b) => b + dropped);
      } while (items.length === 0 && hasNext.current);
      setDeck((d) => ({ ...d, photos: [...d.photos, ...items] }));
    } finally {
      if (gen === generation.current) {
        loading.current = false;
        setLoaded(true);
      }
    }
  }, []);

  /** Read the saved progress and load the photos of the current group not swiped yet */
  const reload = useCallback(async () => {
    const gen = ++generation.current;
    loading.current = false;
    const file = await loadSaved();
    if (gen !== generation.current) return;
    // The store may have answered before the file was read
    saved.current = { ...file, unlocked: file.unlocked || boughtThisLaunch.current };
    seen.current = file.seen;
    seenSet.current = new Set(file.seen);
    setSavedToday(file.savedToday);
    setRounds(file.rounds);
    setSwipedToday(file.swipedToday);
    setFirstDay(file.firstDay);
    setDay(file.day);
    setUnlocked(saved.current.unlocked);
    if (saved.current.unlocked !== file.unlocked) writeSaved(saved.current);
    cursor.current = undefined;
    hasNext.current = true;
    setDeck(emptyDeck);
    setLoaded(false);
    const n = await Promise.all(GROUPS.map(countGroup));
    if (gen !== generation.current) return;
    const byGroup = Object.fromEntries(GROUPS.map((g, i) => [g, n[i]])) as Record<Group, number>;
    setCounts(byGroup);
    setTotal(byGroup[groupRef.current]);
    // Close enough for the progress bar: a photo removed from a limited selection may still be counted.
    // A group starts at 0 and counts swiped photos as it skips them.
    setBase(groupRef.current === 'all' ? Math.min(file.seen.length, byGroup.all) : 0);
    await loadMore();
  }, [loadMore]);

  // The library changed (photos added to a limited selection, access switched to all photos, photos deleted):
  // read it again, but never in the middle of a round, which would throw away what was swiped
  const [libraryChanged, setLibraryChanged] = useState(false);
  const inRound = phase === 'swipe' || phase === 'pending';
  useEffect(() => onLibraryChange(() => setLibraryChanged(true)), []);
  useEffect(() => {
    if (inRound || !libraryChanged) return;
    setLibraryChanged(false);
    reload();
  }, [inRound, libraryChanged, reload]);

  // Load another page when close to the end of what is loaded
  useEffect(() => {
    if (loaded && deck.photos.length - deck.index < 15) loadMore();
  }, [deck.index, deck.photos.length, loaded, loadMore]);

  // Read the size of the current photo and the next few
  useEffect(() => {
    deck.photos
      .slice(deck.index, deck.index + 4)
      .filter((p) => !metas[p.id])
      .forEach((p) => getMeta(p).then((s) => setMetas((prev) => (prev[p.id] ? prev : { ...prev, [p.id]: s }))));
  }, [deck.index, deck.photos, metas]);

  const pending = pendingOf(deck);
  const fav: IsFavorite = (id) => !!metas[id]?.favorite;
  const isKept = (id: string) => keptIn(deck, id, fav);
  const toDelete = toDeleteOf(deck, fav);
  const finished = loaded && deck.index >= deck.photos.length && !hasNext.current;
  // The app may stay open past midnight: a new day starts with no rounds used
  const usedToday = day === today() ? swipedToday : 0;
  const freeLeft = freeLeftToday(firstDay, today(), usedToday);
  const canStart = unlocked || freeLeft > 0;
  const nextSize = roundSize(unlocked, freeLeft);

  /** End of a round: save progress, work out the result, show the summary */
  const finishRound = useCallback(
    (d: Deck, space: Space, deleted: number, deletedIds: ReadonlySet<string> = new Set()) => {
      const stats = roundStats(d, deleted, fav);
      const now = today();
      const today0 = addSpace(day === now ? savedToday : noSpace, space);
      seen.current = seenAfter(d, seen.current, deletedIds);
      seenSet.current = new Set(seen.current);
      const rounds0 = rounds + 1;
      const swipedToday0 = usedToday + d.history.length;
      persist({ seen: seen.current, day: now, savedToday: today0, rounds: rounds0, swipedToday: swipedToday0 });
      setSavedToday(today0);
      setRounds(rounds0);
      setSwipedToday(swipedToday0);
      setDay(now);
      setLastRound({ ...stats, saved: space, seconds: Math.round((Date.now() - roundStartedAt.current) / 1000) });
      setDeck(d);
      setPhase('done');
      // Wait for the summary to appear so the prompt does not cover the animation
      setTimeout(() => maybeAskReview(rounds0), 1200);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [savedToday, rounds, metas, day, usedToday, persist],
  );

  /** Out of free photos for today and not unlocked: show the unlock screen instead */
  const startRound = useCallback(() => {
    if (!canStart) {
      setPhase('unlock');
      return;
    }
    setSize(nextSize);
    setDeck((d) => resetRound(d));
    roundStartedAt.current = Date.now();
    setEnterFrom(undefined);
    setPhase('swipe');
  }, [canStart, nextSize]);

  /** Open a group from home and start swiping it; groups other than All photos need the unlock */
  const openGroup = useCallback(
    async (g: Group) => {
      if (groupLocked(g, unlocked)) {
        setPhase('unlock');
        return;
      }
      groupRef.current = g;
      setGroup(g);
      setPhase('swipe');
      await reload();
      setSize(roundSize(unlocked, freeLeft));
      setDeck((d) => resetRound(d));
      roundStartedAt.current = Date.now();
      setEnterFrom(undefined);
    },
    [unlocked, freeLeft, reload],
  );

  // Home always shows All photos: coming back from a group goes back to it
  useEffect(() => {
    if (phase !== 'home' || groupRef.current === 'all') return;
    groupRef.current = 'all';
    setGroup('all');
    reload();
  }, [phase, reload]);

  const goPending = useCallback(() => setPhase('pending'), []);

  const swiped = useCallback(
    (dir: Dir) => {
      const r = swipeDeck(deck, dir, hasNext.current, size);
      if (!r) return;
      setDeck(r.deck);
      setEnterFrom(undefined);
      if (r.roundOver) {
        if (pendingOf(r.deck).length > 0) setPhase('pending');
        else finishRound(r.deck, noSpace, 0);
      }
    },
    [deck, finishRound, size],
  );

  const undo = useCallback(() => {
    const r = undoDeck(deck);
    if (!r) return;
    setDeck(r.deck);
    setEnterFrom({ id: r.restored.id, dir: r.restored.dir });
  }, [deck]);

  const flip = useCallback((id: string) => setDeck((d) => flipDeck(d, id)), []);

  const confirmDelete = useCallback(async () => {
    if (toDelete.length === 0) {
      finishRound(deck, noSpace, 0);
      return;
    }
    setDeleting(true);
    const ok = await deletePhotos(toDelete.map((p) => p.id));
    setDeleting(false);
    if (!ok) return; // Cancelled in the system dialog: stay on this screen
    const saved = spaceOf(toDelete, metas);
    const stats = roundStats(deck, toDelete.length, fav);
    const after = removePhotos(deck, new Set(toDelete.map((p) => p.id)));
    setTotal((t) => t - toDelete.length);
    setCounts((c) => ({ ...c, all: Math.max(0, c.all - toDelete.length) }));
    // removePhotos drops deleted photos from history, so the stats use the history from before
    finishRound({ ...after, history: deck.history, flipped: deck.flipped }, saved, stats.deleted, new Set(toDelete.map((p) => p.id)));
    setDeck(after);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toDelete, deck, finishRound, metas]);

  return {
    phase,
    setPhase,
    group,
    counts,
    openGroup,
    total,
    loaded,
    index: base + deck.index,
    cards: deck.photos.slice(deck.index, deck.index + 3),
    current: deck.photos[deck.index],
    metas,
    pending,
    toDelete,
    toDeleteSpace: spaceOf(toDelete, metas),
    isKept,
    isFavorite: fav,
    favoritesKept: pending.filter((p) => fav(p.id) && isKept(p.id)).length,
    roundDone: deck.history.length,
    roundSize: size,
    nextSize,
    canUndo: deck.history.length > 0,
    finished,
    savedToday,
    lastRound,
    enterFrom,
    deleting,
    unlocked,
    freeLeft,
    canStart,
    markUnlocked,
    libraryChanged: () => setLibraryChanged(true),
    reload,
    startRound,
    goPending,
    swiped,
    undo,
    flip,
    confirmDelete,
  };
}

export type Session = ReturnType<typeof useSession>;
