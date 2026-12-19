# ECS：AWS 自家的容器管理服務

> **一句話：** ECS 幫你把打包好的程式（Docker 容器）放到一群機器上執行、顧好它們，掛了自動重開、要多開幾份也很簡單。

## 這是什麼？

先講「容器（Container）」：容器是一種把程式和它需要的所有東西（函式庫、設定）打包在一起的方式，最常見的工具是 Docker。打包好的東西叫「映像檔（Image）」，在哪台機器上跑都一樣，不會有「我電腦可以跑、伺服器不行」的問題。

ECS（Elastic Container Service，原文時期叫 EC2 Container Service）是 AWS 在 2014 年底推出的服務，用來管理「一群容器」：決定每個容器放在哪台機器跑、要跑幾份、掛掉了要重開、新版本要怎麼替換。這種工作叫做「容器編排（Orchestration）」。

原文也提到：

- 你不一定要用 ECS。也可以自己在 EC2 上直接跑 Docker，或用 [Elastic Beanstalk 搭配 Docker](http://docs.aws.amazon.com/elasticbeanstalk/latest/dg/create_deploy_docker.html)（如果你已經在用 Beanstalk 的話）。
- 用 Docker 會改變你在 EC2 或 Beanstalk 上部署程式的方式，但不會大幅改變你使用其他 AWS 服務的方式。
- ECS 在採用「微服務（microservices）」架構的公司特別受歡迎。

**生活比喻：** 容器像「標準化的貨櫃」，不管裡面裝什麼，起重機和貨船都能用同一套方式搬。ECS 就是「港口調度中心」：決定每個貨櫃放哪艘船（哪台機器）、要運幾個、壞了要補。ECR 則是「貨櫃倉庫」，放你打包好的映像檔。

## 什麼時候用？

- 適合：
  - 已經用 Docker 打包程式，想在 AWS 上穩定執行多個服務。
  - 想要和 AWS 其他服務（負載平衡、IAM 權限、CloudWatch 日誌）緊密整合。
  - 剛開始接觸容器，想要比 Kubernetes 簡單的選擇。
- 不適合 / 有更好的選擇：
  - 想要跨雲端通用、團隊已熟悉 Kubernetes → 用 EKS。
  - 連機器都不想管 → ECS 搭配 Fargate（見 Fargate 章節）。
  - 只是一個簡單網站或 API，不想學容器編排 → 可考慮 Elastic Beanstalk、App Runner 或 Lambda。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Container | 容器 | 打包好、可以獨立執行的程式 |
| Docker | Docker | 最常見的容器工具 |
| Image | 映像檔 | 容器的「安裝包」，執行時變成容器 |
| Cluster | 叢集 | 一群用來跑容器的機器（或 Fargate 資源） |
| Task Definition | 工作定義 | 一份說明書：要跑哪個映像檔、給多少 CPU / 記憶體、開哪些連接埠 |
| Task | 工作 | 依照工作定義實際跑起來的一組容器 |
| Service | 服務 | 讓指定數量的工作一直維持在執行狀態，掛了自動補 |
| Container Agent | 容器代理程式 | 裝在每台 EC2 上、負責和 ECS 溝通的小程式 |
| ECR | 容器映像檔倉庫 | AWS 代管的 Docker 映像檔儲存庫 |
| Log Driver | 日誌驅動程式 | 決定容器的輸出紀錄要送到哪裡 |
| ALB | 應用程式負載平衡器 | 把流量分配給多個容器，並檢查它們健不健康 |

## 基本觀念補充（原文 Basics）

- **ECR（容器映像檔倉庫）：** [ECR](https://aws.amazon.com/ecr/) 是 AWS 代管的 Docker 映像檔倉庫，比自己架倉庫簡單。原文時期它缺少一些功能：
  - 不支援跨區域複製映像檔。如果要讓各區域的機器快速下載大型映像檔，得自己推一份到每個區域的倉庫。
  - 不支援自訂網域和憑證。
  - （這兩點現況見「這幾年的變化」。）
- **健康檢查與流量分配：** 容器的健康狀態由負載平衡器（CLB 或 ALB）監控，負載平衡器也負責把流量導給容器。用 **ALB** 的話，不用煩惱「同一台機器上多個容器想用同一個連接埠」的衝突問題，因為 ALB 的目標群組可以直接和 ECS 服務連結。
- **入門文章：** 原文推薦 J. Cole Morrison 的 [The Hitchhikers Guide to AWS ECS and Docker](http://start.jcolemorrison.com/the-hitchhikers-guide-to-aws-ecs-and-docker/)，是很好的 ECS 概念入門（英文、年代較舊）。

## 實用技巧

- **日誌驅動程式（Log Drivers）：** ECS 支援多種日誌輸出方式（awslogs、splunk、fluentd、syslog、json 等）。
  - 想把日誌送到 CloudWatch，就用 [`awslogs`](http://docs.aws.amazon.com/AmazonECS/latest/developerguide/using_awslogs.html)（記得先建立好日誌群組）。
  - fluentd 這類驅動程式[預設沒開](https://github.com/aws/amazon-ecs-agent/issues/535)。要在 EC2 機器的 `/etc/ecs/ecs.config` 加上下面這行來啟用：

```
ECS_AVAILABLE_LOGGING_DRIVERS='["awslogs","fluentd"]'
```

- **常見挑戰整理：** 原文推薦 [Convox 的這篇文章](https://convox.com/blog/ecs-challenges)（以及[網友討論](https://news.ycombinator.com/item?id=11598058)），整理了 2016 年初 ECS 的常見問題。內容已舊，當作歷史參考即可。
- **調整磁碟清理頻率：** 預設情況下，停止的容器 3 小時後才刪除、沒用到的映像檔每 30 分鐘清理一次。機器硬碟容易滿的話，可以在 `/etc/ecs/ecs.config` 加上以下設定縮短時間（[詳細說明](https://aws.amazon.com/blogs/compute/optimizing-disk-usage-on-amazon-ecs/)）：

```
ECS_ENGINE_TASK_CLEANUP_WAIT_DURATION=10m
ECS_IMAGE_CLEANUP_INTERVAL=10m
```

- （補充）**上面這些 `ecs.config` 設定只適用於「EC2 啟動類型」**，也就是你自己管機器時。用 Fargate 就不用（也不能）改這些。

## 常見陷阱與限制

原文沒有獨立的「陷阱與限制」段落（原文標示此章「尚未完成」），以下為補充：

- 🔸 （補充）**用 EC2 啟動類型時，機器還是要你管：** 包含作業系統更新、容器代理程式更新、機器數量與規格。不想管就改用 Fargate。
- 🔸 （補充）**日誌群組要先建立：** 用 `awslogs` 時，如果 CloudWatch 日誌群組不存在、或權限不足，容器可能啟動失敗。
- 🔸 （補充）**權限分兩種角色：** 「工作執行角色（Task Execution Role）」讓 ECS 能下載映像檔、寫日誌；「工作角色（Task Role）」是你的程式呼叫其他 AWS 服務用的權限。兩者容易搞混。

## 替代方案與綁定

- [Kubernetes](https://kubernetes.io)：功能完整的容器平台，各大雲端都有代管版本：[Google Cloud](https://cloud.google.com/kubernetes-engine)、[AWS（EKS）](https://aws.amazon.com/eks/)、[Azure](https://azure.microsoft.com/en-us/services/kubernetes-service/)、[DigitalOcean](https://www.digitalocean.com/products/kubernetes/)、[OpenShift](https://www.redhat.com/en/technologies/cloud-computing/openshift)。
- [Nomad](https://www.nomadproject.io/)：HashiCorp 出的排程工具，和他們的 Consul、Vault 等產品整合緊密。
- ECS 是 AWS 專屬服務，工作定義等設定無法直接搬到其他平台；不過容器映像檔本身是通用的，可以拿到任何地方執行。

## 這幾年的變化

- **改名：** 原文寫 ECS 是「EC2 Container Service」，現在正式名稱是「Elastic Container Service」；ECR 也改稱「Elastic Container Registry」。
- **Fargate（2017）：** 現在可以不用管任何 EC2 機器，直接跑容器。原文 ECS 段落主要描述的是 EC2 啟動類型。
- **ECR 補上了原文缺的功能：** ECR 現在支援跨區域與跨帳號複製映像檔，也有「提取快取（pull through cache）」可以代理 Docker Hub 等外部倉庫，還有映像檔弱點掃描。（自訂網域的支援狀況請以官方文件為準。）
- **ECS 已是主流選擇：** 原文說 ECS「還不是大家在 AWS 上用 Docker 的主要方式」，現在 ECS 與 EKS 都是非常普遍的做法，直接在 EC2 手動跑 Docker 反而少見。
- **FireLens：** 現在 ECS 有內建的 FireLens，可以用 Fluent Bit / Fluentd 把日誌送到各種目的地，不必像原文那樣手動改 `ecs.config`。
- **容量提供者（Capacity Providers）：** 可以讓 ECS 自動管理 EC2 機器數量，或混用 Fargate 與 Fargate Spot。
- **ECS Exec：** 可以直接「進到」執行中的容器裡下指令除錯。
- **ECS Anywhere（2021）：** 可以用 ECS 管理你自己機房的機器上的容器。
- **Service Connect：** 讓服務彼此之間更容易互相找到並連線。
- **CLB 已是舊世代：** 原文提到可用 CLB 做健康檢查，現在建議用 ALB 或 NLB。
- **更簡單的選擇：** 只想丟一個容器就上線的人，現在也可以用 AWS App Runner。

## 小測驗

<details>
<summary>Q1. ECS 裡的「工作定義（Task Definition）」和「服務（Service）」有什麼差別？</summary>

工作定義是一份說明書，寫明要跑哪個映像檔、給多少 CPU 和記憶體、開哪些連接埠。服務則是負責「讓指定數量的工作一直在執行」，例如永遠保持 3 份，有一份掛了就自動補一份，並可以接上負載平衡器。

</details>

<details>
<summary>Q2. 想把容器的日誌送到 CloudWatch，該用哪個日誌驅動程式？要先準備什麼？</summary>

用 `awslogs` 日誌驅動程式，並且要先在 CloudWatch 建立好對應的日誌群組（也要確保有寫入日誌的權限），否則容器可能無法正常啟動。

</details>

<details>
<summary>Q3. 為什麼原文建議搭配 ALB，而不是自己處理連接埠？</summary>

因為同一台機器上可能跑好幾個容器，它們如果都想用同一個連接埠（例如 80）就會衝突。ALB 的目標群組可以直接和 ECS 服務連結，自動對應每個容器實際使用的連接埠，所以不用自己處理連接埠衝突；ALB 也會幫忙做健康檢查。

</details>

## 延伸閱讀

- [原文英文段落：ECS](https://github.com/open-guides/og-aws#ecs)
- [Amazon ECS 開發人員指南](http://docs.aws.amazon.com/AmazonECS/latest/developerguide/)
- [Amazon ECS 常見問題（FAQ）](https://aws.amazon.com/ecs/faqs/)
- [Amazon ECR 首頁](https://aws.amazon.com/ecr/)
