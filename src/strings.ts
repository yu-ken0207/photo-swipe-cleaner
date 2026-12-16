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

  introTitle: 'One swipe at a time,\nclear out old photos',
  introBody: 'Swipe left to delete, right to keep. Your photos stay on your phone and are never uploaded.',
  allowPhotos: 'Allow photos',

  del: 'Delete',
  keep: 'Keep',
  allDone: 'All done',
  backHome: 'Back to home',
  allPhotos: 'All photos',

  todayFreed: "Space from today's deletions",
  limited: 'You shared only some of your photos. Tap here to add more.',
  newPhotosLater: 'New photos will show up here',
  resume: 'Continue',
  start: 'Start',
  homeProgress: (done: number, total: number) => `${count(done)} / ${count(total)} · oldest first`,
  readingLibrary: 'Reading your library…',
  groups: 'Groups',
  itemCount: items,
  comingLater: 'Coming later',
  screenshots: 'Screenshots',
  largeVideos: 'Large videos',
  thisMonth: 'This month',

  swipeProgress: (round: number, roundSize: number, done: number, total: number) =>
    `Round ${round} / ${roundSize} · All ${count(done)} / ${count(total)}`,
  pendingLabel: (n: number) => `${items(n)} to delete`,
  pendingPill: (n: number) => `${n}`,
  loading: 'Loading…',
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
  nextRoundTitle: (n: number) => `All photos · next ${n}`,
  remaining: (n: number) => `${count(n)} to go`,

  separator: ' · ',
};

export type Strings = typeof en;

const zhHant: Strings = {
  date: (d) => `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`,
  spaceNote: (cloud) => `${cloud ? `另外 iCloud 約 ${cloud}。` : ''}清空「最近刪除」後才會真的空出來`,

  introTitle: '一張一張滑，\n清掉用不到的照片',
  introBody: '往左滑刪掉、往右滑留下。照片只在手機上處理，不會上傳。',
  allowPhotos: '開放照片',

  del: '刪除',
  keep: '留下',
  allDone: '全部滑完了',
  backHome: '回首頁',
  allPhotos: '全部照片',

  todayFreed: '今天刪掉的照片，手機可空出',
  limited: '你只開放了部分照片。點這裡加入更多照片。',
  newPhotosLater: '新拍的照片之後會出現在這裡',
  resume: '繼續整理',
  start: '開始整理',
  homeProgress: (done, total) => `${count(done)} / ${count(total)}・從最舊的開始`,
  readingLibrary: '讀取相簿中…',
  groups: '分組',
  itemCount: (n) => `${count(n)} 張`,
  comingLater: '下一版',
  screenshots: '截圖',
  largeVideos: '大影片',
  thisMonth: '這個月',

  swipeProgress: (round, roundSize, done, total) => `這一輪 ${round} / ${roundSize}・全部 ${count(done)} / ${count(total)}`,
  pendingLabel: (n) => `待刪除 ${n} 張`,
  pendingPill: (n) => `${n} 張`,
  loading: '讀取中…',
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
  nextRoundTitle: (n) => `全部照片・再 ${n} 張`,
  remaining: (n) => `還有 ${count(n)} 張`,

  separator: '・',
};

export const strings: Record<Lang, Strings> = { en, 'zh-Hant': zhHant };
