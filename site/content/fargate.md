# Fargate：不用管機器的容器執行環境

> **一句話：** Fargate 讓你直接跑容器，完全不用準備或管理底下的伺服器，AWS 依你要的 CPU 和記憶體幫你找地方跑。

## 這是什麼？

用 ECS 或 EKS 跑容器時，容器總得跑在「某台機器」上。傳統做法是你自己開一群 EC2 機器，再讓 ECS / EKS 把容器分配上去——機器的數量、規格、作業系統更新都要你顧。

Fargate 是另一種選擇：你只要說「這個容器要 1 顆 vCPU、2 GB 記憶體」，AWS 就幫你找地方跑，**底下的機器你看不到、也不用管**。

原文的重點：

- Fargate 是 ECS 和 EKS 的一種新的「執行後端」，和傳統的 EC2 後端並列。
- 這兩種後端稱為「啟動類型（Launch Type）」：**Fargate 啟動類型** 和 **EC2 啟動類型**。
- Fargate 讓你把「容器」當成基礎架構的基本積木，而不是「機器」。

**生活比喻：** 用 EC2 跑容器像「自己買車隊送貨」，車子保養、調度都要自己來；用 Fargate 像「叫 Uber 送貨」，你只說要送什麼、多大的車，車子和司機都不用你管。方便很多，但每趟的單價比自己的車貴。

## 什麼時候用？

- 適合：
  - 不想管伺服器，只想專心在程式上（和 Lambda 的精神很像）。
  - 服務數量不多、流量有起伏，或團隊沒有專人維運機器。
  - 定時跑一下就結束的批次工作。
- 不適合 / 有更好的選擇：
  - 大量、長時間、穩定滿載的工作 → 自己管 EC2 通常便宜很多（見下方費用提醒）。
  - 需要 GPU、特殊硬體，或需要調整主機層級設定 → 用 EC2 啟動類型。（是否支援請以官方文件為準。）
  - 程式很短、由事件觸發 → Lambda 可能更適合。

### 快速比較：EC2、Fargate、Lambda（補充）

| 比較 | EC2 啟動類型 | Fargate | Lambda |
|---|---|---|---|
| 要不要管機器 | 要 | 不用 | 不用 |
| 執行的東西 | 容器 | 容器 | 函式（程式片段，也可用容器映像檔） |
| 執行時間 | 不限 | 不限 | 單次有時間上限（請以官方文件為準） |
| 計費方式 | 依 EC2 機器開著的時間 | 依工作用的 CPU / 記憶體與時間 | 依呼叫次數與執行時間 |
| 長時間滿載的成本 | 通常最低 | 中等 | 通常最高 |
| 上手難度 | 較高 | 中等 | 較低 |

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Launch Type | 啟動類型 | 容器跑在哪種後端：Fargate 或 EC2 |
| Fargate Launch Type | Fargate 啟動類型 | 不用管機器，AWS 幫你跑 |
| EC2 Launch Type | EC2 啟動類型 | 跑在你自己管理的 EC2 機器上 |
| Task | 工作 | ECS 裡一組一起執行的容器 |
| vCPU | 虛擬 CPU | 分配給工作的運算能力單位 |
| Ephemeral Storage | 暫存儲存空間 | 工作執行時用的硬碟空間，工作停了就消失 |
| Serverless | 無伺服器 | 不用自己管伺服器的服務模式 |

## 實用技巧

- **和 Lambda 同樣的思維：** Fargate 讓你專注在應用程式，而不是底下的基礎架構。差別是 Fargate 跑的是你自己打包的容器，可以長時間執行。
- **工具支援：** Fargate 可以用 CloudFormation、`aws-cli` 和 `ecs-cli` 操作。（補充：`ecs-cli` 已是舊工具，現在多半用 AWS 主控台、`aws-cli`、CloudFormation / CDK 或 Terraform。）
- **可以和 EC2 啟動類型混用：** 同一個叢集裡，Fargate 工作和 EC2 工作可以並存。例如穩定的基本流量跑在 EC2，臨時的高峰交給 Fargate。
- 💸 **大規模使用前先算錢：** 在大量部署 Fargate 之前，先估算成本，並和用 EC2 的方案比較。原文提醒：**Fargate 的價格可能是同等規格 EC2 的好幾倍**。可以參考 [EC2 價格](https://aws.amazon.com/ec2/pricing/) 和 [Fargate 價格](https://aws.amazon.com/fargate/pricing/) 自己比一比。（補充：Fargate 後來有降價，也有 Fargate Spot 可以省錢，差距已縮小，但仍建議實際計算。）

## 常見陷阱與限制

- 🔸 **最小規格：** ECS 工作使用 Fargate 時，最小可以設定 0.25 vCPU 和 0.5 GB 記憶體。而且 CPU 和記憶體只能選幾種固定組合，不能隨意搭配。
- ⚠️ **儲存空間是暫時的：** [Fargate 工作停止後，它的儲存空間就會被刪除](https://docs.aws.amazon.com/AmazonECS/latest/developerguide/fargate-task-storage.html)。需要保留的資料要存到外部，例如 S3、資料庫，或掛載 EFS 檔案系統。
- 🔸 （補充）**看不到也進不去底下的機器：** 不能登入主機、不能裝主機層級的代理程式，除錯方式要改成看日誌或用 ECS Exec 進入容器。

## 替代方案與綁定

- 🚪 [Azure Container Instances](https://azure.microsoft.com/en-us/services/container-instances/)：微軟 Azure 上類似的服務，不用管虛擬機器就能跑容器（原文時期還是預覽版，現在已正式推出）。
- （補充）Google Cloud 的 Cloud Run 也是常見的類似服務。
- 因為你跑的是標準容器映像檔，程式本身可以帶走；綁定主要在 ECS / EKS 的部署設定。

## 這幾年的變化

- **Fargate 也支援 EKS：** 原文寫 Fargate 可跑 ECS 和 EKS 工作；實際上 EKS on Fargate 是 2019 年底才推出的。
- **降價與 Fargate Spot（2019）：** Fargate 在 2019 年大幅降價，並推出 Fargate Spot，用 AWS 的閒置容量跑可以被中斷的工作，價格便宜很多。原文「貴好幾倍」的差距已經縮小。
- **支援 ARM（Graviton）：** 可以選擇 ARM 架構的 Graviton 處理器，通常更省錢。
- **支援 Windows 容器。**
- **規格上限提高：** 現在單一工作可以用到更大的 CPU 和記憶體（例如 16 vCPU），確切上限請以官方文件為準。
- **暫存空間可以加大：** 預設提供約 20 GB 的暫存空間，可以設定加大（最多約 200 GB）。但工作停止後仍會被刪除。
- **可以掛載 EFS：** 需要持久保存或多個工作共用的檔案，可以掛載 EFS 檔案系統。
- **ECS Exec：** 可以進入執行中的 Fargate 容器下指令除錯，緩解「看不到機器」的不便。
- 價格與規格常有調整，請以 AWS 官方文件為準。

## 小測驗

<details>
<summary>Q1. 「啟動類型（Launch Type）」有哪兩種？差別是什麼？</summary>

有 Fargate 和 EC2 兩種。EC2 啟動類型是容器跑在你自己開、自己管理的 EC2 機器上；Fargate 啟動類型則是你只指定 CPU 和記憶體，底下的機器由 AWS 管理，你看不到也不用顧。

</details>

<details>
<summary>Q2. Fargate 工作停止後，寫在容器硬碟裡的檔案會怎樣？</summary>

會被刪除，因為 Fargate 的儲存空間是暫時性的。需要保留的資料要存到外部，例如 S3、資料庫，或掛載 EFS 檔案系統。

</details>

<details>
<summary>Q3. 一個 24 小時滿載、規模很大的服務，一定要用 Fargate 嗎？</summary>

不一定。Fargate 省去管理機器的麻煩，但單價比同規格 EC2 高（原文說可能高出好幾倍，後來差距已縮小）。大量、長時間穩定運作的服務，用 EC2 啟動類型通常比較便宜。建議先用價格頁實際估算再決定，也可以兩者混用。

</details>

## 延伸閱讀

- [原文英文段落：Fargate](https://github.com/open-guides/og-aws#fargate)
- [AWS Fargate 首頁](https://aws.amazon.com/fargate/)
- [AWS Fargate 常見問題（FAQ）](https://aws.amazon.com/fargate/faqs/)
- [AWS Fargate 價格](https://aws.amazon.com/fargate/pricing/)
