import * as StoreReview from 'expo-store-review';
import { shouldAskReview } from './logic';

/** 跳出 iOS 系統的評分視窗；App 不連網，由系統決定實際會不會出現 */
export async function maybeAskReview(roundsDone: number): Promise<void> {
  if (!shouldAskReview(roundsDone)) return;
  try {
    if (await StoreReview.isAvailableAsync()) await StoreReview.requestReview();
  } catch {
    // 跳不出來就算了
  }
}
