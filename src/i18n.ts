import { getLocales } from 'expo-localization';
import { pickLang, strings } from './strings';

/** The app's text in the phone's language. iOS restarts the app when the language changes, so this is read once. */
export const t = strings[pickLang(getLocales())];
