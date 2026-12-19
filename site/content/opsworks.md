# OpsWorks：已停止服務的設定管理工具

> **一句話：** OpsWorks 是 AWS 以前提供的「自動設定伺服器」服務（用 Chef 或 Puppet），**已在 2024 年全面停止服務**，現在請改用其他工具。

> ⚠️ **重要提醒：** 這一章是為了讓你看懂舊文章、舊專案而保留。**新學習者不需要學 OpsWorks**，直接跳到下面「現在該用什麼？」即可。

## 這是什麼？

管理很多台伺服器時，每台都要裝軟體、改設定、更新套件。一台一台手動做很容易出錯，所以有了「設定管理（Configuration Management）」工具：你寫一份「伺服器應該長什麼樣子」的說明書，工具會自動把每台伺服器調整成那個樣子。

最有名的工具是 **Chef** 和 **Puppet**。OpsWorks 就是 AWS 幫你代管 Chef / Puppet 的服務。

**生活比喻：** 像連鎖餐廳的「標準作業手冊」。總部寫好一份手冊，每家分店都照著擺設、照著做菜。OpsWorks 就是 AWS 幫你派督導去每家分店確認有沒有照手冊做。

原文介紹，OpsWorks 分成三個服務：

| 服務 | 白話說明 |
|---|---|
| OpsWorks Stacks | 用 Chef 設定伺服器，還能幫你建立 EC2 和部署應用程式 |
| OpsWorks for Chef Automate | 在你的帳號裡架一台代管的 Chef 伺服器 |
| OpsWorks for Puppet Enterprise | 在你的帳號裡架一台代管的 Puppet 主伺服器 |

原文的其他重點（歷史參考）：

- 三者都能管理 EC2 和公司自己機房的伺服器。
- 想寫自訂設定（Chef 的 recipe、Puppet 的 module），要先學會 Chef 或 Puppet 的語法；AWS 客服不支援 Chef/Puppet 程式碼的問題。
- 原文時期的鎖定效應不大，因為主要競爭者 Chef、Puppet、Ansible 本身都是開源或可獨立使用的工具。
- 原文列出部分區域無法使用 OpsWorks（例如蒙特婁、GovCloud、北京；Chef Automate / Puppet 版不支援的區域更多）。

## 什麼時候用？

- 適合：**現在已經沒有適合的情況**，服務已停止。
- 不適合 / 有更好的選擇：所有情況都請改用下一節的替代方案。

## 現在該用什麼？

依你想做的事選擇：

| 你想做的事 | 建議的 AWS 服務 / 工具 | 白話說明 |
|---|---|---|
| 統一管理很多台伺服器的設定、打修補程式、執行指令 | **AWS Systems Manager**（State Manager、Patch Manager、Run Command） | AWS 官方建議的主要替代品，不用自己架 Chef/Puppet 伺服器 |
| 想繼續用 Ansible 寫好的設定 | **Systems Manager 執行 Ansible Playbook** | Systems Manager 可以直接跑 Ansible |
| 用程式碼建立整套 AWS 環境（伺服器、網路、資料庫） | **CloudFormation** 或 **AWS CDK**（或第三方的 Terraform） | 「基礎設施即程式碼（Infrastructure as Code）」 |
| 只是想把網站程式丟上去，不想管伺服器 | **Elastic Beanstalk**、**App Runner**、**Lightsail** | 自動幫你處理伺服器和部署 |
| 用容器（Docker）部署應用程式 | **ECS**、**EKS** | 現在主流的部署方式 |
| 仍需要 Chef 或 Puppet | 自己在 EC2 上安裝，或使用 Chef / Puppet 官方的商業服務 | AWS 不再代管 |

**自學者的建議：** 先學 **CloudFormation 或 CDK**（建立環境）加上 **Systems Manager**（管理伺服器），這是現在 AWS 上最常見的組合。

## 這幾年的變化

- **原文說 OpsWorks 有三個服務可用；現在三個都已停止服務：**
  - OpsWorks for Puppet Enterprise 與 OpsWorks for Chef Automate：2024 年上半年停止服務。
  - OpsWorks Stacks：2024 年 5 月停止服務。
  - 停止後無法再建立或管理 OpsWorks 資源，原本的主控台和 API 都已無法使用（細節請以 AWS 官方公告為準）。
- **AWS 官方提供的遷移方向**主要是 Systems Manager（例如 Application Manager）；AWS 也曾提供將 OpsWorks Stacks 轉換成 Systems Manager 的遷移工具。
- **原文提到的 Chef 版本（12、11.x）、Berkshelf 等細節都已過時**，看舊文章時請注意。
- 業界趨勢也從「設定好一台伺服器再長期維護」，轉向「用容器或映像檔，壞了直接換新的（不可變基礎設施，Immutable Infrastructure）」。

## 小測驗

<details>
<summary>Q1. 2026 年的今天，新專案還能用 OpsWorks 嗎？</summary>

不能。OpsWorks 的三個服務都已在 2024 年停止服務，無法再建立新資源。

</details>

<details>
<summary>Q2. 想要統一管理 50 台 EC2 的修補程式和設定，現在 AWS 官方建議用什麼？</summary>

AWS Systems Manager。它的 Patch Manager 負責打修補程式，State Manager 負責維持設定，Run Command 可以一次在多台機器上執行指令，也能跑 Ansible Playbook。

</details>

<details>
<summary>Q3. OpsWorks 背後使用的兩套開源設定管理工具是什麼？</summary>

Chef 和 Puppet。它們（以及 Ansible）到現在仍可以在 AWS 上自己安裝使用，只是 AWS 不再代管。

</details>

## 延伸閱讀

- [原文英文段落：OpsWorks](https://github.com/open-guides/og-aws#opsworks)
- [AWS Systems Manager 首頁（官方）](https://aws.amazon.com/systems-manager/)
- [AWS CloudFormation 首頁（官方）](https://aws.amazon.com/cloudformation/)
