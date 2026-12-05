import { useCallback, useEffect, useRef, useState } from 'react';
import { countAll, deletePhotos, getSize, loadPage, type Size } from './photos';
import {
  ROUND,
  dropSeen,
  emptyDeck,
  pendingOf,
  progressAfter,
  removePhotos,
  roundStats,
  startRound as resetRound,
  swipe as swipeDeck,
  toDeleteOf,
  toggleRescue as toggle,
  undo as undoDeck,
  type Deck,
  type Dir,
  type Progress,
} from './logic';
import { loadSaved, today, writeSaved } from './progress';

export { ROUND };

export type Phase = 'home' | 'swipe' | 'pending' | 'done';

export type RoundResult = { saved: number; deleted: number; kept: number; rescued: number; seconds: number; total: number };

export function useSession() {
  const [phase, setPhase] = useState<Phase>('home');
  const [deck, setDeck] = useState<Deck>(emptyDeck);
  const [base, setBase] = useState(0); // 之前已經滑過幾張（接著滑時，清單是從那裡開始的）
  const [total, setTotal] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [sizes, setSizes] = useState<Record<string, Size>>({});
  const [savedToday, setSavedToday] = useState(0);
  const [lastRound, setLastRound] = useState<RoundResult | null>(null);
  const [enterFrom, setEnterFrom] = useState<{ id: string; dir: Dir } | undefined>();
  const [deleting, setDeleting] = useState(false);

  const cursor = useRef<string | undefined>(undefined);
  const hasNext = useRef(true);
  const loading = useRef(false);
  const progress = useRef<Progress | null>(null);
  const roundStartedAt = useRef(Date.now());

  const loadMore = useCallback(async () => {
    if (loading.current || !hasNext.current) return;
    loading.current = true;
    try {
      const page = await loadPage(cursor.current, progress.current?.afterTime);
      cursor.current = page.cursor;
      hasNext.current = page.hasNext;
      const items = dropSeen(page.items, progress.current);
      setDeck((d) => ({ ...d, photos: [...d.photos, ...items] }));
    } finally {
      loading.current = false;
      setLoaded(true);
    }
  }, []);

  /** 讀進度，從上次滑到的地方接著載入 */
  const reload = useCallback(async () => {
    const saved = await loadSaved();
    progress.current = saved.progress;
    setSavedToday(saved.savedToday);
    cursor.current = undefined;
    hasNext.current = true;
    setDeck(emptyDeck);
    setLoaded(false);
    const all = await countAll();
    setTotal(all);
    if (saved.progress) {
      const rest = await loadPage(undefined, saved.progress.afterTime, 1);
      const seenTie = saved.progress.seenAtTime.length;
      setBase(Math.max(0, all - rest.total + seenTie));
    } else {
      setBase(0);
    }
    await loadMore();
  }, [loadMore]);

  // 快滑到已載入的尾巴就再載一頁
  useEffect(() => {
    if (loaded && deck.photos.length - deck.index < 15) loadMore();
  }, [deck.index, deck.photos.length, loaded, loadMore]);

  // 目前和後面幾張先算大小
  useEffect(() => {
    deck.photos
      .slice(deck.index, deck.index + 4)
      .filter((p) => !sizes[p.id])
      .forEach((p) => getSize(p).then((s) => setSizes((prev) => (prev[p.id] ? prev : { ...prev, [p.id]: s }))));
  }, [deck.index, deck.photos, sizes]);

  const pending = pendingOf(deck);
  const toDelete = toDeleteOf(deck);
  const bytesOf = (list: { id: string }[]) => list.reduce((s, p) => s + (sizes[p.id]?.bytes ?? 0), 0);
  const finished = loaded && deck.index >= deck.photos.length && !hasNext.current;

  /** 一輪結束：記住進度、算結果、到結算畫面 */
  const finishRound = useCallback(
    (d: Deck, saved: number, deleted: number) => {
      const stats = roundStats(d, deleted);
      const today0 = savedToday + saved;
      progress.current = progressAfter(d, progress.current);
      writeSaved({ progress: progress.current, day: today(), savedToday: today0 });
      setSavedToday(today0);
      setLastRound({ ...stats, saved, seconds: Math.round((Date.now() - roundStartedAt.current) / 1000) });
      setDeck(d);
      setPhase('done');
    },
    [savedToday],
  );

  const startRound = useCallback(() => {
    setDeck((d) => resetRound(d));
    roundStartedAt.current = Date.now();
    setEnterFrom(undefined);
    setPhase('swipe');
  }, []);

  const goPending = useCallback(() => setPhase('pending'), []);

  const swiped = useCallback(
    (dir: Dir) => {
      const r = swipeDeck(deck, dir, hasNext.current);
      if (!r) return;
      setDeck(r.deck);
      setEnterFrom(undefined);
      if (r.roundOver) {
        if (pendingOf(r.deck).length > 0) setPhase('pending');
        else finishRound(r.deck, 0, 0);
      }
    },
    [deck, finishRound],
  );

  const undo = useCallback(() => {
    const r = undoDeck(deck);
    if (!r) return;
    setDeck(r.deck);
    setEnterFrom({ id: r.restored.id, dir: r.restored.dir });
  }, [deck]);

  const toggleRescue = useCallback((id: string) => setDeck((d) => toggle(d, id)), []);

  const confirmDelete = useCallback(async () => {
    if (toDelete.length === 0) {
      finishRound(deck, 0, 0);
      return;
    }
    setDeleting(true);
    const ok = await deletePhotos(toDelete.map((p) => p.id));
    setDeleting(false);
    if (!ok) return; // 在系統確認按了取消，留在這頁
    const saved = bytesOf(toDelete);
    const stats = roundStats(deck, toDelete.length);
    const after = removePhotos(deck, new Set(toDelete.map((p) => p.id)));
    setTotal((t) => t - toDelete.length);
    // removePhotos 會把刪掉的從 history 拿掉，統計要用刪除前的
    finishRound({ ...after, history: deck.history, rescued: deck.rescued }, saved, stats.deleted);
    setDeck(after);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toDelete, deck, finishRound, sizes]);

  return {
    phase,
    setPhase,
    total,
    loaded,
    index: base + deck.index,
    cards: deck.photos.slice(deck.index, deck.index + 3),
    current: deck.photos[deck.index],
    sizes,
    pending,
    toDelete,
    pendingBytes: bytesOf(toDelete),
    toDeleteBytes: bytesOf(toDelete),
    rescued: deck.rescued,
    roundDone: deck.history.length,
    canUndo: deck.history.length > 0,
    finished,
    savedToday,
    lastRound,
    enterFrom,
    deleting,
    reload,
    startRound,
    goPending,
    swiped,
    undo,
    toggleRescue,
    confirmDelete,
  };
}

export type Session = ReturnType<typeof useSession>;
