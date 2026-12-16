import { getLocales } from 'expo-localization';
import { pickLang, strings } from './strings';
import type { Group } from './logic';

/** The app's text in the phone's language. iOS restarts the app when the language changes, so this is read once. */
export const t = strings[pickLang(getLocales())];

/** The name of a group as the screens show it */
export function groupName(g: Group): string {
  return { all: t.allPhotos, screenshots: t.screenshots, videos: t.largeVideos, month: t.thisMonth }[g];
}
