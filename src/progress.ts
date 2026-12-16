import { File, Paths } from 'expo-file-system';
import { noSpace, type Progress, type Space } from './logic';

/**
 * Saved on the phone: where swiping stopped, the space today's deletions free up, rounds completed (all time and
 * today), the first day the app was used (more free rounds that day), and whether the unlock was bought.
 * The unlock is only a copy for offline use: the store is asked again at every launch.
 */
export type Saved = {
  progress: Progress | null;
  day: string;
  savedToday: Space;
  rounds: number;
  roundsToday: number;
  firstDay: string;
  unlocked: boolean;
};

const file = () => new File(Paths.document, 'progress.json');

export function today(now = new Date()): string {
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

/** Parse the saved file; on a new day, today's space and rounds start from zero */
export function parseSaved(text: string | null, day: string): Saved {
  const empty: Saved = { progress: null, day, savedToday: noSpace, rounds: 0, roundsToday: 0, firstDay: day, unlocked: false };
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
    const roundsToday = v.day === day && typeof v.roundsToday === 'number' ? v.roundsToday : 0;
    const firstDay = typeof v.firstDay === 'string' ? v.firstDay : day;
    return { progress, day, savedToday, rounds, roundsToday, firstDay, unlocked: v.unlocked === true };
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
    // Not saved: next time starts from the last saved place
  }
}
