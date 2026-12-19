# EKS：AWS 代管的 Kubernetes

> **一句話：** EKS 讓你在 AWS 上使用業界最流行的容器平台 Kubernetes，最難顧的「大腦（控制平面）」由 AWS 幫你管。

## 這是什麼？

[Kubernetes](https://kubernetes.io)（常簡寫為 K8s）是一套開源的「容器編排」平台，負責決定容器要在哪台機器上跑、跑幾份、壞了怎麼補、怎麼更新版本。它幾乎已經是業界標準，各大雲端都有提供。

Kubernetes 分成兩部分：

- **控制平面（Control Plane，原文稱 Master）：** 整個叢集的「大腦」，負責下決策。自己架的話，要顧好它的高可用、備份、升級，很麻煩。
- **工作節點（Worker Node）：** 實際跑容器的機器。

EKS（Elastic Kubernetes Service）在 2018 年 6 月推出，AWS 幫你代管控制平面，並且做成高可用。原文時期，工作節點（EC2 機器）要你自己用手動或 CloudFormation 等自動化工具建立。

原文強調：EKS **不是要取代 ECS**，而是 AWS 回應 Kubernetes 在市場上的強勢地位。

**生活比喻：** Kubernetes 像一套「全球通用的物流管理系統」。ECS 是 AWS 自家的物流系統，簡單好用但只在 AWS；EKS 則是 AWS 幫你經營這套「全球通用系統」的總部（控制平面），你只要提供倉庫和貨車（工作節點）。

## 什麼時候用？

- 適合：
  - 團隊已熟悉 Kubernetes，或想用 Kubernetes 生態系的大量工具。
  - 希望架構能在不同雲端或自家機房之間通用。
  - 服務很多、需要細緻控制部署與網路規則。
- 不適合 / 有更好的選擇：
  - 剛開始用容器、團隊不熟 Kubernetes → 原文建議 ECS 是很好的起點，學習門檻低很多。
  - 只有一兩個小服務 → Kubernetes 的複雜度和控制平面費用可能不划算，考慮 ECS + Fargate 或 App Runner。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Kubernetes（K8s） | Kubernetes | 開源的容器編排平台 |
| Control Plane / Master | 控制平面 | 叢集的大腦，EKS 幫你代管 |
| Node | 節點 | 實際跑容器的機器（通常是 EC2） |
| Pod | Pod | Kubernetes 最小的執行單位，裡面有一個或多個容器 |
| Service | 服務 | 給一組 Pod 一個固定的連線入口 |
| kubectl | kubectl | 操作 Kubernetes 的命令列工具 |
| kubeconfig | kubeconfig 設定檔 | 告訴 kubectl 要連哪個叢集、用什麼身分 |
| Network Policy | 網路政策 | 規定哪些 Pod 可以互相連線 |
| Cluster Autoscaler | 叢集自動擴展器 | 依照 Pod 需求自動增減節點 |
| IAM | 身分與存取管理 | AWS 的權限系統，EKS 用它做登入驗證 |

## 基本觀念補充（原文 Basics）

- **用 kubectl 和設定檔管理：** EKS 透過 `kubectl` 工具和 kubeconfig 設定檔管理。設定檔需要叢集的網址和憑證。AWS CLI 可以[自動產生這份設定檔](https://docs.aws.amazon.com/eks/latest/userguide/create-kubeconfig.html)，例如：

```
aws eks update-kubeconfig --name 你的叢集名稱
```

- **登入驗證整合 IAM：** EKS 的身分驗證和 AWS IAM 角色／權限整合。AWS CLI 內建[產生驗證權杖的指令](https://aws.amazon.com/about-aws/whats-new/2019/05/amazon-eks-simplifies-kubernetes-cluster-authentication/)。以前要另外裝 kubectl 外掛 [aws-iam-authenticator](https://github.com/kubernetes-sigs/aws-iam-authenticator)（更早叫 heptio-authenticator-aws）。
- **網路安全：** EKS 可以用 Tigera 的 [Calico](https://docs.aws.amazon.com/eks/latest/userguide/calico.html) 實作 Kubernetes 網路政策，控制叢集內哪些服務能互相連線。

## 實用技巧

- **用不同的 kubeconfig 檔管理多個叢集：** 例如測試叢集和正式叢集分開，切換時換設定檔（或切換 context），避免不小心改到正式環境。
- **快速建置範本：** 原文提到 AWS 和 Heptio 合作的 [Kubernetes Quickstart](https://aws.amazon.com/quickstart/architecture/heptio-kubernetes/)。（補充：這份範本已很舊，現在一般用 `eksctl`、Terraform 或 AWS 主控台建立叢集。）

## 常見陷阱與限制

- ⚠️ **IP 位址容易用光：** 在 EKS 上，每個 Pod 預設會拿一個 VPC 內的真實 IP。Pod 和服務一多，VPC 子網路的 IP 很快就用完。規劃網路時要預留足夠大的子網路，並持續注意 IP 使用量。
- 🔸 **（原文）CloudWatch 沒有內建 Pod 監控：** 原文說要自己部署支援 Kubernetes 的監控系統，例如 Prometheus。（現況見「這幾年的變化」。）
- 🔸 **只看 CPU／記憶體做自動擴展不夠：** 依節點 CPU 或記憶體擴展時，你看不到「有 Pod 因為資源不夠而排不進去」的情況。使用 [cluster-autoscaler](https://github.com/kubernetes/autoscaler/tree/master/cluster-autoscaler)，它會依節點資源和「無法排程的 Pod」來增減節點。
- **用 Prometheus 做監控與告警：** [Prometheus](https://prometheus.io/) 是 Kubernetes 很常用的監控方案，它的指標和告警可以送到 Lambda、SQS 等服務，觸發自動擴展等動作。

## 替代方案與綁定

- **ECS：** AWS 自家的容器平台（2014 年推出）。原文說：如果你現在還沒用容器、想開始入門，ECS 是很好的產品。
- **[Kubernetes](https://kubernetes.io) 的其他代管版本：** [Google Cloud](https://cloud.google.com/kubernetes-engine)、[DigitalOcean](https://www.digitalocean.com/products/kubernetes/)、[Azure](https://azure.microsoft.com/en-us/services/kubernetes-service/)。因為 Kubernetes 是開源標準，EKS 的綁定程度比 ECS 低，大部分設定可以搬到別家。
- **[Nomad](https://www.nomadproject.io/)：** HashiCorp 的排程工具，和 Consul、Vault 整合緊密。

## 這幾年的變化

- **工作節點不用再全部自己建：** 原文說 EKS 不會幫你開 EC2 節點。現在有「代管節點群組（Managed Node Groups，2019）」由 AWS 幫你建立與更新節點；也可以用 **EKS on Fargate** 完全不管節點。
- **EKS Auto Mode（2024 年底）：** AWS 進一步幫你管理節點、自動擴展、網路與儲存等元件，大幅降低維運負擔。
- **Karpenter：** AWS 開源的節點自動擴展工具，比原文提到的 cluster-autoscaler 更快、更能依需求挑選合適的機型，現在很常用。
- **監控已補齊：** 原文說 CloudWatch 沒有 EKS 監控。現在有 CloudWatch Container Insights 可以看 Pod 和服務的指標，也有代管的 Amazon Managed Service for Prometheus 和 Amazon Managed Grafana。
- **權限設定更簡單：** 新增了 EKS Pod Identity 和存取項目（Access Entries）等機制，讓 Pod 取得 AWS 權限、以及管理誰能登入叢集，都比原文時期容易。
- **網路政策內建：** EKS 的 VPC CNI 外掛現在本身就支援 Kubernetes 網路政策，不一定要另外裝 Calico。
- **IP 不足有解法：** VPC CNI 支援「前綴委派（prefix delegation）」等功能，可以緩解原文提到的 IP 用光問題；也可以搭配 IPv6。
- **費用：** 控制平面按小時收費（2020 年曾調降）。如果叢集的 Kubernetes 版本過了標準支援期，會進入「延伸支援」並**額外加收費用**，要記得定期升級版本。確切價格請以 AWS 官方價格頁為準。
- **eksctl：** 現在常用的官方命令列建立工具，原文提到的 Heptio Quickstart 已過時。

## 小測驗

<details>
<summary>Q1. EKS 幫你管的是 Kubernetes 的哪個部分？</summary>

EKS 代管的是「控制平面」（原文稱 Master），也就是叢集的大腦，並做成高可用。原文時期，跑容器的工作節點要自己建立；現在可以用代管節點群組、Fargate 或 EKS Auto Mode 讓 AWS 幫忙。

</details>

<details>
<summary>Q2. 為什麼 EKS 叢集容易遇到 IP 位址不足？</summary>

因為 EKS 預設讓每個 Pod 都拿一個 VPC 子網路裡的真實 IP 位址。Pod 和服務一多，子網路的 IP 就會很快用完。所以一開始要規劃夠大的子網路，並注意 IP 使用量（也可用前綴委派或 IPv6 緩解）。

</details>

<details>
<summary>Q3. 沒用過容器的新手，原文建議先用 ECS 還是 EKS？</summary>

原文建議 ECS。ECS 是 AWS 自家的容器平台，概念比較少、和 AWS 整合緊密，入門門檻低。EKS 適合已經熟悉 Kubernetes、或需要 Kubernetes 生態系與跨平台能力的團隊。

</details>

## 延伸閱讀

- [原文英文段落：EKS](https://github.com/open-guides/og-aws#eks)
- [Amazon EKS 使用者指南](http://docs.aws.amazon.com/eks/latest/userguide/what-is-eks.html)
- [Amazon EKS 常見問題（FAQ）](https://aws.amazon.com/eks/faq/)
- [Amazon EKS 價格](https://aws.amazon.com/eks/pricing/)
