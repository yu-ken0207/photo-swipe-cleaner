import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { createIap, type PurchaseResult, type StoreApi } from './iap';

/** The product ID in App Store Connect. It cannot be changed once created */
export const PRODUCT_ID = 'piccrush.unlimited';

/**
 * Where there is no store (the web preview, Expo Go), buying unlocks right away so the paid flow can be tried.
 * A release build (not __DEV__) always goes through the store: if the purchase module fails to load, buying
 * simply fails and nothing is unlocked for free.
 */
export const TEST_PURCHASE = Platform.OS === 'web' || (__DEV__ && !requireOptionalNativeModule('ExpoIap'));

let cached: ReturnType<typeof createIap> | null = null;
const iap = () => (cached ??= createIap(require('expo-iap') as StoreApi, PRODUCT_ID));

export function startPurchases(onUnlocked: () => void): () => void {
  if (TEST_PURCHASE) return () => {};
  try {
    return iap().start(onUnlocked);
  } catch {
    return () => {};
  }
}

export async function buyUnlimited(): Promise<PurchaseResult> {
  return TEST_PURCHASE ? 'done' : iap().buy();
}

export async function restorePurchase(): Promise<PurchaseResult> {
  return TEST_PURCHASE ? 'none' : iap().restore();
}

/** The store's error from the last purchase or restore, shown in small text so users can report it */
export function storeError(): string {
  return TEST_PURCHASE ? '' : (cached?.lastError() ?? '');
}

/** The store's local price; null until it arrives or if it cannot be read, and then the button shows no price */
export function usePrice(): string | null {
  const [price, setPrice] = useState<string | null>(TEST_PURCHASE ? '$4.99' : null);
  useEffect(() => {
    if (TEST_PURCHASE) return;
    let on = true;
    iap()
      .price()
      .then((x) => on && setPrice(x));
    return () => {
      on = false;
    };
  }, []);
  return price;
}
