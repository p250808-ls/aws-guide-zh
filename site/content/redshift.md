# Redshift：AWS 的資料倉儲

> **一句話：** Redshift 是專門用來「分析大量資料」的資料庫，可以一次掃過幾億筆資料算出報表，但不適合拿來當網站的日常資料庫。

## 這是什麼？

**Redshift** 是 AWS 代管的**資料倉儲（Data Warehouse）**服務。它的特色是：

- **大規模平行處理（Massively Parallel Processing, MPP）**：把資料分散在好幾台電腦上，大家一起算。
- **可擴充**：資料變多，可以加機器。
- **欄式儲存（Columnar Storage）**：資料是「一欄一欄」存，而不是「一列一列」存。

原文提到 Redshift 很廣泛被使用，它最早是用 ParAccel 的技術打造，對外提供和 **PostgreSQL** 相容的介面，所以很多 Postgres 的工具可以直接連。

### 生活比喻

一般資料庫（例如 MySQL、PostgreSQL）像便利商店的收銀機：一筆一筆快速處理交易，每次只看一張發票。

資料倉儲像會計師事務所的年度結算：一次把整年幾百萬張發票拿出來，算出「哪個月、哪個商品賣最好」。它不擅長一張一張處理，但很擅長一次看全部。

### 什麼是「欄式儲存」？

假設有一張表有 50 個欄位，你只想算「總銷售金額」：

- 列式儲存：要把每一列 50 個欄位都讀出來，再挑出金額。
- 欄式儲存：直接只讀「金額」那一欄，快很多，而且同一欄的資料很像，壓縮效果也好。

### 架構：領導節點與運算節點

Redshift 叢集（Cluster）有兩種角色：

- **領導節點（Leader Node）**：負責接收你的查詢、規劃怎麼做，再把工作分派出去。
- **運算節點（Compute Node）**：真正存資料、做計算的機器。每個運算節點又分成好幾個**切片（Slice）**。

## 什麼時候用？

- 適合：
  - 公司要做商業智慧（Business Intelligence, BI）報表，分析大量歷史資料。
  - 搭配 Tableau、Power BI、Looker、Amazon QuickSight 等報表工具。
  - 資料量從幾百 GB 到 PB 等級，查詢多是「整批統計」。
- 不適合 / 有更好的選擇：
  - 網站或 App 的日常交易（新增訂單、修改會員資料）：用 RDS、Aurora 或 DynamoDB。
  - 資料量不大（例如幾 GB）：一般 PostgreSQL 就夠了，便宜又簡單。
  - 資料都放在 S3、只是偶爾查一下：可以考慮 **Amazon Athena**，用多少付多少。（補充）
- ⚠️ **選擇要慎重**：原文特別提醒，不管你選哪一家資料倉儲，公司很可能會被「綁住」很久，而且這個市場很分散。選擇前要好好研究市場，以及你會用哪些 BI 工具。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Data Warehouse | 資料倉儲 | 專門存放、分析大量歷史資料的資料庫 |
| Columnar Storage | 欄式儲存 | 資料按「欄」存放，只讀需要的欄位，分析很快 |
| Cluster | 叢集 | 一組一起工作的 Redshift 機器 |
| Leader Node | 領導節點 | 負責接收查詢、分派工作的「主管」 |
| Compute Node | 運算節點 | 負責存資料、做計算的「員工」 |
| Slice | 切片 | 運算節點內再細分的工作單位 |
| Distribution Key / Style | 分配鍵 / 分配方式 | 決定一筆資料要放到哪個節點 |
| Sort Key | 排序鍵 | 決定資料在磁碟上的排列順序，影響查詢速度 |
| COPY | 載入指令 | 從 S3 等來源大量匯入資料的指令，比一筆一筆 INSERT 快很多 |
| VACUUM | 整理空間 | 刪除或更新資料後，回收空間並重新排序 |
| ANALYZE | 更新統計資訊 | 讓查詢最佳化器知道資料長什麼樣子 |
| WLM (Workload Management) | 工作負載管理 | 設定不同查詢的排隊與資源分配規則 |
| Parameter Group | 參數群組 | 一組資料庫設定值 |
| Snapshot | 快照 | 整個叢集某個時間點的備份 |

## 實用技巧

### 基本觀念

- **「大致」相容 Postgres，但不完全一樣**：Redshift 的 SQL 語法和效能特性都跟 Postgres 不同，別以為 Postgres 會的它都會。
- **資料型別比較少**：Redshift 只支援 [12 種基本資料型別](https://docs.aws.amazon.com/redshift/latest/dg/c_Supported_data_types.html)（另有[不支援的 Postgres 型別清單](https://docs.aws.amazon.com/redshift/latest/dg/c_unsupported-postgresql-datatypes.html)）。
- **有些函式只能在領導節點跑**：部分函式[只能在領導節點執行](https://docs.aws.amazon.com/redshift/latest/dg/c_SQL_functions_leader_node_only.html)，不能用在查詢運算節點上的資料表。
- **建立自己的參數群組**：預設的[參數群組](http://docs.aws.amazon.com/redshift/latest/mgmt/working-with-parameter-groups.html)不能動態修改設定，所以一開始就建立一個新的給自己的叢集用。
- **BI 工具支援廣泛**：主流第三方 BI 工具都能連 Redshift。

### 效能調校資源

- [Top 10 Performance Tuning Techniques for Amazon Redshift](https://blogs.aws.amazon.com/bigdata/post/Tx31034QG0G3ED1/Top-10-Performance-Tuning-Techniques-for-Amazon-Redshift)：AWS 官方部落格整理的十大效能調校技巧。
- [Amazon Redshift Utils](https://github.com/awslabs/amazon-redshift-utils)：AWS 提供的一組實用腳本和檢視表，讓維運更輕鬆。

### VACUUM 和 ANALYZE

- **大量刪改後要 VACUUM**：在大量刪除或更新資料後，定期執行 [VACUUM](http://docs.aws.amazon.com/redshift/latest/dg/t_Reclaiming_storage_space202.html) 回收空間、提升查詢速度。
- **不要整個叢集一起做**：不要對整個叢集無差別地做 [VACUUM](http://docs.aws.amazon.com/redshift/latest/dg/r_VACUUM_command.html) 或 [ANALYZE](http://docs.aws.amazon.com/redshift/latest/dg/r_ANALYZE.html)，逐表檢查本身就很浪費。只對需要的表做。
  - 可以用 [Analyze & Vacuum Schema Utility](https://github.com/awslabs/amazon-redshift-utils/tree/master/src/AnalyzeVacuumUtility) 自動判斷。
  - 想自己寫維護流程，判斷用的 SQL 在它的 [README](https://github.com/awslabs/amazon-redshift-utils/blob/master/src/AnalyzeVacuumUtility/README.md) 裡。

### 欄位壓縮

- **用自動壓縮**：Redshift 有多種[欄位壓縮](http://docs.aws.amazon.com/redshift/latest/dg/t_Compressing_data_on_disk.html)方式。AWS 強烈建議在 [COPY](https://docs.aws.amazon.com/redshift/latest/dg/r_COPY.html) 載入時使用[自動壓縮](http://docs.aws.amazon.com/redshift/latest/dg/c_Loading_tables_auto_compress.html)，讓 Redshift 抽樣分析最適合的壓縮方式。
- **第一批資料要夠多**：自動壓縮只能套用在「空的表」上。所以第一次載入要有足夠代表性的資料量（預設抽樣 100,000 列）。

### 沒有索引，靠「分配鍵」和「排序鍵」

- **沒有索引**：Redshift 是欄式儲存，沒有傳統資料庫的索引功能。改用[分配鍵](http://docs.aws.amazon.com/redshift/latest/dg/c_best-practices-best-dist-key.html)和[排序鍵](http://docs.aws.amazon.com/redshift/latest/dg/c_best-practices-sort-key.html)提升效能。
- **排序鍵有兩種**：
  - **複合排序鍵（Compound Sort Key）**：由多個欄位依序組成。查詢條件用到「前面幾個欄位」時最有效，就像電話簿先按姓、再按名排序，查姓很快，只查名就沒用。
  - **交錯排序鍵（Interleaved Sort Key）**：每個欄位權重相同。如果事先不知道會用哪個欄位篩選，這種比較好。參考：[交錯排序範例](https://aws.amazon.com/blogs/aws/quickly-filter-data-in-amazon-redshift-using-interleaved-sorting/)
- 🔸 **分配方式很關鍵**：資料實際上分散在不同節點，選對[分配方式](http://docs.aws.amazon.com/redshift/latest/dg/c_choosing_dist_sort.html)對效能影響很大。原文說有三種：
  - **EVEN**（原文時代的預設）：平均分散。
  - **KEY**：依某欄位的值分配。常一起 JOIN 的表，用 JOIN 的欄位當分配鍵，相關資料就會在同一個節點，不用跨節點搬資料。
  - **ALL**：每個節點都放一份完整副本。適合小型的表（例如「縣市代碼表」）。

## 常見陷阱與限制

- ⚠️ **不擅長同時處理很多查詢**：Redshift 很會處理「大查詢」，但不擅長「很多查詢同時跑」。如果預期會有大量並行查詢，原文建議複製資料或把資料分散到多個叢集。（這點近年有改善，見「這幾年的變化」。）
- 🔸 **領導節點是單點故障**：領導節點負責所有跟用戶端、運算節點的溝通，它掛了整個叢集就停了。
- 🔸 **領導節點可能變瓶頸**：大部分查詢能在運算節點平行處理，但有些步驟一定要在領導節點做，這時它會拖慢整體。
- 🔸 **交易提交很貴**：Redshift 的交易提交（commit）成本高，而且整個叢集一次只能處理一個。盡量把多個寫入指令（COPY、INSERT、UPDATE）包成**同一個交易**。
- 🔸 **不支援多可用區域部署**：原文寫的時候，Redshift 不支援多可用區域（Multi-AZ），自己搭很麻煩。這裡有個[用 Kinesis 做多可用區的範例](https://blogs.aws.amazon.com/bigdata/post/Tx13ZDHZANSX9UX/Building-Multi-AZ-or-Multi-Region-Amazon-Redshift-Clusters)。（現在已有變化，見下方。）
- 🔸 **小表很多會浪費空間**：Redshift 存一張表的最小空間（MB）= 節點數 × 每節點切片數 × 欄位數。例如 16 個節點的叢集，一張 20 個欄位的空表就會佔 640 MB。
- 🔸 **載入資料時查詢會變慢**：正在大量匯入資料時，查詢效能會明顯下降。調整 [WLM](http://docs.aws.amazon.com/redshift/latest/dg/c_workload_mngmt_classification.html) 有一點幫助；如果需要穩定的讀取效能，可以準備一個複本叢集（要多付錢），更新時互相切換。
- ⚠️ **千萬不要直接調整正在使用的叢集大小**：原文提醒，調整大小（resize）可能要好幾個小時，極少數情況還會卡住，讓叢集無法使用。比較安全的做法：從快照建一個新叢集 → 調整新叢集大小 → 再關掉舊叢集。（現在有更快的方式，見下方。）
- 🔸 **保留字跟 Postgres 不同**：Redshift 有一些 Postgres 沒有的[保留字](https://docs.aws.amazon.com/redshift/latest/dg/r_pg_keywords.html)，要特別注意 `DELTA`（和 [Delta 編碼](https://docs.aws.amazon.com/redshift/latest/dg/c_Delta_encoding.html)有關）。欄位取名叫 delta 就會出錯。
- 🔸 **很多 Postgres 函式不支援**：尤其是一些日期時間和彙總函式。[完整清單](https://docs.aws.amazon.com/redshift/latest/dg/c_unsupported-postgresql-functions.html)。
- 🔸 **主鍵、唯一、外鍵限制「只是參考」**：Redshift 不會真的檢查這些限制，你放了重複的主鍵它也照收，但查詢最佳化器會參考它們（所以設錯可能導致結果錯誤）。只有 `NOT NULL` 會真的檢查。參考：[Defining constraints](https://docs.aws.amazon.com/redshift/latest/dg/t_Defining_constraints.html)
- 🔸 **排序鍵壓縮可能拖慢查詢**：對排序鍵欄位做壓縮，[可能嚴重影響效能](https://aws.amazon.com/blogs/big-data/optimizing-for-star-schemas-and-interleaved-sorting-on-amazon-redshift/)。用到排序鍵的查詢很慢時，可以試著拿掉排序鍵的壓縮。
- 🔸 **排序鍵建立後不能改**：原文時代，表建好後就不能改[排序鍵](http://docs.aws.amazon.com/redshift/latest/dg/t_Sorting_data.html)。要改排序鍵或分配鍵，只能建新表再搬資料，例如：

```sql
insert into new_table select * from old_table;
```

- ⚠️ **搬資料要兩倍空間**：用「insert into x select from y」這種方式搬資料時，叢集上要有 y 表**兩倍**大小的可用空間，因為 Redshift 會先複製到磁碟再寫進新表。大表的處理方式可以參考[這篇文章](https://www.periscopedata.com/blog/changing-dist-and-sort-keys-in-redshift.html)（原文連結，可能已失效）。

## 這幾年的變化

- **運算與儲存分開（RA3 節點）**：原文時代，儲存空間綁在節點上。2019 年推出的 **RA3** 節點搭配「受管儲存（Managed Storage）」，資料可以放到 S3，運算和儲存可以分開擴充。
- **Redshift Serverless**：2022 年正式推出，不用自己管叢集和節點，依使用量計費，很適合學習或用量不固定的情境。
- **並行查詢改善**：原文說 Redshift 不擅長同時處理很多查詢。現在有 **並行擴展（Concurrency Scaling）**，查詢一多會自動加開臨時運算資源；也有「自動 WLM」幫你分配資源。
- **調整大小變快**：原文說「千萬不要直接 resize」。現在有 **彈性調整大小（Elastic Resize）**，通常幾分鐘就能完成，不必再自己從快照重建（傳統調整方式仍然存在，請以官方文件為準）。
- **很多維護工作自動化了**：現在 Redshift 會在背景自動執行 VACUUM DELETE 和 ANALYZE；也有「自動資料表最佳化」，能自動選擇分配方式和排序鍵（`AUTO`）。原文說的 EVEN 預設，現在新表預設多為 `AUTO`。
- **可以修改分配鍵與排序鍵**：原文說排序鍵建了就不能改，現在已可用 `ALTER TABLE` 修改分配方式和排序鍵（有部分條件限制，請以官方文件為準）。
- **多可用區域**：原文說不支援 Multi-AZ，現在 RA3 叢集已支援多可用區域部署（請以官方文件確認支援的節點類型與區域）。
- **直接查 S3 的資料**：2017 年推出 **Redshift Spectrum**，可以不用載入就直接查詢 S3 上的檔案。
- **半結構化資料**：新增 `SUPER` 資料型別，可以存 JSON 這類資料，型別不再只有原文說的 12 種。
- **Zero-ETL 整合**：近年推出從 Aurora 等資料庫「零 ETL」自動同步到 Redshift 的功能，不用自己寫搬資料的程式。
- **舊節點退場**：原文時代常見的 DS2 等舊節點類型已被淘汰，AWS 建議改用 RA3。

## 小測驗

<details>
<summary>Q1. 為什麼 Redshift 不適合當網站「會員註冊、下訂單」的資料庫？</summary>

因為 Redshift 是為「一次分析大量資料」設計的資料倉儲。它的交易提交很昂貴、而且整個叢集一次只處理一個，不擅長大量小筆、頻繁的寫入。網站日常交易應該用 RDS、Aurora 或 DynamoDB。

</details>

<details>
<summary>Q2. 有兩張大表經常用 `customer_id` 做 JOIN，原文建議用哪種分配方式？為什麼？</summary>

用 **KEY** 分配，並以 `customer_id` 當分配鍵。這樣同一個客戶的資料會放在同一個節點上，JOIN 時不必跨節點搬資料，查詢會快很多。

</details>

<details>
<summary>Q3. 你在 Redshift 設定了主鍵，結果還是存進了重複的資料，這是 bug 嗎？</summary>

不是 bug。Redshift 的主鍵、唯一、外鍵限制只是「參考用」，不會真的檢查，只有 `NOT NULL` 會被強制執行。避免重複要靠你的載入流程自己處理。

</details>

## 延伸閱讀

- [原文英文段落：Redshift](https://github.com/open-guides/og-aws#redshift)
- [Redshift 開發者指南（官方）](http://docs.aws.amazon.com/redshift/latest/dg/)
- [Redshift 常見問題（官方）](https://aws.amazon.com/redshift/faqs/)
- [Amazon Redshift Utils（AWS 官方 GitHub）](https://github.com/awslabs/amazon-redshift-utils)
