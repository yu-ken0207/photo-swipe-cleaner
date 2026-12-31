/** Every word the app shows, in both languages. Pure, so tests can check each language without a phone. */

export type Lang = 'en' | 'zh-Hant';

/** A language as the phone reports it, most preferred first. */
export type PhoneLocale = { languageCode: string | null; languageScriptCode: string | null; regionCode: string | null };

const TRADITIONAL_REGIONS = ['TW', 'HK', 'MO'];

/** Traditional Chinese for phones set to it, English for everyone else. */
export function pickLang(locales: PhoneLocale[]): Lang {
  const first = locales[0];
  if (first?.languageCode !== 'zh') return 'en';
  if (first.languageScriptCode) return first.languageScriptCode === 'Hant' ? 'zh-Hant' : 'en';
  return TRADITIONAL_REGIONS.includes(first.regionCode ?? '') ? 'zh-Hant' : 'en';
}

export type ItemKind = 'photo' | 'video' | 'live';

const count = (n: number) => n.toLocaleString('en-US');
const items = (n: number) => `${count(n)} ${n === 1 ? 'item' : 'items'}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const KIND_EN: Record<ItemKind, string> = { photo: 'photo', video: 'video', live: 'Live Photo' };
const KIND_ZH: Record<ItemKind, string> = { photo: '照片', video: '影片', live: '原況照片' };

const en = {
  date: (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`,
  /** Under the big number. `cloud` is the formatted size of what was only in iCloud, or null. */
  spaceNote: (cloud: string | null) => `${cloud ? `Plus about ${cloud} in iCloud. ` : ''}Empty Recently Deleted to get the space back`,

  privacyTitle: 'Your photos stay on your phone',
  privacyPoints: ['No data collected, no account', 'Photos are handled on your phone and never uploaded', 'No ads, no tracking', 'Open source: anyone can check the code'],
  seeCode: 'See the code',
  privacyLink: 'Privacy',
  allowPhotos: 'Allow photos',

  del: 'Delete',
  keep: 'Keep',
  allDone: 'All done',
  backHome: 'Back to home',
  allPhotos: 'All photos',

  todayFreed: "Space from today's deletions",
  limited: 'You shared only some of your photos. Tap here to add more, or share them all.',
  morePhotosTitle: 'Sort more photos',
  morePhotosBody: 'With Full Access you don\'t have to pick photos one by one. Your photos still stay on your phone.',
  allowFull: 'Allow Full Access',
  cancel: 'Cancel',
  newPhotosLater: 'New photos will show up here',
  limitedNone: 'No photos shared yet',
  limitedNoneSub: 'Choose the photos you want to sort',
  limitedDone: (n: number) => (n === 1 ? 'The 1 photo you shared is done' : `All ${count(n)} photos you shared are done`),
  limitedDoneSub: 'Add more photos to keep going',
  addPhotos: 'Add more photos',
  resume: 'Continue',
  start: 'Start',
  homeProgress: (done: number, total: number) => `${count(done)} / ${count(total)} · newest first`,
  readingLibrary: 'Reading your library…',
  groups: 'Groups',
  itemCount: items,
  lockedSub: 'Comes with the unlock',
  groupDone: 'Done with this group',
  groupDoneSub: 'New ones will show up here later',
  screenshots: 'Screenshots',
  largeVideos: 'Long videos',
  thisMonth: 'This month',

  swipeProgress: (round: number, roundSize: number, group: string, done: number, total: number) =>
    `Round ${round} / ${roundSize} · ${group} ${count(done)} / ${count(total)}`,
  pendingLabel: (n: number) => `${items(n)} to delete`,
  pendingPill: (n: number) => `${n}`,
  loading: 'Loading…',
  cantPlay: "This video can't be played.",
  undo: 'Undo',
  close: 'Close',
  cardLabel: (date: string, kind: ItemKind, favorite: boolean) => `${date}, ${favorite ? 'favorite ' : ''}${KIND_EN[kind]}`,
  cardHint: 'Swipe left to delete, right to keep, tap to see the whole photo',
  inCloud: (size: string) => `iCloud · about ${size}`,

  favorite: 'Favorite',
  live: 'Live',
  video: (duration: string) => `Video ${duration}`,

  pendingTitle: 'To delete',
  pendingHint: (n: number) => `${items(n)}. Tap one to keep it`,
  backToSwiping: 'Back to swiping',
  favoritesKept: (n: number) => (n === 1 ? '1 of these is a favorite, so we kept it for you' : `${n} of these are favorites, so we kept them for you`),
  cellLabel: (favorite: boolean, kept: boolean) => `${favorite ? 'Favorite. ' : ''}${kept ? 'Kept. Tap to delete' : 'Tap to keep'}`,
  kept: 'Kept',
  favoriteKept: 'Kept for you\nTap to delete',
  recentlyDeleted: 'Deleted photos stay in Recently Deleted for 30 days. Empty it to get the space back',
  deleteCount: (n: number) => `Delete ${n}`,
  gainPhone: (size: string) => `free up ${size}`,
  gainCloud: (size: string) => `about ${size} in iCloud`,
  nothingToDelete: 'Kept them all, continue',

  roundDone: 'Round complete',
  roundSummary: (minutes: number, total: number) => `${items(total)} in ${minutes} min · space to free up`,
  statDeleted: 'Deleted',
  statKept: 'Kept',
  statRescued: 'Rescued',
  nextRound: 'Next round',
  nextRoundButton: 'Start the next round',
  nextRoundTitle: (group: string, n: number) => `${group} · next ${n}`,
  remaining: (n: number) => `${count(n)} to go`,

  freeLeft: (n: number) => (n === 0 ? "Today's free photos are used up" : `${count(n)} free ${n === 1 ? 'photo' : 'photos'} left today`),
  outTitle: "Today's free photos are done",
  outSub: 'Pay once to swipe with no daily limit',
  unlockTitle: 'Swipe as much as you like',
  unlockBody: 'You can swipe 30 photos a day for free. Pay once for no daily limit, plus groups for screenshots, long videos and this month.',
  unlockPoints: ['No daily limit', 'Groups: screenshots, long videos, this month', 'Pay once. No subscription, no ads', 'Your photos stay on your phone'],
  unlockBuy: (price: string | null) => (price ? `Unlock · ${price}` : 'Unlock'),
  working: 'Working…',
  restore: 'Bought it before? Restore',
  pendingApproval: 'Your purchase is waiting for approval. It unlocks on its own once approved.',
  noPurchase: 'No earlier purchase found.',
  buyFailed: "The purchase didn't go through. Check your connection and try again. If the App Store shows a charge, tap Restore.",
  restoreFailed: "Couldn't reach the App Store. Please try again later.",
  storeResponse: 'Store response: ',
  testBuild: 'Test build: this unlocks right away. No charge.',
  unlockedTitle: 'Unlocked',
  unlockedBody: 'Thanks for your support. Swipe as much as you like.',
  keepSwiping: 'Keep swiping',

  separator: ' · ',
};

export type Strings = typeof en;

const zhHant: Strings = {
  date: (d) => `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`,
  spaceNote: (cloud) => `${cloud ? `另外 iCloud 約 ${cloud}。` : ''}清空「最近刪除」後才會真的空出來`,

  privacyTitle: '你的照片，\n只留在你的手機上',
  privacyPoints: ['不收集任何資料，沒有帳號', '照片只在手機上處理，不會上傳', '沒有廣告，也不追蹤你', '程式碼公開，誰都可以檢查'],
  seeCode: '看程式碼',
  privacyLink: '隱私',
  allowPhotos: '開放照片',

  del: '刪除',
  keep: '留下',
  allDone: '全部滑完了',
  backHome: '回首頁',
  allPhotos: '全部照片',

  todayFreed: '今天刪掉的照片，手機可空出',
  limited: '你只開放了部分照片。點這裡加入更多，或改成全部照片。',
  morePhotosTitle: '整理更多照片',
  morePhotosBody: '允許完整取用，就不用一張一張選。照片一樣只留在你的手機上。',
  allowFull: '允許完整取用',
  cancel: '取消',
  newPhotosLater: '新拍的照片之後會出現在這裡',
  limitedNone: '還沒有開放任何照片',
  limitedNoneSub: '選好想整理的照片就能開始',
  limitedDone: (n) => `你開放的 ${count(n)} 張都滑完了`,
  limitedDoneSub: '想整理更多，可以再加入照片',
  addPhotos: '加入更多照片',
  resume: '繼續整理',
  start: '開始整理',
  homeProgress: (done, total) => `${count(done)} / ${count(total)}・從最新的開始`,
  readingLibrary: '讀取相簿中…',
  groups: '分組',
  itemCount: (n) => `${count(n)} 張`,
  lockedSub: '買斷後可以用',
  groupDone: '這一組滑完了',
  groupDoneSub: '之後有新的會出現在這裡',
  screenshots: '截圖',
  largeVideos: '長影片',
  thisMonth: '這個月',

  swipeProgress: (round, roundSize, group, done, total) => `這一輪 ${round} / ${roundSize}・${group} ${count(done)} / ${count(total)}`,
  pendingLabel: (n) => `待刪除 ${n} 張`,
  pendingPill: (n) => `${n} 張`,
  loading: '讀取中…',
  cantPlay: '這部影片無法播放。',
  undo: '回上一張',
  close: '關閉',
  cardLabel: (date, kind, favorite) => `${date}，${favorite ? '喜好的' : ''}${KIND_ZH[kind]}`,
  cardHint: '往左滑刪除，往右滑留下，點一下看完整照片',
  inCloud: (size) => `iCloud・約 ${size}`,

  favorite: '喜好',
  live: '原況',
  video: (duration) => `影片 ${duration}`,

  pendingTitle: '待刪除',
  pendingHint: (n) => `${n} 張，點一下可以救回`,
  backToSwiping: '回去繼續滑',
  favoritesKept: (n) => `有 ${n} 張是你的喜好照片，已經先幫你救回`,
  cellLabel: (favorite, kept) => `${favorite ? '喜好照片，' : ''}${kept ? '已救回，點一下改成刪除' : '點一下救回'}`,
  kept: '已救回',
  favoriteKept: '先幫你救回\n點一下改刪除',
  recentlyDeleted: '刪掉的照片會在「最近刪除」保留 30 天，清空後才會真的空出來',
  deleteCount: (n) => `刪除 ${n} 張`,
  gainPhone: (size) => `手機空出 ${size}`,
  gainCloud: (size) => `iCloud 約 ${size}`,
  nothingToDelete: '都救回了，繼續',

  roundDone: '這一輪整理好了',
  roundSummary: (minutes, total) => `${minutes} 分鐘整理了 ${total} 張・手機可空出`,
  statDeleted: '刪除',
  statKept: '留下',
  statRescued: '救回',
  nextRound: '下一輪',
  nextRoundButton: '繼續下一輪',
  nextRoundTitle: (group, n) => `${group}・再 ${n} 張`,
  remaining: (n) => `還有 ${count(n)} 張`,

  freeLeft: (n) => (n === 0 ? '今天的免費張數用完了' : `今天還可以免費滑 ${count(n)} 張`),
  outTitle: '今天的免費張數用完了',
  outSub: '一次買斷，每天不限張數',
  unlockTitle: '想滑多少就滑多少',
  unlockBody: '每天可以免費滑 30 張。一次買斷就不限張數，還能用分組整理截圖、長影片和這個月的照片。',
  unlockPoints: ['每天不限張數', '分組：截圖、長影片、這個月', '一次買斷，沒有訂閱、沒有廣告', '照片只在手機上處理'],
  unlockBuy: (price) => (price ? `一次買斷・${price}` : '一次買斷'),
  working: '處理中…',
  restore: '之前買過？恢復購買',
  pendingApproval: '購買還在等待核准，核准後會自動解鎖。',
  noPurchase: '沒有找到之前的購買紀錄。',
  buyFailed: '沒有完成購買，請確認網路後再試一次。如果 App Store 顯示已經扣款，請按「恢復購買」。',
  restoreFailed: '連不上 App Store，請稍後再試。',
  storeResponse: '商店回應：',
  testBuild: '測試版：按下去會直接解鎖，不會扣款。',
  unlockedTitle: '已經解鎖',
  unlockedBody: '謝謝你的支持，之後想滑多少就滑多少。',
  keepSwiping: '繼續整理',

  separator: '・',
};

export const strings: Record<Lang, Strings> = { en, 'zh-Hant': zhHant };
