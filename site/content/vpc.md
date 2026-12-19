# VPC：你在 AWS 上的私人網路（含網路安全與安全群組）

> **一句話：** VPC 是你在 AWS 雲端裡專屬、與別人隔開的虛擬網路，你的伺服器、資料庫都住在裡面，誰能進出由你決定。

## 這是什麼？

**VPC（Virtual Private Cloud，虛擬私有雲）** 是 AWS 系統的「虛擬網路層」。你可以把它想成在 AWS 上圈出一塊屬於你自己的網路，在裡面：

- 規劃 IP 位址範圍（例如 `10.0.0.0/16`）
- 切出多個**子網路（Subnet）**，有的可以連外（公有子網路），有的完全不對外（私有子網路）
- 用**路由表（Route table）**決定網路流量往哪走
- 用**安全群組（Security group）**和**網路 ACL** 決定誰能連進來、連出去

大多數 AWS 使用者需要懂 VPC 的基本觀念，但很少人需要鑽研所有細節。VPC 可以設定得很簡單，也可以非常複雜，取決於你的網路與安全需求。

所有 2013 年 12 月 4 日之後建立的 AWS 帳號，預設就是「EC2-VPC」帳號，每個區域都已經有一個**預設 VPC（default VPC）**，新開的機器會自動放進去。

**生活比喻：** VPC 像一個「有圍牆的社區」。社區（VPC）裡分成好幾棟大樓（子網路）：靠大門的大樓可以讓訪客進出（公有子網路），後面的大樓只有住戶能進（私有子網路）。每一戶門口還有自己的門禁（安全群組），只放行名單上的人。社區內部的道路指示牌就是路由表。

## 什麼時候用？

- 適合（其實幾乎一定會用到）：
  - 任何 EC2、RDS、ElastiCache、放在內部的 Lambda 等，都住在 VPC 裡
  - 想把資料庫藏在私有子網路，不讓網際網路直接碰到
  - 需要用 VPN 或專線把公司機房和 AWS 連起來
  - 需要監控、記錄網路流量做資安調查
- 不適合 / 有更好的選擇：
  - 剛入門、規模很小時，預設 VPC 通常就夠用，不必急著自己設計複雜網路
  - 很多 VPC 要互相連通時，一對一的 VPC 對等連線（Peering）會變得很亂，可考慮 Transit Gateway（見「這幾年的變化」）

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| VPC | 虛擬私有雲 | 你在 AWS 上專屬的虛擬網路 |
| CIDR block | CIDR 位址區塊 | 一段 IP 範圍的寫法，例如 `10.0.0.0/16` |
| Subnet | 子網路 | VPC 裡切出的一小段網路，只屬於一個可用區域 |
| Public / Private subnet | 公有 / 私有子網路 | 有路由通往網際網路閘道的是公有，沒有的是私有 |
| Availability Zone (AZ) | 可用區域 | 一個區域裡彼此獨立的資料中心群 |
| Route table | 路由表 | 決定封包要往哪裡送的規則表 |
| Internet Gateway | 網際網路閘道 | VPC 通往網際網路的大門 |
| NAT Gateway | NAT 閘道 | 讓私有子網路的機器「只能主動連出去」上網，外面連不進來 |
| Egress-Only Internet Gateway | 僅輸出網際網路閘道 | IPv6 版的「只出不進」閘道 |
| Security group | 安全群組 | 綁在機器上的虛擬防火牆，預設全部拒絕，只放行你允許的 |
| Network ACL | 網路存取控制清單 | 綁在子網路上的另一層防火牆規則 |
| VPC Peering | VPC 對等連線 | 讓兩個 VPC 互相連通 |
| VPC Endpoint | VPC 端點 | 讓 VPC 內的資源不經網際網路，直接連到 AWS 服務 |
| PrivateLink | PrivateLink（私有連線） | VPC 端點背後的技術，可私下連到 AWS 服務或別人提供的服務 |
| VPC Flow Logs | VPC 流量日誌 | 記錄 VPC 內網路流量的日誌 |
| Bastion host | 跳板機 | 唯一允許從外面 SSH 進來的機器，再從它連到內部機器 |
| VPN | 虛擬私人網路 | 透過加密通道，從外部安全地連進私有網路 |

## 實用技巧

- ⚠️ **安全群組是第一道防線：** 對所有外來連線開放的埠號要非常嚴格。一般來說，如果你使用負載平衡器（CLB、ALB 等），需要對外開放的只有 22 埠（SSH）和你的應用程式使用的埠。安全群組的規則是「**預設全部拒絕**」，只有你明確允許的才會通。
- **埠號衛生（Port hygiene）：** 好習慣是替每一種正式服務挑一個不常見、獨一無二的埠號。例如網站前端用 3010、後端服務用 3020 和 3021、Postgres 用慣例的 5432。再替每一組伺服器設定精細的安全群組。這樣能逼你清楚列出所有服務，也比較不容易出錯：萬一後端伺服器不小心多跑了一個預設 80 埠的 Apache，它也不會被暴露出去。
- **從 EC2-Classic 遷移：** 原文提到舊帳號的 EC2-Classic 環境可參考[這篇遷移文章](https://blog.playfab.com/blog/how-playfab-migrated-ec2-classic-vpc-zero-downtime)，彈性 IP 也可以[在 Classic 與 VPC 之間轉移](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/elastic-ip-addresses-eip.html#using-eip-migration)。（EC2-Classic 現已完全停止服務，見下節。）
- **規模變大要好好規劃網路：** 基本使用時一個預設 VPC 就夠；規模變大後應該更完整地規劃網路拓樸。原文推薦的最佳實務概觀在[這裡](http://blog.flux7.com/blogs/aws/vpc-best-configuration-practices)。
- **考慮用 VPN 控制對私有資源的存取：** 透過 [VPN](http://docs.aws.amazon.com/AmazonVPC/latest/UserGuide/vpn-connections.html) 存取私有 AWS 資源的好處：
  - 對連線和連線嘗試有更好的掌握與控制
  - 被攻擊的面積比較小。例如管理後台如果只在私有網路上、要透過 VPN 才能進去，就算它有安全漏洞，嚴重性也小很多
  - 另一個常見做法（尤其在規模變大、法規要求變嚴、團隊變大時）是在 VPN 後面放一台[跳板機（bastion host）](https://www.pandastrike.com/posts/20141113-bastion-hosts)，所有 SSH 連線都必須經過它
  - 便宜的 VPN 方案：可以用 [OpenVPN](https://openvpn.net/) 這類軟體 VPN。用[官方 AMI](https://docs.openvpn.net/how-to-tutorialsguides/virtual-platforms/amazon-ec2-appliance-ami-quick-start-guide/) 安裝最簡單，但免費授權只能 2 人同時連線；也可以在 Linux 上用 openvpn 套件安裝，不限人數但安裝較麻煩，可用這個[安裝腳本](https://github.com/Nyr/openvpn-install)幫忙
- **安全群組規則可以引用「另一個安全群組」：** 與其寫 IP 範圍（CIDR），不如把來源設成另一個安全群組，這樣「只有屬於那個安全群組的機器」才能連進來。機器增減時不用改規則，更有彈性也更安全。
- **VPC 流量日誌（Flow Logs）：** 可以監控進出 VPC 和 VPC 內部的網路流量。日誌會存到 CloudWatch Logs，可用於資安監控、效能評估和事後鑑識調查。
  - 基本說明見 [VPC Flow Logs 使用指南](http://docs.aws.amazon.com/AmazonVPC/latest/UserGuide/flow-logs.html)
  - 讀取與處理日誌的工具：[flowlogs-reader](https://github.com/obsrvbl/flowlogs-reader)
- **IPv6：** VPC [已支援 IPv6](https://aws.amazon.com/blogs/aws/new-ipv6-support-for-ec2-instances-in-virtual-private-clouds/)，同時推出[僅輸出網際網路閘道（Egress-Only Internet Gateway）](https://docs.aws.amazon.com/AmazonVPC/latest/UserGuide/egress-only-internet-gateway.html)。在 IPv4 用 NAT Gateway 做到「只出不進」的情境，IPv6 就改用僅輸出網際網路閘道。
  - 原文說 IPv6 位址區塊由 Amazon 提供，不能使用你自己擁有的 IPv6 區塊。（現在已可以，見下節。）
  - 新的和既有的 VPC 都可以用 IPv6，只要替 VPC 加上一個 IPv6 CIDR 區塊即可。

### PrivateLink

- [PrivateLink](https://aws.amazon.com/privatelink/) 的用途之一是[介面型 VPC 端點（Interface VPC Endpoints）](https://docs.aws.amazon.com/vpc/latest/userguide/vpce-interface.html)：它會在你的 VPC 子網路中放一張網路介面（ENI），讓你像在本地一樣直接存取 AWS 的 API，**不必繞到網際網路上**。
- 另一個用途是把你自己的服務，透過 [VPC 端點服務（VPC Endpoint Service）](https://docs.aws.amazon.com/vpc/latest/userguide/endpoint-service.html)，私下提供給其他 AWS 帳號使用。
- 價格請見 [PrivateLink 價格頁](https://aws.amazon.com/privatelink/pricing/)。

## 常見陷阱與限制

- 🔸 **範圍限制：** 一個 VPC 只屬於一個帳號的一個區域；子網路只屬於一個 VPC，而且只能在一個可用區域裡。
- 🔸 **安全群組綁定 VPC：** 安全群組只屬於一個 VPC。如果你的架構橫跨多個 VPC，部署與設定工具要考慮到這一點。
- 🔸 **VPC 端點支援的服務有限（原文時期）：** 原文說 [VPC 端點](http://docs.aws.amazon.com/AmazonVPC/latest/UserGuide/vpc-endpoints.html)只支援 S3 和 DynamoDB；如果有安全需求要鎖住 VPC 的對外流量，可以用 [DNS 過濾](https://aws.amazon.com/blogs/security/how-to-add-dns-filtering-to-your-nat-instance-with-squid/)控制連往其他服務的流量。（現在介面型端點已支援大多數 AWS 服務，見下節。）
- ⚠️ **小心選擇 VPC 的 IP 範圍：** 原文提醒如果要用 [ClassicLink](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/vpc-classiclink.html)，私有 IP 範圍不能和 EC2-Classic 重疊。（ClassicLink 已隨 EC2-Classic 停止服務；但「IP 範圍不要和要連通的網路重疊」這個原則對 VPC 對等連線、VPN 仍然非常重要。）
- ⚠️ **VPC 對等連線的資料傳輸費：** 如果要連通多個 VPC，要仔細估算 [VPC 之間的資料傳輸費用](https://aws.amazon.com/vpc/faqs/#Peering_Connections)，某些工作負載可能貴到難以接受。
- ⚠️ **RDS 需要子網路群組：** 新的 RDS 執行個體需要 VPC 裡的[子網路群組（subnet group）](http://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_VPC.WorkingWithRDSInstanceinaVPC.html#USER_VPC.Subnets)。用預設 VPC 不用擔心（每個可用區域都有一個子網路）；自己建 VPC 並打算用 RDS 時，至少要有兩個（位於不同可用區域的）子網路。
- ⚠️ **刪掉預設 VPC 可以重建：** 如果不小心刪了預設 VPC，可以[透過 CLI 或主控台重建](http://docs.aws.amazon.com/AmazonVPC/latest/UserGuide/default-vpc.html#create-default-vpc)。
- ⚠️ **保管好 VPC VPN 的憑證：** 一旦遺失或外洩，VPN 端點必須刪除重建。參考：[更換外洩的憑證](http://docs.aws.amazon.com/AmazonVPC/latest/UserGuide/VPC_VPN.html#CompromisedCredentials)
- ⚠️ **IPv4 和 IPv6 規則要分開設：** 安全群組和路由表對 IPv4 與 IPv6 是分開的，兩種都要記得加上對應的規則。
- 💸 **NAT Gateway 按流量收費：** 代管的 NAT Gateway 比自己管理 [NAT 執行個體](https://docs.aws.amazon.com/AmazonVPC/latest/UserGuide/VPCNATInstance.html)方便，但每 GB 都要付資料處理費。如果要從私有子網路傳好幾 TB 到網際網路，可以考慮[其他方案](http://docs.aws.amazon.com/AmazonVPC/latest/UserGuide/vpc-nat-comparison.html)。特別是從私有子網路大量傳資料到 S3 時，應該建立**閘道型 VPC 端點（Gateway VPC Endpoint）**，讓流量直接走端點而不經過 NAT Gateway，就能省下 [NAT Gateway 的資料處理費](https://aws.amazon.com/vpc/pricing/)。

## 這幾年的變化

- **EC2-Classic 已完全停止：** 原文花了不少篇幅談 EC2-Classic 和遷移；AWS 已在 **2023 年 8 月**完成 EC2-Classic 退役，**ClassicLink** 也一起停止。現在所有資源都在 VPC 裡，相關遷移內容僅供歷史參考。
- **VPC 端點涵蓋大多數服務：** 原文說端點只支援 S3 和 DynamoDB；那是指「閘道型端點」，至今仍只有這兩個（而且免費）。但透過 PrivateLink 的**介面型端點**，現在已支援大多數 AWS 服務（介面型端點按小時與流量計費）。
- **自帶 IPv6 位址：** 原文說不能使用自己的 IPv6 區塊；現在透過 **BYOIP（Bring Your Own IP）** 已可以帶入自己擁有的 IPv4 / IPv6 位址範圍，細節請以 AWS 官方文件為準。
- **公有 IPv4 開始收費：** 2024 年 2 月起，所有公有 IPv4 位址（包含正在使用中的）都按小時收費。這讓 IPv6 和「少用公有 IP」的設計更有經濟誘因。
- **不必再開 22 埠：** 原文說通常要對外開 22 埠做 SSH；現在更推薦用 **Systems Manager Session Manager** 或 **EC2 Instance Connect Endpoint**（2023 年推出）登入機器，可以完全不對外開放 22 埠，也不需要跳板機。
- **代管 VPN：** 原文建議自架 OpenVPN；2018 年 AWS 推出代管的 **AWS Client VPN**，另外也有 **Verified Access** 等不需 VPN 的零信任存取方式。
- **多 VPC 連線：** 2018 年推出 **Transit Gateway**，像一個中央轉運站，讓大量 VPC 和公司機房互連，不必兩兩建立對等連線。2023 年推出的 **VPC Lattice** 則專注在服務對服務的連線。
- **流量日誌去處更多：** 原文說 Flow Logs 存在 CloudWatch Logs；現在也可以直接送到 **S3** 或 **Kinesis Data Firehose**。
- **代管防火牆：** 原文建議用 DNS 過濾鎖住對外流量；現在有 **AWS Network Firewall**（2020）和 **Route 53 Resolver DNS Firewall**（2021）可用。
- **負載平衡器：** 原文提到的 CLB 已是舊世代，新架構多用 ALB 或 NLB。

## 小測驗

<details>
<summary>Q1. 安全群組的預設行為是什麼？為什麼建議用「另一個安全群組」當作規則來源，而不是寫 IP 範圍？</summary>

安全群組預設「全部拒絕」，只有明確允許的流量才會通過。用另一個安全群組當來源，代表「只有屬於那個群組的機器」可以連進來；機器增加、減少或換 IP 時都不用改規則，比寫死 IP 範圍更有彈性、更安全。

</details>

<details>
<summary>Q2. 私有子網路裡的 EC2 每天要上傳好幾 TB 資料到 S3，目前經過 NAT Gateway，費用很高。怎麼改善？</summary>

建立 S3 的「閘道型 VPC 端點（Gateway VPC Endpoint）」，並把路由表指向它。這樣到 S3 的流量直接走端點，不經過 NAT Gateway，就不用付 NAT Gateway 的資料處理費（閘道型端點本身免費）。

</details>

<details>
<summary>Q3. 自己建立 VPC 並想使用 RDS 資料庫，至少需要準備什麼？</summary>

需要一個 RDS 子網路群組（subnet group），而且至少要有兩個子網路，分別位於不同的可用區域。使用預設 VPC 則不用擔心，因為它在每個可用區域都已經有子網路。

</details>

## 延伸閱讀

- [原文英文段落：VPCs, Network Security, and Security Groups](https://github.com/open-guides/og-aws#vpcs-network-security-and-security-groups)
- [Amazon VPC 使用者指南](http://docs.aws.amazon.com/AmazonVPC/latest/UserGuide)
- [EC2 安全群組說明](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-network-security.html)
- [Amazon VPC 價格](https://aws.amazon.com/vpc/pricing/)
