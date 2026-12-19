# EFS：多台機器共用的雲端網路磁碟

> **一句話：** EFS（Elastic File System）是 AWS 幫你管理的網路共用資料夾，很多台 Linux 機器可以同時掛上去讀寫同一批檔案。

## 這是什麼？

EFS 是 Amazon 的網路檔案系統。它對外看起來就是一台 [NFSv4.1](https://en.wikipedia.org/wiki/Network_File_System#NFSv4) 伺服器，任何支援 NFSv4 的 Linux 機器都可以把它「掛載（mount）」成一個資料夾。

**生活比喻：** 如果 EBS 是插在單一台電腦上的外接硬碟，EFS 就像辦公室裡的「共用 NAS」：大家的電腦都連得到，放進去的檔案每個人都看得到，而且空間會自動長大，不用擔心塞滿。

幾個重點：

- **高可用、高耐用：** EFS 的每個檔案都會在多個可用區域（Availability Zone, AZ）重複儲存。
- **自動擴充：** 容量可以自動長到 PB 等級，也能同時讓上千台機器掛載。
- **傳輸量大但延遲較高：** EFS 可以提供每秒好幾 GB 的總傳輸量，耐用度和可用性也比 EBS 好，但每次讀寫的延遲比 EBS 高。
- **比較貴：** EFS 依照存放的資料量計價，原文時代大約是一般 gp2 EBS 的三倍價格。
- **高可用的做法：** 在不同子網路 / 不同 AZ 建立「掛載目標（mount target）」，讓每個 AZ 的機器都能就近連線。

### 原文時代的效能規則（爆量額度制）

原文寫的時候，EFS 的[效能](http://docs.aws.amazon.com/efs/latest/ug/performance.html)跟你存了多少資料直接相關：

- **用「額度（credit）」換效能：** 跟 EBS 類似，EFS 會依你存的資料量累積額度，每 GiB 每秒累積 50 KiB/s 的額度；讀寫檔案時就消耗額度來「爆量（burst）」。跟 EBS 不同的是，連查看檔案大小、擁有者、日期這種「中繼資料（metadata）」操作也會扣額度。建議在 CloudWatch 監看 [BurstCreditBalance 指標](http://docs.aws.amazon.com/efs/latest/ug/monitoring-cloudwatch.html#efs-metrics)，避免額度用光。
- **爆量速度看容量：** 存不到 1 TiB 時，最高約 100 MiB/s；之後每多存 1 TiB 就多 100 MiB/s。例如存 5 TiB，就能爆量到 500 MiB/s。單一台 EC2 的上限是 250 MiB/s（原文當時數字）。
- **兩種效能模式，建立時就要決定：** 「一般用途（General Purpose）」和「最大 I/O（Max I/O）」。Max I/O 能撐更大量的同時存取，但延遲更高。不確定就選 General Purpose（也是預設）。如果 CloudWatch 的 [PercentIOLimit 指標](http://docs.aws.amazon.com/efs/latest/ug/monitoring-cloudwatch.html#efs-metrics) 一直接近 100%，才考慮 Max I/O。要換模式只能另建一個 EFS 再搬資料。

（這套規則現在已經有變，見「這幾年的變化」。）

## 什麼時候用？

- 適合：
  - 好幾台 Linux 伺服器要共用同一批檔案，例如網站的上傳檔案資料夾、共用設定檔。
  - 容器（ECS、EKS）或 Lambda 需要一個持久保存、可共用的檔案空間。
  - 資料量會一直長大、不想自己規劃容量。
- 不適合 / 有更好的選擇：
  - 只有一台機器在用 → EBS 比較便宜、延遲也比較低。
  - Windows 伺服器 → EFS 不支援 Windows，改用 FSx for Windows File Server。
  - 單純存檔案給網站下載、做備份 → S3 更便宜。
  - 有大量小檔案、頻繁列目錄的工作 → EFS 的中繼資料操作比較慢，要先測試。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| File system | 檔案系統 | 一個 EFS 就是一個共用磁碟 |
| NFS | 網路檔案系統 | Network File System，Linux 常用的網路共用資料夾協定 |
| Mount | 掛載 | 把遠端的磁碟接成本機的一個資料夾 |
| Mount target | 掛載目標 | EFS 在某個子網路裡的連線入口，每個 AZ 建一個 |
| Metadata | 中繼資料 | 檔案的「資料的資料」：大小、擁有者、修改時間等 |
| Burst credit | 爆量額度 | 平常累積、需要時拿來換取更高速度的點數 |
| Throughput | 傳輸量 | 每秒能讀寫多少資料 |
| Performance mode | 效能模式 | General Purpose 或 Max I/O |
| Access point | 存取點 | 給不同應用程式的專屬入口，可限定目錄和使用者身分 |

## 實用技巧

- **可以只掛載某個子資料夾：** 因為 EFS 是 NFSv4.1，你不一定要掛整個根目錄。例如 A 程式掛 `fs-12345678:/prog1`，B 程式掛 `fs-12345678:/prog2`，彼此看起來就像各自的磁碟。
- **用 Linux 權限控管目錄：** 可以用[使用者與群組權限](https://docs.aws.amazon.com/efs/latest/ug/accessing-fs-nfs-permissions.html)來限制誰能讀寫哪個資料夾。
- **多個應用共用同一個 EFS，要想清楚利弊：**
  - 好處：原文時代的效能是看「總存量」決定的，大家放在同一個 EFS，總存量變大，每個人都分到比較好的效能。某個程式額度用得兇，可能剛好被另一個只存檔、很少讀的程式抵銷。
  - 壞處一：額度是共用的，一個程式把額度用光，其他程式一起變慢。
  - 壞處二：[安全性](http://docs.aws.amazon.com/efs/latest/ug/security-considerations.html)要妥協。所有客戶端都要能連到這個磁碟；任何一台機器上有 root 權限的人，都能掛載任何目錄、讀寫所有檔案，即使他跟其他程式無關。原文指出 EFS 沒有類似 no-root-squash 的設定可以擋。（現在可用「存取點」和 IAM 授權來改善，見下方變化。）

## 常見陷阱與限制

- 🔸 **不是所有 NFS 功能都支援：** 有些 NFSv4.1 功能[不支援](http://docs.aws.amazon.com/efs/latest/ug/nfs4-unsupported-features.html)，服務本身也有一些[限制](http://docs.aws.amazon.com/efs/latest/ug/limits.html)。
- 🔸 **加密要在建立時決定：** 2017 年 8 月起，新建的 EFS 可以開啟磁碟加密。之前建立的 EFS，只能搬到新的 EFS 才能加密。直到現在，「靜態加密」仍然是建立時就要選好，事後不能直接打開。
- 🔸 **可以從公司機房掛載：** 透過 Direct Connect（專線），可以[在地端（on-premises）掛載 EFS](https://aws.amazon.com/efs/faq/#on-premises)。
- 🔸 **原文說不能透過 VPC Peering 或 VPN 掛載：** 這點現在已經改變，見「這幾年的變化」。
- 🔸 **不支援 Windows：** EFS 不能給 Windows 用。
- ⏱ **帳單與額度更新會延遲：** 上傳檔案後，EFS 可能要好幾個小時才會更新計費和爆量額度的計算。
- ⚠️ **中繼資料操作很耗額度：** 遞迴掃描一個有幾千個檔案的目錄樹，即使一個檔案都沒打開，也可能吃掉幾十甚至幾百 MB 的額度。像 `find`、`chown -R` 這種指令，可能讓整個 EFS 變慢。

## 這幾年的變化

- **傳輸量模式變了（最重要）：** 原文說效能完全看存量和爆量額度。現在 EFS 有三種「傳輸量模式」：
  - **Elastic（彈性）：** 2022 年推出，依實際用量自動調整、按用量計費，現在是新建 EFS 的預設與建議選項，大多數情況不必再煩惱額度用光。
  - **Bursting（爆量）：** 就是原文描述的額度制。
  - **Provisioned（預先配置）：** 你指定固定傳輸量並付費。
- **Max I/O 模式已不建議使用：** 現在官方建議一般都用 General Purpose；在 Elastic 模式下也不能選 Max I/O。細節請以 AWS 官方文件為準。
- **多種儲存類別省錢：** 現在有 Standard、Infrequent Access（不常存取）、Archive（封存，2023 推出），可以用生命週期規則把久沒用的檔案自動搬到便宜的類別。另外有 One Zone（單一 AZ）版本，價格更低但耐用度較差。
- **掛載網路限制放寬：** 原文說不能透過 VPC Peering 或 VPN 掛載，現在官方文件已支援透過 VPC Peering、Transit Gateway 以及 VPN 存取 EFS。
- **安全性改善：** 推出了「存取點（Access Point）」，可以替每個應用程式固定根目錄和使用者身分；也可以用 IAM 政策控制誰能掛載、能不能用 root 身分；還支援傳輸中加密（TLS），用官方的 `amazon-efs-utils` 掛載工具很容易開啟。這大幅改善了原文提到的「root 什麼都能看」問題。
- **整合更多服務：** Lambda、ECS（含 Fargate）、EKS 都可以直接掛載 EFS。
- **備份：** 可以用 AWS Backup 自動備份 EFS，也有跨區域複寫（Replication）功能。
- **Windows 仍不支援：** Windows 請用 Amazon FSx for Windows File Server。

## 小測驗

<details>
<summary>Q1. 我有一台 Windows 伺服器需要共用資料夾，可以用 EFS 嗎？</summary>

不行，EFS 不支援 Windows。Windows 環境應該使用 Amazon FSx for Windows File Server。

</details>

<details>
<summary>Q2. 為什麼在 EFS 上跑 `chown -R` 或 `find` 可能讓其他程式變慢？</summary>

因為這些指令會大量讀取檔案的中繼資料（擁有者、大小、時間等），在爆量額度模式下，中繼資料操作也會消耗額度。額度被用光，所有共用這個 EFS 的程式都會變慢。

</details>

<details>
<summary>Q3. 現在新建 EFS，傳輸量模式一般建議選哪一種？為什麼？</summary>

一般建議選 Elastic（彈性）模式。它會依實際用量自動調整效能、按用量收費，不用像舊的 Bursting 模式那樣擔心額度用光。只有用量非常穩定且大量時，才需要比較 Provisioned 是否更划算。

</details>

## 延伸閱讀

- [原文英文段落：EFS](https://github.com/open-guides/og-aws#efs)
- [Amazon EFS 使用者指南](http://docs.aws.amazon.com/efs/latest/ug)
- [EFS 效能說明](http://docs.aws.amazon.com/efs/latest/ug/performance.html)
- [EFS 價格](https://aws.amazon.com/efs/pricing/)
