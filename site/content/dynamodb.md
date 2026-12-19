# DynamoDB：AWS 自家的 NoSQL 資料庫

> **一句話：** DynamoDB 是 AWS 自己開發、不用管伺服器的「超大型鍵值資料庫」，再多的資料和流量都能撐，但用法和傳統 SQL 資料庫很不一樣。

## 這是什麼？

DynamoDB 是一種 [NoSQL](https://en.wikipedia.org/wiki/NoSQL) 資料庫，重點是**速度快、彈性大、可以無限擴充**。

傳統的關聯式資料庫（例如 MySQL）用很多張表格，靠 SQL 把表格「關聯」起來查詢。DynamoDB 不一樣：你主要是用「鍵（Key）」直接拿資料，像查字典一樣，給一個字就馬上翻到那一頁。它不擅長複雜的交叉查詢，但在「依鍵快速存取」這件事上，不管資料量多大都能維持穩定的速度。

你不用開機器、不用裝軟體、不用升級版本，建一張表就能用。費用依「讀寫流量（吞吐量）」和「儲存空間」計算。

**生活比喻：** DynamoDB 像是一整面「超大置物櫃牆」。每個格子有編號（主鍵），你報出編號就能立刻拿到東西，不管櫃子有幾百萬格都一樣快。但如果你問「幫我找出所有放紅色東西的格子」，它就很吃力了——除非你事先做好「紅色物品索引表」（次要索引）。

## 什麼時候用？

- 適合：
  - 存取模式很清楚、主要靠「鍵」查資料，例如使用者資料、購物車、遊戲分數、裝置狀態。
  - 流量很大或忽高忽低，需要自動擴充。
  - 搭配 Lambda 等無伺服器架構，不想管任何資料庫伺服器。
- 不適合 / 有更好的選擇：
  - 需要複雜查詢、多表 JOIN、臨時報表分析 → 用 RDS / Aurora 這類關聯式資料庫，或把資料匯到分析服務。
  - 很在意「之後能換到別家雲端」→ DynamoDB 是 AWS 專屬，搬走很費工（見下方「替代方案與綁定」）。
  - 單筆資料很大（超過 400 KB）→ 大檔案放 S3，DynamoDB 只存網址。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Table | 資料表 | 存放資料的地方 |
| Item | 項目 | 一筆資料，類似表格的一列 |
| Attribute | 屬性 | 項目裡的欄位 |
| Primary Key | 主鍵 | 用來找到每筆資料的唯一編號 |
| Partition Key（Hash Key） | 分割區索引鍵 | 主鍵的第一部分，決定資料存在哪個分割區 |
| Sort Key（Range Key） | 排序索引鍵 | 主鍵的第二部分（可選），同一個分割區鍵下的資料依它排序 |
| Secondary Index | 次要索引 | 讓你用主鍵以外的欄位來查資料 |
| GSI / LSI | 全域 / 本機次要索引 | 兩種次要索引，GSI 較常用、較彈性 |
| Partition | 分割區 | DynamoDB 在背後把資料切成很多塊分散存放 |
| Throughput（RCU / WCU） | 吞吐量（讀取 / 寫入容量單位） | 每秒能處理多少讀寫，影響費用 |
| Hot Partition | 熱分割區 | 流量集中在少數鍵上，導致某塊分割區過載 |
| DynamoDB Streams | 變更串流 | 依序記錄資料表的每一筆變更 |
| Global Tables | 全域資料表 | 資料自動同步到多個區域 |

## 兩種容量模式（補充）

DynamoDB 的費用和「讀寫容量」怎麼設定有關，現在有兩種模式可選：

| 比較 | 佈建容量（Provisioned） | 隨需容量（On-Demand） |
|---|---|---|
| 怎麼設定 | 事先指定每秒讀寫多少（RCU / WCU），可搭配自動調整 | 不用設定，用多少算多少 |
| 適合 | 流量穩定、可預測 | 流量難預測、新服務、偶爾才用 |
| 超過設定時 | 請求可能被限流（throttling） | 自動吸收（仍有上限，請以官方文件為準） |
| 成本 | 流量穩定時通常較便宜 | 不用估算，免浪費閒置容量 |

**新手建議：** 自學或小專案直接選「隨需容量」，最不容易踩雷，也不會為閒置容量付錢。

## 替代方案與綁定

- ⛓ **DynamoDB 是 AWS 專屬產品：** 不像很多 AWS 服務背後是開源軟體，DynamoDB 沒有「介面完全相容」的開源版本。如果你的程式深度依賴它的 API 和功能，日後要換掉會很費工。
- **最常見的替代品是 [Cassandra](http://cassandra.apache.org/)**，一套開源的分散式 NoSQL 資料庫。

## 實用技巧

- **有本機版可以開發測試：** AWS 提供[本機版 DynamoDB（DynamoDB Local）](https://aws.amazon.com/blogs/aws/dynamodb-local-for-desktop-development/)，可以在自己電腦上測試，不用連到真的 AWS、也不會產生費用。
- **用 DynamoDB Streams 追蹤變更：** [DynamoDB Streams](http://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Streams.html) 會依序提供資料表的變更紀錄，可用來複製資料、備份，或觸發後續動作（例如資料一變就呼叫 Lambda 寄通知）。
- **可以當簡單的鎖（Lock）服務：** 多個程式要搶同一個資源時，可以用 DynamoDB 的條件寫入[實作簡單的鎖](https://gist.github.com/ryandotsmith/c95fd21fab91b0823328)。
- **主鍵與索引：** 主鍵可以只有一個屬性（只有分割區鍵），也可以是「分割區鍵 + 排序鍵」的組合。想用非主鍵的欄位查詢，就要建立[次要索引](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/SecondaryIndexes.html)。
- **資料型別：** 原文說支援三種基本[資料型別](http://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBMapper.DataTypes.html)——**數字**、**字串**、**二進位**，每種都有單值和集合版本，也支援 [JSON 文件](https://aws.amazon.com/blogs/aws/dynamodb-update-json-and-more/)。（補充：現在還有布林值、空值、清單 List、對應 Map 等型別。）
- **全域資料表與備份：** 從 2017 年底開始支援[全域資料表](https://aws.amazon.com/dynamodb/global-tables/)（多區域同步）和[備份／還原](https://aws.amazon.com/dynamodb/backup-restore/)。
- （補充）**先想好「怎麼查」再設計表：** DynamoDB 的設計重點是存取模式。先列出程式需要哪些查詢，再決定主鍵和索引，不要照搬關聯式資料庫的表格設計。

## 常見陷阱與限制

- ⚠️ **大量匯入資料不方便，還可能留下後遺症（原文時期）：** 原文說 DynamoDB 沒有簡單的批次匯入方式（當時只能透過 [Data Pipeline](http://docs.aws.amazon.com/datapipeline/latest/DeveloperGuide/dp-importexport-ddb-part1.html)），只能用一般 API 一筆一筆寫。大家常會暫時把寫入容量調很高來加速匯入，但這會[造成問題](http://docs.aws.amazon.com/amazondynamodb/latest/developerguide/GuidelinesForTables.html#GuidelinesForTables.AvoidExcessivePTIncreases)：
  - 調高容量時，DynamoDB 可能把資料表**拆成更多分割區，而且拆了就合不回去**。
  - 之後把容量調低，總容量會平均分給這些分割區，**每個分割區分到的容量變少**。
  - 結果是：某個鍵流量稍微集中，就容易把單一分割區塞爆（熱分割區）。
  - 現在已有「從 S3 匯入」功能和自適應容量，這問題已大幅改善，見「這幾年的變化」。
- 🔸 **確認資源限制符合需求：** 先看清楚 [DynamoDB 的各種限制](http://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Limits.html#limits-data-types)。例如**單一項目最大 400 KB**。更大的資料應放在 S3，DynamoDB 裡只存它的網址。
- 🔸 **時間序列資料不好處理：** 像「每分鐘一筆的感測器資料」這種時間序列資料，在 DynamoDB 裡容易造成流量集中。一個可能的做法是搭配全域次要索引，並把時間戳記做降頻處理，詳見[這篇 AWS 文章](https://blogs.aws.amazon.com/bigdata/post/Tx3KPZDXIBJEQ4B/Scaling-Writes-on-Amazon-DynamoDB-Tables-with-Global-Secondary-Indexes)。
- 🔸 **權限設定別漏了索引：** 設定[細緻的存取權限政策](http://docs.aws.amazon.com/amazondynamodb/latest/developerguide/specifying-conditions.html)時，記得把資料表的次要索引也寫進政策裡，否則透過索引查詢會被拒絕。

## 這幾年的變化

- **隨需容量模式（On-Demand，2018）：** 原文說費用依「吞吐量 + 儲存」計算，當時主要要事先設定讀寫容量。現在可以選「隨需模式」，用多少付多少，不用預估流量。2024 年底 AWS 還把隨需模式的價格大幅調降，很多情境下變成預設的好選擇。
- **自適應容量（Adaptive Capacity）：** DynamoDB 現在會自動把容量調配給比較忙的分割區，原文提到的「熱分割區」和「拆分後容量變少」問題已大幅減輕（但設計主鍵時仍要盡量讓流量分散）。
- **從 S3 匯入 / 匯出到 S3：** 原文說大量匯入只能靠 Data Pipeline 或一筆一筆寫。現在可以直接從 S3 匯入 CSV、JSON 等格式建立新表，也能把資料表匯出到 S3 做分析。Data Pipeline 本身則已進入維護模式、不接受新客戶。
- **交易（Transactions，2018）：** 現在支援多筆資料一起成功或一起失敗的交易。
- **存留時間（TTL）：** 可以設定項目到期後自動刪除，不額外收費，適合存暫時性資料。
- **時間點還原（PITR）：** 可以把資料表還原到過去一段時間內的任一秒。
- **DynamoDB Accelerator（DAX）：** 專用的記憶體快取，讓讀取從毫秒級降到微秒級。
- **PartiQL：** 可以用類似 SQL 的語法操作 DynamoDB（但底層限制不變，不是真的變成關聯式資料庫）。
- **全域資料表新版：** 現在的全域資料表比 2017 年版本更容易設定與管理。
- 價格與限制常有調整，請以 AWS 官方文件為準。

## 小測驗

<details>
<summary>Q1. DynamoDB 單一項目最大可以多大？如果要存一張 5 MB 的圖片怎麼辦？</summary>

單一項目最大 400 KB。5 MB 的圖片應該存到 S3，DynamoDB 裡只存那張圖片在 S3 的網址（或物件鍵）。

</details>

<details>
<summary>Q2. 為什麼說 DynamoDB 有「廠商綁定（lock-in）」的風險？</summary>

因為 DynamoDB 是 AWS 專屬產品，沒有介面完全相容的開源版本可以直接替換。程式如果深度依賴它的 API 和功能，日後想搬到別的平台（例如改用 Cassandra）需要大幅改寫。

</details>

<details>
<summary>Q3. 想用「Email」查使用者，但主鍵是「使用者 ID」，該怎麼辦？</summary>

建立一個以 Email 為鍵的次要索引（通常是全域次要索引 GSI），就能用 Email 查詢。另外要記得：如果有設定細緻的存取權限政策，也要把這個索引加進政策裡。

</details>

## 延伸閱讀

- [原文英文段落：DynamoDB](https://github.com/open-guides/og-aws#dynamodb)
- [DynamoDB 開發人員指南](http://docs.aws.amazon.com/amazondynamodb/latest/developerguide/)
- [DynamoDB 常見問題（FAQ）](https://aws.amazon.com/dynamodb/faqs/)
- [DynamoDB 價格](https://aws.amazon.com/dynamodb/pricing/)
