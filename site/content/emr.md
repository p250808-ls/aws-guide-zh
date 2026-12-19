# EMR：代管的大數據運算叢集（Hadoop / Spark）

> **一句話：** EMR 幫你快速架起一群電腦，用 Hadoop、Spark 這類大數據工具一起處理海量資料，用完就可以關掉。

## 這是什麼？

**EMR** 原本是 Elastic MapReduce 的縮寫，但現在它能做的已經不只 MapReduce，所以 AWS 就只叫它 EMR 了。

它是一個**代管服務**，幫你部署和維護這些開源的大數據工具：

- **Hadoop**：最早的大數據處理框架，把大工作拆成很多小工作，分給很多台電腦做。
- **Spark**：比 Hadoop MapReduce 更快、更好用的資料處理引擎，現在最常用。
- **HBase**：建立在 Hadoop 上、可存放超大量資料的資料庫。
- 其他還有 Hive、Presto/Trino、Flink 等。（補充）

自己架這些東西很麻煩：要裝軟體、調設定、處理版本相容、機器壞了要換。EMR 幫你把這些「苦工」大部分包辦。

### 生活比喻

假設你要在一天內數完一整座圖書館的書有幾個字。一個人數不完，所以你臨時找了 100 個工讀生（EC2 主機），每人分一區，最後把結果加總。

- **EMR** = 人力派遣公司，幫你快速找人、分工、提供工具。
- 工作做完就讓工讀生下班（關掉叢集），不用一直付薪水。
- 但要注意：工讀生是按時計薪的，如果有人「卡住在發呆」，你還是要付錢（見下方陷阱）。

## 什麼時候用？

- 適合：
  - 資料量真的很大（幾百 GB 到 PB 等級），一台電腦處理不完。
  - 公司已經有 Hadoop / Spark 程式，想搬上雲端。
  - 定期批次處理，例如每天晚上整理前一天的所有紀錄。
- 不適合 / 有更好的選擇：
  - ⚠️ **資料量其實不大**：原文特別提醒，現成的 EMR 和 Hadoop 跟「在一台電腦上有效率地處理」相比，額外負擔很大。資料不大又在意速度時，可以考慮其他做法。[這篇文章](https://adamdrake.com/command-line-tools-can-be-235x-faster-than-your-hadoop-cluster.html)示範了在單台電腦上用命令列工具，比 Hadoop 叢集快了 235 倍的例子。
  - 只是想用 SQL 查 S3 上的資料：**Amazon Athena** 更簡單。（補充）
  - 想跑 Spark 但不想管叢集：可以考慮 **AWS Glue** 或 **EMR Serverless**。（補充）

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Cluster | 叢集 | 一群一起工作的 EC2 主機 |
| Primary (Master) Node | 主節點 | 負責分派、協調工作的機器 |
| Core Node | 核心節點 | 負責運算，也負責存資料（HDFS） |
| Task Node | 任務節點 | 只負責運算、不存資料，適合用 Spot 執行個體來省錢 |
| Hadoop | Hadoop | 開源的大數據分散處理框架 |
| MapReduce | MapReduce | 把工作拆小（Map）再彙總（Reduce）的處理方式 |
| Spark | Spark | 速度更快的開源大數據處理引擎 |
| HBase | HBase | 建立在 Hadoop 上的大型資料庫 |
| HDFS | Hadoop 分散式檔案系統 | 把檔案分散存在叢集各台機器上 |
| YARN | YARN | Hadoop 的資源管理員，決定哪個工作用哪些機器 |
| Step | 步驟 | 提交給 EMR 叢集的一個工作 |
| Release | 發行版本 | EMR 的版本號，決定裡面各軟體的版本 |
| Spot Instance | Spot 執行個體 | 用 AWS 閒置資源、價格便宜很多，但隨時可能被收回的主機 |

## 實用技巧

- **先確認軟體版本**：EMR 包含很多版本的 Hadoop 和相關軟體，每個 EMR 發行版本搭配的版本不同。開始前先查清楚[用的是哪些版本](https://docs.aws.amazon.com/ElasticMapReduce/latest/ReleaseGuide/emr-release-components.html)，避免程式不相容。
- **資料小就別用大砲**：再強調一次，EMR 和 Hadoop 有不小的額外負擔。如果資料量不大、又重視效能，單台電腦可能更快更省（參考上面提到的[文章](https://adamdrake.com/command-line-tools-can-be-235x-faster-than-your-hadoop-cluster.html)）。
- **Python 使用者可以看 mrjob**：Yelp 開源的 [mrjob](https://github.com/Yelp/mrjob)，讓你用 Python 寫 MapReduce 工作並在 EMR 上執行。
- **效能調校要花時間**：調好 EMR 工作的效能需要經驗與時間。原文提到，當時像 Qubole 這類第三方服務很流行，用來提升效能或降低成本。（原文連結的服務現況可能已改變。）
- （補充）**用完就關、或用「暫時性叢集」**：很多批次工作可以設定成「工作跑完叢集自動關閉」，避免忘記關機一直付錢。
- （補充）**資料放 S3，不放 HDFS**：把輸入和輸出資料放在 S3，叢集關掉資料也還在，需要時再開新叢集即可。

## 常見陷阱與限制

- ⚠️ **費用會快速累積**：EMR 一次用很多台主機，叢集設定和工作類型不對時效率會很差，而且像「工作卡住沒結束」這種意外會很燒錢。
  - 可以參考本指南 EC2 章節的成本管理，特別是使用 **Spot 執行個體**的技巧。
  - AWS 也有一篇[降低 EMR 成本的策略](https://aws.amazon.com/blogs/big-data/strategies-for-reducing-your-amazon-emr-costs/)，但它寫於 EMR 改成「按秒計費」之前。
- 🔸 **小心「重複收費」**：用 EMR 你要付 **EC2 主機費 + EMR 服務費**兩筆。另外，EMR 會把每個工作的紀錄檔（log）同步到 S3，所以還要付 S3 的儲存費和 **PUT 請求費**。
  - 單一紀錄檔很小，但每個 Hadoop 工作可能產生**成千上萬個**紀錄檔，累積下來帳單上可能多出幾千美元。
  - 原文提到 YARN 的「紀錄彙整（log aggregation）」功能在 EMR 上不能用。（現況請以官方文件為準。）
- 🔸 **被綁住的程度**：EMR 大部分是開源技術，理論上你可以自己架。但工作流程和很多周邊工具是 AWS 專屬的，要從 EMR 搬回自己的叢集是可行的，但不一定簡單。

## 這幾年的變化

- **按秒計費**：原文提到的成本文章寫於 EMR 改為「按秒計費」之前。現在 EMR（和 EC2）按秒計費，短時間的工作不再被收一整小時。
- **EMR Serverless**：2022 年正式推出。你只要提交 Spark 或 Hive 工作，不用自己設定和管理叢集，依實際使用的資源計費。
- **EMR on EKS**：2020 年推出，可以把 Spark 工作跑在 Kubernetes（Amazon EKS）上。
- **受管擴展（Managed Scaling）**：EMR 可以依工作量自動增減節點，比原文時代手動調整方便很多。
- **EMR Studio**：提供網頁版的筆記本開發環境（類似 Jupyter），方便資料工程師開發和除錯。
- **Graviton 處理器**：EMR 支援 AWS 自家 ARM 架構的 Graviton 主機，通常性價比更好。
- **周邊替代選擇變多**：現在要處理大數據，除了 EMR，也常用 **AWS Glue**（無伺服器 ETL）、**Amazon Athena**（直接用 SQL 查 S3）。原文提到的 Qubole 等第三方服務，市場狀況也已改變。

## 小測驗

<details>
<summary>Q1. 你有一個 2 GB 的 CSV 檔要統計，同事說「開個 EMR 叢集來跑」。依照原文的觀點，你會怎麼回應？</summary>

2 GB 的資料量不大，EMR / Hadoop 的額外負擔可能比實際工作還大。在一台電腦上用合適的工具處理，往往更快更便宜。EMR 適合真正的大量資料。

</details>

<details>
<summary>Q2. 使用 EMR 時，除了 EMR 服務費，還有哪些費用要注意？</summary>

還有 **EC2 主機費用**，以及 EMR 把紀錄檔同步到 S3 產生的 **S3 儲存費與 PUT 請求費**。大量 Hadoop 工作會產生大量紀錄檔，累積起來可能很可觀。

</details>

<details>
<summary>Q3. 為什麼建議把資料放在 S3，而不是只放在叢集的 HDFS 裡？</summary>

因為 HDFS 的資料存在叢集的機器上，叢集一關資料就沒了。放在 S3，叢集可以用完就關、需要時再開新的，資料都還在，也比較省錢。

</details>

## 延伸閱讀

- [原文英文段落：EMR](https://github.com/open-guides/og-aws#emr)
- [EMR 發行版本指南（官方）](http://docs.aws.amazon.com/ElasticMapReduce/latest/ReleaseGuide/)
- [EMR 常見問題（官方）](https://aws.amazon.com/emr/faqs/)
- [降低 EMR 成本的策略（AWS 部落格）](https://aws.amazon.com/blogs/big-data/strategies-for-reducing-your-amazon-emr-costs/)
