# Load Balancers：把流量分給多台伺服器的負載平衡器（含 CLB、ALB）

> **一句話：** 負載平衡器（Load Balancer）站在你的伺服器前面，把使用者的請求平均分給後面好幾台機器，壞掉的機器會自動被跳過。

## 這是什麼？

當網站只有一台伺服器時，使用者直接連過去就好。但當你有好幾台伺服器，就需要一個「總機」負責分配：這個請求給 A、下個請求給 B，而且要知道哪台機器掛了、不要再把人送過去。這個總機就是負載平衡器。

**生活比喻：** 負載平衡器就像銀行門口的取號機加叫號員。客人（請求）一進門先取號，叫號員看哪個櫃台（伺服器）有空就叫過去；某個櫃台員工請假（健康檢查失敗），叫號員就不再叫人過去。

AWS 的負載平衡器統稱 **Elastic Load Balancing（ELB）**。原文寫作時有三種：

| 種類 | 推出時間 | 工作層級 | 白話說明 |
|---|---|---|---|
| CLB（Classic Load Balancer，傳統負載平衡器） | 2009 | 第 4 層 TCP + 第 7 層 HTTP | 最早的版本，以前就叫「ELB」，功能最陽春 |
| ALB（Application Load Balancer，應用程式負載平衡器） | 2016 | 第 7 層 HTTP/HTTPS | 看得懂網址、網域，可以依規則分流 |
| NLB（Network Load Balancer，網路負載平衡器） | 2017 | 第 4 層 TCP（現在也支援 UDP、TLS） | 速度快、可以有固定 IP，不看 HTTP 內容 |

> 小提醒：舊文件、舊工具、舊部落格裡講的「ELB」，常常其實是指現在的 CLB。

原文整理的三者差異（以原文時代為準）：

- **SSL/TLS 卸載：** CLB 和 ALB 都可以幫你處理 HTTPS 憑證（SSL termination），後面的伺服器就不用自己處理加密。
- **健康檢查：** 三種都能主動檢查後端機器，不健康的會被移出名單。
- **路由規則：** CLB 不支援依規則分流；ALB 支援依網域、路徑等規則分流；原文說 NLB 的路由選項最多（例如可以用 IP 註冊目標，包含 VPC 外面的機器）。
- **連接埠：** CLB 只能把流量送到後端機器上**一個固定的連接埠（port）**；ALB 可以對每台機器設不同連接埠，所以很適合 ECS 這類「容器隨機分配連接埠」的環境。NLB 也支援同一個 IP 多個連接埠。
- **網路環境：** CLB 在舊的 EC2-Classic 和 VPC 都能用；ALB 只能在 VPC 用。
- **地端目標：** ALB 可以用私有 IP（RFC1918 範圍）註冊目標，所以能透過 VPN 或 Direct Connect 把流量送回公司機房的伺服器。

## 什麼時候用？

- 適合：
  - 網站或 API 有兩台以上伺服器，要分流、要容錯。
  - **就算只有一台伺服器，也建議前面放一個：** 之後要換機器、升級時，只要在負載平衡器裡換掉後端，不用改 DNS（DNS 改了要等很久才生效），也比較容易處理 HTTPS。
  - 要做「藍綠部署」：新版本開好後切過去，有問題再切回來。
- 怎麼選：
  - 一般網站、API（HTTP/HTTPS） → **ALB**。
  - 需要固定 IP、極低延遲、非 HTTP 的 TCP/UDP 服務（例如遊戲伺服器、資料庫代理） → **NLB**。
  - 要把流量導給防火牆等網路設備檢查 → **GWLB**（見「這幾年的變化」）。
  - **新系統不要再選 CLB。**
- 不適合 / 有更好的選擇：
  - 純靜態網站 → S3 + CloudFront 就好，不需要負載平衡器。
  - 預算極低的個人練習專案 → 負載平衡器有固定的每小時費用，單機練習時可以先不用。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Load balancer | 負載平衡器 | 把請求分給多台伺服器的總機 |
| Listener | 監聽器 | 負載平衡器在某個連接埠（如 443）上「聽」請求的設定 |
| Target group | 目標群組 | ALB/NLB 把請求送去的一組後端（EC2、IP、容器、Lambda） |
| Health check | 健康檢查 | 定期戳一下後端，看它是否正常 |
| SSL/TLS termination | SSL 卸載 | 由負載平衡器解開 HTTPS 加密，後端只處理一般 HTTP |
| SNI | 伺服器名稱指示 | Server Name Indication，讓同一個 IP 依網域提供不同憑證 |
| Cross-zone load balancing | 跨區域負載平衡 | 允許把請求送到其他可用區域的機器 |
| X-Forwarded-For | 轉送來源標頭 | 負載平衡器在 HTTP 標頭裡告訴後端「真正的使用者 IP」 |
| Proxy Protocol | 代理協定 | 在 TCP 層傳遞使用者真實 IP 的方法 |
| Pre-warming | 預熱 | 事先讓負載平衡器擴大規模，以應付即將到來的大流量 |
| Layer 4 / Layer 7 | 第 4 層 / 第 7 層 | 4 層只看 IP 和連接埠；7 層看得懂 HTTP 網址與標頭 |

## 實用技巧

### 通用技巧

- **沒有特殊需求就用預設選擇：** 原文建議，如果你對負載平衡沒有特別想法，也沒有複雜分流需求，直接用 AWS 的負載平衡器就好（原文說 CLB 或 ALB，現在應選 ALB）。
- **單機也放一個負載平衡器：** 理由如上：日後升級彈性大、不用改 DNS、HTTPS 好處理。
- **它其實是很多台機器：** CLB 和 ALB 內部是一群跑在 EC2 上的軟體負載平衡器，再用 DNS 把流量分給它們。所以它會有很多個 IP，每個可用區域至少一個，流量大時會更多。
- **擴充不是瞬間的：** CLB 和 ALB 可以撐非常大的流量，但「長大」需要時間。如果你預期會突然湧入大量流量（例如限時搶購），可以事先做壓力測試讓它先擴大，或[聯絡 AWS](http://aws.amazon.com/articles/1636185810492479) 請他們幫你「預熱」。
- **取得使用者真實 IP：** 經過負載平衡器之後，後端看到的來源 IP 是負載平衡器的。HTTP 模式下，CLB / ALB 會加上標準的 [X-Forwarded-For](https://en.wikipedia.org/wiki/X-Forwarded-For) 標頭，後端從這裡讀出使用者真正的 IP。TCP 模式則要用 [Proxy Protocol](http://docs.aws.amazon.com/ElasticLoadBalancing/latest/DeveloperGuide/enable-proxy-protocol.html)。
- **用負載平衡器做部署切換：** 常見做法是先開一組跑新版本的機器，把負載平衡器的後端換成新的那組；舊的那組先留一兩個小時，有問題就切回去，沒問題再關掉。
- **更換憑證但保留同一個 ARN：** 如果你的憑證放在 IAM（舊做法），通常換憑證要上傳新的、再把所有資源改成新的 ARN（AWS 資源的唯一識別碼），很麻煩。原文提供一個保留原 ARN 的流程：
  1. 用一個新名稱上傳新憑證（例如 `fuzzy.com.new`）。
  2. 把舊憑證改名（例如 `fuzzy.com` 改成 `fuzzy.com.expired`）。
  3. 把新憑證改成舊憑證原本的名字（`fuzzy.com.new` 改成 `fuzzy.com`）。
  4. 「動一下」監聽器讓它重新讀取：ALB 用原本的設定呼叫 `modify-listener`；CLB 用原本的設定呼叫 `create-load-balancer-listeners`。

  （現在更建議用 ACM 管理憑證，它會自動續約，就不需要這套流程了。）

### ALB 技巧

- **適合容器環境：** ECS 這類會動態分配連接埠的叢集，用 ALB 最方便。
- **依網域分流：** [Host-based routing](http://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-listeners.html#host-conditions)，例如 `api.mydomain.com` 送到目標群組 1，`blog.mydomain.com` 送到目標群組 2。
- **依路徑分流：** [Path-based routing](http://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-listeners.html#path-conditions)，例如 `/api/*` 送到目標群組 1，`/blog/*` 送到目標群組 2。
- **ALB 支援 WebSocket 和 HTTP/2、IPv6、以 IP 當目標：** 這些在原文時代都是陸續新增的功能。在 ALB 出現以前，要支援這類功能得用 TCP 模式加 Proxy Protocol，很麻煩。

### CLB 技巧

- **最佳實務文章：** 如果你大量使用 CLB，原文推薦必讀[這篇文章](http://aws.amazon.com/articles/1636185810492479)。

## 常見陷阱與限制

### 通用陷阱

- ⚠️ **CLB / ALB 沒有固定 IP：** 不同使用者看到的 IP 不同，同一個使用者過一陣子看到的也會變。一般消費者網站沒差，但有些企業客戶會要求「給我固定 IP 讓我加白名單」。**千萬不要**把負載平衡器的網域查出 IP 後寫成 DNS 的 A 紀錄，一開始能用，之後一定會壞。要固定 IP 請用 NLB（可綁 Elastic IP）。
- ⚠️ **DNS 快取太久會出事：** 有些程式或反向代理會把 DNS 查詢結果記很久，但 CLB/ALB 的 IP 會變，過幾分鐘、幾小時或幾天後就連不上了。要特別注意 [Java 的設定](http://docs.oracle.com/javase/8/docs/api/java/net/InetAddress.html)（[調整方法](http://docs.aws.amazon.com/AWSSdkDocsJava/latest/DeveloperGuide/java-dg-jvm-ttl.html)），以及 nginx 當反向代理時[預設只在啟動時查一次 DNS](https://www.jethrocarr.com/2013/11/02/nginx-reverse-proxies-and-dns-resolution/)（有[解法](https://tenzer.dk/nginx-with-dynamic-upstreams/)）。
- ⚠️ **IP 可能被別的客戶接手：** IP 回收後可能很快就分配給別家公司。如果你的客戶端快取了舊 IP 又沒用 HTTPS 驗證伺服器，不只會出錯，還可能收到**完全不同公司服務**的回應！
- 🔸 **反過來，你也可能收到別人的怪請求：** 經營服務的一方，偶爾會看到別家公司客戶端送來的莫名請求，多半是後端 API 程式快取了舊 IP。
- ⚠️ **不擅長應付突發流量：** CLB/ALB 擴充需要時間，預期有尖峰時，要先逐步增加流量來「預熱」。
- ⚠️ **健康檢查要小心調：** 如果「判定壞掉」太積極、「判定恢復」又太保守，服務可能會無預警中斷幾秒到幾分鐘。若再搭配 Auto Scaling 自動砍掉被判不健康的機器，問題會更嚴重。
- ⚠️ **CLB 的 HTTPS 不支援 SNI：** 一個 CLB 只能掛一張憑證。需要多個網域時，可以用含多個網域的憑證（SAN 憑證），或改用 TCP 模式、讓後端自己處理 SSL。（ALB 支援 SNI。）
- 🔸 **數量上限：** 每個區域的 ALB、CLB、NLB 數量各有上限，原文（2017 年底）說預設各 20 個，ALB 和 CLB 很容易申請提高，NLB 則比較難。現在的數字請以 AWS 官方 Service Quotas 為準。
- 🔸 **NLB 跨 VPC 的舊限制：** 原文說，透過 VPC Peering 或 AWS VPN 連 NLB 時，只有 C5、i3.metal、M5 這些機型的 EC2 才能連，而且 Peering 的兩個 VPC 必須在同一區域。詳見[疑難排解](https://docs.aws.amazon.com/elasticloadbalancing/latest/network/load-balancer-troubleshooting.html#target-not-in-service)。這是舊時代的限制，現在大多已放寬，請以官方文件為準。

### CLB 專屬陷阱

- **功能比較陽春：** CLB 沒有傳統硬體負載平衡器的精細控制。不過對一般 HTTP 網站、用 cookie 存 session、或只需要 SSL 卸載的情況，它還是夠用。
- 🔸 **預設不會跨可用區域送流量：** 原文時代 CLB 預設不把 A 區的流量送到 B 區的機器。如果某個 AZ 最後一台機器掛了，即使其他 AZ 還有健康的機器，也會[回 503 錯誤](http://docs.aws.amazon.com/elasticloadbalancing/latest/classic/ts-elb-error-message.html#ts-elb-errorcodes-http503)。每個 AZ 少於兩台機器時，幾乎一定要[開啟跨區域負載平衡](http://docs.aws.amazon.com/elasticloadbalancing/latest/classic/enable-disable-crosszone-lb.html#enable-cross-zone)。
- 🔸 **不支援複雜規則：** 例如不能像 HAProxy 那樣用正規表示式比對網址來分流。
- **根網域（apex）設定：** 以前無法讓 `example.com`（沒有 www 的根網域）指向 CLB，因為根網域只能用 A 紀錄、不能用 CNAME。現在用 Route 53 的「別名紀錄（alias record）」就可以直接指向負載平衡器。
- 🔸 **內部連線會共用：** CLB 對後端使用 HTTP keep-alive（連線重複使用），所以不同使用者的請求可能走在同一條後端 TCP 連線上。**永遠不要假設同一條 TCP 連線上的請求都來自同一個使用者！**
- 🔸 **網路 ACL 會被檢查：** CLB 和同一子網路內後端機器之間的流量，**會**經過網路 ACL（Network ACL）規則檢查（一般 EC2 對 EC2 在同子網路內則不會）。如果你刪掉了預設的「全部允許」規則，記得加上允許健康檢查連接埠和監聽連接埠的規則。
- **IPv6：** 原文（2016 年底）說 VPC 裡的 CLB 不支援 IPv6，只有 EC2-Classic 裡的 CLB 用 dualstack 網域名稱才支援。

### ALB 專屬陷阱

- 🔸 **HTTP/2 只能走 HTTPS：** 不支援明文的 HTTP/2。
- 🔸 **原文說 HTTP/2 只到使用者端：** ALB 對後端機器只用 HTTP/1.1。（現在已可設定用 HTTP/2 或 gRPC 連後端，見下方變化。）
- **只做 HTTP 分流，不做依連接埠的 TCP 分流。**
- **健康檢查連接埠的限制：** 目標群組裡的機器，要嘛用同一個固定的健康檢查連接埠，要嘛健康檢查連接埠就是應用程式本身的連接埠；不能每台各設一個跟應用程式不同的健康檢查連接埠。
- **只能在 VPC 使用。**
- **全部不健康時會「全部都送」：** 如果目標群組裡沒有任何一台是健康的，ALB 會把請求送給所有目標。例如服務啟動要很久（期間健康檢查都失敗），請求還是會在它啟動途中送進去。
- 📜 **憑證數量：** ALB 雖然[支援 SNI](https://aws.amazon.com/about-aws/whats-new/2017/10/elastic-load-balancing-application-load-balancers-now-support-multiple-ssl-certificates-and-smart-certificate-selection-using-server-name-indication-sni/)，原文說每個 ALB 最多 25 張 HTTPS 憑證。現在的上限請以官方配額說明為準。

## 這幾年的變化

- **CLB 已是「舊世代（previous generation）」：** 原文把 CLB 當成主要選項之一，現在 AWS 官方明確建議新系統使用 ALB 或 NLB，並提供從 CLB 遷移的工具。原文多處「用 CLB 或 ALB 都可以」的建議，現在都應理解為「用 ALB」。
- **EC2-Classic 已退役：** 原文常提到 EC2-Classic（2013 年以前的舊網路環境），AWS 已在 2023 年完成退役，現在所有資源都在 VPC 裡。跟 EC2-Classic 有關的 CLB 說明都已不適用。
- **NLB 變強了：** 原文時代 NLB 只做 TCP。之後陸續支援 TLS 卸載（2019）、UDP、每個 AZ 可綁 Elastic IP 取得固定 IP，2023 年起也能套用安全群組（Security Group）。需要固定 IP 時，NLB 是標準答案（也可以在 NLB 後面再接 ALB）。
- **GWLB 推出（2020）：** Gateway Load Balancer（閘道負載平衡器）是第四種，用來把流量導給第三方防火牆、入侵偵測等網路設備檢查，一般網站用不到。
- **ALB 功能大幅增加：** 現在 ALB 可以把 Lambda 函式當目標、支援 gRPC 與連到後端的 HTTP/2、依 HTTP 標頭 / 查詢參數 / 來源 IP 分流、加權目標群組（方便做金絲雀部署）、直接回傳固定回應或轉址、內建登入驗證（Cognito / OIDC），並可搭配 AWS WAF 防火牆。
- **跨區域負載平衡：** ALB 的跨區域負載平衡預設就是開啟的；原文說的 CLB 預設不跨區問題，主要是 CLB 的舊行為。
- **憑證改用 ACM：** 現在建議用 AWS Certificate Manager（ACM）申請免費公開憑證並自動續約，原文那套「改名換憑證」流程多半用不到了。
- **預熱的新做法：** 原文說要聯絡 AWS 預熱；AWS 後來推出「負載平衡器容量單位預留（LCU reservation）」讓你自己事先預留容量。細節請以 AWS 官方文件為準。
- **公有 IPv4 開始收費：** 2024 年 2 月起，AWS 對所有公有 IPv4 位址按小時收費，對外的負載平衡器每個 AZ 的公有 IP 也包含在內，成本要算進去。

## 小測驗

<details>
<summary>Q1. 我要架一個新的網站，想依網址路徑把 `/api/*` 和 `/blog/*` 分給不同的伺服器群，該選哪一種負載平衡器？</summary>

選 ALB（應用程式負載平衡器）。ALB 工作在 HTTP 層，看得懂網址路徑和網域，可以設定 path-based 或 host-based 規則分流。CLB 做不到，而且已是舊世代。

</details>

<details>
<summary>Q2. 企業客戶要求「給我們一個固定 IP 加入防火牆白名單」，我把 ALB 的網域查出 IP 給他可以嗎？</summary>

不行。ALB 的 IP 會變動，甚至可能被別的 AWS 客戶接手，寫死 IP 遲早會壞。需要固定 IP 時應該用 NLB 並綁定 Elastic IP（必要時 NLB 後面再接 ALB）。

</details>

<details>
<summary>Q3. 我的網站只有一台伺服器，為什麼原文還建議在前面放負載平衡器？</summary>

因為之後換機器、升級時，只要在負載平衡器後面替換伺服器即可，不需要改 DNS（DNS 生效要等很久）；同時也能讓負載平衡器負責 HTTPS 憑證，比較省事。缺點是會多一筆固定費用。

</details>

## 延伸閱讀

- [原文英文段落：Load Balancers](https://github.com/open-guides/og-aws#load-balancers)（另有 [CLB](https://github.com/open-guides/og-aws#clb)、[ALB](https://github.com/open-guides/og-aws#alb) 段落）
- [Elastic Load Balancing 使用者指南](https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/what-is-load-balancing.html)
- [Application Load Balancer 文件](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/introduction.html)
- [ALB 常見問題](https://aws.amazon.com/elasticloadbalancing/applicationloadbalancer/faqs/)
