# RDS：AWS 代管的關聯式資料庫

> **一句話：** RDS 讓你在 AWS 上「租一台別人幫你顧好的資料庫」，安裝、備份、修補、故障切換都由 AWS 處理，你只管用。

## 這是什麼？

RDS（Relational Database Service，關聯式資料庫服務）是 AWS 的「代管資料庫」。所謂關聯式資料庫，就是用表格（資料表）存資料、用 SQL 語言查詢的那一種，例如 MySQL、PostgreSQL、SQL Server、Oracle。

如果你自己在一台 EC2 虛擬機器上裝資料庫，你要自己負責：安裝軟體、設定備份、更新版本、機器壞了要救、硬碟滿了要加。RDS 把這些「顧機器」的工作都包了，你只要在網頁上點幾下，就有一個能連線的資料庫。

**生活比喻：** 自己架資料庫像是「自己養一台車」——加油、保養、換輪胎都要自己來。RDS 像是「長租車」——你只管開，保養、故障換車都由租車公司處理。代價是：車子不能隨便改裝（有些進階設定和權限 RDS 不讓你動）。

RDS 支援的資料庫引擎（Database Engine）：

- [MySQL](https://aws.amazon.com/rds/mysql/)
- [MariaDB](https://aws.amazon.com/rds/mariadb/)（MySQL 的社群分支）
- [PostgreSQL](https://aws.amazon.com/rds/postgresql/)
- [Microsoft SQL Server](https://aws.amazon.com/rds/sqlserver/)
- [Oracle](https://aws.amazon.com/rds/oracle/)
- [Aurora](https://aws.amazon.com/rds/aurora/)：AWS 自己開發的資料庫，分成「相容 MySQL」和「相容 PostgreSQL」兩種

RDS 內建[高可用與故障切換（Multi-AZ）](http://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html)：在另一個可用區域放一台備援資料庫，主機掛了會自動切過去。

## 什麼時候用？

- 適合：
  - 網站、App 需要一個傳統 SQL 資料庫（會員資料、訂單、文章……）。
  - 你不想自己處理備份、修補、故障切換。
  - 你想要「按幾下就有讀取複本（Read Replica）」來分擔查詢量。
- 不適合 / 有更好的選擇：
  - 需要資料庫主機的 root 權限、要裝 RDS 不支援的擴充套件 → 自己在 EC2 上架，或看看 RDS Custom（見「這幾年的變化」）。
  - 資料是「鍵值對（Key-Value）」、要求極高擴充性 → 考慮 DynamoDB。
  - 只是要暫存運算結果、加速讀取 → 考慮 ElastiCache。
  - 想要代管的 MongoDB 或 Cassandra → 原文建議第三方服務；現在 AWS 也有自家的相容服務（見「這幾年的變化」）。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| DB Instance | 資料庫執行個體 | 一台跑資料庫的「機器」，RDS 的基本單位 |
| Engine | 資料庫引擎 | 你選的資料庫軟體種類，如 MySQL、PostgreSQL |
| Multi-AZ | 多可用區域部署 | 在另一個可用區域放一台同步的備援機，主機壞了自動切換 |
| Read Replica | 讀取複本 | 一份唯讀的資料庫副本，用來分擔「讀」的查詢 |
| Parameter Group | 參數群組 | 資料庫設定值的集合（像設定檔），RDS 不讓你直接改設定檔，要透過它 |
| Option Group | 選項群組 | 額外功能的開關（例如某些引擎的外掛功能） |
| Automated Backup | 自動備份 | RDS 每天自動備份，並保留交易紀錄 |
| Point-In-Time Restore（PITR） | 時間點還原 | 把資料庫還原到過去某一秒的狀態 |
| Snapshot | 快照 | 手動拍下的一份完整備份 |
| Maintenance Window | 維護時段 | 你指定 AWS 可以進行修補、升級的時段 |
| Endpoint | 連線端點 | 連資料庫用的網址（DNS 名稱） |
| Provisioned IOPS | 佈建 IOPS | 花錢保證硬碟每秒讀寫次數，效能更穩定 |
| Aurora Cluster | Aurora 叢集 | 一台寫入主機加上多台讀取複本，共用同一份儲存空間 |

## 先看全貌：各引擎怎麼選？

下表是快速比較（依一般經驗整理，細節以 AWS 官方文件為準）：

| 引擎 | 授權費 | 適合誰 | 一句話特色 |
|---|---|---|---|
| MySQL | 開源，免授權費 | 大多數網站、WordPress、各種框架 | 最普及，教學資源最多 |
| MariaDB | 開源，免授權費 | 喜歡 MySQL、想用社群版本的人 | MySQL 的社群分支，語法幾乎相同 |
| PostgreSQL | 開源，免授權費 | 需要進階 SQL 功能、地理資料、JSON 的應用 | 功能最完整的開源資料庫之一 |
| SQL Server | 微軟商用授權（含在價格或自備） | 原本就用微軟技術（.NET）的公司 | 搬家上雲最順 |
| Oracle | Oracle 商用授權 | 原本就用 Oracle 的企業 | 授權複雜、價格高 |
| Aurora（MySQL / PostgreSQL 相容） | AWS 專有，免另付授權 | 需要高可用、高並行、讀取量大的服務 | 共用儲存層，複本快、切換快 |

**新手建議：** 自學或小專案，先從 RDS MySQL 或 RDS PostgreSQL 開始，選最小的機型（或免費方案內的機型），不開 Multi-AZ，練習建立、連線、備份與還原。熟悉後再試 Aurora。

## RDS 和「自己在 EC2 上架資料庫」比一比（補充）

| 項目 | RDS | 自己在 EC2 上架 |
|---|---|---|
| 安裝與版本升級 | AWS 處理（你選時間） | 自己來 |
| 自動備份與時間點還原 | 內建 | 自己寫腳本 |
| 故障切換 | 開 Multi-AZ 就有 | 自己設計 |
| root / 超級使用者權限 | 沒有 | 有 |
| 登入主機 | 不行 | 可以 |
| 可裝的擴充套件 | 只能用 AWS 支援清單內的 | 想裝什麼都行 |
| 價格 | 同規格通常比 EC2 貴一些 | 機器較便宜，但要花人力 |

**結論：** 除非你真的需要 RDS 不給的權限或功能，否則自學和一般專案都建議用 RDS，省下的維運時間通常比差價值錢。

## 建立 RDS 時的檢查清單（補充）

建立資料庫前，可以逐項確認：

1. **放在哪個 VPC 和子網路？** 資料庫應該放在「私有子網路」，不要讓整個網路都能連到。
2. **要不要公開存取（Publicly Accessible）？** 正式環境幾乎都選「否」，只讓應用程式的伺服器連線。
3. **安全群組（Security Group）怎麼設？** 只開放資料庫的連接埠（例如 MySQL 3306、PostgreSQL 5432）給需要的來源。
4. **用自訂的參數群組。**（見下方「實用技巧」）
5. **備份保留幾天？** 自動備份保留天數決定你能還原到多久以前。
6. **要不要 Multi-AZ？** 正式環境建議開；練習用可以不開，省一半左右的錢。
7. **開啟儲存加密。** 建立後才想加密會很麻煩（通常要透過快照複製再還原）。
8. **主帳號密碼放哪？** 不要寫在程式碼裡，可以交給 AWS Secrets Manager 管理。
9. **維護時段與備份時段** 設在離峰時間。

## 實用技巧（RDS 共通）

- **要用 MongoDB、Cassandra 等非關聯式資料庫？** RDS 不支援。原文建議可考慮第三方代管服務，例如 [InstaClustr](https://www.instaclustr.com/)（原文另提到的 Compose 已停止服務）。
- **🔹一開始就建立自己的參數群組與選項群組：** 預設的[參數群組](http://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_WorkingWithParamGroups.html)不能修改。如果你用預設群組，之後想改任何設定就得先換群組（通常要重新開機）。所以建立資料庫時就先建一個自己的，日後才能隨時調整。
- **時區預設是 UTC：** RDS 執行個體預設使用世界標準時間（UTC）。如果需要台灣時間，可以[改時區](https://aws.amazon.com/premiumsupport/knowledge-center/rds-change-time-zone/)。不過很多人會建議資料庫維持 UTC、在程式端轉換時區，比較不會出錯。
- **不用時關機省錢：** 開發或測試用的資料庫，下班時間可以停掉。可以用 AWS 的 [Instance Scheduler](https://aws.amazon.com/solutions/implementations/instance-scheduler/) 方案設定自動開關機排程。
  - （補充）注意：RDS 停止後最多 7 天會被 AWS 自動重新啟動，長期不用的資料庫應該拍快照後刪除，而不是一直停著。

## 常見陷阱與限制（RDS 共通）

- ⏱ **效能受硬碟限制：** RDS 底下用的是 EBS 磁碟（一般用途 SSD 或佈建 IOPS SSD），所以資料庫的讀寫速度會受 EBS 效能限制。
- 🔸 **不是每個功能都有：** 先確認你需要的資料庫功能 RDS 有支援。例如用 PostgreSQL 時，要查[支援的功能與擴充套件清單](http://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_PostgreSQL.html#SQLServer.Concepts.General.FeatureSupport)。如果需要的功能不支援，就只能自己架。
- 🔸 **故障切換靠 DNS：** Multi-AZ 切換時，其實是把「連線網址」改指向備援機。你的程式要能正確處理 DNS 變更。特別是 Java，它預設會把 DNS 結果[快取很久](http://docs.aws.amazon.com/sdk-for-java/v1/developer-guide/java-dg-jvm-ttl.html)，導致切換後還連到舊的機器。
- 🔸 **搬資料進 RDS 時注意維護時段：** 匯入資料時，如果剛好碰到自動備份在跑，匯入可能會慢很多。先看好維護時段與備份時段再安排。
- 🔸 **容量上限（原文數字，已過時）：** 原文寫一般引擎上限 6TB、SQL Server 4TB、Aurora 64TB。這些數字現在都已提高，見「這幾年的變化」。

---

### RDS MySQL 與 MariaDB

**基本：** 原文寫 RDS 提供 MySQL 5.5、5.6、5.7（原文誤寫 5.8，實際下一版是 8.0）以及 MariaDB 10.0–10.3。這些版本現在大多已過時，見「這幾年的變化」。

**MySQL 與 MariaDB 的技巧：**

- **可以讀取二進位日誌（binary log）：** RDS MySQL 允許你存取 [binlog](http://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_LogAccess.Concepts.MySQL.html#USER_LogAccess.MySQL.BinaryFormat)，可用來做資料同步、變更追蹤。
- **Multi-AZ 的備份不影響主機：** Multi-AZ 的 MySQL 會在不同可用區域之間同步複製資料，而自動備份是[從備援機上執行](https://www.percona.com/live/mysql-conference-2014/sessions/rds-mysql-tips-patterns-and-common-pitfalls)，減少主機在備份時突然變慢。
- 🔸 **Performance Schema 預設是關的：** MySQL 自己的效能監控功能 [Performance Schema](http://dev.mysql.com/doc/refman/en/performance-schema.html) 在 RDS 上預設關閉。要開的話得改參數群組並重新開機。
- 🔸 **MySQL、MariaDB、Aurora 怎麼選？** 如果要開新專案、又喜歡 MySQL 風格：
  - **Aurora**：可用性更高，是 AWS 主推的新一代方案。但某些工作負載下，它[不一定比 MySQL 快很多](http://blog.takipi.com/benchmarking-aurora-vs-mysql-is-amazons-new-db-really-5x-faster/)。
  - **MariaDB**：MySQL 的[社群分支](https://en.wikipedia.org/wiki/MariaDB)，原文認為在很多用途上[可能比 MySQL 更有優勢](http://cloudacademy.com/blog/mariadb-vs-mysql-aws-rds/)。

**MySQL 與 MariaDB 的陷阱與限制：**

- 🔸 **沒有 SUPER 權限：** 你拿不到 MySQL 最高權限。需要 SUPER 權限的操作（例如啟動或停止複寫），要改用 RDS 提供的[預存程序（stored procedures）](http://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Appendix.MySQL.SQLRef.html)。
- 🔸 **複寫到 RDS 以外的 MySQL 不穩：** 可以把資料複寫到非 RDS 的 MySQL，但[發生可用區域故障切換時，這條複寫會斷掉](https://www.percona.com/live/mysql-conference-2014/sessions/rds-mysql-tips-patterns-and-common-pitfalls)。
- 🔸 **主機切換後，複本要重建：** 不能手動在複本上執行 `CHANGE MASTER`，所以主機故障切換後，所有讀取複本都得重建。（補充：這是原文當時的狀況，新版本的行為請以官方文件為準。）
- 🔸 **設定只能透過參數群組：** 大部分全域設定只能用[參數群組](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_WorkingWithParamGroups.html)改。有些較新小版本才加入的變數（例如 MySQL 5.6.24 的 `avoid_temporal_upgrade`），在 RDS 的 5.6 參數群組裡沒有，要升到 5.7 才能用。
- 🔸 **MyISAM 資料表不支援時間點還原與快照還原：** RDS 的這些功能只對 InnoDB 可靠。如果還在用 MyISAM，備份前要先鎖定並寫入（lock and flush）每張表，才能保證資料一致。（補充：新專案一律用 InnoDB 就好。）

---

### RDS PostgreSQL

**基本：** 原文寫 RDS 提供 PostgreSQL 9.3–10。現在支援的版本已新很多，見「這幾年的變化」。

**PostgreSQL 的技巧：**

- **支援邏輯複寫（Logical Replication）：** 可以[同時當發布端和訂閱端](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_PostgreSQL.html#PostgreSQL.Concepts.General.version104)，方便把資料同步到別的資料庫。
- **擴充套件很多：** 支援相當多原生的 [PostgreSQL 擴充套件（extensions）](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_PostgreSQL.html#PostgreSQL.Concepts.General.FeatureSupport.Extensions)。
- **PostgreSQL 10 起支援原生分割（native partitioning）** 以及大多數主要功能與調校參數。
- **支援 SSL 加密連線。**
- **支援 Multi-AZ 與時間點還原。**

**PostgreSQL 的陷阱與限制：**

- 🔸 **沒有 superuser：** 你拿不到真正的超級使用者。RDS 提供一個 `rds_superuser` 角色，能做大部分事情，但仍有些限制。
- 🔸 **新功能會晚一點：** 一些開源 PostgreSQL 的新版本或新功能，RDS 會比較晚才支援。
- 🔸 **預設硬碟是一般用途 SSD：** 需要更好效能就要改用佈建 IOPS SSD（要另外付費）。
- 🔸 **無法當 RDS 以外的複本來源（除非用邏輯複寫）：** 想把 RDS 複寫到外部的 PostgreSQL，只能用邏輯複寫。
- 🔸 **有些設定不能改：** 能改的設定大多也只能透過參數群組。
- 🔸 **效能問題比較難查：** 因為你無法登入資料庫所在的主機。
- 🔸 **先確認需要的[擴充套件](https://www.postgresql.org/docs/current/static/view-pg-available-extensions.html)有沒有：** 沒有的話只能想辦法繞過，或改在 EC2 上自己架。
- 🔸 **很多維護工具需要命令列：** 許多 PostgreSQL 的工具預期你能登入主機的命令列。解法通常是另外開一台 EC2 當「工作機」，從那台去連資料庫執行。

---

### RDS SQL Server

**基本：** 原文寫 RDS 提供 [SQL Server 2008 R2 到 2017](https://aws.amazon.com/rds/sqlserver/)，包含 Express、Web、Standard、Enterprise 各版本。現在舊版本已陸續淘汰，新增了較新的版本（例如 2019、2022），實際清單請以 AWS 官方文件為準。

**SQL Server 的技巧：**

- **可以用 S3 做原生備份與還原：** RDS SQL Server 支援把 `.bak` 備份檔[存到 S3 或從 S3 還原](https://www.brentozar.com/archive/2016/07/holy-cow-amazon-rds-sql-server-just-changed-everything/)。這讓它可以當作公司內部 SQL Server 的[災難復原（DR）方案](https://aws.amazon.com/blogs/aws/amazon-rds-for-sql-server-support-for-native-backuprestore-to-amazon-s3/)，也方便搬家上雲。

**SQL Server 的陷阱與限制：**

- 🔸 **權限只有 db_owner：** 每個資料庫你只會拿到 `db_owner` 權限，不是整台伺服器的管理員。
- 🔸 **（原文）既有資料庫不能擴充儲存空間：** 原文說空間不夠時，只能還原到一台更大的新執行個體。現在已經可以直接擴充，見「這幾年的變化」。
- 🔸 **容量上下限：** 原文寫非 Express 版上限 16TB；最小儲存空間 Web 和 Express 版 20GB、Standard 和 Enterprise 版 200GB。（實際數字請以 AWS 官方文件為準。）
- 🔸 **每台執行個體可放的資料庫數量有限：** 原文寫最多 [30 個資料庫](http://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_SQLServer.html)。這個上限後來已提高，且依執行個體大小而定，請以官方文件為準。

---

### Aurora 總覽

Aurora 是 AWS 自己開發、只在雲端提供的資料庫。它的特色是：

- **分散式、容錯：** 資料不是放在單一硬碟，而是分散在 AWS 特製的儲存層。
- **會自我修復的儲存空間（self-healing storage）。**
- **儲存空間自動長大：** 不用事先決定要多大的硬碟。原文寫上限 64TB，現在已提高。
- 有兩種版本：**相容 MySQL** 和 **相容 PostgreSQL**。你的程式用原本的 MySQL / PostgreSQL 連線方式就能連。

**比喻：** 一般 RDS 像「一台車配一個油箱」，主機和硬碟綁在一起；Aurora 像「很多台車共用一座加油站」，所有機器共用同一個儲存層，所以加開讀取複本很快、複本幾乎不會落後。

---

### Aurora MySQL

**基本：**

- Aurora MySQL 是 AWS 自己改造的 MySQL，目標是「同時處理很多查詢時依然順暢」。
- 注意：**單一查詢不見得變快**。Aurora 的強項是在高同時連線、大量查詢並行時，仍能維持效能，比同等級的 MySQL / MariaDB 撐得住更多查詢。
- [主要特色](http://www.slideshare.net/AmazonWebServices/amazon-aurora-amazons-new-relational-database-engine)：
  - 用「日誌結構（log-structured）」的儲存方式取代 B-tree，提升寫入效能。
  - 緩衝池（buffer pool）放在資料庫程序之外，所以資料庫重開機後快取不會清空，重開後不會變慢很久。
  - 底層是特製的 SSD 陣列，**自動在 3 個可用區域保存 6 份資料**。
  - 讀取複本和寫入主機**共用同一個儲存層**：複本延遲很小、主機不需要寫 binlog 來複寫、主機切換到複本時可以做到不遺失資料。主機加上這些共用儲存的複本，合稱 **Aurora 叢集（Aurora cluster）**。
  - 讀取複本可以跨區域，原文寫最多跨 [5 個區域](https://aws.amazon.com/about-aws/whats-new/2018/09/amazon-aurora-databases-support-up-to-five-cross-region-read-replicas/)。

**Aurora MySQL 的技巧：**

- **連線池開大、查詢盡量並行：** 想發揮 Aurora 的高並行能力，程式的資料庫連線池要設大一點，盡量同時送出多個查詢。官方測試中，某些交易型（OLTP）工作負載在[高達 5,000 條連線](http://www.slideshare.net/AmazonWebServices/amazon-aurora-amazons-new-relational-database-engine/31)時效能仍持續提升。
- **多核心效果好：** [Aurora 在多 CPU 上擴充性佳](https://www.percona.com/blog/2016/05/26/aws-aurora-benchmarking-part-2/)，要最佳效能可能需要較大的執行個體類型。
- **搬家到 Aurora 的方法（由簡單到複雜）：**
  1. 最簡單：從 MySQL 5.6 / 5.7 的 RDS 快照直接還原成 Aurora。
  2. 次簡單：從 MariaDB 等 MySQL 相容資料庫匯出（dump）再匯入。
  3. 想[停機時間短](https://aws.amazon.com/blogs/aws/amazon-aurora-update-spatial-indexing-and-zero-downtime-patching/)：把 Aurora 設成你現有資料庫的複本，同步好後再切換。
  4. 以上都不行：用 AWS 的付費資料搬移服務（Database Migration Service, DMS）。
- **可以從 Aurora 複寫出去：** 可以[從 Aurora 叢集複寫到 MySQL 或另一個 Aurora 叢集](http://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Aurora.Overview.Replication.MySQLReplication.html)，但要開啟 binlog，效能也不如 Aurora 原生複寫。
- **讀取複本就是備援：** Aurora 的讀取複本[等同 Multi-AZ 備援](http://stackoverflow.com/a/32428651/129052)，可以設定成不遺失資料的切換目標。所以在 Aurora 上，另外開「Multi-AZ」的必要性比一般 RDS 小。

**Aurora MySQL 的陷阱與限制：**

- 🔸 **Aurora 1.x 是以 MySQL 5.6 為基礎：** 只挑了部分新功能，缺少大部分 5.7 功能和部分線上 DDL 功能。（現已停止支援。）
- 🔸 **Aurora 2.x 是以 [MySQL 5.7](https://aws.amazon.com/about-aws/whats-new/2018/02/amazon-aurora-is-compatible-with-mysql-5-7/) 為基礎。**（標準支援也已結束，見下方。）
- 🔸 **（原文）不支援 GTID 交易：** 原文說 1.x、2.x 都不支援 GTID。後來的版本已有支援，請以官方文件為準。
- 🔸 **叢集容量上限：** 原文寫 64TB，現已提高。

---

### Aurora PostgreSQL

**基本：**

- AWS 自己改造的 PostgreSQL，目標是高並行又好用。原文時期是以 PostgreSQL 9.6 為基礎。
- 在類似硬體上吞吐量較高（官方宣稱最高約 3 倍）。
- 儲存空間每次自動增加 10GB，原文寫最多到 64TB。
- 低延遲的讀取複本，和主機共用儲存層，複本延遲大幅降低。
- 支援時間點還原。
- 快照速度快。

**Aurora PostgreSQL 的技巧：**

- **要設好連線池：** Aurora PostgreSQL 設計上預期要處理大量連線，所以程式端的連線池要配合調整。（補充：PostgreSQL 每條連線都比較「重」，常見做法是搭配 RDS Proxy 或 PgBouncer 這類連線池工具。）
- **（原文）因為基於 9.6，缺少宣告式分割和邏輯複寫：** 這已是舊資訊，新版 Aurora PostgreSQL 已支援。

**Aurora PostgreSQL 的陷阱與限制：**

- 🔸 **版本跟進比一般 RDS 慢：** 原文說如果需要最新版 PostgreSQL 的功能，一般 RDS PostgreSQL 可能是較好的選擇。（補充：這個落差這幾年已經縮小，但仍建議選之前確認版本。）
- 🔸 **修補和除錯獨立於開源 PostgreSQL：** Aurora 是 AWS 自己的分支，錯誤修正的時程由 AWS 決定，不一定和開源社群同步。

## 這幾年的變化

原文大約寫於 2017–2019 年，RDS 這幾年變化很大：

- **容量上限大幅提高：** 原文說一般引擎 6TB、SQL Server 4TB、Aurora 64TB。現在 MySQL、MariaDB、PostgreSQL、Oracle 等在 RDS 上最大可到 64 TiB；Aurora 叢集上限也已提高到 128 TiB 以上。確切數字請以 AWS 官方文件為準。
- **儲存空間可以自動擴充：** 現在 RDS 有「儲存自動擴充（Storage Autoscaling）」，空間快滿時自動加大。SQL Server 也已經可以直接擴充儲存，不必像原文說的重建新執行個體。
- **新硬碟類型 gp3：** 現在多了 gp3 一般用途 SSD，可以分開設定容量與效能，通常比舊的 gp2 划算。
- **版本大幅更新：**
  - 原文說 MySQL 5.5–5.7，現在主流是 MySQL 8.0 以上；MySQL 5.7 已結束標準支援。
  - Aurora MySQL 1（5.6）已停止服務，Aurora MySQL 2（5.7）已結束標準支援，現在主流是 Aurora MySQL 3（相容 MySQL 8.0）。
  - Aurora PostgreSQL 已支援新很多的 PostgreSQL 主版本，也支援邏輯複寫，原文「缺少邏輯複寫」已不成立。
- **延伸支援（Extended Support）要收費：** 從 2024 年起，如果你的資料庫主版本已過標準支援期限還繼續用，AWS 會自動轉為「延伸支援」並**額外收費**。舊版本要記得升級。
- **RDS Proxy（2020 推出）：** AWS 代管的資料庫連線池，可以減少連線數爆量，也讓故障切換更快、更平順。原文提到「DNS 切換」的問題，用 RDS Proxy 可以減輕。
- **藍綠部署（Blue/Green Deployments）：** 可以先建一份「綠色」副本做升級或改設定，確認沒問題再一鍵切換，降低升級風險。
- **新的 Multi-AZ 形式：** 除了原本「一主一備」，現在 MySQL 和 PostgreSQL 還有「Multi-AZ DB 叢集」，兩台備援機也可以拿來讀。
- **Aurora Serverless v2：** Aurora 可以依負載自動調整運算資源，不必事先決定機器大小，適合流量起伏大的情境。
- **Aurora I/O-Optimized（2023）：** 新的計價方式，讀寫量大時不用另外按 I/O 次數付費，總成本可能更低。
- **RDS Custom：** 針對 Oracle 和 SQL Server，讓你能登入底層主機做客製化，部分解決原文「無法存取主機」的問題。
- **新增 Db2 引擎：** RDS 現在也支援 IBM Db2。
- **Graviton（ARM）機型：** RDS 和 Aurora 都可以選 AWS 自家 ARM 處理器的機型，通常 CPU 價格表現較好。
- **非關聯式的代管替代：** 原文建議 MongoDB / Cassandra 用第三方服務（其中 Compose 已停止服務）。現在 AWS 有 [Amazon DocumentDB](https://aws.amazon.com/documentdb/)（相容 MongoDB）和 [Amazon Keyspaces](https://aws.amazon.com/keyspaces/)（相容 Cassandra）。
- **監控工具更完整：** 現在有 Performance Insights、增強型監控（Enhanced Monitoring）等，查效能問題比原文時期容易。（AWS 正把這些整合進 CloudWatch Database Insights，細節請以官方文件為準。）

## 小測驗

<details>
<summary>Q1. 建立 RDS 資料庫時，為什麼建議一開始就建立「自己的參數群組」？</summary>

因為預設參數群組不能修改。如果一開始用預設的，之後想改任何資料庫設定，就得先換成自訂群組（通常還要重新開機）。一開始就用自己的群組，日後調整設定比較方便。

</details>

<details>
<summary>Q2. Multi-AZ 故障切換是怎麼運作的？程式需要注意什麼？</summary>

RDS 會把連線網址（DNS 名稱）改指向另一個可用區域的備援機。所以程式不能把 DNS 結果快取太久（例如 Java 預設會快取很久），否則切換後還會連到壞掉的舊主機。可以縮短 DNS 快取時間，或使用 RDS Proxy 來減輕這個問題。

</details>

<details>
<summary>Q3. Aurora 的讀取複本跟一般 RDS 的讀取複本有什麼不同？</summary>

Aurora 的讀取複本和寫入主機「共用同一個儲存層」（資料自動在 3 個可用區域存 6 份），不用靠傳送日誌來複寫，所以延遲很小，而且可以當作不遺失資料的故障切換目標。一般 RDS 的讀取複本則是各自有硬碟、靠複寫同步，會有延遲。

</details>

## 延伸閱讀

- [原文英文段落：RDS](https://github.com/open-guides/og-aws#rds)
- [原文英文段落：RDS Aurora MySQL](https://github.com/open-guides/og-aws#rds-aurora-mysql)
- [Amazon RDS 使用者指南](http://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/)
- [Amazon RDS 常見問題（FAQ）](https://aws.amazon.com/rds/faqs/)
- [Amazon RDS 價格](https://aws.amazon.com/rds/pricing/)
