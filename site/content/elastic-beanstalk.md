# Elastic Beanstalk：上傳程式就能自動架好網站的平台

> **一句話：** Elastic Beanstalk（簡稱 EB）讓你把網站程式丟上去，AWS 自動幫你開好伺服器、負載平衡器和自動擴充，你只要專心寫程式。

## 這是什麼？

EB 是一種 PaaS（Platform as a Service，平台即服務）。一般在 AWS 架網站，要自己開 EC2、設定負載平衡器、Auto Scaling、監控、記錄檔……很多步驟。EB 把這些打包好：你選好語言平台（例如 Python、Node.js、Java、PHP、Docker），上傳程式碼，它就幫你全部建起來。

**生活比喻：** 自己用 EC2 架站像是自己買地蓋房子，水電、格局都自己處理；EB 像是「代客蓋房」服務，你只要交出設計圖（程式碼），營造商幫你蓋好、接好水電、還會在人多時自動加蓋房間。但房子還是登記在你名下，你隨時可以進去改。

幾個重點：

- EB 負責：部署、設定、開資源（provisioning）、負載平衡、自動擴充、監控、記錄檔。
- EB 開出來的都是**你帳號裡的一般 AWS 資源**（EC2、負載平衡器等），你仍然可以完全存取和控制它們。
- 💸 **EB 本身不收費**，但它幫你開的 EC2、負載平衡器、儲存空間等，照一般價格收費。

## 什麼時候用？

- 適合：
  - 想快速把一個傳統網站或 API 架上 AWS，又不想學太多基礎設施細節。
  - 小團隊、學習用、原型專案。
  - 應用程式是常見的語言框架，或已經包成 Docker。
- 不適合 / 有更好的選擇：
  - 需要非常細緻控制網路與架構 → 直接用 EC2 + ALB + Auto Scaling，或用 CloudFormation / CDK 描述整套架構。
  - 已經容器化、想要更現代的做法 → 考慮 ECS（含 Fargate）或其他容器服務。
  - 純前端靜態網站 → 用 S3 + CloudFront 或 Amplify Hosting 更簡單便宜。
  - 流量很低、不想有機器一直開著 → 可以考慮 Lambda 這類無伺服器方案。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| PaaS | 平台即服務 | 你只管程式，底下的伺服器平台由服務商處理 |
| Application | 應用程式 | EB 裡的一個專案容器，底下可以有多個環境 |
| Environment | 環境 | 一套實際在跑的資源，例如「測試環境」「正式環境」 |
| Platform | 平台 | 語言與執行環境的組合，例如「Python 3.x on Amazon Linux」 |
| Deployment policy | 部署策略 | 新版本怎麼換上去：一次全部、分批、或另開一組再切換 |
| Health check | 健康檢查 | EB 定期檢查機器和程式是否正常 |
| ebextensions | EB 擴充設定 | 放在程式碼裡 `.ebextensions` 資料夾的設定檔，用來客製化環境 |
| Managed platform updates | 受管平台更新 | 讓 EB 在指定的維護時段自動更新作業系統與平台 |
| EB CLI | EB 命令列工具 | 在自己電腦上用指令（`eb ...`）操作 EB 的工具 |

## 實用技巧

- **開發階段想加快部署：** 正式上線前或在開發環境，可以暫時關掉健康檢查，並把「部署策略（Deployment policy）」設成 `All at once`（一次全部更新）。這樣部署最快，但更新期間服務會短暫中斷，**正式環境不要這樣做**。
- **重複使用設定：** 如果有一份設定想套用到多個 EB 應用程式，可以用 `eb config save --cfg myEBConfig` 把目前的設定存起來，之後再套用。
- **自己加警報：** EB 預設**沒有設定任何警報（alarm）**。你在乎的指標（例如 CPU 過高、錯誤數變多），要自己到 CloudWatch 加警報。
- **開啟自動平台更新：** EB 預設**不會**開啟[受管平台更新](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/environment-platform-update-managed.html)。建議在設定中打開，讓 EB 在你指定的維護時段自動套用安全性更新。

## 常見陷阱與限制

- 🔸 **不要手動改機器上的 Apache / nginx 設定檔：** 每次部署都會被覆蓋掉。要改設定，請寫在程式碼裡（原文建議用 [ebextensions](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/ebextensions.html)；新平台另有 `.platform` 資料夾的做法，見下方變化）。
- 🔸 **環境建立後不能改 `Name` 標籤：** 名稱要一開始就想好。
- 🔸 **被「隔離」的機器還是會被部署：** 如果某些機器多次部署失敗，EB 有時會把它們隔離（quarantine），但之後的部署**仍然會**部署到這些機器上。要避免，就得把那些機器終止掉，或修好根本問題。
- 🔸 **上傳檔案大小預設約 10 MB：** 多數預設設定下，上傳檔案被限制在約 10 MB 左右，要改就得調整 [nginx 設定](https://stackoverflow.com/questions/18908426/increasing-client-max-body-size-in-nginx-conf-on-aws-elastic-beanstalk)（`client_max_body_size`）。
- 🔸 **本機存的設定不會自動同步：** 如果你改了本機 `.elasticbeanstalk/saved_configs/` 裡的檔案，它不會自動跟 EB 上的環境設定同步，要手動抓下來、再存回去才會生效。
- 🔸 **刪除環境會刪掉它建立的資源（補充）：** 如果你讓 EB 幫你建資料庫（RDS），刪掉環境時資料庫可能一起被刪。正式環境的資料庫建議另外自己建立，再讓 EB 連過去。

## 這幾年的變化

- **平台換成 Amazon Linux 2 / Amazon Linux 2023：** 原文時代的平台多建立在舊的 Amazon Linux（AMI）上，那一代已停止支援。現在新平台建立在 Amazon Linux 2 或 Amazon Linux 2023 上，各語言平台版本也有自己的退役時間表，請以官方「平台支援時程」為準。
- **改 nginx 設定的方式變了：** 在 Amazon Linux 2 以後的平台，官方建議把 nginx 設定放在程式碼的 `.platform/nginx/` 資料夾，並用 `.platform/hooks/` 放部署時要執行的腳本。原文的 ebextensions 仍可用來設定其他選項，但 nginx 相關做法要看新文件。
- **部署方式更多元：** 現在除了 `All at once`、`Rolling` 之外，還有 `Immutable`（另開一組新機器、確認沒問題才換）和流量分割（Traffic splitting，先導一部分流量到新版本測試）等部署策略。
- **服務仍在維護，但新專案常有其他選擇：** EB 仍然可以使用，但新的容器化專案常會改用 ECS / Fargate 等服務。學習時可以把 EB 當成「快速體驗 AWS 架站」的入門工具。

## 小測驗

<details>
<summary>Q1. 使用 Elastic Beanstalk 要不要另外付錢？</summary>

EB 本身免費，但它替你建立的 EC2、負載平衡器、儲存等資源都要照一般價格付費。所以練習完記得把環境終止掉，避免一直被收費。

</details>

<details>
<summary>Q2. 我直接 SSH 進 EB 的機器改了 nginx 設定，為什麼下次部署後又變回原樣？</summary>

因為 EB 每次部署都會重新產生這些設定檔，手動修改會被覆蓋。正確做法是把設定寫進程式碼裡（ebextensions，或新平台的 `.platform/nginx/` 資料夾），讓每次部署都自動套用。

</details>

<details>
<summary>Q3. EB 預設會在 CPU 飆高時發警報通知我嗎？</summary>

不會。EB 預設沒有任何警報，你需要自己在 CloudWatch 針對想監控的指標建立警報。

</details>

## 延伸閱讀

- [原文英文段落：Elastic Beanstalk](https://github.com/open-guides/og-aws#elastic-beanstalk)
- [Elastic Beanstalk 開發人員指南](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/Welcome.html)
- [使用 .ebextensions 進行進階設定](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/ebextensions.html)
- [Elastic Beanstalk 常見問題](https://aws.amazon.com/elasticbeanstalk/faqs/)
