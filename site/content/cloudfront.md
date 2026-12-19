# CloudFront：AWS 的內容傳遞網路（CDN）

> **一句話：** CloudFront 把你網站的圖片、影片、網頁等內容複製到全世界各地的據點，讓使用者從「離自己最近的地方」拿到資料，速度更快。

## 這是什麼？

CloudFront 是 AWS 的**內容傳遞網路（Content Delivery Network, CDN）**。

想像你在台北開了一家很紅的麵包店，全台灣的人都想買。如果每個人都要跑到台北，路程很遠、店門口也會大排長龍。比較聰明的做法是：在高雄、台中、花蓮都開「取貨點」，先把熱賣的麵包送過去，客人就近取貨。

- **台北總店** = 你的**源站（Origin）**，例如 S3 儲存貯體或你的網站伺服器。
- **各地取貨點** = CloudFront 的**節點（Edge Location）**，分布在全世界。
- **先把麵包送過去放著** = **快取（Cache）**。

使用者第一次要某個檔案時，節點會去源站拿，然後存一份在身邊；之後附近的人再要同一個檔案，就直接從節點拿，不用再跑回源站。結果是：

- 使用者等待時間（延遲，latency）變短。
- 源站的負擔變小。
- 從 AWS 傳資料出去的成本，常常比直接從 EC2 或 S3 傳出還划算。

原文寫的是「超過 60 個全球節點」，現在數量已經多很多（見「這幾年的變化」）。

## 什麼時候用？

- 適合：
  - 網站的靜態檔案：圖片、CSS、JavaScript、字型、影片。
  - 用 S3 架設的靜態網站，想加上 HTTPS 和自訂網域。
  - 全世界都有使用者，想讓各地都跑得快。
  - 想在網站前面加一層保護，例如搭配 AWS WAF（網站防火牆）和 AWS Shield（防 DDoS 攻擊）。
  - API 或動態網頁，也可以透過 CloudFront 加速連線（不一定要快取）。
- 不適合 / 有更好的選擇：
  - 只有你自己或公司內部少數人使用的系統，加 CDN 的效益不大。
  - 內容每秒都在變、完全不能快取，又不需要全球加速時，好處有限。
  - CDN 市場很分散，Cloudflare、Akamai、Fastly 等也是常見選擇。原文提醒：CloudFront 雖然已是領導者之一，但不同 CDN 各有強項，可以依需求比較。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| CDN (Content Delivery Network) | 內容傳遞網路 | 在世界各地放「分店」，讓使用者就近拿資料 |
| Distribution | 分配（發佈） | 你在 CloudFront 建立的一組設定，等於「一個 CDN 服務入口」，會拿到一個 `xxxx.cloudfront.net` 網址 |
| Origin | 源站 | 真正存放原始內容的地方，例如 S3 或你的網站伺服器 |
| Edge Location | 節點（邊緣據點） | 散布在全球、負責快取與回應使用者的機房 |
| Cache | 快取 | 先存一份副本，下次直接給，不用再跟源站要 |
| TTL (Time To Live) | 存活時間 | 快取副本可以放多久，過期後要回源站確認 |
| Invalidation | 失效（清除快取） | 強制讓節點丟掉舊副本，下次重新跟源站拿 |
| Cache Behavior | 快取行為 | 依網址路徑設定不同規則，例如 `/images/*` 快取一天、`/api/*` 不快取 |
| SNI (Server Name Indication) | 伺服器名稱指示 | HTTPS 的一個擴充功能，讓多個網站共用同一個 IP 也能各自使用憑證 |
| Query String | 查詢字串 | 網址中 `?` 後面的部分，例如 `style.css?v=2` |

## 實用技巧

- **IPv6 預設就開啟**：CloudFront 支援 IPv6，新建的 distribution 預設啟用，搭配 WAF 也能用。參考：[IPv6 support announcement](https://aws.amazon.com/about-aws/whats-new/2016/10/ipv6-support-for-cloudfront-waf-and-s3-transfer-acceleration/)
- **支援 HTTP/2**：可以讓網頁載入更有效率。使用者端必須支援 TLS 1.2 和 SNI（現代瀏覽器都支援）。參考：[Supported HTTP versions](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/distribution-web-values-specify.html#DownloadDistValuesSupportedHTTPVersions)
- **不只能下載，也能上傳**：大家最常用 CloudFront 來「讀」內容（GET、HEAD），但它從 2013 年起也支援上傳類請求（POST、PUT、DELETE、OPTIONS、PATCH）。
  - 要在建立 distribution 時設定「允許的 HTTP 方法（Allowed HTTP Methods）」才會開啟。參考：[Allowed HTTP methods](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/distribution-web-values-specify.html#DownloadDistValuesAllowedHTTPMethods)
  - 有趣的是，「收資料進來」的費用通常比「送資料出去」便宜。參考：[CloudFront 價格](https://aws.amazon.com/cloudfront/pricing/)
- **HTTPS 用 SNI 就好**：基本版的 CloudFront 透過 SNI 支援 HTTPS，所有現代瀏覽器都沒問題。只有在必須支援很舊的瀏覽器時，才需要付費租「專屬 IP」，每月要好幾百美元。參考：[Using HTTPS with CloudFront](http://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/SecureConnections.html)
- **一律用 HTTPS**：現在網站都應該盡量用 TLS 加密。[Ilya Grigorik 整理的表格](https://istlsfastyet.com/#cdn-paas) 比較了各家 CDN 的 TLS 效能功能。
- **清除快取要想清楚（又慢又可能要錢）**：CloudFront 可以讓節點上的檔案「失效」，但通常要好幾分鐘才會傳到所有節點；每月前 1000 筆路徑免費，之後每筆約 0.005 美元。原文也提到，有些其他 CDN 在這方面做得更好。參考：[Invalidating files](http://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Invalidation.html)
- **用「版本號」取代清除快取**：比清除快取更簡單、而且立刻生效的做法是：讓 CloudFront 依查詢字串分開快取，然後在常更新的檔案網址後面加上版本號，例如 `app.js?v=3`。檔案一改，版本號跟著改，使用者自然拿到新檔案。參考：[Caching based on query string](http://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/QueryStringParameters.html)
  - （補充）現在更常見的做法是把版本號直接放進檔名，例如 `app.3f9a2c.js`，前端打包工具大多會自動幫你做。
- **記得開壓縮**：如果源站是 S3 或其他「不會自己壓縮」的來源，建議開啟 CloudFront 的自動壓縮，網頁會小很多、載入更快。參考：[Serving compressed files](http://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/ServingCompressedFiles.html)

## 常見陷阱與限制

- 🔸 **S3 有兩種網址，別選錯**：S3 的「一般存取網址」和「靜態網站網址」不一樣。
  - 一般網址長得像：`bucketname.s3.amazonaws.com`
  - 靜態網站網址長得像：`bucketname.s3-website-us-east-1.amazonaws.com`（依區域不同）
  - 如果你需要「轉址」和「自訂錯誤頁面」（例如 404 頁面），源站要填**靜態網站網址**。
- 🔸 **預設不會轉送 Host 標頭**：CloudFront 預設不會把瀏覽器送來的 `Host:` 標頭傳給源站。如果你的源站是「一台伺服器、靠 Host 標頭分辨多個網站」，就會出問題。可以在快取行為設定中開啟轉送。參考：[Request headers behavior](http://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/RequestAndResponseBehaviorCustomOrigin.html#request-custom-headers-behavior)
- 🔸 **4096 位元憑證**：原文寫到 2016 年底，CloudFront 不支援 4096 位元的 SSL 憑證，外部買來的憑證要用 2048 位元。（這點可能已改變，請以 AWS 官方文件為準。）
- 🔸 **IPv6 只到 CloudFront 為止**：使用者連到 CloudFront 可以用 IPv6，但原文寫的時候，CloudFront 連回源站仍然只用 IPv4。
- （補充）⚠️ **改設定要等**：修改 distribution 設定後，要等它「部署」到全球節點，通常需要幾分鐘，期間不同地方看到的行為可能不一致。
- （補充）🔸 **快取設太久，改了東西看不到**：TTL 設很長時，你更新了源站檔案，使用者仍可能看到舊版。上線前先規劃好「怎麼更新」（版本號或清除快取）。

## 這幾年的變化

- **節點數量**：原文說「超過 60 個節點」，現在 CloudFront 的全球據點已經是數百個等級（確切數字請以 [CloudFront 官方頁面](https://aws.amazon.com/cloudfront/features/) 為準）。
- **S3 權限控管改用 OAC**：原文時代常用「Origin Access Identity（OAI）」讓只有 CloudFront 能讀 S3；2022 年起 AWS 推出 **Origin Access Control（OAC）**，並建議新設定改用 OAC。
- **在節點上跑程式**：原文沒提到。現在有 **Lambda@Edge**（2017 年推出）和更輕量的 **CloudFront Functions**（2021 年推出），可以在節點上改寫網址、加標頭、做簡單的驗證等。
- **快取設定方式改了**：2020 年起有「快取政策（Cache Policy）」與「源站請求政策（Origin Request Policy）」，原文說的「轉送 Host 標頭」「依查詢字串快取」等，現在主要在這些政策裡設定。
- **HTTP/3**：原文說支援 HTTP/2，現在也支援 HTTP/3（2022 年推出）。
- **壓縮**：原文時代主要是 Gzip，現在也支援 Brotli 壓縮。
- **免費額度變大**：2021 年底起，AWS 的永久免費方案包含每月 1 TB 的 CloudFront 資料傳出量（細節請以官方價目表為準）。
- **憑證**：搭配 AWS Certificate Manager（ACM）可以免費取得 SSL 憑證，但要給 CloudFront 用的憑證必須建立在 **美東（us-east-1）區域**，這是新手常踩的雷。
- **4096 位元憑證與 IPv6 回源**：這兩項原文提到的限制，近年可能已有改變，請以 AWS 官方文件為準。

## 小測驗

<details>
<summary>Q1. 你更新了網站的 `style.css`，但使用者一直看到舊樣式。除了「清除快取（Invalidation）」以外，原文推薦什麼更簡單又立即的方法？</summary>

在檔案網址加上版本號，例如從 `style.css?v=1` 改成 `style.css?v=2`，並讓 CloudFront 依查詢字串分開快取。網址一變，CloudFront 就當作新檔案去源站拿，立刻生效，也不用付清除快取的費用。

</details>

<details>
<summary>Q2. 你用 S3 架靜態網站，希望找不到網頁時顯示自訂的 404 頁面。CloudFront 的源站應該填哪一種 S3 網址？</summary>

要填 S3 的**靜態網站網址**，例如 `bucketname.s3-website-us-east-1.amazonaws.com`。一般的 `bucketname.s3.amazonaws.com` 不支援轉址和自訂錯誤頁面。

</details>

<details>
<summary>Q3. 為什麼一般情況下不需要為 CloudFront 的 HTTPS 付錢租「專屬 IP」？</summary>

因為 CloudFront 透過 SNI 支援 HTTPS，所有現代瀏覽器都支援 SNI，多個網站可以共用 IP 各自使用憑證。只有要支援很舊、不支援 SNI 的瀏覽器時，才需要每月好幾百美元的專屬 IP。

</details>

## 延伸閱讀

- [原文英文段落：CloudFront](https://github.com/open-guides/og-aws#cloudfront)
- [CloudFront 開發者指南（官方）](http://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/)
- [CloudFront 常見問題（官方）](https://aws.amazon.com/cloudfront/faqs/)
- [CloudFront 價格（官方）](https://aws.amazon.com/cloudfront/pricing/)
