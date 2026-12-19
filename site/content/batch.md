# Batch：幫你排隊跑大量運算工作

> **一句話：** AWS Batch 讓你把一大堆「跑完就結束」的運算工作丟進佇列，AWS 自動準備剛好夠用的機器去跑，跑完就收掉。

## 這是什麼？

有些工作不是「一直開著服務客人」的網站，而是「一批資料丟進去、算完就結束」的工作，例如：

- 每天半夜把當天的訂單資料彙整成報表
- 一次轉檔幾千部影片
- 跑科學計算、基因定序分析、模型訓練

這類工作叫「批次處理（Batch Processing）」。自己做的話，你要決定開幾台機器、什麼規格、什麼時候關掉，很麻煩也容易浪費錢。

AWS Batch 幫你處理這些：你只要說「這個工作需要幾顆 CPU、多少記憶體」，丟進佇列，Batch 會自動開出合適的機器來跑，工作越多機器越多（可以擴展到數十萬個工作），沒工作時就縮回去。

**生活比喻：** 像洗衣店的代洗服務。你只要把髒衣服（工作）交給櫃台（佇列），說明要怎麼洗（工作定義）。店家會依照當天的量決定開幾台洗衣機（運算環境），你不用自己顧洗衣機，也不用為空轉的洗衣機付錢。

原文重點：

- 工作要包成 **Docker 映像檔（Image）**，推到 ECR（Elastic Container Registry，AWS 的容器映像檔倉庫）或 AWS 能存取的其他私有倉庫。
- Batch 背後是用 **ECS（Elastic Container Service）** 來執行這些容器。
- 批次工作可以存取 AWS 的其他服務（例如從 S3 讀資料、寫結果回去）。
- 搭配 **Spot 執行個體**（便宜但可能被收回的機器），可以在有空閒容量時用很低的價格跑工作。

## 什麼時候用？

- 適合：
  - 大量、可以排隊、不需要立刻回應的運算工作。
  - 單一工作執行時間長（超過幾分鐘甚至幾小時）。
  - 想省錢、可以接受用 Spot 機器的工作。
- 不適合 / 有更好的選擇：
  - 需要即時回應使用者的網站或 API：用 EC2、ECS 服務、Lambda 等。
  - 很短、很小的工作（幾秒到幾分鐘）：用 **Lambda** 通常更簡單。
  - 需要複雜步驟流程（先做 A，成功再做 B，失敗就通知）：可以搭配 **Step Functions** 來串流程。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Job | 工作 | 一個要執行的任務，例如「轉檔這部影片」 |
| Job Definition | 工作定義 | 工作的「說明書」：用哪個 Docker 映像檔、要幾顆 vCPU、多少記憶體、環境變數、重試策略、IAM 角色等 |
| Job Queue | 工作佇列 | 工作排隊的地方，每個佇列有優先順序，至少連到一個運算環境 |
| Compute Environment | 運算環境 | 實際跑工作的機器群 |
| Managed Environment | 受管運算環境 | AWS 幫你開關、管理機器（推薦） |
| Unmanaged Environment | 非受管運算環境 | 機器由你自己管理 |
| vCPU | 虛擬 CPU | 雲端機器的 CPU 單位 |
| Spot Instance | Spot 執行個體 | AWS 的閒置機器，很便宜但可能隨時被收回 |
| ECR | 容器映像檔倉庫 | 存放 Docker 映像檔的 AWS 服務 |

## 實用技巧

**用佇列優先順序決定誰先跑。** 每個工作佇列都有一個優先順序數字，**數字越大越優先**。例如緊急報表放在優先順序 10 的佇列，一般資料整理放在優先順序 1 的佇列。

**可以指定要在哪個 VPC 和子網路裡跑。** 如果工作需要存取私有網路裡的資料庫，就把運算環境放進同一個 VPC 和子網路。

**運算環境其實就是 ECS 叢集。** 原文說運算環境等同於一個 [ECS 叢集](http://docs.aws.amazon.com/AmazonECS/latest/developerguide/ECS_clusters.html)。如果你懂 ECS，Batch 的很多概念會很好理解。

**Batch 本身不收費。** 你只需要付實際用到的資源費用，例如 EC2 機器、儲存空間、資料傳輸。不過要注意：機器開著就會計費，記得確認工作跑完後機器真的有縮回去。

**用 IAM 角色給工作權限。** 工作需要讀 S3、寫 DynamoDB 時，把 [IAM 角色與政策](http://docs.aws.amazon.com/batch/latest/userguide/IAM_policies.html) 綁在工作上，不要把存取金鑰寫進程式裡。

**需要特殊資源時用非受管運算環境。** 原文提到，如果需要專用主機（Dedicated Hosts）或要掛 EFS 這類特殊設定，可以用非受管運算環境，自己控制機器。

## 常見陷阱與限制

原文沒有這部分，以下為補充重點：

🔸 **（補充）最小 vCPU 設成 0 才會完全縮掉。** 受管運算環境有「最小 vCPU」設定，如果設成大於 0，就算沒有工作也會一直開著機器、一直計費。自學練習時請設為 0。

🔸 **（補充）Spot 工作可能被中斷。** 用 Spot 跑的工作隨時可能被收回，請設定重試策略，並讓工作可以從頭重跑或從中斷點續跑。

🔸 **（補充）工作卡在 RUNNABLE 狀態。** 常見原因是運算環境沒有足夠的容量、VPC 網路設定讓機器無法連網拉映像檔，或帳號的執行個體數量上限不足。這時去檢查運算環境狀態和網路設定。

## 這幾年的變化

- **支援 Fargate：** 原文說運算環境是 EC2 叢集；2020 年起 Batch 也能用 **Fargate**（不用管機器的容器執行方式），小型工作更方便。
- **支援 EKS：** 2022 年起 Batch 也能把工作跑在 **EKS（Kubernetes）** 叢集上，原文只提到 ECS。
- **更多排程功能：** 新增了公平分享排程（Fair Share Scheduling）、多節點平行工作（Multi-node Parallel Jobs）等功能，適合大型科學計算。
- **原文「EC2 Container Registry」已改名：** 現在叫 **Amazon Elastic Container Registry（ECR）**。
- Spot 的計價方式也變了（不再需要出價），詳見「帳單與成本管理」一章。

## 小測驗

<details>
<summary>Q1. Batch 的工作要用什麼格式打包？</summary>

Docker 映像檔。通常推到 ECR，再在「工作定義」裡指定映像檔的位置。

</details>

<details>
<summary>Q2. 有兩個工作佇列，優先順序分別是 1 和 10，哪一個的工作會先被執行？</summary>

優先順序 10 的佇列。AWS Batch 是「數字越大越優先」。

</details>

<details>
<summary>Q3. AWS Batch 本身要不要收費？</summary>

Batch 本身不另外收費，你只付實際用到的資源，例如 EC2 或 Fargate、儲存和資料傳輸。所以要確認沒工作時機器有縮回去，避免空轉浪費。

</details>

## 延伸閱讀

- [原文英文段落：Batch](https://github.com/open-guides/og-aws#batch)
- [AWS Batch 首頁（官方）](https://aws.amazon.com/batch/)
- [AWS Batch 工作定義說明（官方）](http://docs.aws.amazon.com/batch/latest/userguide/job_definitions.html)
- [用 Spot 省錢跑批次工作（AWS 官方部落格）](https://aws.amazon.com/blogs/compute/cost-effective-batch-processing-with-amazon-ec2-spot/)
