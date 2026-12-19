# CloudWatch：監控、警報與日誌

> **一句話：** CloudWatch 是 AWS 的「監視器和警報器」，幫你看資源狀況、收集日誌，出問題時自動通知或處理。

## 這是什麼？

**CloudWatch** 用來監控 AWS 資源和你的應用程式、收集日誌（log）、以及發送事件。它是追蹤 AWS 資源狀況的標準工具。

**生活比喻：** CloudWatch 像一棟大樓的「中央監控室」。

- **指標（Metrics）** 是牆上的各種儀表：溫度、用電量、電梯使用次數。
- **警報（Alarms）** 是儀表超過紅線時會響的鈴，還能自動打電話給管理員（SNS 通知）或自動開啟備用電梯（Auto Scaling）。
- **儀表板（Dashboards）** 是監控室裡的大螢幕，把重要儀表排在一起看。
- **日誌（Logs）** 是所有監視器的錄影存檔。
- **事件（Events）** 是「當某件事發生時，自動做某件事」的規則，例如「每天晚上 10 點自動關掉測試機」。

### 主要功能

- **指標、警報、儀表板**：有大量[指標和維度](http://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/CW_Support_For_AWS.html)可以畫成時間圖表、設[警報](http://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/AlarmThatSendsEmail.html)、做[儀表板](http://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/CloudWatch_Dashboards.html)。
  - **警報是最實用的功能**：任何指標都可以設警報。
  - 警報可以觸發 [SNS 通知](http://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/ConsoleAlarms.html)、[Auto Scaling 動作](http://docs.aws.amazon.com/autoscaling/latest/userguide/policy_creating.html)或 [EC2 動作](http://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/UsingAlarmActions.html)（例如重開機）。
  - 支援「[N 個資料點中有 M 個超標才響](https://aws.amazon.com/about-aws/whats-new/2017/12/amazon-cloudwatch-alarms-now-alerts-you-when-any-m-out-of-n-metric-datapoints-in-an-interval-are-above-your-threshold/)」，避免偶發尖峰造成誤報。
  - 可以監控 EC2 的[系統狀態檢查失敗](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/monitoring-system-instance-status-check.html#creating_status_check_alarms)並發警報。
- **CloudWatch Events（事件）**：
  - 可以根據機器狀態變化、AWS API 呼叫、Auto Scaling、部署，或**定時排程（類似 cron）**建立[事件規則](http://docs.aws.amazon.com/AmazonCloudWatch/latest/events/EventTypes.html)。
  - 事件可以觸發 Lambda、送訊息到 SNS/SQS/Kinesis，或對機器做動作（終止、重開、停止、拍快照）。
  - 可以傳自訂的 JSON 資料給目標，觸發 Lambda 時特別好用。
- **CloudWatch Logs（日誌）**：
  - 一個串流式的[日誌儲存系統](http://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/WhatIsCloudWatchLogs.html)，容量不限（但要付費），也可以把日誌直接串流到 Elasticsearch 或 Lambda。
  - 在伺服器上[安裝代理程式（agent）](http://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/CWL_GettingStarted.html)，它會持續把日誌送上去。
  - 可以[匯出到 S3](http://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/S3Export.html)，也可以用 [KMS 加密](http://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/encrypt-log-data-kms.html)。
- **詳細監控（Detailed monitoring）**：EC2 預設每 5 分鐘一筆資料；要更細（每 1 分鐘）就要[開啟詳細監控](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-cloudwatch-new.html)，[另外計費](https://aws.amazon.com/cloudwatch/pricing/)。

## 什麼時候用？

- 適合：**幾乎每個 AWS 使用者都該用**，至少設一個「帳單警報」。
- 適合：監控 EC2、RDS、負載平衡器等資源的健康狀況並自動通知。
- 適合：集中保存與搜尋各伺服器、Lambda 的日誌。
- 適合：搭配 Auto Scaling，依 CPU 等指標自動加減機器。
- 不適合 / 有更好的選擇：需要很進階的應用程式效能分析（APM）、跨雲端統一監控時，很多團隊會改用 Datadog、New Relic 等第三方服務。
- **其他選擇**：
  - 監控：[New Relic](http://newrelic.com/)、[Datadog](http://datadog.com/)、[Sumo Logic](http://sumologic.com/)、[Zabbix](http://zabbix.com/)、[Nagios](http://nagios.org/)、[Elastic Stack](https://www.elastic.co/elk-stack)、開源的 [StatsD](https://github.com/etsy/statsd) 或 [collectd](https://collectd.org/) 搭配 [Graphite](https://graphiteapp.org/) 等。
  - 日誌：[Splunk](http://splunk.com/)、[Sumo Logic](http://sumologic.com/)、[Loggly](http://loggly.com/)、[Papertrail](https://papertrailapp.com/)、[Logstash](https://www.elastic.co/products/logstash)、Elastic Stack 等。
- **鎖定程度低**：CloudWatch 的功能相對基本，不太會把你綁死在 AWS。大部分指標都能用 API 取出，匯入其他工具。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Metric | 指標 | 一個會隨時間變化的數字，例如 CPU 使用率 |
| Dimension | 維度 | 指標的分類標籤，例如「哪一台機器」 |
| Namespace | 命名空間 | 指標的大分類，例如 `AWS/EC2` |
| Alarm | 警報 | 指標超過門檻時觸發的通知或動作 |
| Threshold | 門檻 | 警報的紅線數值 |
| Dashboard | 儀表板 | 把多個圖表放在一起的畫面 |
| Log Group | 日誌群組 | 一組相關日誌的集合，例如某個應用程式的所有日誌 |
| Log Stream | 日誌串流 | 日誌群組中，來自單一來源的一串日誌 |
| Subscription | 訂閱 | 把日誌即時轉送到 Lambda 等服務 |
| Custom Metric | 自訂指標 | 你自己用 API 送上來的指標 |
| Resolution | 解析度 | 資料點的時間間隔，例如 1 分鐘一筆 |
| SNS | 簡單通知服務 | 用來寄 email、簡訊等通知 |

## 實用技巧

- **最常見的用途**：
  - **[帳單警報](http://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/monitor_estimated_charges_with_cloudwatch.html)**：費用超過某金額就寄信通知你。自學 AWS 時**強烈建議第一天就設**，避免忘記關機器收到大額帳單。
  - 機器或[負載平衡器](http://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-cloudwatch-metrics.html)掛掉的警報。
  - 磁碟空間不足的警報。
- **監控記憶體和磁碟**：這兩個指標預設沒有（原因見下方陷阱）。原文說 Windows 可以用 [EC2Config](http://docs.aws.amazon.com/AWSEC2/latest/WindowsGuide/UsingConfig_WinAMI.html#send_logs_to_cwl)，Linux 有[範例腳本](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/mon-scripts.html)。（現在請改用統一的 CloudWatch 代理程式，見下一節。）
- **自己送指標**：可以用 API [發布自訂指標](http://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/publishingMetrics.html)，例如「每分鐘訂單數」。要[另外付費](https://aws.amazon.com/cloudwatch/pricing/)。
- **日誌即時轉送**：在日誌群組上建立[訂閱](http://docs.aws.amazon.com/AmazonCloudWatch/latest/logs/Subscriptions.html)，可以把日誌直接串流到 Lambda 或 Elasticsearch 叢集。
- **善用免費額度**：CloudWatch 有[不會過期的免費方案](https://aws.amazon.com/free/#Amazon_CloudWatch)，一定數量的指標、警報和日誌是免費的。

## 常見陷阱與限制

- 🔸 **預設看不到記憶體使用率**：CloudWatch 的 EC2 指標來自虛擬化層（hypervisor），它看不到作業系統內部，所以**記憶體使用率、磁碟空間**等指標預設沒有，必須從機器內部送上來（安裝代理程式）。
- 🔸 **一個警報只能用一個指標**（原文時代）。現在已可用指標運算和複合警報，見下一節。
- 🔸 **警報通知沒有上下文**：收到的通知只有門檻、狀態和時間，不會告訴你「為什麼」。你得自己去查。
- 🔸 **預設解析度是 1 分鐘**：同一分鐘內送多個值，會被合併成最小值、最大值、平均值和總和。
- **高解析度選項**：2017 年 7 月起，自訂指標可以用 [1 秒解析度](http://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/publishingMetrics.html#high-resolution-metrics)，警報最快每 10 秒評估一次。注意呼叫 `PutMetricData` 時，`StorageResolution` 是 `MetricData` 陣列裡每一筆資料的屬性，不是 API 的直接參數。
- 🔸 **指標保留 15 個月**：2016 年 11 月起，指標資料保留 [15 個月](https://aws.amazon.com/blogs/aws/amazon-cloudwatch-update-extended-metrics-retention-user-interface-update/)（以前只有 14 天）。但超過 15 天後，資料會變得越來越粗（例如從 1 分鐘一筆變成 5 分鐘、1 小時一筆）。
- 🔸 **（補充）日誌預設永久保存**：CloudWatch Logs 的日誌群組預設「永不過期」，會一直累積儲存費。建議替每個日誌群組設定保留期限。

## 這幾年的變化

- **CloudWatch Events 改名為 EventBridge：** 原文的「CloudWatch Events」在 2019 年演進成 **Amazon EventBridge**，功能更多（可以接 SaaS 服務事件、自訂事件匯流排）。2022 年還推出 **EventBridge Scheduler** 專門做排程。舊的 CloudWatch Events 規則仍可使用，但新教學都改用 EventBridge。
- **統一的 CloudWatch 代理程式：** 原文提到的 EC2Config 和 Linux 範例腳本已被淘汰。現在請用 **CloudWatch Agent**（Windows 和 Linux 通用），同時收集記憶體、磁碟等指標和日誌。
- **一個警報不再只能用一個指標：** 現在支援**指標運算（Metric Math）警報**（例如「錯誤數 ÷ 總請求數」）和 **複合警報（Composite Alarms，2019 年底推出）**，可以把多個警報用 AND/OR 組合起來。
- **日誌查詢：** 2018 年推出 **CloudWatch Logs Insights**，可以用類似 SQL 的語法直接搜尋和分析日誌，不必先匯出。
- **Elasticsearch 改名：** 原文說的 Amazon Elasticsearch Service，2021 年改名為 **Amazon OpenSearch Service**。
- **更多監控功能：** 原文沒有提到的還有 Container Insights（容器監控）、Synthetics（定時模擬使用者測試網站）、Application Signals（應用程式效能）等。功能細節請以官方文件為準。
- **指標保留期間：** 15 個月的規則目前仍然一樣。

## 小測驗

<details>
<summary>Q1. 你想在 CloudWatch 看 EC2 的記憶體使用率，卻找不到這個指標，為什麼？</summary>

因為 CloudWatch 預設的 EC2 指標來自虛擬化層，看不到作業系統內部的記憶體狀況。要在機器上安裝 CloudWatch Agent，從裡面把記憶體指標送上來。

</details>

<details>
<summary>Q2. 剛開始自學 AWS，最該先設的 CloudWatch 警報是什麼？</summary>

帳單警報。設定「預估費用超過某金額就寄 email 通知」，可以避免忘記關掉機器而收到意外的大額帳單。

</details>

<details>
<summary>Q3. 想要「每天晚上 10 點自動執行一個 Lambda」，原文說用什麼？現在通常用什麼？</summary>

原文說用 CloudWatch Events 的定時規則。現在這個功能已演進為 Amazon EventBridge，排程可以用 EventBridge Scheduler 或 EventBridge 規則來做。

</details>

## 延伸閱讀

- [原文英文段落：CloudWatch](https://github.com/open-guides/og-aws#cloudwatch)
- [Amazon CloudWatch 使用者指南](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html)
- [建立帳單警報（官方教學）](http://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/monitor_estimated_charges_with_cloudwatch.html)
- [CloudWatch 定價](https://aws.amazon.com/cloudwatch/pricing/)
