# Mobile Hub：已停止的 App 後端組裝工具（現在請用 Amplify）

> **一句話：** Mobile Hub 曾經是幫手機和網頁 App 一鍵組好 AWS 後端的工具，**現在已經停止**，由 **AWS Amplify** 取代。

## 這是什麼？

> ⚠️ **先講結論：** Mobile Hub 已經被 AWS 淘汰，不要再學它的操作方式。如果你想用 AWS 做 App 的後端，請直接學 **AWS Amplify**。這章只簡單說明它「曾經是什麼」，以及「現在該用什麼」。

Mobile Hub 當年的目的，是讓不熟 AWS 的 App 開發者，不用一個一個設定服務，就能組出完整的後端。

### 生活比喻

Mobile Hub 像「裝潢套餐」：你不用自己找水電、木工、油漆師傅，只要勾選「我要登入功能、資料庫、檔案儲存」，它就幫你把背後的 AWS 服務都接好。

現在這家裝潢公司已經歇業了，接手的是一家新公司叫 **Amplify**，提供類似但更完整的服務。

### 原文中的 Mobile Hub 結構

- 每個**專案（project）**有一個**後端（backend）**，加上一個或多個**應用程式（application）**。
- 後端由可設定的**功能（feature）**組成，例如：分析、雲端邏輯、聊天機器人、網站代管與串流、NoSQL 資料庫、使用者檔案儲存、使用者登入。
- 每個功能背後用了一兩個 AWS 服務，包括 API Gateway、CloudFront、Cognito、Device Farm、DynamoDB、Lambda、Lex、Pinpoint、S3。
- 提供 Android（Java）、iOS（Swift）、Web（JavaScript）、React Native 的開發套件（SDK），以及一個給 JavaScript 用的命令列工具 `awsmobile`。

## 什麼時候用？

- 適合：**現在都不適合使用 Mobile Hub**，它已經停止。
- 現在該用什麼：
  - 想快速幫網頁或手機 App 加上登入、資料庫、檔案上傳、API：用 **AWS Amplify**。
  - 想把前端網站（React、Vue、Next.js 等）部署上線：用 **Amplify Hosting**。
  - 想自己完全掌控架構：直接使用各個服務（Cognito、API Gateway、Lambda、DynamoDB、S3），搭配 CloudFormation 或 CDK 管理。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Mobile Hub | 行動中心 | 已停止的舊服務，幫 App 組裝 AWS 後端 |
| AWS Amplify | AWS Amplify | Mobile Hub 的接班人，幫網頁 / 手機 App 建後端與部署 |
| Backend | 後端 | App 背後負責登入、存資料、商業邏輯的部分 |
| Feature | 功能模組 | Mobile Hub 中可勾選的一塊功能，例如登入、資料庫 |
| SDK | 開發套件 | 讓 App 程式方便呼叫 AWS 服務的程式庫 |
| CLI | 命令列工具 | 在終端機打指令操作的工具 |
| Cognito | Cognito | AWS 的使用者登入與身分驗證服務 |
| CloudFormation | CloudFormation | 用設定檔建立 AWS 資源的服務，Mobile Hub 背後就是用它 |

## 實用技巧

以下是原文的技巧，**僅供了解歷史**；對應到 Amplify 的做法寫在每點後面。

- **主控台有入門範本**：Mobile Hub 主控台提供各平台的入門套件和教學。→ 現在 Amplify 官方文件有各前端框架的入門教學。
- **本機開發 Lambda**：用 `awsmobile pull` / `awsmobile push` 在雲端和本機資料夾之間同步 Lambda 程式碼。→ 現在 Amplify 有自己的命令列工具與本機開發流程。
- **Mobile Hub 本身免費**：但背後用到的每個 AWS 服務各自計費。→ Amplify 也是一樣的概念：工具本身不收費，用到的服務（以及 Amplify Hosting）才收費。

## 常見陷阱與限制

以下也是原文的歷史提醒，但**第二點的觀念到今天仍然適用**：

- 🔸 **匯入現有 Lambda 有些問題**：Cloud API 功能可以匯入已存在的 Lambda 函式，但當時的命令列工具還有不少毛病，可參考 [GitHub issues](https://github.com/aws/awsmobile-cli/issues)。
- ⚠️ **不要在工具外面手動改資源**：Mobile Hub 背後用 CloudFormation 建立資源。如果你跑到其他主控台手動修改這些服務，Mobile Hub 就會「搞混」，狀態對不上。
  - 這個觀念現在用 Amplify、CDK、CloudFormation 也一樣：**用工具建立的資源，就用同一套工具修改**，不要手動去改。

## 這幾年的變化

- **原文說 Mobile Hub 是 AWS 的 App 後端組裝工具，現在它已被 AWS Amplify 取代**：AWS 從 2018 年左右開始改推 Amplify，Mobile Hub 主控台與 `awsmobile` 命令列工具後來都停止，官方建議把專案移轉到 Amplify。
- **Amplify 也一直在演進**：
  - 初期的 Amplify 是用 Amplify CLI 一步步問答來建立後端（常被稱為 Gen 1）。
  - 2024 年推出 **Amplify Gen 2**，改成用 TypeScript 程式碼定義後端（底層是 AWS CDK），更適合版本控管和團隊開發。新專案建議直接用 Gen 2。
- **Amplify Hosting**：可以把前端網站連接 GitHub，每次推送程式就自動建置、部署上線。
- **原文提到的部分服務也有變化**：
  - **Device Farm** 仍在，但支援的測試框架有調整（見 Device Farm 章節）。
  - **Pinpoint**（推播、分析）：AWS 已宣布結束支援的時程，相關功能轉移到其他服務，請以 AWS 官方公告為準。
  - **Lex**（聊天機器人）推出了 V2 版本。
- **給初學者的建議**：網路上搜尋到「Mobile Hub」或 `awsmobile` 的教學文章都已過時，看到可以直接略過，改找 Amplify 的官方文件。

## 小測驗

<details>
<summary>Q1. 你在網路上找到一篇 2018 年用 Mobile Hub 建 App 後端的教學，應該照著做嗎？</summary>

不應該。Mobile Hub 已經停止服務，由 **AWS Amplify** 取代。應該改找 Amplify（建議 Gen 2）的官方教學。

</details>

<details>
<summary>Q2. Mobile Hub 原本有什麼「免費」的地方？要注意什麼？</summary>

Mobile Hub 工具本身免費，但它背後用到的每個 AWS 服務（例如 DynamoDB、Lambda、S3）都各自計費。現在的 Amplify 也是同樣概念。

</details>

<details>
<summary>Q3. 為什麼「用工具建立的 AWS 資源，不要再到主控台手動改」？</summary>

因為這類工具（Mobile Hub、Amplify、CloudFormation、CDK）會記錄資源「應該長什麼樣子」。你在外面手動修改，工具記錄的狀態就和實際對不上，之後更新時可能出錯或被覆蓋。

</details>

## 延伸閱讀

- [原文英文段落：Mobile Hub](https://github.com/open-guides/og-aws#mobile-hub)
- [AWS Amplify 首頁（官方）](https://aws.amazon.com/amplify/)
- [AWS Amplify 文件（官方）](https://docs.amplify.aws/)
