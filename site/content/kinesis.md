# Kinesis：即時資料串流（Data Streams 與 Data Firehose）

> **一句話：** Kinesis 是一條「資料輸送帶」，可以源源不絕地接收大量即時資料（例如點擊紀錄、感測器數值），再交給其他程式或服務處理。

## 這是什麼？

原文分成兩個服務來講，本章合在一起介紹：

| 原文名稱 | 現在的名稱 | 一句話 |
|---|---|---|
| Kinesis Streams（更早只叫 Kinesis） | **Amazon Kinesis Data Streams** | 高吞吐量的資料串流，要自己寫程式來讀 |
| Kinesis Firehose | **Amazon Data Firehose**（2024 年改名） | 幾乎不用寫程式，自動把資料送到 S3、Redshift 等目的地 |

### 生活比喻：迴轉壽司

- **Kinesis Data Streams** 像迴轉壽司的輸送帶：師傅（資料來源）不斷把壽司（資料）放上去，客人（消費者程式）各自從輸送帶上拿。壽司會在輸送帶上保留一段時間，不同客人都可以拿到同一盤（多個程式讀同一份資料）。輸送帶可以加寬（增加分片）。
- **Data Firehose** 像「外送打包服務」：壽司做好後自動裝盒、累積一定數量就送到指定地點（S3、Redshift 等），你不用自己去拿。

### Kinesis Data Streams 的重點

- 用來**接收高吞吐量的資料串流**，讓其他 AWS 服務立即或稍後處理。
- 串流由**分片（Shard）**組成。原文說每個分片提供：
  - 寫入：每秒 1 MB
  - 讀取：每秒 2 MB，最多每秒 5 次讀取
- 分片數量可以用程式依各種指標增加或減少。
- 每筆資料進來時都會拿到一個唯一的**序號（Sequence Number）**，串流中的資料按序號排列，所以**時間順序會被保留**（在同一個分片內）。
- 官方的[重要名詞說明頁](http://docs.aws.amazon.com/streams/latest/dev/key-concepts.html)整理了 Kinesis 的主要概念。

## 什麼時候用？

- 適合：
  - 網站點擊紀錄、App 事件紀錄，需要即時收集與分析。
  - IoT 感測器持續傳回大量數據。
  - 系統紀錄檔（log）集中收集。
  - 想把即時資料自動存到 S3 或 Redshift（用 Firehose 最省事）。
- 不適合 / 有更好的選擇：
  - 只是要在兩個程式之間傳「工作訊息」，每則處理一次就好：用 **SQS**（訊息佇列）比較簡單。（補充）
  - 已經大量使用 **Apache Kafka**：原文說 Kinesis 最常被拿來和 Kafka 比較。你可以在 EC2 上自己架 Kafka，但要自己維護 Zookeeper 和 Kafka broker 的高可用性。現在 AWS 也有代管的 Kafka 服務 **Amazon MSK**。（MSK 為補充）
  - ⚠️ **被綁住的程度**：Kinesis 使用 AWS 專屬的 API，將來要搬走會有成本，選用前要有心理準備。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Stream | 串流 | 一條持續流動的資料輸送帶 |
| Shard | 分片 | 串流的「車道」，車道越多容量越大 |
| Record | 資料紀錄 | 放進串流的一筆資料 |
| Sequence Number | 序號 | 每筆資料進入時拿到的唯一編號，用來排序 |
| Partition Key | 分區鍵 | 決定資料要進哪個分片，同一個鍵會進同一個分片（補充） |
| Producer | 生產者 | 把資料放進串流的程式或裝置 |
| Consumer | 消費者 | 從串流讀取資料的程式 |
| KCL (Kinesis Client Library) | Kinesis 用戶端函式庫 | 幫你寫消費者程式的工具包 |
| Retention Period | 保留期間 | 資料在串流裡可以保存多久（補充） |
| Delivery Stream | 傳送串流 | Firehose 中，負責把資料送到目的地的設定 |
| At least once | 至少一次 | 每筆資料保證被處理，但可能被處理不只一次 |

## 實用技巧

### Kinesis Data Streams

- **用 KCL 寫消費者程式**：[KCL（Kinesis Client Library）](https://docs.aws.amazon.com/streams/latest/dev/developing-consumers-with-kcl.html) 提供 Java、Node.js、Python、Ruby、.NET 的程式骨架。你只要：
  1. 提供設定檔，指向正確的串流。
  2. 在骨架裡填寫三個函式：初始化消費者、處理資料、關閉消費者。
- **KCL 用 DynamoDB 記錄進度**：KCL 會用一張 DynamoDB 表記錄「哪些資料已經處理過」，確保每筆資料**至少被處理一次（at least once）**。
  - ⚠️ 這代表**同一筆資料可能被處理兩次**，你的程式要能處理重複資料（例如重複寫入時不會出錯）。
- **KCL 自動分配工作**：KCL 也用 DynamoDB 追蹤其他 KCL「工作者（worker）」，並自動把分片盡量平均分給所有工作者。
- **依需求調整分片數**：原文提到，好的 Kinesis 應用程式會依所需容量自動增減分片數量（Kafka 沒有直接對應的做法）。

### Data Firehose

- 原文沒有 Firehose 的 Tips，以下為補充：
- （補充）**最簡單的入門方式**：想把即時資料存進 S3，用 Firehose 幾乎不用寫程式，設定來源和目的地即可。
- （補充）**會先累積再送出**：Firehose 會依「累積大小」或「時間間隔」打包資料再送出，所以資料到達目的地會有一點延遲（通常是幾十秒到幾分鐘等級，可設定），不是逐筆即時。
- （補充）**可以順便轉換格式**：可以搭配 Lambda 處理資料，或把資料轉成 Parquet 等適合分析的格式。

## 常見陷阱與限制

### Kinesis Data Streams

- 🔸 **每個分片每秒只能讀 5 次**：原文時代，每個分片只允許[每秒 5 次讀取](http://docs.aws.amazon.com/streams/latest/dev/service-sizes-and-limits.html)。每個消費者程式都要去「每一個分片」檢查新資料，所以不管分片有多少，整條串流能同時服務的消費者程式數量是有上限的。
  - 例：有 5 個消費者程式讀同一條串流，每個程式每秒都要輪詢每個分片一次，就剛好用完每分片每秒 5 次的額度，所以延遲無法低於 1 秒。
  - [這篇文章](https://brandur.org/kinesis-in-production)進一步討論了 Kinesis 在正式環境的效能與限制。
  - 這個限制現在有解法，見「這幾年的變化」的「增強型扇出」。
- ⚠️ **不在免費方案內，用完記得刪除**：Kinesis Data Streams **不包含在免費方案中**。如果你用個人帳號練習，結束後一定要刪除串流，不然會持續收費（原文說每個分片每月約 11 美元，現在價格請以官方價目表為準）。

### Data Firehose

- 🔸 **送到 Elasticsearch 時不能有 `_id` 欄位**：原文提到，Firehose 送資料到 Elasticsearch 時，JSON 文件裡如果有 `_id` 屬性，Firehose 不會傳送，**而且不會記錄任何錯誤**，資料就這樣默默不見了。（Elasticsearch 服務現已改名為 OpenSearch Service，此行為是否仍相同請以官方文件為準。）

## 這幾年的變化

- **改名**：
  - 原文說 Kinesis Streams → 現在叫 **Amazon Kinesis Data Streams**。
  - 原文說 Kinesis Firehose → 先改名 Kinesis Data Firehose，2024 年再改名為 **Amazon Data Firehose**。
  - 原文提到的 Kinesis Analytics → 現在是 **Amazon Managed Service for Apache Flink**（2023 年改名）。
  - Amazon Elasticsearch Service → 2021 年改名為 **Amazon OpenSearch Service**。
- **隨需容量模式（On-Demand）**：原文說要自己增減分片。2021 年起有「隨需模式」，Kinesis 會依流量自動調整容量，不用自己管分片數（價格計算方式不同，請以官方價目表為準）。
- **增強型扇出（Enhanced Fan-Out）**：2018 年推出，讓每個註冊的消費者在每個分片都有自己專屬的每秒 2 MB 讀取量，資料用「推送」方式送過來，不再受原文「每分片每秒 5 次讀取」的共用限制，延遲也更低（需額外付費）。
- **保留期間更長**：原文時代資料預設只保留 24 小時；現在可以延長，最長可達 365 天（延長需額外付費）。
- **Kafka 的代管選擇**：原文說要用 Kafka 得自己在 EC2 架設，現在有 **Amazon MSK**（Managed Streaming for Apache Kafka，2019 年推出）可以選。
- **Firehose 目的地變多**：除了 S3、Redshift、OpenSearch，現在也能送到 Splunk、自訂 HTTP 端點，以及 Snowflake、Apache Iceberg 資料表等（完整清單請以官方文件為準）。

## 小測驗

<details>
<summary>Q1. KCL 保證每筆資料「至少處理一次」，這對你寫程式有什麼影響？</summary>

代表同一筆資料**可能被處理兩次以上**。你的程式要能安全地處理重複資料，例如用唯一編號判斷「這筆已經處理過了」，避免重複扣款、重複寄信等問題。

</details>

<details>
<summary>Q2. 你只是想把網站的點擊紀錄自動存到 S3 給之後分析，不想寫太多程式，應該選 Kinesis Data Streams 還是 Data Firehose？</summary>

選 **Amazon Data Firehose**。它會自動把資料累積、打包後送到 S3，幾乎不用寫程式。Kinesis Data Streams 比較彈性，但要自己寫消費者程式來讀取資料。

</details>

<details>
<summary>Q3. 為什麼用個人帳號練習 Kinesis Data Streams 後，一定要記得刪除串流？</summary>

因為 Kinesis Data Streams **不在免費方案內**，串流只要存在就會按分片（或隨需模式的用量）持續收費。忘記刪除，帳單會一直累積。

</details>

## 延伸閱讀

- [原文英文段落：Kinesis Streams](https://github.com/open-guides/og-aws#kinesis-streams)
- [原文英文段落：Kinesis Firehose](https://github.com/open-guides/og-aws#kinesis-firehose)
- [Kinesis Data Streams 開發者指南（官方）](https://docs.aws.amazon.com/streams/latest/dev/introduction.html)
- [Kinesis Data Streams 重要名詞（官方）](http://docs.aws.amazon.com/streams/latest/dev/key-concepts.html)
- [Amazon Data Firehose 首頁（官方）](https://aws.amazon.com/firehose/)
