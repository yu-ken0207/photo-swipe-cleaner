# 隱私規則

[English](privacy-rules.md) | **繁體中文**

PicCrush 要對使用者做到：**程式碼開源、一次買斷、沒有廣告、不收集任何資料、照片不上傳任何雲端。**
加任何功能或套件之前，先對照這份文件。

## 1. 收費不用 RevenueCat

- 收費用 Apple 的 App 內購買（一次性解鎖），直接接 StoreKit，在手機上驗證購買。
- 不用 RevenueCat，也不用其他第三方收費服務。原因：這類服務會把購買紀錄和裝置代號傳到它們的伺服器，就做不到「不收集任何資料」。
- 恢復購買也走 StoreKit，不另外架伺服器。

## 2. 每個套件都要查

新增或升級任何套件前，都要確認它不會連網、不會收集資料。查完把結果填進下表。

檢查方法：
1. 看套件的原始碼，搜尋 `fetch`、`XMLHttpRequest`、`URLSession`、`http://`、`https://`，確認沒有對外連線。
2. 看套件文件，確認沒有預設開啟的統計、當機回報或遠端更新。
3. 上架前打包正式版，在手機上抓封包實測：整個使用流程（滑照片、刪除、購買、恢復購買）中，除了 Apple 系統本身的購買連線，App 沒有任何對外連線。

| 套件 | 用途 | 會連網嗎 | 查過的版本 | 結果 |
|---|---|---|---|---|
| expo | 執行環境 | 待查 | | |
| expo-file-system | 存進度 | 待查 | | |
| expo-haptics | 震動回饋 | 待查 | | |
| expo-image | 顯示照片 | 待查 | | |
| expo-video | 播放影片（只播手機上的檔案，App 不給它網址） | 不會：原始碼裡的網址都只在註解 | 58.0.14 | 抓封包確認 |
| expo-localization | 讀手機的語言 | 待查 | | |
| expo-media-library | 讀取、刪除照片 | 待查 | | |
| expo-status-bar | 狀態列 | 待查 | | |
| react | 介面 | 待查 | | |
| react-native | 介面 | 待查 | | |
| react-native-gesture-handler | 滑動手勢 | 待查 | | |
| react-native-reanimated | 動畫 | 待查 | | |
| react-native-safe-area-context | 安全區域 | 待查 | | |
| react-native-svg | 圖示 | 待查 | | |
| react-native-worklets | 動畫執行緒 | 待查 | | |
| expo-store-review | 跳出系統評分視窗（只呼叫 iOS 內建功能） | 待查 | | |
| expo-iap | 一次買斷（StoreKit） | 只連 Apple 的購買服務，由系統處理 | 6.7.3 | 待抓封包確認 |

收費用 expo-iap（只是 StoreKit 的包裝，不經過第三方伺服器）。

## 3. 其他

- 不放廣告。
- 不做使用紀錄，不問年紀、性別；需要數據時只看 App Store Connect 後台。
- 不使用 Expo 的遠端更新（expo-updates），它會連到更新伺服器。
- 商店頁隱私標示填「不收集任何資料」。第 2 節的表沒全部查完、封包沒實測前，不能這樣寫。
- 刪除的照片會依使用者的 iCloud 設定同步刪除，這是 iPhone 系統的行為，不是 App 上傳；商店頁和說明要寫清楚。
