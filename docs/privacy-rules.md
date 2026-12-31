# Privacy rules

**English** | [繁體中文](privacy-rules.zh-TW.md)

What PicCrush sets out to give people: **open source code, one purchase, no ads, no data collected, and photos never uploaded anywhere.**
Check this page before adding a feature or a package.

## 1. No RevenueCat for payments

- Payment is an Apple in-app purchase, a one-time unlock. The app talks to StoreKit directly and verifies the purchase on the phone.
- No RevenueCat or any other third-party billing service. They send purchase records and device identifiers to their own servers, which breaks "no data collected".
- Restoring a purchase also goes through StoreKit. There is no server of our own.

## 2. Check every package

Before adding or upgrading a package, confirm that it does not use the network or collect data, and fill in the table.

How to check:
1. Search its source for `fetch`, `XMLHttpRequest`, `URLSession`, `http://` and `https://`, and confirm it makes no outside connection.
2. Read its documentation and confirm that no statistics, crash reports or remote updates are on by default.
3. Before release, build the production version and capture its traffic on a phone. Through the whole flow (swiping, deleting, buying, restoring), the app must make no connection other than Apple's own purchase requests.

| Package | Used for | Uses the network? | Version checked | Result |
|---|---|---|---|---|
| expo | Runtime | To check | | |
| expo-file-system | Saving progress | To check | | |
| expo-haptics | Vibration | To check | | |
| expo-image | Showing photos | To check | | |
| expo-video | Playing videos (only files on the phone; the app gives it no web address) | No: the web addresses in its source are comments only | 58.0.14 | Confirm with a packet capture |
| expo-localization | Reading the phone's language | To check | | |
| expo-media-library | Reading and deleting photos | To check | | |
| expo-status-bar | Status bar | To check | | |
| react | Interface | To check | | |
| react-native | Interface | To check | | |
| react-native-gesture-handler | Swipe gestures | To check | | |
| react-native-reanimated | Animation | To check | | |
| react-native-safe-area-context | Safe areas | To check | | |
| react-native-svg | Icons | To check | | |
| react-native-worklets | Animation thread | To check | | |
| expo-store-review | The system rating prompt (calls the iOS feature only) | To check | | |
| expo-iap | One-time unlock (StoreKit) | Only Apple's purchase service, handled by the system | 6.7.3 | Confirm with a packet capture |

Payments use expo-iap, a thin wrapper around StoreKit with no third-party server.

## 3. Other rules

- No ads.
- No usage tracking, and no questions about age or gender. When numbers are needed, use App Store Connect only.
- No Expo remote updates (expo-updates), because they connect to an update server.
- The App Store privacy label should read "Data Not Collected". Do not claim this until the table in section 2 is complete and the traffic has been captured on a phone.
- Deleting a photo also deletes it from iCloud when iCloud Photos is on. That is how the iPhone works, not an upload by the app. Say so on the store page and in the help text.
