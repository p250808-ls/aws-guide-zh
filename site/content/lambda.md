# Lambda：不用管伺服器的「按次計費」程式執行服務

> **一句話：** 你只要上傳一段程式（函式），有事件發生時 AWS 就幫你執行它，執行多久算多少錢，伺服器完全不用你管。

## 這是什麼？

Lambda 是 AWS 的「無伺服器（Serverless）運算」服務。你把一段程式碼寫成一個「函式（function）」上傳上去，並設定「什麼事情發生時要執行它」，例如：

- 有人上傳檔案到 S3
- 有人呼叫你的網址（透過 API Gateway）
- 收到一則 SNS 通知
- 每天早上 8 點（排程）

事件發生時，AWS 會自動找一台機器、把你的程式放進一個隔離的執行環境（原文稱為「容器（container）」）裡跑，跑完就結束。你不需要開機、關機、裝系統、打更新，也不用擔心流量暴增要加機器。

**生活比喻：** Lambda 像「外送平台上的臨時工」。你不用養一個全職員工（一直開著的伺服器），而是有訂單（事件）進來時才叫人來做，做幾分鐘就付幾分鐘的錢。訂單一次來 1000 張，平台就自動派 1000 個人。

Lambda 是 AWS 上「無伺服器架構」的核心，常和 API Gateway、DynamoDB、S3、Step Functions 一起使用。

## 什麼時候用？

- 適合：
  - 事件觸發的小任務：圖片上傳後自動產生縮圖、資料進來後做轉換
  - 簡單的網站後端 API（搭配 API Gateway）
  - 定時排程工作（類似 Linux 的 cron）
  - 流量忽高忽低、大部分時間閒置的服務（閒置時幾乎不花錢）
  - 把各個 AWS 服務「黏」在一起的小程式
- 不適合 / 有更好的選擇：
  - 需要長時間連續執行的工作（Lambda 單次執行有時間上限），可考慮 ECS、Fargate 或 EC2
  - 對延遲非常敏感、不能忍受偶爾變慢的服務（見下方「冷啟動」）
  - 需要大量本機硬碟、特殊硬體（如 GPU）的工作
  - 流量穩定且很大的服務，長期下來用 EC2 或容器可能更便宜

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Function | 函式 | 你上傳的那段程式，加上它的設定（記憶體、逾時時間等） |
| Runtime | 執行環境語言 | 你的程式用什麼語言跑，例如 Python、Node.js、Java |
| Trigger / Event source | 觸發來源 | 讓函式開始執行的事件，例如 S3 上傳、API 呼叫 |
| Invocation | 呼叫 / 執行一次 | 函式被執行一次就叫一次 invocation，也是計費單位之一 |
| Cold start | 冷啟動 | 沒有現成的執行環境可用，要從頭準備，所以第一次會比較慢 |
| Warm container | 暖容器 | 剛用過、還保留著的執行環境，再次呼叫會很快 |
| Provisioned Concurrency | 預置並行 | 花錢讓 AWS 先幫你準備好一定數量的暖環境，消除冷啟動 |
| Concurrency | 並行數 | 同一時間有幾個函式副本在跑 |
| Dead Letter Queue (DLQ) | 死信佇列 | 處理失敗的事件會被丟到這裡（例如 SQS），方便之後檢查或重跑 |
| Version / Alias | 版本 / 別名 | 版本是某一刻程式的快照；別名是指向某版本的「標籤」，例如 `prod` |
| ENI (Elastic Network Interface) | 彈性網路介面 | 虛擬網卡，Lambda 要進入你的 VPC 時會用到 |
| SAM (Serverless Application Model) | 無伺服器應用程式模型 | AWS 推出的簡化版 CloudFormation 寫法，專門用來部署無伺服器應用 |

## 實用技巧

- **記憶體設定也決定 CPU：** 建立函式時你只能選「記憶體大小」，但 AWS 會依記憶體大小按比例分配 CPU。所以程式跑太慢時，調高記憶體常常會變快，有時總費用反而更低（因為跑的時間變短）。參考：[Lambda FAQ](https://aws.amazon.com/lambda/faqs/)
- **善用暖容器做快取：** AWS 不保證一定會重複使用執行環境，但通常短時間內連續呼叫會重用同一個。所以可以把「初始化」的工作（例如建立資料庫連線、讀設定檔）放在函式主體外面，下次呼叫就不用重做。
- **了解冷啟動：** 一段時間沒被呼叫的函式，下次執行要從頭載入程式，這叫冷啟動，會多花一些時間。原文提到 2018–2019 年間冷啟動已大幅改善，簡單函式大約 200–500 毫秒，依語言不同而異。參考：[冷啟動語言比較文章](https://levelup.gitconnected.com/aws-lambda-cold-start-language-comparisons-2019-edition-%EF%B8%8F-1946d32a0244)
- **VPC 內的 Lambda 冷啟動已改善：** 以前放在 VPC 裡的函式冷啟動可能要約 15 秒，AWS 改善網路架構後已降到 1 秒以內。參考：[AWS 官方公告](https://aws.amazon.com/blogs/compute/announcing-improved-vpc-networking-for-aws-lambda-functions/)
- **減少冷啟動的方法：**
  - 使用「預置並行（Provisioned Concurrency）」，2019 年推出，是消除冷啟動最有效的方法（要額外付費）。參考：[官方介紹](https://aws.amazon.com/blogs/aws/new-provisioned-concurrency-for-lambda-functions/)
  - 定時呼叫函式讓它保持「暖」的狀態
  - 選用啟動較輕快的語言，例如 Node.js，而非 Java
- **日誌自動進 CloudWatch：** Lambda 內建和 CloudWatch 整合，你在程式裡印出的訊息會自動送到 CloudWatch Logs。
- **用 X-Ray 找問題：** Lambda 可以一鍵開啟 AWS X-Ray 追蹤，會畫出「呼叫關係圖」，讓你看到函式呼叫了哪些服務、哪一段最慢。特別適合排查「呼叫其他 AWS 服務出錯」的問題。參考：[X-Ray 服務地圖](http://docs.aws.amazon.com/lambda/latest/dg/lambda-x-ray.html#lambda-service-map)
- **當作排程器使用：** 用定時的 CloudWatch Events（現在叫 EventBridge）規則，可以讓 Lambda 像 cron 一樣定期執行。參考：[排程運算式](http://docs.aws.amazon.com/AmazonCloudWatch/latest/events/ScheduledEvents.html#CronExpressions)
- **失敗事件丟進死信佇列：** 處理失敗的事件可以送到 SQS 死信佇列，事後再查原因。參考：[DLQ 說明](http://docs.aws.amazon.com/lambda/latest/dg/dlq.html)
- **延伸了解無伺服器：**
  - [Mike Roberts 在 martinfowler.com 的無伺服器文章](http://martinfowler.com/articles/serverless.html)
  - [AWS SAM](https://github.com/awslabs/serverless-application-model)：建在 CloudFormation 上的簡化寫法，方便定義與部署 Lambda 應用
  - [Serverless Framework](https://github.com/serverless/serverless)：最受歡迎的第三方無伺服器開發框架之一
  - [其他好用框架清單](https://github.com/anaibol/awesome-serverless#frameworks)

### 替代方案與綁定程度

其他雲端也有類似服務：[Google Cloud Functions](https://cloud.google.com/functions/)、[Azure Functions](https://azure.microsoft.com/en-us/services/functions/)、IBM OpenWhisk。如果你本來就在用 Kubernetes，也可以考慮開源的 [OpenFaaS](https://github.com/openfaas/faas)。

### 範例程式

原文列了幾個官方範例，想看實際寫法可參考：

- [Fan-out](https://github.com/awslabs/aws-lambda-fanout)：用 Lambda 把 Kinesis 的資料「一份複製成多份」送到 SQS、IoT 等多個服務
- [Lambda ECS Worker Pattern](https://github.com/awslabs/lambda-ecs-worker-pattern)：Lambda 從 S3 撿資料、丟進佇列，再交給 ECS 做重度處理
- [Secure Pet Store](https://github.com/awslabs/api-gateway-secure-pet-store)：Java 範例，結合 Lambda、API Gateway 與 Cognito 登入
- [aws-lambda-list](https://github.com/unixorn/aws-lambda-list)：社群整理的 Lambda 資源清單（未必都測試過，自行判斷）

## 常見陷阱與限制

- 🔸 **測試不容易：** 不論在本機或雲端，測試 Lambda 都比一般程式麻煩。官方工具 SAM Local（現在整合進 SAM CLI）可以在本機模擬執行。
- 🔸 **函式一多就難管理：** 幾十、幾百個函式的部署與管理流程，原文寫作時工具還不成熟。
- 🔸 **版本與別名的流程很痛苦：** 官方的[版本與別名](https://docs.aws.amazon.com/lambda/latest/dg/versioning-aliases.html)機制不好用。原文建議的替代做法：每個環境（開發、測試、正式）用不同 AWS 帳號，每個帳號只放最新版本，回復與更新交給外部部署工具處理。
- 🔸 **S3 觸發設定衝突：** 新增或移除 S3 觸發時可能出現「Configuration is ambiguously defined…overlapping suffixes」錯誤。這時可以到 S3 bucket 的「Properties → Events」手動刪除舊的 Lambda 事件設定。
- 🔸 **部署檔案太大：** 尤其是 Java，套件很容易變得很大。可以用 [ProGuard](https://www.guardsquare.com/en/proguard) 瘦身，或在執行時才把相依套件載入 `/tmp`。
- 🔸 **DynamoDB 觸發的怪錯誤：** 出現「internal Lambda error. Please contact Lambda customer support.」通常只是過去 48 小時內 DynamoDB Stream 沒有資料。若持續發生，刪掉觸發器再重建可能有幫助。
- 🔸 **進 VPC 的代價：** 如果函式要存取 VPC 裡的資源（例如 RDS 資料庫、ElastiCache），函式就要部署在 VPC 內。原文提到這會增加冷啟動時間，而且 VPC 內 ENI 數量有上限（原文寫初始 350 個，可申請提高）。（2019 年後 AWS 已改用共用網卡架構，此問題已大幅減輕，見「這幾年的變化」。）
- 🔸 **VPC 內的 Lambda 上不了網：** 放在 VPC 裡的 Lambda 不會分配公有 IP，就算放在公有子網路也一樣。要連外網必須透過 NAT Gateway；如果只是要存取 S3 等 AWS 服務，可以用 VPC 端點（VPC Endpoint）。
- ⚠️ **資源上限（原文為 2017-06 數據）：**
  - 請求或回應內容最大 **6 MB**
  - 壓縮後的部署檔（.zip/.jar）最大 **50 MB**
  - 解壓縮後的程式與相依套件最大 **250 MB**
  - `/tmp` 本機暫存空間 **500 MB**（現在已可調大，見下節）
  - 參考：[Lambda 限制](http://docs.aws.amazon.com/lambda/latest/dg/limits.html)

## 這幾年的變化

- **執行時間上限：** 早期單次最長 5 分鐘，2018 年起已提高到 **15 分鐘**。
- **記憶體上限：** 原文時期最大約 3 GB，現在最大可設定到 **10,240 MB（約 10 GB）**，CPU 也隨之最多約 6 顆 vCPU。
- **`/tmp` 空間：** 原文說固定 500 MB，現在預設仍是 512 MB，但**可設定到最高 10 GB**（2022 年起）。
- **容器映像部署：** 原文說部署檔有 50 MB / 250 MB 限制；2020 年起可以改用**容器映像（container image）** 部署，最大 10 GB，大型套件（如機器學習）的問題緩解很多。
- **VPC 冷啟動：** 原文提到每個並行函式都要建立 ENI；2019 年 AWS 改用 Hyperplane 共用網路介面，VPC 內的 Lambda 冷啟動和 ENI 數量問題大致解決。
- **計費更細：** 2020 年底起改為以 **1 毫秒** 為單位計費（以前是每 100 毫秒進位）。
- **ARM 處理器：** 2021 年起可選 Graviton2（arm64）架構，通常價格更低、效能不錯。
- **冷啟動新解法：** 除了預置並行，還有 **SnapStart**（2022 年先支援 Java，之後擴及 Python 與 .NET），用「快照」加速啟動。
- **不一定要 API Gateway：** 2022 年推出 **Lambda Function URLs**，可以直接給函式一個 HTTPS 網址。
- **失敗處理：** 原文提到 DLQ；2019 年另外推出 **Lambda Destinations**，可以把成功或失敗的結果送到 SQS、SNS、EventBridge 或另一個 Lambda，資訊比 DLQ 更完整。
- **排程：** 原文說用 CloudWatch Events，這個服務現在改名為 **Amazon EventBridge**，另外還有專門的 **EventBridge Scheduler**（2022）。
- **本機測試：** 原文的 SAM Local 已整合進 **AWS SAM CLI**（`sam local` 指令）。
- **IaC 工具：** 除了 SAM 和 Serverless Framework，AWS 的 **CDK**（用一般程式語言定義基礎設施）也很常用來部署 Lambda。
- 上述限制與價格可能再變動，請以 AWS 官方文件為準。

## 小測驗

<details>
<summary>Q1. Lambda 函式跑得太慢，除了改程式之外，最簡單的調整方式是什麼？</summary>

調高記憶體設定。Lambda 的 CPU 是依記憶體大小按比例分配的，記憶體加大，CPU 也跟著變強。因為跑得更快，總費用有時甚至不會增加。

</details>

<details>
<summary>Q2. 什麼是「冷啟動」？有哪些方法可以減少它？</summary>

冷啟動是指函式一段時間沒被呼叫，沒有現成的執行環境可用，AWS 要從頭準備，所以那次執行會比較慢。減少方法包括：使用預置並行（Provisioned Concurrency）、定時呼叫讓它保持暖、選擇啟動較快的語言（如 Node.js、Python），Java 則可以用 SnapStart。

</details>

<details>
<summary>Q3. 把 Lambda 放在 VPC 的公有子網路裡，它就能直接連上網際網路嗎？</summary>

不能。VPC 裡的 Lambda 不會拿到公有 IP，就算在公有子網路也一樣。要連外網必須經過 NAT Gateway；若只是要存取 S3 等 AWS 服務，可以改用 VPC 端點，省錢又安全。

</details>

## 延伸閱讀

- [原文英文段落：Lambda](https://github.com/open-guides/og-aws#lambda)
- [AWS Lambda 開發者指南](http://docs.aws.amazon.com/lambda/latest/dg/)
- [AWS Lambda 價格](https://aws.amazon.com/lambda/pricing/)
- [AWS Lambda FAQ](https://aws.amazon.com/lambda/faqs/)
