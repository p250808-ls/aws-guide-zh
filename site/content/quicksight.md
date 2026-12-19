# QuickSight：在雲端做報表和儀表板的商業智慧工具

> **一句話：** QuickSight 是 AWS 的商業智慧（BI）工具，讓你把資料接進來，用拖拉的方式做出圖表和儀表板，分享給同事看。

## 這是什麼？

QuickSight 是一個在瀏覽器裡使用的報表與資料視覺化服務，屬於「商業智慧（Business Intelligence, BI）」工具，跟 Tableau、Power BI 是同一類。你把資料來源（例如 S3 裡的檔案、RDS 資料庫、Redshift、Athena 查詢結果）接上去，就能用滑鼠拖拉做出長條圖、折線圖、地圖、表格，再組成儀表板分享給別人。

**生活比喻：** 資料庫像是一大本密密麻麻的帳本，QuickSight 就像一位會畫圖的會計助理：你說「我想看每個月各分店的營業額」，他就把帳本整理成一張清楚的圖表貼在公布欄（儀表板）上，大家打開就看得到，資料更新時圖也跟著更新。

原文對 QuickSight 只有基本連結和兩點陷阱，下面補充一些入門必懂的觀念。

## 什麼時候用？

- 適合：
  - 資料已經放在 AWS（S3、Athena、Redshift、RDS 等），想直接做報表。
  - 想把儀表板分享給很多「只看不改」的同事或客戶。
  - 想把圖表嵌入（embed）到自己的網站或系統裡。
- 不適合 / 有更好的選擇：
  - 只是自己做幾張簡單圖表 → Excel、Google 試算表可能更快。
  - 公司已經全面使用 Power BI 或 Tableau → 不一定要換。
  - 要即時監控伺服器 CPU、錯誤數 → 用 CloudWatch 儀表板或 Grafana 比較合適。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| BI (Business Intelligence) | 商業智慧 | 把公司資料整理成報表、圖表，幫助做決策 |
| Data source | 資料來源 | 資料從哪裡來，例如 S3、Athena、RDS |
| Dataset | 資料集 | 從資料來源整理出來、準備拿來畫圖的資料 |
| Analysis | 分析 | 你編輯圖表的工作區 |
| Dashboard | 儀表板 | 發布出去給別人看的唯讀版本 |
| SPICE | SPICE 記憶體引擎 | QuickSight 內建的高速記憶體資料儲存，把資料載入後查詢更快 |
| Author / Reader | 作者 / 讀者 | 作者可以建立和編輯，讀者只能看；計費方式不同 |
| Service role | 服務角色 | QuickSight 用來存取你其他 AWS 資源的 IAM 角色 |
| Glue Data Catalog | Glue 資料目錄 | 記錄資料表欄位結構的地方，Athena 會用到 |

## 實用技巧

原文沒有這部分，以下為補充重點：

- **先從 Athena + S3 開始練習（補充）：** 把 CSV 檔放在 S3，用 Athena 建資料表，再讓 QuickSight 連 Athena，是在 AWS 上做報表最常見、成本也低的入門組合。
- **善用 SPICE 加速（補充）：** 把資料匯入 SPICE 後，圖表操作會比每次直接查資料庫快很多，也能減少對資料庫的負擔。可以設定排程定期重新整理資料。
- **注意權限設定（補充）：** QuickSight 要讀 S3 或 Athena 時，需要在 QuickSight 的管理設定裡勾選允許存取哪些資源，否則會出現權限錯誤。

## 常見陷阱與限制

- ⚠️ **預設讀不到使用 Glue Schema Registry 結構定義的資料表：** 如果你的資料表連結到 AWS Glue Schema Registry 裡的結構定義（schema），QuickSight 一開始會讀不到。原因是 QuickSight 自動建立的 IAM 角色 `aws-quicksight-service-role-v0` 沒有足夠權限。你**不能**改用別的角色，但**可以**替這個角色加上權限。遇到時的錯誤訊息是 `SQL_EXCEPTION`，細節類似 `SYNTAX_ERROR: line 2:8: Column 'columnname' cannot be resolved`，其中 `columnname` 會是資料表的第一個欄位名稱。看到這個錯誤，先懷疑權限問題，而不是 SQL 寫錯。
- 🔸 **論壇與區域限制（原文時代）：** 原文說只有在美國東部（維吉尼亞北部）區域建立的 QuickSight 帳號，才能使用 QuickSight 的論壇 / 社群；而且每個 AWS 帳號只能在一個區域建立 QuickSight 帳號。
- 🔸 **計費方式要先看懂（補充）：** QuickSight 依「使用者」計費，作者和讀者價格不同，另外 SPICE 容量超過免費額度也要付費。練習完若不再使用，記得到設定裡取消訂閱，避免持續收費。實際價格請以 [官方價格頁](https://aws.amazon.com/quicksight/pricing/) 為準。

## 這幾年的變化

- **加入生成式 AI 功能：** 原文時代沒有這些功能。現在 QuickSight 整合了 Amazon Q（生成式 AI），可以用自然語言提問（例如「上個月哪個產品賣最好？」）自動產生圖表，或協助撰寫資料摘要。
- **品牌整合到 Amazon Quick Suite：** AWS 在 2025 年推出 Amazon Quick Suite，把 QuickSight 的 BI 功能納入其中。介面與名稱可能跟舊教學不同，請以 AWS 官方文件為準。
- **社群已開放：** 原文說的「只有特定區域帳號才能進論壇」，現在 QuickSight 有公開的社群網站，一般使用者都能瀏覽和發問。
- **區域限制的說法要更新：** 原文說每個 AWS 帳號只能在一個區域有 QuickSight 帳號。現在仍是一個帳號一份 QuickSight 訂閱、有一個「主要區域（identity region）」，但可以在其他支援的區域使用並存放 SPICE 資料。細節請以官方文件為準。
- **更多計費選項：** 讀者改有依使用量計費（按工作階段）等選項，也有嵌入式分析的計費方案，價格持續調整。

## 小測驗

<details>
<summary>Q1. QuickSight 是做什麼用的？跟 CloudWatch 儀表板有什麼不同？</summary>

QuickSight 是商業智慧工具，用來把業務資料（銷售、使用者行為等）做成報表和儀表板，給同事或主管看。CloudWatch 儀表板則主要用來監控 AWS 資源的運作狀況（CPU、錯誤數等），偏向技術維運。

</details>

<details>
<summary>Q2. QuickSight 讀 Athena 資料表時出現 `SQL_EXCEPTION`，說第一個欄位 cannot be resolved，最可能是什麼原因？</summary>

如果資料表使用 AWS Glue Schema Registry 的結構定義，最可能是 QuickSight 的服務角色 `aws-quicksight-service-role-v0` 權限不足。解法是替這個角色加上需要的權限（不能換成別的角色）。

</details>

<details>
<summary>Q3. SPICE 是什麼？為什麼要用它？</summary>

SPICE 是 QuickSight 內建的記憶體資料引擎。把資料匯入 SPICE 後，做圖表、篩選時速度更快，也不用每次都去查原本的資料庫，可以減輕資料庫負擔。超過免費容量要另外付費。

</details>

## 延伸閱讀

- [原文英文段落：Quicksight](https://github.com/open-guides/og-aws#quicksight)
- [Amazon QuickSight 使用者指南](https://docs.aws.amazon.com/quicksight/latest/user/welcome.html)
- [QuickSight 價格](https://aws.amazon.com/quicksight/pricing/)
