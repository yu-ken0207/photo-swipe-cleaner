import type { Purchase } from 'expo-iap';

/**
 * The one-time unlock. Talks only to the store itself (StoreKit, Google Play), never to a third-party server.
 * The store functions are passed in so tests can fake them; the real wiring is in purchase.ts.
 */
export type StoreApi = Pick<
  typeof import('expo-iap'),
  'initConnection' | 'fetchProducts' | 'requestPurchase' | 'finishTransaction' | 'getAvailablePurchases' | 'restorePurchases' | 'purchaseUpdatedListener'
>;

/** done: unlocked; cancelled: the user cancelled; pending: waiting for a parent or for payment; none: never bought; failed: anything else */
export type PurchaseResult = 'done' | 'cancelled' | 'pending' | 'none' | 'failed';

const codeOf = (e: unknown) => (e as { code?: string } | null)?.code;

/** The store's error on one line (code, message, native detail), shown on screen so users can report it */
export function describeError(e: unknown): string {
  const x = (e ?? {}) as { code?: string; message?: string; debugMessage?: string; responseCode?: number };
  const parts = [x.code, x.message, x.debugMessage, x.responseCode == null ? undefined : `#${x.responseCode}`];
  return [...new Set(parts.filter((p): p is string => !!p))].join(' / ').slice(0, 200) || String(e).slice(0, 200);
}

export function createIap(api: StoreApi, productId: string) {
  let connecting: Promise<void> | null = null;
  let onUnlocked: () => void = () => {};
  const finished = new Set<string>();
  let lastError = '';

  // Connect once; try again next time if it failed
  const connect = () => {
    connecting ??= api
      .initConnection()
      .then((ok) => {
        if (!ok) throw new Error('store unavailable');
      })
      .catch((e) => {
        connecting = null;
        throw e;
      });
    return connecting;
  };

  /** The store says it was bought: unlock first, then finish the transaction (otherwise iOS resends it on every launch and Android refunds it after three days) */
  const settle = async (x: Purchase): Promise<PurchaseResult> => {
    if (x.productId !== productId) return 'none';
    if (x.purchaseState === 'pending') return 'pending';
    if (x.purchaseState !== 'purchased') return 'none';
    onUnlocked();
    if (!finished.has(x.id)) {
      finished.add(x.id);
      // A failure here does not undo the unlock; the next launch tries again
      await api.finishTransaction({ purchase: x, isConsumable: false }).catch(() => finished.delete(x.id));
    }
    return 'done';
  };

  const settleAll = async (xs: Purchase[]): Promise<PurchaseResult> => {
    const results = await Promise.all(xs.map(settle));
    return results.includes('done') ? 'done' : results.includes('pending') ? 'pending' : 'none';
  };

  const checkOwned = async () => settleAll(await api.getAvailablePurchases());

  return {
    /** Call at launch: picks up purchases a parent just approved or that were not finished last time. Returns a function that stops listening */
    start(unlock: () => void): () => void {
      onUnlocked = unlock;
      const sub = api.purchaseUpdatedListener((x) => void settle(x));
      connect()
        .then(checkOwned)
        .catch(() => {});
      return () => {
        sub?.remove();
        onUnlocked = () => {};
      };
    },

    /** The local price from the store, such as NT$150 or $4.99; null when it cannot be read */
    async price(): Promise<string | null> {
      try {
        await connect();
        const products = await api.fetchProducts({ skus: [productId], type: 'in-app' });
        return products?.find((x) => x.id === productId)?.displayPrice ?? null;
      } catch {
        return null;
      }
    },

    async buy(): Promise<PurchaseResult> {
      lastError = '';
      try {
        await connect();
        // iOS needs the product fetched before it can be bought
        await api.fetchProducts({ skus: [productId], type: 'in-app' });
        const got = await api.requestPurchase({ request: { apple: { sku: productId }, google: { skus: [productId] } }, type: 'in-app' });
        const result = await settleAll(Array.isArray(got) ? got : got ? [got] : []);
        if (result !== 'none') return result;
        const owned = await checkOwned();
        if (owned === 'none') lastError = 'no transaction returned';
        return owned === 'none' ? 'failed' : owned;
      } catch (e) {
        lastError = describeError(e);
        const code = codeOf(e);
        if (code === 'user-cancelled') return 'cancelled';
        if (code === 'deferred-payment' || code === 'pending') return 'pending';
        if (code === 'already-owned') {
          const owned = await checkOwned().catch(() => 'failed' as const);
          return owned === 'none' ? 'failed' : owned;
        }
        return 'failed';
      }
    },

    /** The store's error from the last purchase or restore; empty when there was none */
    lastError: () => lastError,

    /** Brings back an earlier purchase on a new phone or after reinstalling */
    async restore(): Promise<PurchaseResult> {
      lastError = '';
      try {
        await connect();
        await api.restorePurchases();
        return await checkOwned();
      } catch (e) {
        lastError = describeError(e);
        return codeOf(e) === 'user-cancelled' ? 'cancelled' : 'failed';
      }
    },
  };
}
