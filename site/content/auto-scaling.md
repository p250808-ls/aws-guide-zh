# Auto Scaling：自動調整機器數量

> **一句話：** Auto Scaling 會依照流量或排程，自動幫你增加或減少 EC2 機器的數量，壞掉的機器也會自動換新。

## 這是什麼？

**自動擴展群組（Auto Scaling Group, ASG）** 用來控制一個服務裡有幾台 EC2 執行個體，減少手動開機、關機的工作。

**生活比喻：** ASG 像一間餐廳的「排班經理」。

- 你告訴經理：「最少要有 2 個服務生，最多 10 個，平常保持 3 個。」
- 客人變多（CPU 使用率升高），經理就臨時叫人來上班（加機器）。
- 客人變少，經理就讓多的人下班（減機器），省薪水。
- 有服務生突然生病倒下（機器故障），經理會馬上找人頂替，讓人數維持在目標值。
- 也可以照固定時間表排班：週末中午多排幾個人（排程擴展）。

### 三種常見用法

1. **動態（Dynamic）**：依指標（例如 CPU 使用率）自動調整數量。
2. **靜態（Static）**：永遠維持固定數量，壞了就換。
3. **排程（Scheduled）**：在一天中的不同時段、或一週中的不同日子維持不同數量。

調整的規則叫做[擴展政策（Scaling Policies）](http://docs.aws.amazon.com/autoscaling/latest/userguide/policy_creating.html)。

### 💸 費用

ASG [本身不收費](https://aws.amazon.com/autoscaling/pricing/)，你只要付它開出來的 EC2 和 CloudWatch 費用。

## 什麼時候用？

- 適合：流量有高低起伏的網站或 API，例如白天忙、半夜閒。
- 適合：**無狀態（stateless）、可以水平擴展**的服務，也就是任何一台機器都能處理任何請求、資料不存在機器本身。
- 適合：**就算不需要自動加減，也建議把機器放進 ASG**，讓它自動替換壞掉的機器，維持穩定。
- 不適合：有狀態的服務（例如資料存在本機硬碟的單台資料庫），隨意加減或替換機器會出問題。
- 不適合 / 有更好的選擇：如果是容器或 Lambda，它們有各自的擴展機制（ECS Service Auto Scaling、Lambda 自動擴展），不一定要直接用 EC2 ASG。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Auto Scaling Group (ASG) | 自動擴展群組 | 一組由 Auto Scaling 管理的 EC2 機器 |
| Desired Capacity | 期望容量 | 目前想要維持的機器數量 |
| Min / Max Size | 最小／最大數量 | 機器數量的下限和上限 |
| Scaling Policy | 擴展政策 | 什麼情況下要加或減機器的規則 |
| Scale Out / Scale In | 擴展／縮減 | 增加機器／減少機器 |
| Health Check | 健康檢查 | 判斷機器是否正常運作 |
| Launch Template | 啟動範本 | 告訴 ASG 新機器要用哪個 AMI、機型、設定 |
| Launch Configuration | 啟動組態 | 舊版的啟動設定，已不建議使用 |
| Load Balancer | 負載平衡器 | 把流量分配給多台機器（CLB/ALB/NLB） |
| Stateless | 無狀態 | 機器本身不保存重要資料，可隨時替換 |
| ReplaceUnhealthy | 替換不健康機器 | ASG 自動替換故障機器的功能 |

## 實用技巧

- **💸 省錢**：讓機器數量貼近實際需求，很多工作負載可以因此省下大筆費用。
- **搭配負載平衡器**：ASG + 負載平衡器（原文說 CLB）是應付流量變化的常見組合。新機器開好後自動加入負載平衡器，關掉的自動移除。
- **動態擴展最適合無狀態服務**：可以水平擴展（多開幾台一樣的）的服務最好用。
- **所有機器都放進 ASG**：即使你不打算自動加減機器，也強烈建議把機器放在 ASG 裡。只要設定目標數量，ASG 就會確保運作中的機器數量等於目標，**有機器掛掉或被判定不健康時會自動替換**，服務更穩定。
- **用負載平衡器的健康檢查**：可以[設定 ASG 根據 CLB 或 ALB 的健康檢查結果](http://docs.aws.amazon.com/autoscaling/latest/userguide/healthcheck.html)終止不健康的機器。這比只看 EC2 狀態更準，因為能發現「機器開著但網站沒回應」的情況。
- **（補充）新機器開機要快**：自動擴展時，新機器越快能接流量越好。可以把軟體預先「烘焙」進 AMI（見 AMI 章節）。

## 常見陷阱與限制

- 🔸 **ReplaceUnhealthy 可能誤殺很忙的機器**：ASG 預設會砍掉被 EC2 判定為「沒有回應」的機器。但如果某台機器 CPU 連續幾分鐘滿載，可能看起來像沒回應，結果被 [ReplaceUnhealthy](http://docs.aws.amazon.com/autoscaling/latest/userguide/as-suspend-resume-processes.html#process-types) 換掉，反而更糟。
  - 如果你的機器本來就會長時間高 CPU，可以考慮暫停這個功能。
  - 但暫停後，偵測並處理故障機器就變成**你自己的責任**。
- 🔸 **（補充）擴展需要時間**：從觸發警報、開新機器到可以接流量，通常要幾分鐘。瞬間暴增的流量，ASG 可能跟不上，要預留一些餘裕或搭配排程擴展。
- 🔸 **（補充）縮減時機器會被直接終止**：機器本機硬碟上的資料會消失。重要資料要存在 S3、EBS 快照或資料庫，不要只存在機器上。

## 這幾年的變化

- **啟動組態淘汰，改用啟動範本：** 原文時代常用「啟動組態（Launch Configuration）」。現在 AWS 已停止替它加新功能，並逐步限制新帳號建立。**請改用啟動範本（Launch Template）**，它支援新機型、混合機型、Spot 等功能。實際限制時程請以官方公告為準。
- **目標追蹤擴展：** 現在最常用的是 **目標追蹤（Target Tracking）** 政策，例如「讓平均 CPU 維持在 50%」，ASG 會自動算要加減幾台，比原文時代自己設「超過多少加幾台」簡單很多。
- **預測擴展：** **預測擴展（Predictive Scaling）** 會根據過去的流量規律，提前把機器開好，解決「擴展跟不上」的問題。
- **混合機型與 Spot：** 一個 ASG 可以同時用多種機型，並混合隨需和 Spot 執行個體，大幅省錢；**容量再平衡（Capacity Rebalancing）** 會在 Spot 可能被收回前先補上新機器。
- **暖池（Warm Pools）：** 預先準備好「已開機、待命」的機器，需要時很快就能上線，適合開機很慢的應用程式。
- **執行個體重新整理（Instance Refresh）：** 換新 AMI 時，可以讓 ASG 自動分批替換所有機器，不用自己寫腳本。
- **負載平衡器：** 原文說的 CLB（Classic Load Balancer）已是舊世代，新架構請用 **ALB**（網頁/HTTP）或 **NLB**（TCP/UDP）。
- **ReplaceUnhealthy：** 這個功能和暫停機制仍然存在。現在還可以設定健康檢查寬限期（grace period），讓新開機的機器有時間啟動完成，不會一開機就被判定不健康。

## 小測驗

<details>
<summary>Q1. 你只有 2 台固定的網站伺服器，流量很穩定，不需要自動加減機器。還有必要用 ASG 嗎？</summary>

有。把機器放進 ASG 並設定期望數量為 2，萬一有一台壞掉，ASG 會自動開一台新的替補，服務更穩定。而且 ASG 本身不收費。

</details>

<details>
<summary>Q2. 為什麼「無狀態」的服務最適合用自動擴展？</summary>

因為自動擴展會隨時新增或終止機器。無狀態服務的任何一台機器都能處理任何請求，重要資料不存在機器本身，所以機器被終止也不會遺失資料，新機器開起來馬上就能工作。

</details>

<details>
<summary>Q3. 你的影片轉檔機器常常 CPU 滿載，結果一直被 ASG 換掉，可能的原因和處理方式是？</summary>

CPU 長時間滿載時，機器可能看起來沒回應，被 ASG 的 ReplaceUnhealthy 判定為不健康而替換。可以考慮暫停 ReplaceUnhealthy，或調整健康檢查方式與寬限期；但暫停後，偵測和處理真正故障的機器就要自己負責。

</details>

## 延伸閱讀

- [原文英文段落：Auto Scaling](https://github.com/open-guides/og-aws#auto-scaling)
- [Amazon EC2 Auto Scaling 使用者指南](https://docs.aws.amazon.com/autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html)
- [Auto Scaling 健康檢查](http://docs.aws.amazon.com/autoscaling/latest/userguide/healthcheck.html)
- [Auto Scaling 常見問題](https://aws.amazon.com/ec2/autoscaling/faqs/)
