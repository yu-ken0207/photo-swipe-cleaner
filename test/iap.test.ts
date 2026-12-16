import { createIap, type StoreApi } from '../src/iap';

const ID = 'app.fullunlock';
const bought = (over = {}) => ({ id: 't1', productId: ID, purchaseState: 'purchased', ...over });
const err = (code: string) => Object.assign(new Error(code), { code });

function setup(over: Record<string, unknown> = {}) {
  let listener: (x: unknown) => void = () => {};
  const remove = jest.fn();
  const api = {
    initConnection: jest.fn(async () => true),
    fetchProducts: jest.fn(async () => [{ id: ID, displayPrice: '$9.99' }]),
    requestPurchase: jest.fn(async () => bought()),
    finishTransaction: jest.fn(async () => undefined),
    getAvailablePurchases: jest.fn(async () => []),
    restorePurchases: jest.fn(async () => undefined),
    purchaseUpdatedListener: jest.fn((fn: (x: unknown) => void) => {
      listener = fn;
      return { remove };
    }),
    ...over,
  };
  const unlock = jest.fn();
  const iap = createIap(api as unknown as StoreApi, ID);
  const stop = iap.start(unlock);
  return { api, iap, unlock, stop, remove, emit: (x: unknown) => listener(x) };
}
const settle = () => new Promise((r) => setTimeout(r, 0));

describe('one-time unlock', () => {
  test('bought: unlocks and finishes the transaction as non-consumable', async () => {
    const { api, iap, unlock } = setup();
    expect(await iap.buy()).toBe('done');
    expect(unlock).toHaveBeenCalled();
    expect(api.finishTransaction).toHaveBeenCalledWith({ purchase: bought(), isConsumable: false });
  });

  test('same transaction from the result and the listener: finished once', async () => {
    const { api, iap, emit } = setup();
    await iap.buy();
    emit(bought());
    await settle();
    expect(api.finishTransaction).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['user-cancelled', 'cancelled'],
    ['deferred-payment', 'pending'],
    ['network-error', 'failed'],
    ['sku-not-found', 'failed'],
  ])('store says %s: result is %s, no unlock', async (code, result) => {
    const { iap, unlock } = setup({ requestPurchase: jest.fn(async () => Promise.reject(err(code))) });
    expect(await iap.buy()).toBe(result);
    expect(unlock).not.toHaveBeenCalled();
  });

  test('keeps the store error and clears it after a successful purchase', async () => {
    const e = Object.assign(err('user-cancelled'), { debugMessage: 'SKErrorDomain 2' });
    const { iap } = setup({ requestPurchase: jest.fn(async () => bought()).mockRejectedValueOnce(e) });
    expect(await iap.buy()).toBe('cancelled');
    expect(iap.lastError()).toBe('user-cancelled / SKErrorDomain 2');
    expect(await iap.buy()).toBe('done');
    expect(iap.lastError()).toBe('');
  });

  test('no transaction and no error: says no transaction returned', async () => {
    const { iap } = setup({ requestPurchase: jest.fn(async () => null) });
    expect(await iap.buy()).toBe('failed');
    expect(iap.lastError()).toBe('no transaction returned');
  });

  test('Android payment pending: no unlock, not finished', async () => {
    const { api, iap, unlock } = setup({ requestPurchase: jest.fn(async () => [bought({ purchaseState: 'pending' })]) });
    expect(await iap.buy()).toBe('pending');
    expect(unlock).not.toHaveBeenCalled();
    expect(api.finishTransaction).not.toHaveBeenCalled();
  });

  test('already owned: unlocks', async () => {
    const { iap, unlock } = setup({
      requestPurchase: jest.fn(async () => Promise.reject(err('already-owned'))),
      getAvailablePurchases: jest.fn(async () => [bought()]),
    });
    expect(await iap.buy()).toBe('done');
    expect(unlock).toHaveBeenCalled();
  });

  test('parent approves later: the listener unlocks; nothing after stopping', async () => {
    const { unlock, emit, stop, remove } = setup();
    emit(bought());
    expect(unlock).toHaveBeenCalledTimes(1);
    stop();
    expect(remove).toHaveBeenCalled();
    emit(bought({ id: 't2' }));
    expect(unlock).toHaveBeenCalledTimes(1);
  });

  test('finds an earlier purchase at launch; other products do not count', async () => {
    const a = setup({ getAvailablePurchases: jest.fn(async () => [bought()]) });
    await settle();
    expect(a.unlock).toHaveBeenCalled();
    const b = setup({ getAvailablePurchases: jest.fn(async () => [bought({ productId: 'other' })]) });
    await settle();
    expect(b.unlock).not.toHaveBeenCalled();
  });

  test('restore: found, never bought, cannot connect', async () => {
    expect(await setup({ getAvailablePurchases: jest.fn(async () => [bought()]) }).iap.restore()).toBe('done');
    expect(await setup().iap.restore()).toBe('none');
    expect(await setup({ restorePurchases: jest.fn(async () => Promise.reject(err('sync-error'))) }).iap.restore()).toBe('failed');
  });

  test('finishing fails: still unlocked, tries again next time', async () => {
    const finishTransaction = jest.fn(async () => Promise.reject(err('network-error')));
    const { iap, unlock, emit } = setup({ finishTransaction });
    expect(await iap.buy()).toBe('done');
    expect(unlock).toHaveBeenCalled();
    emit(bought());
    await settle();
    expect(finishTransaction).toHaveBeenCalledTimes(2);
  });

  test('price comes from the store; null when offline, reconnects later', async () => {
    expect(await setup().iap.price()).toBe('$9.99');
    const initConnection = jest.fn(async () => true).mockRejectedValueOnce(err('init-connection'));
    const { iap } = setup({ initConnection });
    await settle();
    expect(await iap.price()).toBe('$9.99');
    const off = setup({ initConnection: jest.fn(async () => false) });
    expect(await off.iap.price()).toBeNull();
    expect(await off.iap.buy()).toBe('failed');
  });
});
