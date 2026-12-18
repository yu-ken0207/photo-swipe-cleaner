# 照片速配：左滑刪除 右滑留下

[English](README.md) | **繁體中文**

一張一張滑，整理 iPhone 裡的照片：往左刪除，往右留下。確認之前，什麼都不會刪。

<a href="https://apps.apple.com/tw/app/id6848004601"><img src="docs/app-store-badge.svg" alt="在 App Store 下載" height="48"></a>

免費，可一次買斷解鎖。

<p align="center"><img src="docs/demo.gif" alt="照片速配實際操作：往左滑刪除、往右滑留下，確認後刪除，看到省下多少空間" width="320"></p>

<p align="center"><a href="docs/demo-zh.mp4">看 40 秒完整示範影片</a>（<a href="docs/demo-en.mp4">英文版</a>）</p>

![照片速配的四個畫面：首頁、往左滑一張照片、待刪除、一輪的結算](docs/screens.zh-TW.png)

<sub>實際的介面，在瀏覽器裡執行，照片是畫出來的範例圖。</sub>

## 怎麼用

1. 照片從最舊的開始出現。往左滑刪除，往右滑留下，滑錯了可以回上一張。
2. 每滑 30 張，會列出往左滑的照片。想留下的，點一下就救回。
3. 確認一次，iOS 就把其餘的移到「最近刪除」，保留 30 天。
4. 下次打開，從上次停下的地方繼續。

幾個細節：

- **喜好照片預設不刪。** 不小心往左滑了也會先留著，要再點一下才會刪。
- **空間照實算。** 手機上的照片和只在 iCloud 的分開計算，也會提醒你清空「最近刪除」後，空間才會真的空出來。
- **中英雙語**，跟著手機的語言顯示。
- **分組。** 除了全部照片，也可以只滑截圖（從最舊的開始）、影片（從最長的開始）或這個月的照片（從最新的開始）。在一組滑過的照片，其他組不會再出現。
- **免費試用，一次買斷就不限次數。** 第一天可以免費滑 90 張，之後每天 30 張。一次買斷後不限張數，也能用分組，沒有訂閱、沒有廣告。購買只透過 Apple 的 StoreKit，不經過我們或任何人的伺服器。

## 隱私

目標是不收集任何資料，也不上傳任何照片。沒有帳號、沒有廣告、沒有使用統計，程式碼都在這裡，誰都可以檢查。

用到的套件還沒有全部查完。規則和檢查表在 [docs/privacy-rules.zh-TW.md](docs/privacy-rules.zh-TW.md)。

如果你有開 iCloud 照片，刪除照片時 iCloud 上的也會一起刪掉，這是 iOS 本身的行為。

## 執行

需要 [Node.js](https://nodejs.org/) 22 以上，和裝了 [Expo Go](https://expo.dev/go) 的 iPhone。

```bash
git clone https://github.com/yu-ken0207/photo-swipe-cleaner.git
cd photo-swipe-cleaner
npm ci
npm start
```

用 iPhone 的相機掃 QR code。手機和電腦要連同一個 Wi-Fi。

刪除的是真的相簿，第一次請先用幾張不需要的照片試。

## 開發

```bash
npm test            # 滑動規則、進度存檔、兩種語言的文字
npm run typecheck
```

### 在瀏覽器預覽

App 可以在瀏覽器裡執行，相簿換成畫出來的風景圖，不用手機就能試每個畫面。不會讀取或刪除電腦裡的任何東西。

```bash
npm run preview     # 在瀏覽器打開 App；網址加 ?access=none 或 ?access=limited 可以看權限畫面，加 ?used=3 可以從今天免費張數已用完開始
npm run screens     # 用英文和中文各滑一輪、走一次解鎖畫面，檢查有沒有文字超出畫面
npm run screens -- --readme   # 順便重畫這份 README 最上面的圖
npm run store-shots -- --photos 資料夾   # 拍 App Store 截圖（1320 x 2868），用資料夾裡的 01.jpg、02.jpg… 取代畫出來的風景
npm run demo -- --photos 資料夾          # 錄示範影片，再用 python3 tools/preview/demo-compose.py 做成 docs/demo.gif 和完整影片（要 ffmpeg、rsvg-convert）
```

`npm run screens` 會用 Chrome，或 Playwright 預設的 Chromium。要用別的瀏覽器，加上 `--browser /path/to/chrome`。

| 位置 | 內容 |
|---|---|
| `src/logic.ts` | 滑動的規則，不碰畫面和相簿，方便測試 |
| `src/session.ts` | 把規則接上相簿和畫面 |
| `src/photos.ts` | 讀取和刪除照片 |
| `src/strings.ts` | App 顯示的所有文字，兩種語言都在這裡 |
| `src/iap.ts`、`src/purchase.ts` | 透過 StoreKit 一次買斷；瀏覽器預覽裡按購買會直接解鎖，不會扣款 |
| `src/screens/`、`src/components/` | 介面 |
| `tools/preview/` | 瀏覽器預覽和假的相簿 |

## 授權

程式碼採用 [GPL-3.0](LICENSE)。PicCrush、照片速配這兩個名稱和 App 圖示不在授權範圍內：如果要發布自己的版本，請換成別的名稱和圖示。
