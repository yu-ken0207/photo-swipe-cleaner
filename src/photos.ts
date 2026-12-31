import * as ML from 'expo-media-library/legacy';
import { File } from 'expo-file-system';
import { groupQuery, type Group } from './logic';

export type Photo = {
  id: string;
  uri: string;
  isVideo: boolean;
  width: number;
  height: number;
  creationTime: number;
  duration: number;
  live: boolean; // Live Photo
};

/**
 * Details that need a separate read (getAssetInfoAsync).
 * onPhone: the original is on the phone, so deleting it frees up space there; false means it is only in
 * iCloud and the size is an estimate.
 * favorite: marked as a favorite in the Photos app.
 */
export type Meta = { bytes: number; onPhone: boolean; favorite: boolean };

export type Access = 'all' | 'limited' | 'none';

function toAccess(r: ML.PermissionResponse): Access {
  if (r.status !== 'granted') return 'none';
  return r.accessPrivileges === 'limited' ? 'limited' : 'all';
}

export async function checkAccess(): Promise<Access> {
  return toAccess(await ML.getPermissionsAsync());
}

export async function requestAccess(): Promise<Access> {
  return toAccess(await ML.requestPermissionsAsync());
}

export async function pickMorePhotos(): Promise<void> {
  await ML.presentPermissionsPickerAsync();
}

export type Page = { items: Photo[]; cursor?: string; hasNext: boolean; total: number };

/**
 * Calls back when the library changes: photos added to or removed from a limited selection, access switched to
 * all photos, or photos deleted. Returns a function that stops listening.
 */
export function onLibraryChange(fn: () => void): () => void {
  const sub = ML.addListener(fn);
  return () => sub.remove();
}

function options(g: Group): ML.AssetsOptions {
  const q = groupQuery(g, new Date());
  return {
    mediaType: q.mediaType,
    mediaSubtypes: q.mediaSubtypes,
    createdAfter: q.createdAfter,
    sortBy: [q.sortBy],
  };
}

/** One page of a group, in the order it is swiped */
export async function loadPage(g: Group, after?: string, first = 60): Promise<Page> {
  const r = await ML.getAssetsAsync({ ...options(g), first, after });
  return {
    items: r.assets.map((a) => ({
      id: a.id,
      uri: a.uri,
      isVideo: a.mediaType === ML.MediaType.video,
      width: a.width,
      height: a.height,
      creationTime: a.creationTime,
      duration: a.duration,
      live: !!a.mediaSubtypes?.includes('livePhoto'),
    })),
    cursor: r.endCursor,
    hasNext: r.hasNextPage,
    total: r.totalCount,
  };
}

/** Number of photos and videos in a group */
export async function countGroup(g: Group): Promise<number> {
  const r = await ML.getAssetsAsync({ ...options(g), first: 1 });
  return r.totalCount;
}

/** Estimate from pixels or length when the real size cannot be read, for example when it is only in iCloud */
export function estimateSize(p: Photo): Meta {
  const bytes = p.isVideo
    ? Math.max(1, p.duration) * 1.5 * 1024 * 1024
    : Math.max(1, p.width * p.height) * 0.25;
  return { bytes, onPhone: false, favorite: false };
}

const metaCache = new Map<string, Meta>();

export async function getMeta(p: Photo): Promise<Meta> {
  const hit = metaCache.get(p.id);
  if (hit) return hit;
  let meta = estimateSize(p);
  try {
    const info = await ML.getAssetInfoAsync(p.id, { shouldDownloadFromNetwork: false });
    const favorite = !!info.isFavorite;
    if (info.localUri) {
      const bytes = new File(info.localUri).size;
      meta = { bytes: bytes && bytes > 0 ? bytes : meta.bytes, onPhone: true, favorite };
    } else {
      meta = { ...meta, favorite };
    }
  } catch {
    // Cannot be read: keep the estimate
  }
  metaCache.set(p.id, meta);
  return meta;
}

/**
 * The file to play a video from. A video that is only in iCloud is downloaded by iOS first, as in the Photos
 * app. Returns null when it cannot be read.
 */
export async function videoFile(p: Photo): Promise<string | null> {
  try {
    const info = await ML.getAssetInfoAsync(p.id, { shouldDownloadFromNetwork: true });
    return info.localUri ?? null;
  } catch {
    return null;
  }
}

/** Delete several at once, so iOS asks only once; returns false if the person cancels */
export async function deletePhotos(ids: string[]): Promise<boolean> {
  try {
    return await ML.deleteAssetsAsync(ids);
  } catch {
    return false;
  }
}
