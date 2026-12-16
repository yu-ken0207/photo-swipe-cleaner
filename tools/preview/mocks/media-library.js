// A fake photo library for the browser preview: 8,420 drawn landscapes, one a day, the newest from today.
// Every 7th is a video (10 s to 5 min), every 9th a screenshot, every 5th a Live Photo, every 6th a favorite,
// and every 4th is only in iCloud.
// Add ?access=none or ?access=limited to the address to see the other permission screens.
// Add ?photos=N to show real pictures from /store-photos/01.jpg to N.jpg instead (used for store screenshots).
// Limited shares the 8 newest of the first 20 photos; the picker then adds the 12 older ones and reports a change,
// like iOS does, so the preview can check that photos older than the ones already swiped still come up.
const params = new URLSearchParams(globalThis.location?.search ?? '');
const access = params.get('access');
const storePhotos = Number(params.get('photos')) || 0;
let first = access === 'limited' ? 12 : 0; // index of the first photo shared
let TOTAL = access === 'limited' ? 20 : 8420;
const DAY = 86400000;
const START = Date.now() - (TOTAL - 1) * DAY; // the newest is from today, so "this month" has photos
const listeners = new Set();

const PALETTES = [
  ['#78BEEB', '#FAE1BE', '#467A5A'],
  ['#FAAA78', '#FFE1AA', '#78465A'],
  ['#5A78BE', '#DCBEDC', '#323C64'],
  ['#96D7DC', '#F0FAF0', '#3C8C82'],
];

function picture(i) {
  const [top, bottom, hill] = PALETTES[i % PALETTES.length];
  const sunX = 120 + ((i * 97) % 360);
  const sunY = 140 + ((i * 53) % 120);
  const hills = [0, 1, 2, 3]
    .map((l) => {
      const base = 380 + l * 110;
      const phase = i * 1.7 + l;
      const points = [];
      for (let x = 0; x <= 600; x += 20) points.push(`${x},${Math.round(base + 45 * Math.sin(x / (90 + l * 25) + phase))}`);
      return `<polygon points="0,800 ${points.join(' ')} 600,800" fill="${hill}" fill-opacity="${0.55 + l * 0.15}"/>`;
    })
    .join('');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>` +
    `<rect width="600" height="800" fill="url(#g)"/><circle cx="${sunX}" cy="${sunY}" r="55" fill="#FFF4D2"/>${hills}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const assets = new Map(); // built once each: drawing thousands of pictures on every page read is slow

function asset(i) {
  if (!assets.has(i)) assets.set(i, makeAsset(i));
  return assets.get(i);
}

function makeAsset(i) {
  const video = i % 7 === 3;
  return {
    id: `p${i}`,
    uri: storePhotos ? `/store-photos/${String((i % storePhotos) + 1).padStart(2, '0')}.jpg` : picture(i % 24),
    mediaType: video ? 'video' : 'photo',
    mediaSubtypes: i % 5 === 1 ? ['livePhoto'] : !video && i % 9 === 4 ? ['screenshot'] : [],
    width: 3000,
    height: 4000,
    creationTime: START + i * DAY,
    duration: video ? 10 + ((i * 37) % 290) : 0,
  };
}

async function permission() {
  return { status: access === 'none' ? 'undetermined' : 'granted', accessPrivileges: access === 'limited' ? 'limited' : 'all' };
}

export const MediaType = { photo: 'photo', video: 'video' };
export const SortBy = { creationTime: 'creationTime' };
export const getPermissionsAsync = permission;
export const requestPermissionsAsync = permission;
export async function presentPermissionsPickerAsync() {
  if (access !== 'limited' || first === 0) return;
  // Like iOS: returns at once, and the change arrives once the person is done choosing
  setTimeout(() => {
    first = 0;
    listeners.forEach((fn) => fn({ hasIncrementalChanges: true }));
  }, 300);
}

export function addListener(fn) {
  listeners.add(fn);
  return { remove: () => listeners.delete(fn) };
}

// The photos shared, filtered and sorted like PhotoKit would; the cursor is a position in this list
function query({ mediaType = ['photo'], mediaSubtypes, createdAfter, sortBy = [] }) {
  const types = [mediaType].flat();
  const subtypes = mediaSubtypes ? [mediaSubtypes].flat() : [];
  const list = [];
  for (let i = first; i < TOTAL; i++) {
    const a = asset(i);
    if (!types.includes(a.mediaType)) continue;
    if (subtypes.length && !subtypes.every((x) => a.mediaSubtypes.includes(x))) continue;
    if (createdAfter && a.creationTime < Number(createdAfter)) continue;
    list.push(a);
  }
  const [key = 'creationTime', ascending = false] = [sortBy].flat(1)[0] ?? [];
  return list.sort((a, b) => (a[key] - b[key]) * (ascending ? 1 : -1));
}

export async function getAssetsAsync({ first: take = 20, after, ...options }) {
  const list = query(options);
  const start = after ? Number(after) : 0;
  const assets = list.slice(start, start + take);
  return {
    assets,
    endCursor: String(start + assets.length),
    hasNextPage: start + assets.length < list.length,
    totalCount: list.length,
  };
}

export async function getAssetInfoAsync(id) {
  const i = Number(id.slice(1));
  return { isFavorite: i % 6 === 2, localUri: i % 4 === 3 ? null : `file:///preview/${id}` };
}

export async function deleteAssetsAsync() {
  return true;
}
