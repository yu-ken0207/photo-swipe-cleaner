import * as StoreReview from 'expo-store-review';
import { shouldAskReview } from './logic';

/** Show the iOS rating prompt. The app itself makes no network request; iOS decides whether the prompt appears */
export async function maybeAskReview(roundsDone: number): Promise<void> {
  if (!shouldAskReview(roundsDone)) return;
  try {
    if (await StoreReview.isAvailableAsync()) await StoreReview.requestReview();
  } catch {
    // No prompt, no problem
  }
}
