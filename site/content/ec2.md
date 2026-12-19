# EC2：雲端虛擬伺服器

> **一句話：** EC2（Elastic Compute Cloud）讓你在 AWS 上租一台虛擬電腦，要開幾台、要多大、要開多久都可以自己決定。

## 這是什麼？

**EC2** 是雲端運算最基本的服務：一台[虛擬私人伺服器（VPS）](https://en.wikipedia.org/wiki/Virtual_private_server)。每一台叫做一個「**執行個體（instance）**」，可以跑大部分的 Linux、BSD 和 Windows 作業系統。

**生活比喻：** EC2 像「租車」。

- 你可以選車型（**執行個體類型**）：小轎車（便宜、省油）、休旅車（大記憶體）、跑車（高效能 CPU）、卡車（GPU）。
- 可以臨時租（**隨需**，用多少算多少）、長租打折（**預留**），或撿便宜的「剩餘車輛」（**Spot**，便宜但可能被收回）。
- 不用時記得還車（**停止或終止**），不然一直計費。

### 技術背景（原文時代）

- AWS 早期用改良版的 Xen 虛擬化技術；後來推出自家的 **Nitro** 系統（原文當時只用在 C5、M5 等新機型），以及可以直接用實體機的「裸機（bare metal）」機型，例如 `i3.metal`。
- 「EC2」有時指伺服器本身，但其實也包含一整組周邊服務：負載平衡（CLB/ALB/NLB）、固定 IP（Elastic IP）、開機映像檔（AMI）、安全群組（security group）、網路硬碟（EBS）。這些各有章節介紹。

### 💸 價格很複雜

費用依**機型、區域、使用時間（按秒或按小時）和購買方式**而定，從免費（[免費方案](https://aws.amazon.com/free/)）到非常貴都有：

- **[隨需（On-Demand）](https://aws.amazon.com/ec2/pricing/on-demand/)**：用多少付多少，最彈性也最貴。
- **[Spot](https://aws.amazon.com/ec2/spot/)**：用 AWS 的閒置容量，便宜很多，但 AWS 可能隨時收回。
- **[預留執行個體（Reserved Instances）](https://aws.amazon.com/ec2/pricing/reserved-instances/)**：承諾使用 1 或 3 年，換取折扣。

成本管理另有章節說明。

### 網路效能

部分機型的網路效能只標示「低、中、高」這種模糊字眼，有使用者做過[實測](http://stackoverflow.com/questions/18507405/ec2-instance-typess-exact-network-performance)可以參考。

## 什麼時候用？

- 適合：需要一台「完整控制」的伺服器，例如架網站後端、跑資料庫（自己管）、跑舊系統、需要特定作業系統設定。
- 適合：搬家上雲最直接的方式。如果你只是固定跑幾台機器，沒用自動擴展，之後要搬到其他雲端或主機商也不難。
- 適合：需要 GPU 的機器學習或影像算圖。
- 不適合 / 有更好的選擇：
  - 只是放靜態網站：用 S3 + CloudFront 更便宜簡單。
  - 短時間、事件觸發的小程式：用 Lambda 不必管伺服器。
  - 跑容器：可考慮 ECS、EKS 或 Fargate。
  - 只想要一台簡單、固定月費的小主機：AWS 自家的 **Lightsail** 更簡單。
- **其他選擇（替代品）**：Google Cloud、Microsoft Azure、DigitalOcean、Rackspace 等 VPS 供應商。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Instance | 執行個體 | 一台虛擬伺服器 |
| Instance Type | 執行個體類型 | 機型規格，例如 `t3.micro`、`m5.large` |
| Region | 區域 | AWS 在世界各地的資料中心群，例如東京、新加坡 |
| Availability Zone (AZ) | 可用區域 | 一個區域裡彼此獨立的機房 |
| AMI | 機器映像檔 | 開機用的「系統範本」 |
| EBS | 彈性區塊儲存 | 掛在 EC2 上的網路硬碟，關機資料還在 |
| Instance Store | 執行個體儲存 | 機器本身的本機硬碟，停機資料就消失 |
| Security Group | 安全群組 | EC2 的防火牆規則 |
| Key Pair | 金鑰對 | 用 SSH 登入 Linux 機器的鑰匙 |
| Elastic IP | 彈性 IP | 固定不變的公開 IP 位址 |
| On-Demand / Spot / Reserved | 隨需／Spot／預留 | 三種計價方式 |
| Burstable Instance | 可爆發執行個體 | T 系列，平常累積 CPU 點數，忙時消耗 |
| Termination Protection | 終止保護 | 防止誤刪重要機器的開關 |
| User Data | 使用者資料 | 開機時自動執行的設定腳本 |
| HVM / PV | 硬體虛擬化／半虛擬化 | 兩種虛擬化技術，現在只用 HVM |

## 實用技巧

- **🔹 先想好要用哪個區域**：北美很多人預設選 us-east-1（維吉尼亞北部），但要考慮：
  - 服務是否在該區域[都有提供](https://aws.amazon.com/about-aws/global-infrastructure/regional-product-services/)。
  - 價格：不同區域價格可能差 10–30%，us-east-1 通常最便宜。
  - 法規：各國對個資存放有不同規定。
  - （補充）在台灣，常見選擇是東京（ap-northeast-1）或新加坡（ap-southeast-1），延遲較低。請以實際需求和官方區域清單為準。
- **選機型**：EC2 有非常多機型，依 CPU、記憶體、硬碟類型（SSD 或傳統硬碟）、網路頻寬而不同，還有不同世代。
  - 🔹 用 [**ec2instances.info**](http://www.ec2instances.info/) 一次比較規格和價格，比 [AWS 官方機型列表](https://aws.amazon.com/ec2/instance-types/)好用。
  - 不同時間和區域，價格差很多。有時租一台「規格更高」的機器反而更便宜，值得比較。
- **不用時關機**：測試、預備環境（staging）通常不需要 24 小時開著。停止就不收 EC2 運算費（但 EBS 硬碟仍收費）。可用 [Lambda + CloudWatch](https://aws.amazon.com/premiumsupport/knowledge-center/start-stop-lambda-cloudwatch/)、官方 [Instance Scheduler](https://aws.amazon.com/solutions/implementations/instance-scheduler/)，或開源工具 [cloudcycler](https://github.com/fairfaxmedia/cloudcycler) 自動排程開關機。
  - 注意：根磁碟是「執行個體儲存」的機器，關機後資料會全部消失。有狀態的應用請用 EBS 當根磁碟的機器。
- **[專用執行個體](https://aws.amazon.com/ec2/purchasing-options/dedicated-instances/)與[專用主機](https://aws.amazon.com/ec2/dedicated-hosts/)**：整台實體機器只給你用。比較貴，但在效能、法規、軟體授權等需求下可能必要。
- **用 64 位元**：除非有舊系統的限制，一律用 64 位元（`amd64`）。
- **用 HVM**：EC2 有兩種虛擬化：HVM 和 PV。現在 HVM 是標準，[新機型只支援 HVM](https://aws.amazon.com/amazon-linux-ami/instance-type-matrix/)。
- **作業系統**：用 AMI 選擇，可以是 Windows 或 Linux（Ubuntu、Amazon Linux 等）。AMI 另有章節。
- **要不要用 Amazon Linux？** AWS 鼓勵用自家的 [Amazon Linux](https://aws.amazon.com/amazon-linux-ami/)，它經過大量測試、AWS 支援較好。但也有人偏好 Ubuntu 等標準發行版，因為換到其他雲端或在本機開發時，環境可以完全一樣。兩種選擇都很多人用，重點是想清楚再決定。
- **數量有上限**：每個帳號能開的機器數量有預設上限，依機型而不同。
- **⚠️ 開啟終止保護**：重要、長期運作的機器（尤其不在自動擴展群組裡的），請[開啟終止保護](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/terminating-instances.html#Using_ChangingDisableAPITermination)。這能防止手滑一次刪掉一堆機器。
- **SSH 金鑰管理**：
  - 開機器時至少要有一組[金鑰對](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-key-pairs.html)，讓你第一次能登入。
  - 之後在機器上替每個使用者或服務各自設定自己的金鑰，不要共用。
  - 開機用的原始金鑰，只留給管理員建立新機器時用。
- **GPU 機型**：可以租有 GPU 的機器跑機器學習或算圖。原文列了 P3（V100）、P2（K80）、G3（M60）三種（都已是舊世代，見下一節）。
  - AWS 提供 [Deep Learning AMI](https://aws.amazon.com/machine-learning/amis/)，預裝 NVIDIA 驅動、CUDA、TensorFlow、PyTorch 等，上手比較快。
  - ⛓ 但用這類 AMI 可能被綁住，你對軟體版本的控制較少；🔸 預裝太多框架也可能讓開機變慢、環境變複雜。
  - 🔹 GPU 很貴，能接受中斷的工作可以用 Spot 省很多錢。
- **IPv6**：現行機型只要開在有 IPv6 的 VPC 子網路裡，都可以用 IPv6。

## 常見陷阱與限制

- ⚠️ **不要用 SSH 密碼登入**：密碼太不安全，被破解的後果太嚴重。請改用金鑰，並在 `/etc/ssh/sshd_config` 設定 `PasswordAuthentication no` 完全關閉密碼登入。可參考[這篇教學](https://www.digitalocean.com/community/tutorials/how-to-set-up-ssh-keys--2)。
- 🔸 **新機型要選 HVM 的 AMI**，否則根本開不起來。
- ⚠️ **SSH 金鑰檔權限要正確**：用新金鑰登入時，如果本機金鑰檔權限太寬，SSH 會拒絕使用（[常見問題](http://stackoverflow.com/questions/1454629/aws-ssh-access-permission-denied-publickey-issue)）。Linux/macOS 上通常要設成 `chmod 400`。
- 🔸 **機器可能被 AWS 排定退役**：底層硬體出問題時，AWS 會通知你，給你大約幾週時間搬家。
  - 如果根磁碟是 EBS，通常「停止再啟動」一次就會搬到健康的硬體上。但執行個體儲存（臨時硬碟）上的資料會消失。
  - 公開 IP 可能會改變，除非你用 Elastic IP。
- 🔸 **可能收到「前一個主人」的流量**：拿到的 IP 以前可能被別人用過，偶爾會收到奇怪的流量。
- ⚠️ **EC2 API 有呼叫頻率限制**：如果你的自動化（例如自動替換機器、自訂擴展）大量依賴 EC2 API，要知道它會被[限速](http://docs.aws.amazon.com/AWSEC2/latest/APIReference/query-api-troubleshooting.html#api-request-rate)，而且上限不公開，程式要能處理失敗。
- ⚠️ **很多新機型沒有本機硬碟**：只能用 EBS，或只附 NVMe 本機磁碟。規劃時要把 EBS 的效能和費用算進去。
- ⚠️ **資源很多時，API 會逾時**：不要一次列出所有資源，用[篩選條件](https://docs.aws.amazon.com/cli/latest/reference/ec2/describe-instances.html)縮小範圍。
- ⚠️ **T 系列（可爆發）機型的 CPU 點數會用完**：T 系列平常閒置時累積 CPU 點數，忙時消耗。**點數用完後效能會大幅下降**。如果需要長時間高 CPU（例如影片轉檔、高流量網站），請選固定效能機型（如 M、C、R 系列）。
- **User Data 上限 16 KB**：開機腳本最多 [16 KB](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-metadata.html#instancedata-add-user-data)（原始資料，不是 base64 編碼後）。需要更多，就讓腳本從 S3 下載。
- **新帳號可能開不了某些機型**：例如 GPU 機型的初始上限可能是 0，要透過[服務配額](http://docs.aws.amazon.com/general/latest/gr/aws_service_limits.html)申請提高。
- **「吵鬧鄰居（Noisy Neighbor）」問題**：多台虛擬機共用同一台實體機，早期使用者會覺得 CPU 被別人「偷走」（steal time）。原文認為與其抱怨，不如[好好設計雲端架構](https://www.infoworld.com/article/3073503/cloud-computing/debunking-the-clouds-noisy-neighbor-myth.html)來容忍這種變動。
- **專用租用（Dedicated Tenancy）的風險**：專用機器可以避免吵鬧鄰居，但如果 20 台虛擬機都在同一台實體機上，那台實體機維修時，20 台會**同時**下線；共用租用時通常只會影響其中一台。
- 🔸 原文說只有 `i3.metal` 能在 AWS 上跑 Android x86 模擬器（現在有更多裸機機型可選）。

## 這幾年的變化

- **Nitro 成為主流：** 原文說 Nitro 只用在 C5、M5。現在**幾乎所有新世代機型都跑在 Nitro 上**，裸機（`.metal`）機型也多了很多種，不只 `i3.metal`。
- **ARM 處理器 Graviton：** 2018 年起 AWS 推出自家 ARM 架構的 Graviton 處理器（機型名稱帶 `g`，例如 `m7g`、`t4g`），通常比同級 x86 機型便宜、省電。原文沒有提到。
- **Amazon Linux 版本：** 原文說的 Amazon Linux（第一代）已於 2023 年底結束支援；Amazon Linux 2 也已接近或達到支援終點（官方公告為 2026 年 6 月 30 日）。新機器請用 **Amazon Linux 2023**。原文提到的 CentOS 也已停止維護，替代品有 Rocky Linux、AlmaLinux 等。
- **省錢方式：** 2019 年推出 **Savings Plans**，比原本的預留執行個體更彈性（承諾每小時花多少錢，不綁特定機型）。Spot 的計價也在 2017 年後改成較平穩的方式，不再是即時競標。
- **上限改用 vCPU 計算：** 原文說上限是「機器數量」。現在隨需執行個體的上限改成以 **vCPU 總數**計算，可在 Service Quotas 主控台查看和申請。
- **公開 IPv4 開始收費：** **2024 年 2 月起，所有公開 IPv4 位址每小時都要收費**（不論是否正在使用）。小專案也要注意這筆費用。
- **不一定需要 SSH 金鑰：** 現在可以用 **Systems Manager Session Manager** 或 **EC2 Instance Connect** 從瀏覽器或 CLI 登入，不用開 22 port、不用自己管金鑰，更安全。
- **中繼資料 IMDSv2：** 建議所有新機器強制使用 IMDSv2（見 Security 與 IAM 章節）。
- **T 系列預設值：** T3、T4g 等較新的 T 系列，預設是「無限（unlimited）」模式：點數用完不會降速，但超出的部分會另外收費。請留意帳單。
- **GPU 機型：** 原文的 P2、P3、G3 已是舊世代。現在有 P4、P5（NVIDIA A100/H100 等）、G5、G6 等，還有 AWS 自研的 Trainium（訓練）、Inferentia（推論）晶片。具體型號請以官方機型頁為準。
- **HVM / 32 位元：** PV 和 32 位元基本上已經沒人用，新機型全部是 64 位元 HVM。
- **ec2instances.info：** 網站仍在，現由 Vantage 維護。原文提到的 ec2price.com 現況不確定，請以 AWS 官方定價頁為準。

## 小測驗

<details>
<summary>Q1. 你用 t3.micro 跑一個每天都要長時間轉檔影片的程式，可能會遇到什麼問題？</summary>

T 系列是「可爆發」機型，適合平常閒、偶爾忙的工作。長時間高 CPU 會把 CPU 點數用完；舊式設定會大幅降速，新的 unlimited 模式則會多收費。長時間高 CPU 的工作應該選固定效能的機型，例如 C 系列。

</details>

<details>
<summary>Q2. 「停止（stop）」和「終止（terminate）」一台 EC2 有什麼差別？</summary>

停止像「關機」：EBS 硬碟還在，之後可以再開機，停止期間不收運算費，但硬碟仍收費。終止像「把機器丟掉」：機器沒了，預設根磁碟也會被刪除。所以重要機器要開「終止保護」。

</details>

<details>
<summary>Q3. 為什麼不建議用密碼 SSH 登入 EC2？現在有什麼更好的方式？</summary>

密碼容易被暴力破解，一旦被破解後果很嚴重。應該用 SSH 金鑰並關閉密碼登入。現在更好的方式是用 Session Manager 或 EC2 Instance Connect，連 22 port 都不用對外開放。

</details>

## 延伸閱讀

- [原文英文段落：EC2](https://github.com/open-guides/og-aws#ec2)
- [Amazon EC2 使用者指南](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/concepts.html)
- [EC2 機型列表](https://aws.amazon.com/ec2/instance-types/)
- [EC2 定價](https://aws.amazon.com/ec2/pricing/)
