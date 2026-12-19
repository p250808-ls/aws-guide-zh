# ElastiCache：AWS 代管的記憶體快取

> **一句話：** ElastiCache 是 AWS 幫你顧好的「超快記憶體暫存區」，把常用或算過的結果先放著，下次直接拿，不用重算、不用一直查資料庫。

## 這是什麼？

ElastiCache 是 AWS 的代管「記憶體內快取（in-memory cache）」服務。資料放在記憶體（RAM）裡，讀寫速度比硬碟上的資料庫快非常多。

它支援兩種開源的快取軟體，並且用它們原本的連線方式（API）提供服務：

- [Memcached](https://memcached.org)：簡單的「鍵值（key/value）」快取。
- [Redis](https://redis.io)：除了鍵值，還支援清單、集合、排序集合等複雜資料結構。

最大的好處是：快取機器的安裝、修補、調校都由 AWS 處理。你只要開一個叢集，把連線端點（Endpoint）設定到程式裡就能用。

**生活比喻：** 資料庫像是「圖書館的書庫」，要找一本書得走進去翻；ElastiCache 像是「櫃台旁邊的熱門書架」，大家常借的書先放在手邊，拿取超快。但熱門書架空間小，而且關燈（重開機）可能就清空了，所以只放「可以重新取得」的東西。

## 什麼時候用？

- 適合：
  - 同一個查詢結果被大量重複讀取（例如首頁熱門文章、商品資訊）。
  - 計算成本高、但結果可以重複使用的資料。
  - 存放使用者登入狀態（Session）、排行榜、計數器等（Redis 特別適合）。
  - 想減輕資料庫負擔、加快網站回應速度。
- 不適合 / 有更好的選擇：
  - 需要永久保存、不能遺失的資料 → 用資料庫（RDS、DynamoDB）。
  - 想要「Redis 介面 + 資料持久保存」當主要資料庫 → 考慮 Amazon MemoryDB（見「這幾年的變化」）。
  - 只是 DynamoDB 讀取想加速 → 可考慮專用的 DynamoDB Accelerator（DAX）。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Cache | 快取 | 把常用資料暫存在快速的地方，減少重複查詢或計算 |
| In-memory | 記憶體內 | 資料放在 RAM，不是硬碟，所以非常快 |
| Engine | 引擎 | 選用的快取軟體：Memcached、Redis（現在還有 Valkey） |
| Node | 節點 | 一台快取機器 |
| Cluster | 叢集 | 多個節點組成的一組快取 |
| Endpoint | 連線端點 | 程式連線快取用的網址 |
| Node Type | 節點類型 | 機器規格，決定記憶體大小與效能 |
| Auto Discovery | 自動探索 | Memcached 用戶端自動得知叢集裡有哪些節點的功能 |
| Replication | 複寫 | Redis 可以有主節點與複本節點，提高可用性 |

## 實用技巧

- **仔細選擇引擎、叢集設定和機器規格：** 依照你的程式需求選[引擎](https://docs.aws.amazon.com/AmazonElastiCache/latest/red-ug/SelectEngine.html)、叢集架構和[節點類型](http://docs.aws.amazon.com/AmazonElastiCache/latest/UserGuide/CacheNodes.SelectSize.html)。官方文件詳細比較了各引擎的優缺點和限制。簡單來說：
  - **Redis**：適合存比較複雜的資料結構，功能多（例如持久化、複寫、發布訂閱）。
  - **Memcached**：單純的鍵值快取。因為簡單，速度可能稍快一點，也容易水平擴充（加節點）。
- **Memcached 可用 AWS 加強版 SDK 做自動探索：** AWS 針對某些程式語言提供加強版用戶端，支援[自動探索（Auto Discovery）](https://docs.aws.amazon.com/AmazonElastiCache/latest/mem-ug/AutoDiscovery.html)。一般的 Memcached 用戶端沒有這個功能，加減節點時就得手動改設定。
- （補充）**快取資料要設過期時間（TTL）：** 讓舊資料自動過期，避免使用者一直看到過時的內容。
- （補充）**別把快取放到公開網路：** 快取叢集應放在 VPC 內，只讓應用程式的伺服器連線，並視需要開啟傳輸加密與驗證。

## 兩種常見的快取用法（補充）

原文沒有提到快取策略，以下是最常見的兩種，幫助你理解 ElastiCache 在程式裡怎麼用：

1. **延遲載入（Lazy Loading / Cache-Aside）：**
   - 程式先問快取「有沒有這筆資料？」
   - 有（命中，cache hit）→ 直接回傳，很快。
   - 沒有（未命中，cache miss）→ 去資料庫查，查到後順便放進快取，下次就有了。
   - 優點：只快取真的有人要的資料。缺點：第一次查會比較慢，資料可能過時。
2. **寫入時同步更新（Write-Through）：**
   - 每次寫入資料庫時，同時更新快取。
   - 優點：快取裡的資料比較新。缺點：會快取很多可能沒人讀的資料，寫入也多一步。

實務上常常兩種混用，再搭配過期時間（TTL）。

| 比較 | 延遲載入 | 寫入時同步更新 |
|---|---|---|
| 快取什麼 | 有人讀過的資料 | 所有寫入的資料 |
| 資料新鮮度 | 可能過時，靠 TTL 控制 | 較新 |
| 第一次讀取 | 較慢（要查資料庫） | 快 |
| 記憶體使用 | 較省 | 較多 |

## 常見陷阱與限制

- 🔸 **別和其他資源放在同一個 CloudFormation 堆疊：** 有些快取叢集的變更（例如[調整規模](http://docs.aws.amazon.com/AmazonElastiCache/latest/UserGuide/Scaling.html)）有限制。如果你用 CloudFormation（AWS 的自動化建置工具）把快取和其他資源放在同一個「堆疊（stack）」裡，一旦需要改快取，整個堆疊可能卡在無法更新的狀態。建議把 ElastiCache（以及其他有類似限制的資源）放在**獨立的堆疊**，需要大改時直接用新堆疊整個換掉。
- ⚠️ （補充）**快取不是資料庫：** 節點重開機、故障或記憶體不夠時，資料可能消失。程式要設計成「快取拿不到就回資料庫查」。
- 🔸 （補充）**記憶體滿了會踢掉舊資料：** 記憶體用完時，快取會依規則刪掉部分資料（eviction）。要監控記憶體使用量，必要時換更大規格或加節點。

## 這幾年的變化

- **新增 Valkey 引擎（2024）：** Redis 在 2024 年改了授權條款，不再是傳統開源授權。Linux 基金會主導了一個開源分支叫 Valkey，ElastiCache 已支援 Valkey，而且價格比 Redis 引擎便宜。原文只提 Memcached 和 Redis，現在多了 Valkey 可選。
- **Redis 引擎改名：** AWS 把原本的「ElastiCache for Redis」改稱為「ElastiCache (Redis OSS)」。
- **ElastiCache Serverless（2023）：** 不用選節點規格和數量，AWS 依用量自動擴充，按使用量計費。原文「仔細選規格」的煩惱，在 Serverless 模式下大多由 AWS 處理。
- **Amazon MemoryDB：** AWS 推出了相容 Redis（後來也支援 Valkey）的「持久化記憶體資料庫」，資料會跨可用區域保存，可以當主要資料庫用，不只是快取。
- **資料分層（Data Tiering）：** 部分節點類型可把較少用的資料放到 SSD，降低大量資料的成本。
- **線上調整規模更方便：** Redis 叢集模式現在支援線上增減分片（shard）等操作，原文提到的「調整規模有限制」已改善不少，但 CloudFormation 獨立堆疊的建議仍是好習慣。
- 實際支援的版本、功能與價格，請以 AWS 官方文件為準。

## 小測驗

<details>
<summary>Q1. Redis 和 Memcached 最大的差別是什麼？</summary>

Memcached 是單純的鍵值快取，簡單、容易水平擴充；Redis 支援清單、集合、排序集合等複雜資料結構，功能比較多（例如複寫、持久化）。需要複雜資料結構時選 Redis（或相容的 Valkey），只要簡單快取時 Memcached 也很好用。

</details>

<details>
<summary>Q2. 為什麼建議把 ElastiCache 放在獨立的 CloudFormation 堆疊？</summary>

因為快取叢集的某些變更（例如調整規模）有限制。如果它和其他資源綁在同一個堆疊，改不動時可能讓整個堆疊卡住無法更新。放在獨立堆疊，必要時可以直接建新的堆疊替換，不會影響其他資源。

</details>

<details>
<summary>Q3. 可以把重要訂單資料只存在 ElastiCache 嗎？</summary>

不建議。ElastiCache 是快取，資料放在記憶體，節點故障或重開機時可能遺失，記憶體滿了也會被自動刪掉。重要資料應該存在資料庫（例如 RDS、DynamoDB），快取只放「遺失了也能重新取得」的資料。

</details>

## 延伸閱讀

- [原文英文段落：ElastiCache](https://github.com/open-guides/og-aws#elasticache)
- [ElastiCache 使用者指南（Redis / Valkey）](https://docs.aws.amazon.com/AmazonElastiCache/latest/red-ug/index.html)
- [ElastiCache 使用者指南（Memcached）](https://docs.aws.amazon.com/AmazonElastiCache/latest/mem-ug/index.html)
- [ElastiCache 價格](https://aws.amazon.com/elasticache/pricing/)
