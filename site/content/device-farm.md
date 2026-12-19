# Device Farm：用真實手機測試你的 App

> **一句話：** Device Farm 讓你在 AWS 機房裡的「真實手機和平板」上測試 App，不用自己買一大堆裝置。

## 這是什麼？

開發手機 App 最頭痛的事之一：市面上手機型號太多了，不同品牌、螢幕尺寸、系統版本，App 的表現可能都不一樣。自己全部買來測試，又貴又佔空間。

**Device Farm** 是 AWS 的手機 App 測試服務：

- 在**真實裝置**上測試（不是模擬器）。
- 支援 **iOS** 和 **Android** 裝置（原文提到也包含 Amazon 的 Kindle Fire），以及**行動版網頁**。
- 支援**遠端操作裝置**，你可以在瀏覽器裡「遠端操控」一支真手機，互動式地測試或除錯。

### 生活比喻

Device Farm 像一間「手機租借測試中心」：櫃子裡擺滿各種廠牌型號的手機。你把 App 和測試腳本交給櫃台，他們幫你裝到指定的幾十支手機上跑測試，最後給你一份報告（截圖、影片、紀錄檔、哪裡當機）。你也可以按分鐘租一支手機，自己遠端操作看看。

## 什麼時候用？

- 適合：
  - 要確認 App 在很多不同型號、系統版本上都能正常運作。
  - 有自動化測試腳本，想在每次改程式後自動在真機上跑一輪。
  - 某位使用者回報「在某型號手機上會當機」，你手邊沒有那支手機，想遠端測試看看。
- 不適合 / 有更好的選擇：
  - 需要測試**和 SIM 卡有關的功能**（打電話、簡訊、電信網路行為）：Device Farm 的裝置沒有 SIM 卡。
  - 主要市場使用**中國品牌手機**（華為、魅族、聯想等）：原文提到 Device Farm 大多沒有這些品牌的裝置。
  - 只是早期開發、一般介面檢查：電腦上的模擬器就夠用，也免費。（補充）
  - 其他雲端真機測試服務，例如 Firebase Test Lab、BrowserStack 等，也可以比較。（補充）

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Real Device | 真實裝置 | 真的手機或平板，不是模擬器 |
| Device Pool | 裝置集區 | 你挑選的一組要拿來測試的裝置清單 |
| Test Run | 測試執行 | 一次在一組裝置上跑完測試的過程 |
| Remote Access | 遠端存取 | 透過瀏覽器即時操作一支真實裝置 |
| Device Minute | 裝置分鐘 | 計費單位：一支裝置使用一分鐘 |
| Unmetered Plan | 不計量方案 | 付固定月費，在一定範圍內不限使用時間 |
| Test Framework | 測試框架 | 寫自動化測試用的工具，例如 Appium、Espresso、XCTest |
| Mobile Web | 行動版網頁 | 在手機瀏覽器上打開的網站 |

## 實用技巧

- **看官方部落格的範例**：[AWS Mobile 部落格](https://aws.amazon.com/blogs/mobile/)有多篇 Device Farm 的測試範例可以參考。
- **先用免費試用評估**：Device Farm 提供免費試用，可以先試試看是否符合需求（試用內容請以官方價目表為準）。
- **選對計費方式**：Device Farm 有兩種計費模式：
  - **按裝置分鐘計費**：用量少、或很難預估用量時適合。
  - **不計量方案（固定月費）**：從一開始就預期會大量使用時適合。
- **減少排隊等裝置的時間**：熱門裝置常常要排隊。原文建議：建立好幾個「裝置集區」，每個集區放不同的裝置，每次執行測試時隨機挑一個「目前沒人在用」的集區。

## 常見陷阱與限制

- ⚠️ **裝置沒有 SIM 卡**：所以無法測試和 SIM 卡相關的功能。
- 🔸 **不是所有測試框架都支援**：Device Farm 支援大部分熱門的程式語言和測試框架，但不是全部。目前支援清單請看[這個頁面](http://docs.aws.amazon.com/devicefarm/latest/developerguide/test-types-overview.html)。
- 🔸 **API 和 CLI 比較底層**：Device Farm 的 API 和命令列工具（CLI）功能很基本，常常需要自己再寫工具或腳本包裝。
- 🔸 **官方工具與外掛沒有涵蓋所有情境**：AWS 提供一些工具和外掛（例如給 CI 用的），但不一定涵蓋你的平台或需求，可能要自己開發。
- ⚠️ **大多沒有中國品牌的 Android 手機**：原文提到一般來說沒有華為、魅族、聯想等品牌。實際有哪些裝置請看[裝置清單](https://aws.amazon.com/device-farm/device-list/)。
- 🔸 **熱門裝置要排隊**：裝置的可用性不平均，越新、越熱門的機型需求越高，等待時間就越長；相對舊的機型通常比較好排。

## 這幾年的變化

- **可以測試桌面瀏覽器**：原文只談手機。2020 年起 Device Farm 也支援用 Selenium 在雲端的桌面瀏覽器（例如 Chrome、Firefox、Edge）上測試網頁。
- **支援的測試框架有調整**：原文時代支援的一些舊框架（例如 Calabash、UI Automation）已不再支援；目前主流是 Appium、Espresso、XCTest / XCUITest 等。實際清單請以官方文件為準。
- **私人裝置**：可以向 AWS 申請「私人裝置（Private Devices）」，專門給你的帳號使用，不用跟別人排隊（費用較高，請以官方說明為準）。
- **服務區域**：Device Farm 一直只在少數區域提供（主要是美西奧勒岡 us-west-2），使用時要記得切換區域。（請以官方文件為準。）
- **價格**：原文提到的兩種計費模式（按裝置分鐘、不計量方案）概念仍在，但實際價格與試用額度可能已調整，請以[官方價目表](https://aws.amazon.com/device-farm/pricing/)為準。

## 小測驗

<details>
<summary>Q1. 你要測試 App 的「收到簡訊驗證碼後自動填入」功能，適合用 Device Farm 嗎？</summary>

不適合。Device Farm 的裝置**沒有 SIM 卡**，無法收簡訊，所以無法測試和 SIM 卡相關的功能。

</details>

<details>
<summary>Q2. 每次跑測試都要等很久才排到裝置，原文建議怎麼改善？</summary>

建立好幾個裝置集區，每個集區放不同的裝置，每次執行時隨機挑一個「目前沒在使用」的集區。另外也可以考慮多用一些相對舊、需求較低的機型。

</details>

<details>
<summary>Q3. 一個小團隊偶爾才測試一次，用量很難預估，應該選哪種計費方式？</summary>

選**按裝置分鐘計費**。不計量方案是固定月費，適合從一開始就確定會大量使用的情況；用量少又不固定時，按分鐘付比較划算。

</details>

## 延伸閱讀

- [原文英文段落：Device Farm](https://github.com/open-guides/og-aws#device-farm)
- [Device Farm 開發者指南（官方）](http://docs.aws.amazon.com/devicefarm/latest/developerguide/)
- [Device Farm 常見問題（官方）](https://aws.amazon.com/device-farm/faq/)
- [Device Farm 價格（官方）](https://aws.amazon.com/device-farm/pricing/)
