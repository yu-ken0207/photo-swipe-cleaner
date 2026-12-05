import { File, Paths } from 'expo-file-system';
import { noSpace, type Progress, type Space } from './logic';

/** 存在手機上的進度：滑到哪裡、今天刪掉的照片能空出多少、總共完成幾輪 */
export type Saved = { progress: Progress | null; day: string; savedToday: Space; rounds: number };

const file = () => new File(Paths.document, 'progress.json');

export function today(now = new Date()): string {
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

/** 讀檔內容轉成進度；換日了就把「今天」歸零 */
export function parseSaved(text: string | null, day: string): Saved {
  const empty: Saved = { progress: null, day, savedToday: noSpace, rounds: 0 };
  if (!text) return empty;
  try {
    const v = JSON.parse(text);
    const progress =
      v.progress && typeof v.progress.afterTime === 'number' && Array.isArray(v.progress.seenAtTime)
        ? { afterTime: v.progress.afterTime, seenAtTime: v.progress.seenAtTime.filter((x: unknown) => typeof x === 'string') }
        : null;
    const t = v.savedToday;
    const savedToday =
      v.day === day && t && typeof t.phone === 'number' && typeof t.cloud === 'number' ? { phone: t.phone, cloud: t.cloud } : noSpace;
    const rounds = typeof v.rounds === 'number' ? v.rounds : 0;
    return { progress, day, savedToday, rounds };
  } catch {
    return empty;
  }
}

export async function loadSaved(): Promise<Saved> {
  const f = file();
  let text: string | null = null;
  try {
    if (f.exists) text = await f.text();
  } catch {
    text = null;
  }
  return parseSaved(text, today());
}

export async function writeSaved(s: Saved): Promise<void> {
  try {
    await file().write(JSON.stringify(s));
  } catch {
    // 存不起來就算了，下次從頭滑
  }
}
