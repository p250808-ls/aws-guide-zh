# SNS：一次通知很多人的廣播系統

> **一句話：** Amazon SNS（Simple Notification Service，簡單通知服務）讓你發一則訊息到「主題」，AWS 會同時推送給所有訂閱這個主題的人或程式。

## 這是什麼？

SNS 是一種「發布 / 訂閱（Pub/Sub, Publish/Subscribe）」服務：

- **發布者（Publisher）** 把訊息送到一個 **主題（Topic）**。
- 主題可以有很多 **訂閱者（Subscriber）**。
- 每個訂閱者都會收到一份訊息的**複本**，透過它自己選的方式收到：Email、簡訊（SMS）、SQS 佇列、HTTP/HTTPS 網址，或直接觸發 Lambda 函式。

SNS 也可以用來發送手機推播通知。它由 AWS 全代管，可以處理非常大量的訊息。

**生活比喻：** SNS 像 LINE 群組的「公告」。你在群組裡發一則公告，所有成員同時收到；有人用手機收、有人用電腦收，各用各的方式，但內容一樣。你不用一個一個私訊。

## 什麼時候用？

- 適合：
  - 一件事發生後，要**同時通知好幾個系統或好幾個人**。
  - 收 AWS 本身的通知：CloudWatch 警示、Auto Scaling 事件、帳單預算警示等，都常用 SNS 寄 Email 給你。
  - 當作不同系統之間的「膠水」，例如 GitHub 事件觸發 AWS 上的動作。
- 不適合 / 有更好的選擇：
  - 工作需要排隊、只讓一個工人處理一次：用 **SQS**。
  - 需要依事件內容做複雜的轉送規則、或要接很多 SaaS 服務的事件：可以考慮 **EventBridge**。
  - 原文提到的替代品：Kafka、Azure Notification Hubs、Google Cloud Pub/Sub。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Topic | 主題 | 訊息的發送頻道，像一個群組 |
| Publisher | 發布者 | 把訊息送到主題的程式或服務 |
| Subscriber | 訂閱者 | 接收主題訊息的對象 |
| Subscription | 訂閱 | 「誰」用「什麼方式」收某個主題的設定 |
| Protocol | 協定 | 訂閱者接收的方式：Email、SMS、SQS、HTTP/S、Lambda 等 |
| Push Model | 推送模式 | SNS 主動把訊息送給訂閱者 |
| Fan-out | 扇出 | 一則訊息同時複製給很多接收者 |
| Delivery Policy | 傳送政策 | 送 HTTP/S 失敗時要怎麼重試（例如逐步拉長間隔） |

## SNS 和 SQS 怎麼分？

原文特別整理了兩者的差別，這是新手很容易搞混的地方：

| 比較 | SNS（通知） | SQS（佇列） |
|---|---|---|
| 運作方式 | **推送（push）**：SNS 主動送出 | **拉取（pull）**：消費者自己來拿 |
| 一則訊息給誰 | **所有**訂閱者各一份 | 通常只給**一個**消費者處理 |
| 訊息會不會留著 | 推送出去就結束，不能在主題上刪訊息 | 留在佇列中，直到消費者處理完刪除 |
| 接收方式 | Email、SMS、SQS、HTTP/S、Lambda 等多種 | 消費者透過 HTTPS 呼叫 API 拉取 |
| 共同點 | 都是 AWS 全代管、可大規模擴展的訊息服務 | 同左 |

簡單記法：**SNS 是「廣播」，SQS 是「排隊」。**

## 實用技巧

**扇出架構：一次分給多個獨立系統。** 讓多個訂閱者訂閱同一個主題，事件就會同時送到各個系統。最常見的組合是「SNS 主題 + 多個 SQS 佇列」，每個佇列背後是不同的處理程式，彼此互不影響。參考 [SNS 情境說明](http://docs.aws.amazon.com/sns/latest/dg/SNS_Scenarios.html)。

**用 SNS 做 Webhook，並有重試機制。** SNS 可以把訊息推送到 HTTP/HTTPS 網址（Webhook），送失敗時會依[傳送政策](http://docs.aws.amazon.com/sns/latest/dg/DeliveryPolicies.html)自動重試，並逐步拉長重試間隔（退避，Backoff）。

**SQS 佇列可以訂閱 SNS 主題。** 這讓「推送」的訊息可以先存進佇列，消費者再依自己的速度處理。

**AWS 服務的通知大多透過 SNS。** 例如 [Auto Scaling 群組通知](http://docs.aws.amazon.com/autoscaling/latest/userguide/ASGettingNotifications.html)、[CloudWatch 警示](http://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/US_SetupSNS.html)。自學時最常用的就是：建立一個 SNS 主題、用 Email 訂閱，然後讓帳單警示寄信給你。

**當系統之間的膠水。** 原文提到 SNS 常被用來串接不同系統，例如 GitHub 和 AWS 服務。

**記得確認 Email 訂閱。**（補充）用 Email 訂閱主題後，AWS 會先寄一封確認信，你要點連結確認，之後才會收到通知。很多人設好警示卻收不到信，就是忘了這一步。

## 常見陷阱與限制

🔸 **HTTP/S 訂閱者必須是公開網址。** SNS 不能直接呼叫私有網路（例如 VPC 私有子網路）裡的網址。需要通知私有系統時，可以改用 SQS 或 Lambda 當中介。

🔸 **（原文時期）加密的 SQS 佇列收不到 SNS 訊息。** 原文提到，在扇出架構中，開了伺服器端加密（SSE）的 SQS 佇列[會收不到](https://lobster1234.github.io/2017/10/14/fan-out-with-sns-and-sqs-gotcha/) SNS 的訊息。現在的情況見下方。

🔸 **（補充）SNS 預設不保證順序、也可能重複送。** 需要順序與去重複時，使用 SNS FIFO 主題（見下方）。

🔸 **（補充）簡訊（SMS）要錢，而且各國規定不同。** 發簡訊會依國家收費，有些國家需要事先註冊寄件者資訊。自學時用 Email 通知就好。

## 這幾年的變化

- **加密 SQS 可以收 SNS 訊息了：** 原文說加密的 SQS 佇列收不到 SNS 訊息；現在只要佇列使用「客戶自管的 KMS 金鑰」，並在金鑰政策中允許 SNS 使用，就能正常運作；SQS 自管金鑰（SSE-SQS）也可搭配使用。實際設定請以 AWS 官方文件為準。
- **SNS FIFO 主題（2020）：** 新增先進先出主題，保證順序、去除重複，可以搭配 SQS FIFO 佇列。
- **訊息篩選（Message Filtering）：** 訂閱者可以設定篩選條件，只收自己關心的訊息，不用全部收下再丟掉。
- **簡訊功能移轉：** SNS 的簡訊功能在後台逐步與 **AWS End User Messaging**（原 Amazon Pinpoint 的簡訊功能）整合，部分簡訊設定改到那邊管理。
- **EventBridge 興起：** 需要依事件內容做複雜轉送、或接收第三方 SaaS 事件時，現在很多人改用 EventBridge；SNS 仍是「簡單廣播通知」的首選。

## 小測驗

<details>
<summary>Q1. 想讓「新訂單」事件同時送到出貨系統、會計系統、通知系統，各自獨立處理，該怎麼設計？</summary>

用扇出（Fan-out）架構：建立一個 SNS 主題，讓三個系統各自的 SQS 佇列（或 Lambda）訂閱它。發一則訊息，三邊都會收到複本，彼此互不影響。

</details>

<details>
<summary>Q2. 你設定了帳單警示用 SNS 寄 Email，但一直沒收到信，最可能是什麼原因？</summary>

最常見的原因是沒有點 Email 訂閱的確認信。SNS 會先寄確認信，確認後才會開始寄通知。也記得看看垃圾信件匣。

</details>

<details>
<summary>Q3. SNS 可以直接把訊息推送到 VPC 私有子網路裡的網址嗎？</summary>

不行。SNS 的 HTTP/S 訂閱者必須是公開網址。要通知私有系統，可以讓 SQS 佇列或 Lambda 訂閱主題，再由它們轉交。

</details>

## 延伸閱讀

- [原文英文段落：SNS](https://github.com/open-guides/og-aws#sns)
- [Amazon SNS 常見問題（官方）](https://aws.amazon.com/sns/faqs/)
- [把 SNS 訊息送到 SQS（官方）](http://docs.aws.amazon.com/sns/latest/dg/SendMessageToSQS.html)
- [Amazon SNS 價格（官方）](https://aws.amazon.com/sns/pricing/)
