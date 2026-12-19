# Route 53：AWS 的網域名稱與 DNS 服務

> **一句話：** Route 53 負責把好記的網址（例如 `example.com`）翻譯成電腦看得懂的 IP 位址，也可以讓你在這裡買網域。

## 這是什麼？

網路上的每台伺服器都有一個 IP 位址，例如 `203.0.113.10`，但人很難記數字。**DNS（Domain Name System，網域名稱系統）** 就是網路的「電話簿」：你輸入 `example.com`，DNS 告訴你的電腦該連到哪個 IP。

Route 53 是 AWS 的 DNS 服務，主要做三件事：

1. **網域註冊（Domain registration）：** 在這裡買網域、續約
2. **DNS 代管（Hosted zones）：** 設定「這個名稱對應到哪裡」的紀錄
3. **健康檢查與路由政策：** 依使用者位置、延遲、伺服器是否健康，決定要回答哪個 IP

名稱的由來：DNS 使用的網路埠號是 53。

**生活比喻：** Route 53 像「查號台 + 總機」。查號台（DNS）告訴你某家店的電話號碼；聰明的總機（路由政策）還會依你住哪裡，幫你轉到最近的分店，如果某間分店休息（健康檢查失敗），就改轉到別間。

## 什麼時候用？

- 適合：
  - 你的服務主要放在 AWS 上，想要方便地把網域指向負載平衡器、CloudFront、S3 網站等
  - 需要依地理位置或延遲把使用者導到最近的區域
  - 需要搭配健康檢查做自動容錯移轉（Failover）
  - VPC 內部需要私有的 DNS 名稱（Private Hosted Zone）
- 不適合 / 有更好的選擇：
  - 只是很簡單的個人網站，原本的網域商附送的 DNS 也夠用
  - 公司已經長期使用其他 DNS 供應商且有特殊需求
  - 簡單用途下換 DNS 供應商不難，但用了 Route 53 專屬功能（別名紀錄、地理路由）後就比較難搬走

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| DNS | 網域名稱系統 | 把名稱翻成 IP 的網路電話簿 |
| Domain | 網域 | 例如 `example.com` 這個你買下的名字 |
| Hosted zone | 代管區域 | 某個網域所有 DNS 紀錄的集合，像一本小電話簿 |
| Public / Private hosted zone | 公有 / 私有代管區域 | 公有的全世界都查得到；私有的只有指定 VPC 內查得到 |
| Record | 紀錄 | 電話簿裡的一行，例如「www 對應到某 IP」 |
| A record | A 紀錄 | 名稱對應到 IPv4 位址 |
| CNAME | 別名指向紀錄 | 名稱對應到「另一個名稱」 |
| Alias record | 別名紀錄（Route 53 專屬） | 直接指向 AWS 資源（如負載平衡器），由 Route 53 在伺服器端解析 |
| NS record | 名稱伺服器紀錄 | 指出「這個網域由哪幾台 DNS 伺服器負責回答」 |
| Name server | 名稱伺服器 | 實際回答 DNS 查詢的伺服器 |
| Routing policy | 路由政策 | 決定回答哪個結果的規則，例如延遲型、地理型、容錯移轉 |
| Latency-based routing | 延遲型路由 | 把使用者導向延遲最低的 AWS 區域 |
| Zone file | 區域檔 | DNS 紀錄的標準匯出格式 |
| TTL | 存活時間 | DNS 答案可以被快取多久 |

## 實用技巧

- **認識「別名紀錄（Alias record）」：** 這是最值得學的 Route 53 功能。
  - Route 53 支援所有標準 DNS 紀錄類型，但[別名紀錄](http://docs.aws.amazon.com/Route53/latest/DeveloperGuide/resource-record-sets-choosing-alias-non-alias.html)不是 DNS 標準，而是 Route 53 的擴充功能（其他 DNS 供應商也有類似功能，但名稱各不相同）。
  - 別名有點像 CNAME，但它是在 Route 53 伺服器端「內部解析」的。例如：傳統做法是用 CNAME 指向負載平衡器（CLB 或 ALB）的 DNS 名稱；改用別名指向同一個負載平衡器，效果一樣，但外部使用者只會直接看到最終的目標。
  - 別名可以用 API 立即更新，不必擔心 DNS 傳播延遲，所以常是比 CNAME 更好的選擇。
  - 可以用在 CLB、ALB，以及其他 AWS 支援的資源。
  - 有點容易搞混的是：依目標類型不同，別名可以是 A 型或 CNAME 型等。
  - 因為別名是擴充功能，如果匯出成[區域檔（zone file）](https://en.wikipedia.org/wiki/Zone_file)，裡面會多出非標準的「ALIAS」行。
- **延遲型路由：** [延遲型路由（Latency-based routing）](https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy.html#routing-policy-latency)會自動把全球各地的使用者導向離他最近（延遲最低）、你有部署服務的 AWS 區域。
- **網域註冊和 DNS 代管是兩回事：** 在 Route 53 買或轉入網域時，Route 53 會自動指派四台名稱伺服器給它（例如 `ns-2.awsdns-00.com`），也會順便幫你建立一個代管區域。但你不一定要在同一個帳號、甚至不一定要在 Route 53 做 DNS 管理，只要設定 NS 紀錄指向負責的名稱伺服器即可。
  - 一個常見做法：把非常重要的「網域註冊」放在一個專門、嚴格控管的帳號（原文稱 [bastion account](https://cloudonaut.io/your-single-aws-account-is-a-serious-risk/)），而應用程式需要改動的「代管區域」放在另一個帳號管理。

### 一份簡單的 DNS 設定長什麼樣子？（補充）

假設你的網站放在一個 ALB 後面，郵件用別家服務，代管區域裡大概會有這些紀錄（示意，非實際設定）：

| 名稱 | 類型 | 值 | 說明 |
|---|---|---|---|
| `example.com` | A（別名） | 指向你的 ALB | 網域根直接連到網站 |
| `www.example.com` | A（別名） | 指向你的 ALB | 有加 www 也能連 |
| `example.com` | MX | 郵件服務商提供的主機 | 收信用 |
| `example.com` | NS | 四台 `awsdns` 名稱伺服器 | 建立代管區域時自動產生 |

### 替代方案與綁定程度

- 過去 AWS 在 DNS 市場起步較慢（因為企業選 DNS 很看重可靠度與長期合作關係），但 Route 53 已經成熟，成為許多公司的標準選擇。以 DNS 業界的傳統價格來看它很便宜，還內建地理 DNS 等以前屬於「高級版」的功能。如果你已經在用 AWS，用它很方便。
- ⛓ 簡單用途通常不會被綁住，但用了地理路由、別名紀錄等專屬功能後，就會越來越依賴 Route 53。
- 🚪 其他 DNS 供應商很多，從老牌高價的 [UltraDNS](https://www.neustar.biz/services/dns-services)、[Dyn](http://dyn.com/managed-dns/)，到價格較親民的 [DNSMadeEasy](http://www.dnsmadeeasy.com/)。原文提到，多數 DNS 專家認為這個市場不透明，可靠度和效能與價格不太相關。
- ⏱ 在效能測試中，Route 53 通常排在中段，例如 [SolveDNS 報告](http://www.solvedns.com/dns-comparison/)。

## 常見陷阱與限制

- 🔸 **私有代管區域只回應 VPC 內的查詢（原文時期）：** Private Hosted Zone 只回答從 VPC 內發出的 DNS 查詢，所以透過 VPN 或 Direct Connect 從公司機房連進來的查詢，Route 53 不會回答。原文建議的解法是自建[混合雲 DNS 方案](https://d1.awsstatic.com/whitepapers/hybrid-cloud-dns-options-for-vpc.pdf)，或使用 Simple AD 提供的 IP 來查詢。（現在有官方解法，見下節。）
- 🔸 **（補充）DNS 快取：** 一般 DNS 紀錄修改後，因為 TTL 快取，各地使用者可能要過一段時間才看到新結果。重要切換前可以先把 TTL 調短。
- 🔸 **（補充）網域註冊與代管區域分開計費：** 買網域付的是註冊費；代管區域另外按月計費，DNS 查詢量也會計費（查詢 AWS 資源的別名紀錄通常免費），請以 [Route 53 價格頁](https://aws.amazon.com/route53/pricing/) 為準。

## 這幾年的變化

- **混合雲 DNS 有官方解法：** 原文說私有代管區域無法回應 VPN / Direct Connect 來的查詢，要自建方案；2018 年推出 **Route 53 Resolver** 的**輸入端點（Inbound endpoint）與輸出端點（Outbound endpoint）**，公司機房可以透過輸入端點查詢 VPC 的私有 DNS，反之亦然。
- **DNS 防火牆：** 2021 年推出 **Route 53 Resolver DNS Firewall**，可以封鎖 VPC 內查詢惡意網域，也部分取代了原文 VPC 章節提到的「自建 DNS 過濾」做法。
- **DNSSEC：** 2020 年起 Route 53 支援 DNSSEC 簽章，提升 DNS 回應的防偽能力。
- **更多路由政策：** 除了原文提到的延遲型路由，現在還有地理位置、地理鄰近（Geoproximity）、加權、容錯移轉、多值回答，以及 2022 年推出的 **IP 型路由**。
- **災難復原：** 2021 年推出 **Route 53 Application Recovery Controller**，協助管理跨區域的容錯切換。
- **供應商市場變動：** 原文提到的 Dyn 被 Oracle 收購後，其代管 DNS 服務已逐步停止，舊連結可能已失效。其他供應商的現況請自行查證。
- **負載平衡器名稱：** 原文提到的 CLB（Classic Load Balancer）已是舊世代，新架構多用 ALB 或 NLB，別名紀錄一樣適用。

## 小測驗

<details>
<summary>Q1. 要讓 `example.com` 指向一個 ALB（應用程式負載平衡器），用 CNAME 和用 Route 53 別名紀錄，哪個比較好？為什麼？</summary>

通常用別名紀錄比較好。別名紀錄由 Route 53 在伺服器端直接解析，可以用 API 立即更新，不必擔心 DNS 傳播延遲；而且網域根（例如 `example.com` 本身）依 DNS 標準不能用 CNAME，別名紀錄則可以。

</details>

<details>
<summary>Q2. 在 Route 53 買了網域，DNS 紀錄一定要放在同一個 AWS 帳號的 Route 53 裡管理嗎？</summary>

不一定。網域註冊和 DNS 代管是兩個不同的服務。你可以把網域註冊放在一個嚴格控管的帳號，把代管區域放在另一個帳號，甚至放在別家 DNS 供應商，只要名稱伺服器（NS）設定正確即可。

</details>

<details>
<summary>Q3. 原文說公司機房透過 VPN 查不到 VPC 的私有代管區域，現在 AWS 有什麼官方解法？</summary>

使用 Route 53 Resolver 的輸入端點（Inbound endpoint）。公司機房的 DNS 伺服器把相關查詢轉送到這個端點，就能查到 VPC 內的私有 DNS 紀錄。反方向則用輸出端點（Outbound endpoint）。

</details>

## 延伸閱讀

- [原文英文段落：Route 53](https://github.com/open-guides/og-aws#route-53)
- [Route 53 開發者指南](http://docs.aws.amazon.com/Route53/latest/DeveloperGuide/)
- [選擇別名或非別名紀錄](http://docs.aws.amazon.com/Route53/latest/DeveloperGuide/resource-record-sets-choosing-alias-non-alias.html)
- [Route 53 價格](https://aws.amazon.com/route53/pricing/)
