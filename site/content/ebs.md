# EBS：給 EC2 用的雲端硬碟

> **一句話：** EBS（Elastic Block Store）是可以「插」在 EC2 虛擬機上的雲端硬碟，用起來就像一顆網路硬碟。

## 這是什麼？

EBS 提供的是「區塊儲存（block storage）」。白話說，就是一顆空白硬碟：你把它接到 EC2 執行個體（instance，也就是雲端的虛擬機）上，作業系統就會看到一顆新的磁碟，可以格式化、建立資料夾、放檔案，跟你電腦裡的硬碟沒兩樣。

**生活比喻：** EC2 像一台租來的電腦主機，EBS 就像可以拔插的外接硬碟。主機壞了，硬碟拔下來接到另一台主機上，資料還在。不過這顆外接硬碟**同一時間只能插在一台電腦上**。

幾個重點：

- EBS 磁碟區（volume）一般**一次只能接到一台 EC2**。如果你需要多台機器共用同一個檔案系統，要用 EFS（本站有專章），但 EFS 價格高很多。
- EBS 的資料可以做「快照（snapshot）」，快照會存到 S3，是備份 EBS 最常見的方式。
- EBS 跟 EC2 必須在同一個可用區域（Availability Zone, AZ）裡才能接上。

原文也附了一篇比較 EFS、EBS、S3 差異的討論：[AWS EFS vs EBS vs S3](http://stackoverflow.com/questions/29575877/aws-efs-vs-ebs-vs-s3-differences-when-to-use)。

## 什麼時候用？

- 適合：
  - EC2 的開機磁碟（作業系統裝在這裡）。
  - 自己在 EC2 上架資料庫（例如 MySQL、PostgreSQL），需要低延遲、穩定讀寫的硬碟。
  - 任何「一台機器專用」的資料。
- 不適合 / 有更好的選擇：
  - 多台機器要同時讀寫同一批檔案 → 用 EFS（或 FSx）。
  - 要存大量圖片、影片、備份檔，讓網站或程式透過網址取用 → 用 S3，便宜又耐用。
  - 不想自己管資料庫 → 用 RDS，AWS 幫你處理硬碟與備份。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Volume | 磁碟區 | 一顆 EBS 硬碟 |
| Block storage | 區塊儲存 | 以「硬碟」形式提供的儲存空間，作業系統自己管檔案系統 |
| Snapshot | 快照 | 某個時間點的硬碟備份，存在 S3 |
| IOPS | 每秒讀寫次數 | Input/Output Operations Per Second，硬碟每秒能處理幾次讀寫，越高越快 |
| Throughput | 傳輸量 | 每秒能搬多少資料，例如 MiB/s |
| Provisioned IOPS | 預先配置的 IOPS | 付錢「保證」某個 IOPS 水準 |
| Volume type | 磁碟區類型 | 硬碟種類，例如 gp2、gp3、io1、io2、st1、sc1 |
| EBS-optimized instance | EBS 最佳化執行個體 | 有專用頻寬連到 EBS 的 EC2，讀寫比較穩 |
| RAID | 磁碟陣列 | 把多顆硬碟組合起來，提高速度或安全性 |
| SLA | 服務水準協議 | AWS 承諾的可用時間，達不到會補償 |

## 實用技巧

- **用 RAID 提升效能：** 可以把多顆 EBS 組成 [RAID](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/raid-config.html)（通常是 RAID 0，把資料分散寫到多顆硬碟）來[提高效能](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/EBSPerformance.html)。不過 RAID 0 只要壞一顆，整組資料就沒了，一定要搭配快照備份。
- **先讀懂 EBS 的讀寫特性：** AWS 有一篇 [EBS I/O 特性說明](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ebs-io-characteristics.html) 和[效能建議](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/EBSPerformance.html)，在意效能的話值得一讀。
- **可以花錢買保證的效能：** 用「預先配置 IOPS（Provisioned IOPS）」類型的硬碟（io1 / io2），指定你要的 IOPS，AWS 就保證給你這個水準。適合對效能要求很嚴格的資料庫。
- **gp2 的上限：** 原文寫的時候，一顆 gp2 硬碟最多 16,000 IOPS。要達到這個上限，硬碟要夠大，而且要接在「EBS 最佳化」的 EC2 上。
- **省錢小技巧：把硬碟加大，而不是買更貴的類型：** gp2 的 IOPS 是跟著容量成長的（容量越大，IOPS 越高）。所以有時候直接把硬碟加大，比改買 Provisioned IOPS 便宜很多，原文說很多情況下可以省下約 2/3 的費用。（註：新的 gp3 已經把容量和 IOPS 分開計價，見「這幾年的變化」。）
- **區塊大小：** 原文提到 EBS 的標準區塊大小是 16 KB（用來估算 IOPS 時會用到）。

## 常見陷阱與限制

- ⚠️ **EBS 不是不會壞：** EBS 的耐用度大約跟一般硬碟差不多好一點，原文引用的年故障率是 [0.1%–0.2%](http://aws.amazon.com/ebs/details/#availabilityanddurability)。聽起來很低，但如果你**沒有備份**，那就是一千顆裡面會壞一兩顆。相比之下 S3 的耐用度極高。**重要資料一定要用快照備份到 S3。**
- 🔸 **SLA 是 99.99%：** EBS 有 [SLA](http://aws.amazon.com/ec2/sla/) 承諾 99.99% 可用時間。要做到更高可用性，得自己設計多 AZ 架構。
- ⚠️ **選錯磁碟區類型會很慢：** EBS 有不同[類型](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/EBSVolumeTypes.html)。st1、sc1 是傳統的旋轉式硬碟（HDD），還有更舊的 "standard"（magnetic）類型，它們的 IOPS 只有幾百，除非你真的要壓成本、而且是大量循序讀寫的用途，否則不要選。一般情況選 SSD 類型（原文時代是 gp2 或 io1，現在通常是 gp3）。
- ⚠️ **從快照還原的硬碟，一開始會很慢：** 從快照建立新硬碟時，資料是「第一次被讀到才從 S3 搬過來」（lazy loading，延遲載入）。所以剛還原的硬碟，第一次讀每個區塊都會比較慢。如果你要馬上拿來跑正式服務，可以先用 `dd` 或 `fio` 把整顆硬碟讀過一遍（官方叫「初始化」），做法見[官方文件](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ebs-restoring-volume.html)。

## 這幾年的變化

- **gp3 推出（2020）：** 原文推薦 gp2，現在一般建議用 **gp3**。gp3 不論容量大小都有基本的 3,000 IOPS 和 125 MiB/s，需要更高效能時可以另外加購，而且通常比 gp2 便宜。原文說「加大 gp2 容量來換 IOPS」的技巧，在 gp3 上已經不需要了。
- **io2 與 io2 Block Express：** 原文提到 io1，現在有更耐用、效能更高的 io2（含 Block Express），適合關鍵資料庫。詳細上限請以 AWS 官方文件為準。
- **Multi-Attach（多重掛載）：** 原文說 EBS 一次只能接一台 EC2。現在 io1 / io2 在特定條件下（Nitro 系列執行個體、同一個 AZ）可以同時接到多台，但需要應用程式自己處理同時寫入的問題，一般人還是當作「一顆只接一台」比較安全。
- **Elastic Volumes：** 現在可以在不停機的情況下直接調整硬碟大小、類型和 IOPS，不用像以前一樣先做快照再重建。
- **預設加密：** 現在可以在帳號層級開啟「EBS 預設加密」，之後新建的硬碟都自動加密。
- **快照功能變多：** 例如快速快照還原（Fast Snapshot Restore，可避免上面說的「還原後很慢」問題，但要另外付費）、快照封存層（Snapshot Archive，長期保存更便宜）、資源回收筒（Recycle Bin，誤刪快照可以救回）。
- **快照管理自動化：** 可以用 Amazon Data Lifecycle Manager 或 AWS Backup 自動排程備份，不必自己寫腳本。

## 小測驗

<details>
<summary>Q1. 我有三台 EC2 都要讀寫同一個資料夾裡的檔案，可以讓它們共用一顆 EBS 嗎？</summary>

一般來說不行。EBS 基本上一次只能接一台 EC2（io1/io2 的 Multi-Attach 是特殊情況，而且需要特別處理）。多台機器共用檔案，應該用 EFS 這種網路檔案系統。

</details>

<details>
<summary>Q2. EBS 已經有 99.99% 的 SLA，是不是就不用備份了？</summary>

不是。SLA 講的是「可以用的時間」，不是「資料永遠不會壞」。EBS 每年還是有約 0.1%–0.2% 的故障率，重要資料一定要做快照，快照會存在耐用度極高的 S3。

</details>

<details>
<summary>Q3. 我從快照還原了一顆硬碟，掛上去之後資料庫跑得特別慢，可能是什麼原因？</summary>

從快照還原的硬碟採用「延遲載入」，資料第一次被讀取時才從 S3 搬過來，所以一開始會慢。可以先用 `dd` 或 `fio` 把整顆硬碟讀一遍做初始化，或花錢開啟快速快照還原（Fast Snapshot Restore）。

</details>

## 延伸閱讀

- [原文英文段落：EBS](https://github.com/open-guides/og-aws#ebs)
- [Amazon EBS 使用者指南](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/AmazonEBS.html)
- [EBS 磁碟區類型說明](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/EBSVolumeTypes.html)
- [EBS 價格](https://aws.amazon.com/ebs/pricing/)
