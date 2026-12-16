// A fake photo library for the browser preview: 8,420 drawn landscapes, one a day from March 2021.
// Every 7th is a 32-second video, every 5th a Live Photo, every 6th a favorite, and every 4th is only in iCloud.
// Add ?access=none or ?access=limited to the address to see the other permission screens.
// Add ?photos=N to show real pictures from /store-photos/01.jpg to N.jpg instead (used for store screenshots).
// Limited shares the 8 newest of the first 20 photos; the picker then adds the 12 older ones and reports a change,
// like iOS does, so the preview can check that photos older than the ones already swiped still come up.
const params = new URLSearchParams(globalThis.location?.search ?? '');
const access = params.get('access');
const storePhotos = Number(params.get('photos')) || 0;
let first = access === 'limited' ? 12 : 0; // index of the first photo shared
let TOTAL = access === 'limited' ? 20 : 8420;
const listeners = new Set();
const START = Date.UTC(2021, 2, 2);
const DAY = 86400000;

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

function asset(i) {
  const video = i % 7 === 3;
  return {
    id: `p${i}`,
    uri: storePhotos ? `/store-photos/${String((i % storePhotos) + 1).padStart(2, '0')}.jpg` : picture(i % 24),
    mediaType: video ? 'video' : 'photo',
    mediaSubtypes: i % 5 === 1 ? ['livePhoto'] : [],
    width: 3000,
    height: 4000,
    creationTime: START + i * DAY,
    duration: video ? 32 : 0,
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

export async function getAssetsAsync({ first: take = 20, after }) {
  const start = after ? Number(after) : first;
  const count = Math.max(0, Math.min(take, TOTAL - start));
  return {
    assets: Array.from({ length: count }, (_, k) => asset(start + k)),
    endCursor: String(start + count),
    hasNextPage: start + count < TOTAL,
    totalCount: TOTAL - first,
  };
}

export async function getAssetInfoAsync(id) {
  const i = Number(id.slice(1));
  return { isFavorite: i % 6 === 2, localUri: i % 4 === 3 ? null : `file:///preview/${id}` };
}

export async function deleteAssetsAsync() {
  return true;
}
