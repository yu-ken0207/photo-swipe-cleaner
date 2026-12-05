import * as ML from 'expo-media-library/legacy';
import { File } from 'expo-file-system';

export type Photo = {
  id: string;
  uri: string;
  isVideo: boolean;
  width: number;
  height: number;
  creationTime: number;
  duration: number;
  live: boolean; // 原況照片
};

/**
 * 要另外讀的資訊（getAssetInfoAsync）：
 * onPhone：原檔在手機上（刪了能空出手機空間）；false 表示只在 iCloud，大小是估的。
 * favorite：在「照片」App 標成喜好。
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

/** 舊的照片先滑：依拍攝時間由舊到新 */
export async function loadPage(after?: string, createdAfter?: number, first = 60): Promise<Page> {
  const r = await ML.getAssetsAsync({
    first,
    after,
    // 往前退 1 毫秒，同一時間拍的照片也拿回來，再由 dropSeen 拿掉滑過的
    createdAfter: createdAfter === undefined ? undefined : createdAfter - 1,
    mediaType: [ML.MediaType.photo, ML.MediaType.video],
    sortBy: [[ML.SortBy.creationTime, true]],
  });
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

/** 相簿裡照片和影片的總數 */
export async function countAll(): Promise<number> {
  const r = await ML.getAssetsAsync({ first: 1, mediaType: [ML.MediaType.photo, ML.MediaType.video] });
  return r.totalCount;
}

/** 讀不到真實大小時（例如只在 iCloud）用畫素或長度估 */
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
    // 讀不到就用估計值
  }
  metaCache.set(p.id, meta);
  return meta;
}

/** 一次刪多張，iOS 只跳一次系統確認；按取消會回 false */
export async function deletePhotos(ids: string[]): Promise<boolean> {
  try {
    return await ML.deleteAssetsAsync(ids);
  } catch {
    return false;
  }
}
