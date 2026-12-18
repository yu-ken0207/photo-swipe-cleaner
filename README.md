# PicCrush: Swipe Photo Cleaner

**English** | [繁體中文](README.zh-TW.md)

Clean up your iPhone photos one swipe at a time: left to delete, right to keep. Nothing is deleted until you confirm.

<a href="https://apps.apple.com/app/id6848004601"><img src="docs/app-store-badge.svg" alt="Download on the App Store" height="48"></a>

Free, with a one-time unlock.

<p align="center"><img src="docs/demo.gif" alt="PicCrush in use: swiping photos left to delete and right to keep, confirming, and seeing the space freed" width="320"></p>

<p align="center"><a href="docs/demo-en.mp4">Watch the 40-second demo</a> (<a href="docs/demo-zh.mp4">Traditional Chinese</a>)</p>

![Four screens of PicCrush: home, swiping a photo left, the photos to delete, and the summary of a round](docs/screens.png)

<sub>The real interface, run in a browser with drawn sample pictures.</sub>

## How it works

1. Photos come up oldest first. Swipe left to delete, right to keep, and undo if you slip.
2. After 30 photos you see everything you swiped left. Tap a photo to keep it after all.
3. Confirm once, and iOS moves the rest to Recently Deleted, where they stay for 30 days.
4. Next time you continue where you stopped.

Some details:

- **Favorites are safe by default.** Swipe one left by mistake and it is kept unless you tap it again.
- **The space shown is honest.** Photos on the phone and photos only in iCloud are counted separately, and the app reminds you that the space comes back only after you empty Recently Deleted.
- **English and Traditional Chinese**, following the language of the phone.
- **Groups.** Besides all photos, swipe through just your screenshots (oldest first), your videos (longest first) or this month (newest first). A photo swiped in one group does not come up again in another.
- **Free to try, pay once to keep going.** 90 free photos on the first day, then 30 a day. A one-time purchase removes the limit and opens the groups: no subscription, no ads. The purchase goes through Apple's StoreKit only, with no server of ours or anyone else's.

## Privacy

The goal is an app that collects nothing and never uploads a photo. It has no account, no ads and no analytics, and the code is here for anyone to check.

The packages it uses have not all been audited yet. The rules and the checklist are in [docs/privacy-rules.md](docs/privacy-rules.md).

If you use iCloud Photos, deleting a photo also removes it from iCloud. That is how iOS works.

## Run it

You need [Node.js](https://nodejs.org/) 22 or later, and an iPhone with [Expo Go](https://expo.dev/go).

```bash
git clone https://github.com/yu-ken0207/photo-swipe-cleaner.git
cd photo-swipe-cleaner
npm ci
npm start
```

Scan the QR code with the iPhone camera. The phone and the computer need to be on the same Wi-Fi.

Deleting works on the real photo library, so start with a few photos you do not need.

## Development

```bash
npm test            # swiping rules, saved progress, text in both languages
npm run typecheck
```

### Preview in a browser

The app can run in a browser with a fake photo library of drawn landscapes, so you can try the screens without a phone. Nothing on your computer is read or deleted.

```bash
npm run preview     # open the app in a browser; add ?access=none or ?access=limited to see the permission screens, or ?used=3 to start with today's free photos used up
npm run screens     # play a round in English and Chinese, then the unlock screens, and check that no text runs past the edge of the screen
npm run screens -- --readme   # also redraw the pictures at the top of this README
npm run store-shots -- --photos DIR   # App Store screenshots (1320 x 2868) with your own pictures 01.jpg, 02.jpg... in place of the drawn ones
npm run demo -- --photos DIR          # record the demo, then python3 tools/preview/demo-compose.py makes docs/demo.gif and the full videos (needs ffmpeg, rsvg-convert)
```

`npm run screens` uses Chrome, or the Chromium that Playwright expects. To use another browser, add `--browser /path/to/chrome`.

| Where | What |
|---|---|
| `src/logic.ts` | The swiping rules, with no screen or photo library, so they are easy to test |
| `src/session.ts` | Connects the rules to the photo library and the screens |
| `src/photos.ts` | Reading and deleting photos |
| `src/strings.ts` | Every word the app shows, in both languages |
| `src/iap.ts`, `src/purchase.ts` | The one-time purchase through StoreKit; in the browser preview, buying unlocks right away with no charge |
| `src/screens/`, `src/components/` | The interface |
| `tools/preview/` | The browser preview and the fake photo library |

## License

The code is under [GPL-3.0](LICENSE). The names PicCrush and 照片速配 and the app's icon are not covered by it: if you publish your own version, use a different name and icon.
