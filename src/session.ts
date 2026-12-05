import { useCallback, useEffect, useRef, useState } from 'react';
import { deletePhotos, getSize, loadPage, type Photo, type Size } from './photos';
import type { Dir } from './components/Deck';

export const ROUND = 30; // 每滑 30 張進一次「待刪除」

export type Phase = 'home' | 'swipe' | 'pending' | 'done';

export type RoundResult = { saved: number; deleted: number; kept: number; rescued: number; seconds: number; total: number };

type Decision = { id: string; dir: Dir };

export function useSession() {
  const [phase, setPhase] = useState<Phase>('home');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [total, setTotal] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<Decision[]>([]); // 這一輪的決定，給「回上一張」用
  const [rescued, setRescued] = useState<Set<string>>(new Set());
  const [sizes, setSizes] = useState<Record<string, Size>>({});
  const [savedToday, setSavedToday] = useState(0);
  const [lastRound, setLastRound] = useState<RoundResult | null>(null);
  const [enterFrom, setEnterFrom] = useState<{ id: string; dir: Dir } | undefined>();
  const [deleting, setDeleting] = useState(false);

  const cursor = useRef<string | undefined>(undefined);
  const hasNext = useRef(true);
  const loading = useRef(false);
  const roundStartedAt = useRef(Date.now());

  const loadMore = useCallback(async () => {
    if (loading.current || !hasNext.current) return;
    loading.current = true;
    try {
      const page = await loadPage(cursor.current);
      cursor.current = page.cursor;
      hasNext.current = page.hasNext;
      setTotal(page.total);
      setPhotos((prev) => [...prev, ...page.items]);
    } finally {
      loading.current = false;
      setLoaded(true);
    }
  }, []);

  const reload = useCallback(async () => {
    cursor.current = undefined;
    hasNext.current = true;
    setPhotos([]);
    setIndex(0);
    setHistory([]);
    setLoaded(false);
    await loadMore();
  }, [loadMore]);

  // 快滑到已載入的尾巴就再載一頁
  useEffect(() => {
    if (loaded && photos.length - index < 15) loadMore();
  }, [index, photos.length, loaded, loadMore]);

  // 目前和後面幾張先算大小
  useEffect(() => {
    const ahead = photos.slice(index, index + 4).filter((p) => !sizes[p.id]);
    ahead.forEach((p) =>
      getSize(p).then((s) => setSizes((prev) => (prev[p.id] ? prev : { ...prev, [p.id]: s }))),
    );
  }, [index, photos, sizes]);

  const pending = history.filter((d) => d.dir === -1).map((d) => photos.find((p) => p.id === d.id)!).filter(Boolean);
  const toDelete = pending.filter((p) => !rescued.has(p.id));
  const bytesOf = (list: Photo[]) => list.reduce((s, p) => s + (sizes[p.id]?.bytes ?? 0), 0);
  const roundDone = history.length;
  const finished = loaded && index >= photos.length && !hasNext.current;

  const startRound = useCallback(() => {
    setHistory([]);
    setRescued(new Set());
    roundStartedAt.current = Date.now();
    setEnterFrom(undefined);
    setPhase('swipe');
  }, []);

  const goPending = useCallback(() => setPhase('pending'), []);

  const swiped = useCallback(
    (dir: Dir) => {
      const p = photos[index];
      if (!p) return;
      const next = [...history, { id: p.id, dir }];
      setHistory(next);
      setIndex(index + 1);
      setEnterFrom(undefined);
      const end = index + 1 >= photos.length && !hasNext.current;
      if (next.length >= ROUND || end) {
        if (next.some((d) => d.dir === -1)) setPhase('pending');
        else finishRound(0, 0, next);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [photos, index, history],
  );

  const undo = useCallback(() => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory(history.slice(0, -1));
    setIndex(index - 1);
    setRescued((r) => {
      const n = new Set(r);
      n.delete(last.id);
      return n;
    });
    setEnterFrom({ id: last.id, dir: last.dir });
  }, [history, index]);

  const toggleRescue = useCallback((id: string) => {
    setRescued((r) => {
      const n = new Set(r);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }, []);

  function finishRound(saved: number, deleted: number, hist: Decision[]) {
    const kept = hist.filter((d) => d.dir === 1).length;
    setLastRound({
      saved,
      deleted,
      kept,
      rescued: rescued.size,
      seconds: Math.round((Date.now() - roundStartedAt.current) / 1000),
      total: hist.length,
    });
    setSavedToday((s) => s + saved);
    setPhase('done');
  }

  const confirmDelete = useCallback(async () => {
    if (toDelete.length === 0) {
      finishRound(0, 0, history);
      return;
    }
    setDeleting(true);
    const ok = await deletePhotos(toDelete.map((p) => p.id));
    setDeleting(false);
    if (!ok) return; // 在系統確認按了取消，留在這頁
    const gone = new Set(toDelete.map((p) => p.id));
    const saved = bytesOf(toDelete);
    // 刪掉的照片從清單拿掉，位置跟著往前
    const before = photos.slice(0, index).filter((p) => gone.has(p.id)).length;
    setPhotos((prev) => prev.filter((p) => !gone.has(p.id)));
    setIndex((i) => i - before);
    finishRound(saved, toDelete.length, history);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toDelete, history, photos, index, sizes, rescued]);

  return {
    phase,
    setPhase,
    photos,
    total,
    loaded,
    index,
    cards: photos.slice(index, index + 3),
    current: photos[index],
    sizes,
    pending,
    toDelete,
    pendingBytes: bytesOf(pending.filter((p) => !rescued.has(p.id))),
    toDeleteBytes: bytesOf(toDelete),
    rescued,
    roundDone,
    canUndo: history.length > 0,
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
