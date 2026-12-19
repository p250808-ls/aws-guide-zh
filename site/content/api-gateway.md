# API Gateway：幫你的程式開一個安全的「對外窗口」

> **一句話：** API Gateway 是一個代管的 API 大門，外面的人用網址呼叫它，它再把請求轉給後面的 Lambda、EC2 或其他服務處理。

## 這是什麼？

API（Application Programming Interface，應用程式介面）是程式和程式之間溝通的「約定」。例如手機 App 要查天氣，就會去呼叫某個網址（API），拿回天氣資料。

API Gateway 就是 AWS 幫你代管的「API 前門」。它負責：

- 給你一個 HTTPS 網址，接收外部的請求
- 檢查請求者是不是有權限（身分驗證）
- 限流，避免被大量請求灌爆
- 把請求轉給後面真正做事的服務（Lambda、Elastic Beanstalk、EC2 或任何 HTTP 服務）
- 記錄日誌到 CloudWatch

搭配 Lambda 使用時，你完全不用管任何伺服器，就能做出一個網站後端，這就是常說的「無伺服器（Serverless）」架構。

**生活比喻：** API Gateway 像大樓一樓的「櫃台」。訪客（請求）不能直接衝上樓，要先到櫃台登記、確認身分，櫃台再打電話請對應樓層的人（Lambda 或伺服器）處理，最後把結果交還給訪客。櫃台也會記下每位訪客的來訪紀錄。

## 什麼時候用？

- 適合：
  - 搭配 Lambda 做無伺服器的網站或 App 後端
  - 想要現成的身分驗證、限流、日誌，而不想自己架 nginx 之類的閘道
  - 要把內部服務安全地開放給外部（合作夥伴、手機 App）
  - 需要 WebSocket 即時通訊的應用（後來才支援，見「這幾年的變化」）
- 不適合 / 有更好的選擇：
  - 只需要一個非常簡單的 Lambda 網址：可考慮 Lambda Function URLs（2022 年推出）
  - 單純的網站流量分流到一群伺服器：Application Load Balancer（ALB）通常更便宜直接
  - 需要很長的請求處理時間（API Gateway 有逾時上限）
  - 想自己完全掌控、跨雲端的閘道：可考慮開源的 Kong 或 Tyk

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| API | 應用程式介面 | 程式之間溝通的約定，通常是一組網址加上規則 |
| Resource | 資源 | API 裡的一個路徑，例如 `/users` |
| Method | 方法 | 對資源做什麼動作，例如 GET（讀取）、POST（新增） |
| Integration | 整合 | API Gateway 背後要把請求轉給誰，例如 Lambda 或某個 HTTP 網址 |
| Stage | 階段 | API 的一個部署環境，例如 `dev`、`prod` |
| Deployment | 部署 | 把你改好的 API 設定「正式發布」到某個階段 |
| Authorizer | 授權器 | 檢查請求者有沒有權限的機制，例如 Cognito 或自訂 Lambda |
| Cognito | Cognito（使用者身分服務） | AWS 的會員登入服務，可直接接到 API Gateway 做驗證 |
| OpenAPI / Swagger | OpenAPI 規格 | 一種描述 API 的標準格式，可用工具自動產生程式碼或文件 |
| REST / RPC | REST 風格 / RPC 風格 | 兩種設計 API 的方式：REST 以「資源」為中心，RPC 以「動作」為中心 |
| Edge location | 邊緣節點 | AWS 分布在世界各地的據點，讓使用者就近連線 |

## 實用技巧

- **已支援二進位資料：** 2016 年 11 月以前只能傳純文字，大家只好把圖片等二進位資料用 base64 編碼；現在已經[直接支援二進位資料](https://aws.amazon.com/about-aws/whats-new/2016/11/binary-data-now-supported-by-api-gateway/)。
- **支援 OpenAPI（Swagger）：** 你可以用 [Swagger / OpenAPI](https://swagger.io/) 這種與程式語言無關的格式描述 API，再用各種工具自動產生程式碼。
- **自動產生用戶端 SDK：** 從 AWS 主控台或 `get-sdk` API 就能很容易地產生呼叫你 API 的用戶端程式碼。
- **內建 CloudWatch 日誌：** 請求與回應可以直接記錄到 CloudWatch。
  - 注意：請求或回應太大時，CloudWatch 會截斷日誌。想完整記錄，要在後端（例如 Lambda）自己記。
  - 好習慣：在用戶端記下每次請求的「請求 ID（request ID）」，出問題時可以拿這個 ID 去 CloudWatch 找對應紀錄，追查更快。
- **多種保護 API 的方式：** 內建支援 [AWS Cognito](http://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-integrate-with-cognito.html)，對大多數情境來說，用 Cognito 驗證使用者是最簡單的方法。
  - 也可以自己寫 [自訂授權器（custom authorizer）](http://docs.aws.amazon.com/apigateway/latest/developerguide/use-custom-authorizer.html)：本質上就是一個 Lambda，由你決定請求要不要放行。（現在官方稱為 Lambda authorizer。）
- **不一定要 REST 風格：** API Gateway 很適合 REST 風格，但用 RPC 風格（以「動作」命名，例如 `/sendEmail`）也完全可以，有時 API 結構反而更簡單、用戶端更好用。
  - RPC 風格特別適合「不直接面對使用者、位在系統較深層」的內部服務。

### 替代方案與綁定程度

- [Kong](https://getkong.org)：開源、可自行架設的 API 與微服務閘道，以 nginx + Lua 打造，可用外掛擴充。
- [Tyk](https://tyk.io)：用 Go 寫的開源 API 閘道，可放在雲端、自家機房或混合使用。

## 常見陷阱與限制

- 🔸 **換版部署不容易：** 原文提到沒有內建機制讓同一個網域名稱從舊的 API Gateway 平順切換到新的，可能需要在前面再加一層（甚至再一個 API Gateway）來做轉換。（現在可用「自訂網域 + 基底路徑對應」與 Canary 部署處理，見下節。）
- 🔸 **只支援 HTTPS：** 不支援未加密的 HTTP。這其實是好事。
- 🔸 **不支援多區域高可用（原文時期）：** 原文說 API Gateway 只部署在單一區域，雖然有透過邊緣節點服務的全球端點，但無法在不同區域建立同一個主機名稱再用 Route 53 分流。參考：[論壇討論](https://forums.aws.amazon.com/thread.jspa?messageID=735342&#735342)。（後來推出的「區域型端點」已能做到，見下節。）
- ⚠️ **整合逾時不能調（原文時期）：** 各種整合類型（Lambda、HTTP 等）都有逾時上限，原文說這個上限不能調高。參考：[API Gateway 限制](http://docs.aws.amazon.com/apigateway/latest/developerguide/limits.html#api-gateway-limits)
- 🔸 **504 錯誤難查：** 只要是網路或底層傳輸問題，API Gateway 都回傳 504，CloudWatch 日誌可能只寫 `Execution failed due to an internal error`。可能原因之一是後端雖然正常運作，但回應不完全符合 HTTP 規範（例如分塊傳輸格式不正確）。可以直接用下列指令測試後端，看看有沒有報錯：

```
curl --raw -S -i <backend-endpoint-url>
```

- 🔸 **X-Ray 追蹤不好用（原文時期）：** 其他服務呼叫 API Gateway 時，追蹤會在這裡「斷掉」，API Gateway 也不會出現在服務地圖上。參考：[X-Ray 與 API Gateway](http://docs.aws.amazon.com/xray/latest/devguide/xray-services-apigateway.html)
- 🔸 **匯出功能要小心：** 匯出的 Swagger 範本常常不完整，和 CORS 等 Swagger 擴充設定也搭配得不好。
- ⚠️ **改了要「部署」才生效：** 很多修改需要透過主控台或 API 做一次「部署（deploy）」才會生效，而 API Gateway 不太會提醒你「有變更還沒部署」。如果改了設定卻沒反應，很可能只是忘了部署。
  - 用 CloudFormation 部署時，除非「部署資源（Deployment resource）」本身有變更，否則不會自動重新部署。解法：每次更新都改動部署資源，或用自訂資源確保部署。
  - 改用 [SAM](https://github.com/awslabs/serverless-application-model) 定義 API Gateway，每次更新堆疊都會自動產生新的部署。
- 🔸 **不支援巢狀查詢參數：** 方法請求不支援巢狀的 query string 參數。
- 🔸 **資源數量上限：** 原文說每個 API 的資源數上限是 300。如果整個團隊或公司都部署到同一個 API Gateway，要注意這個限制。

## 這幾年的變化

- **API 種類變多：** 原文時期只有現在所謂的 **REST API**。2018 年推出 **WebSocket API**（即時雙向通訊），2019 年推出 **HTTP API**（功能較精簡，但更便宜、延遲更低，且內建 JWT 授權器）。新專案若功能需求簡單，常會優先考慮 HTTP API。
- **多區域部署：** 原文說無法多區域；2017 年底推出**區域型端點（Regional endpoint）**後，可以在多個區域各部署一份 API，配合自訂網域與 Route 53 的延遲路由或容錯移轉做多區域架構。
- **平順切換版本：** 原文說切換部署很麻煩；現在可以用**自訂網域名稱（Custom domain）+ 基底路徑對應（base path mapping）**，以及 stage 的 **Canary 發布**（把一小部分流量導向新版本）來處理。
- **逾時上限：** 原文說整合逾時不能調；預設上限仍是 29 秒，但 2024 年起 REST API 的區域型與私有端點可以申請提高（需配合調降其他配額），細節請以 AWS 官方文件為準。
- **X-Ray：** 原文說支援很麻煩；2018 年起 REST API 已支援直接開啟 X-Ray 主動追蹤，會出現在服務地圖上。
- **授權器改名：** 原文的「custom authorizer」現在官方稱為 **Lambda authorizer**。
- **私有 API：** 現在可以建立只能從 VPC 內部（透過介面端點）存取的 **Private API**。
- **Lambda 可直接有網址：** 2022 年推出 Lambda Function URLs，簡單情境下可以不必經過 API Gateway。
- 資源數量等配額多數已可申請調整，請以 AWS 官方文件為準。

## 小測驗

<details>
<summary>Q1. 你在 API Gateway 主控台改了某個方法的設定，但呼叫 API 時完全沒變，最可能的原因是什麼？</summary>

忘了「部署（Deploy）」。API Gateway 的很多修改要部署到某個 stage 之後才會生效，而主控台不太會主動提醒你。用 CloudFormation 時也要注意部署資源有沒有更新，用 SAM 則會自動處理。

</details>

<details>
<summary>Q2. 對大多數情境來說，原文推薦用什麼方式驗證呼叫 API 的使用者？如果需求特殊呢？</summary>

原文認為用 AWS Cognito 最簡單。如果需求特殊，可以寫一個自訂授權器（現在稱為 Lambda authorizer），用你自己的邏輯決定每個請求要不要放行。

</details>

<details>
<summary>Q3. API Gateway 回傳 504，CloudWatch 只寫「internal error」，但後端伺服器明明有在跑，可能是什麼問題？怎麼測？</summary>

可能是後端的回應不完全符合 HTTP 規範（例如分塊傳輸格式不正確），API Gateway 無法正確處理就回 504。可以用 `curl --raw -S -i <後端網址>` 直接打後端，看看回應有沒有異常。

</details>

## 延伸閱讀

- [原文英文段落：API Gateway](https://github.com/open-guides/og-aws#api-gateway)
- [API Gateway 開發者指南](http://docs.aws.amazon.com/apigateway/latest/developerguide/)
- [API Gateway 限制與配額](http://docs.aws.amazon.com/apigateway/latest/developerguide/limits.html#api-gateway-limits)
- [API Gateway 價格](https://aws.amazon.com/api-gateway/pricing/)
