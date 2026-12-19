# 管理伺服器與應用程式：把伺服器當牛，不要當寵物

> **一句話：** 除了管理 AWS 資源本身，伺服器裡面的設定、應用程式部署、日誌與監控也要管好；核心觀念是讓每台伺服器都「壞了就換」，而不是「壞了要搶救」。

## 這是什麼？

前一章講的是「AWS 資源」的設定管理（開了哪些機器、網路怎麼設）。這章講的是另一個由來已久的問題：**伺服器本身**的設定管理——裡面裝了什麼軟體、怎麼部署應用程式、怎麼看日誌和指標。

原文說這份指南的重點是 AWS，不是一般的 DevOps，但這些觀念是用好 AWS 的前提，所以先簡單介紹。

**生活比喻（寵物 vs 牛）：**

- **寵物（Pets）**：每台伺服器都有名字、被細心照顧，生病了要花大錢搶救，死了大家很難過。
- **牛（Cattle）**：牧場裡的牛有編號，一頭病了就換一頭，牧場照常運作。

雲端的建議是把伺服器當**牛**：設計成可以隨時丟掉、隨時重建，就算某台伺服器突然消失，也不太需要擔心。

## 什麼時候用？

- 適合：
  - 只要你在 AWS 上跑自己的伺服器（EC2）或應用程式，這些觀念都適用。
  - 系統需要穩定運作、需要擴充、需要多人一起維護時更重要。
- 不適合 / 有更好的選擇：
  - 如果你完全用代管服務或無伺服器服務（例如 Lambda、Fargate），很多「伺服器設定管理」的工作由 AWS 代勞，但**日誌、指標、時間設定**的觀念仍然適用。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Twelve-Factor App | 十二要素應用程式 | Heroku 提出的 12 條部署應用程式的最佳實務 |
| Pets vs Cattle | 寵物 vs 牛 | 伺服器應該可以隨時替換，而不是細心照顧的唯一個體 |
| Immutable Infrastructure | 不可變基礎設施 | 伺服器建好後就不再修改；要更新就整台換新的 |
| State | 狀態 | 程式執行中需要保存的資料，例如使用者上傳的檔案、交易紀錄 |
| Configuration Management | 設定管理 | 用工具統一管理多台伺服器的軟體與設定 |
| Container | 容器 | 把程式和它需要的所有東西打包在一起，到哪裡都能一樣地執行 |
| Docker | Docker | 最常見的容器工具 |
| Microservices | 微服務 | 把一個大系統拆成很多小服務各自部署 |
| Instance Metadata Service | 執行個體中繼資料服務 | EC2 機器內部可以查詢「我是誰、我在哪個可用區域」的服務 |
| Log Management | 日誌管理 | 把各伺服器的日誌集中收集、搜尋、保存 |
| Metrics | 指標 | 數字型的監控資料，例如 CPU 使用率、每秒請求數 |
| UTC | 世界協調時間 | 全球統一的標準時間，不受夏令時間影響 |
| NTP | 網路時間協定 | 讓伺服器時鐘自動校正的機制 |
| Chaos Engineering | 混沌工程 | 故意製造故障來測試系統是否夠堅強 |

## 實用技巧

### 基本理念

- **參考十二要素應用程式**：Heroku 的 [Twelve-Factor App](http://12factor.net/) 整理了部署應用程式的一般最佳實務，值得一讀。
- **把伺服器當牛，不要當寵物**：設計系統時讓基礎設施是**可拋棄的**，某台伺服器意外被刪掉也不會造成大問題。
- **不可變基礎設施**：是上面觀念的延伸——伺服器上線後不再手動修改，要更新就用新的映像檔建立新機器、再把舊的換掉。
- 🔹 **盡量不要把狀態存在 EC2 上**：機器應該可以隨時被關掉或意外掛掉，而影響很小。需要保存的資料應該盡快移到機器以外的地方，例如：
  - **RDS**（關聯式資料庫）
  - **S3**（檔案）
  - **DynamoDB**（NoSQL 資料）
  - **EFS**（共用網路檔案系統）
  - **EBS** 也可以，但一般**不應該是開機磁碟**，而且需要手動或自動重新掛載。

### 伺服器設定管理工具

- 有[一大堆](https://en.wikipedia.org/wiki/Comparison_of_open-source_configuration_management_software)開源工具可以管理伺服器設定。
- 它們通常**不綁定特定雲端**，各種 Linux（很多也支援其他作業系統）都能用。
- 主流工具：[Puppet](https://github.com/puppetlabs/puppet)、[Chef](https://github.com/chef/chef)、[Ansible](https://github.com/ansible/ansible)、[SaltStack](https://github.com/saltstack/salt)。這份指南不深入介紹，只在跟 AWS 有關時提到。

### 容器與 AWS

- **Docker 與容器化**正在改變伺服器和服務的部署方式。
- **容器是什麼**：把應用程式和它所有的相依套件用固定的方式打包。建立容器時，除了作業系統核心（kernel）以外，程式需要的每個函式庫和執行檔都包含在裡面。
- 🔹 **最大好處**：可以在自己電腦上測試驗證，不用擔心「我電腦上可以跑，伺服器上卻不行」這種環境差異。
- **連帶好處**：需要的 AMI 和開機腳本變少。大部分部署只需要一個開機腳本範本：抓取匯出的 Docker 映像檔，然後執行它。
- 採用**微服務架構**的公司常會轉向容器化部署。
- AWS 的容器服務：
  - **ECS**：2014 年底推出，用 Docker 管理叢集（另有專章）。
  - **EKS**：2018 年中推出，管理 Kubernetes 叢集（另有專章）。
  - 原文也提到，當時仍有很多人自己直接部署 Docker，不透過這些服務。

### 可見性：日誌與指標

- 🔹 **記錄執行個體與部署資訊**：在日誌或報表裡保存機器資訊（執行個體 ID、可用區域等）和部署資訊（應用程式的建置編號、Git 版本等）。[執行個體中繼資料服務](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-metadata.html)可以幫你取得 AWS 相關資訊。出問題時，你才知道是「哪台機器、哪個版本」。
- **使用日誌管理服務**：一定要能在**伺服器以外**的地方查看和管理日誌（伺服器當牛，隨時可能被換掉，日誌不能只放在上面）。
  - **雲端日誌服務**：例如 Sumo Logic、Splunk Cloud、Loggly 等，最容易設定和使用，但也最貴，資料量大時要考慮費用。
  - **開源方案**：Elasticsearch + Logstash + Kibana（合稱 Elastic Stack 或 ELK）、Graylog。
  - 原文建議：如果負擔得起（資料少或預算多）又沒有特殊需求，**盡量用代管服務**，因為自己架一套能擴充的日誌處理系統是出了名的耗時。
- **追蹤並畫出指標**：AWS 主控台可以顯示 CloudWatch 的簡單圖表，但通常你會想追蹤更多種指標（來自 CloudWatch 和你自己的應用程式）。只要量還負擔得起，**能收集的有用指標就盡量收集**。
  - 商業服務如 [Datadog](https://www.datadoghq.com/) 等有更多功能或更好的介面，可以省很多時間。
  - 開源的時間序列資料庫：[Prometheus](https://prometheus.io)、[Graphite](https://github.com/graphite-project/graphite-web)。
  - 開源儀表板：[Grafana](https://github.com/grafana/grafana)，可以把上面兩者的資料畫成圖表。

### 管理伺服器的小技巧

- ❗ **伺服器時區一律設成 UTC**：除非**絕對必要**，否則伺服器時區都設成 [UTC](https://en.wikipedia.org/wiki/Coordinated_Universal_Time)。原因：
  - 很多分散式系統靠時間來同步和協調，UTC 是全世界共同的參考。
  - UTC 沒有夏令時間，也不會因為地方時間調整而跳動。
  - 能省下大量追查「時區造成的詭異錯誤」的時間。
  - 日誌和稽核系統裡的事件時間軸會一致、好對照。
  - 給台灣讀者的提醒：台灣時間是 UTC+8，看日誌時自己加 8 小時即可，不要為了方便把伺服器改成台灣時區。
  - 設定方式請參考各發行版的文件，例如 [Amazon Linux 的時間設定](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/set-time.html)。
- **NTP 與準確時間**：如果你用的不是 Amazon Linux（它已預先設定好），要確認伺服器的 [NTP 設定正確](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/set-time.html#configure_ntp)，避免時鐘慢慢偏移。時間偏掉會造成各種問題：從 API 呼叫失敗（AWS 會拒絕時間差太多的請求）到日誌誤導人。這應該是**每台伺服器自動化設定的一部分**。
- **測試不可變基礎設施**：想主動測試系統能不能承受機器被關掉或故障，可以在**上班時間**隨機關掉機器——這樣問題浮現時，工程師剛好在場可以找出並修好。
  - Netflix 的 [Chaos Monkey](https://github.com/Netflix/SimianArmy/wiki/Chaos-Monkey)（屬於 Simian Army 工具組）是熱門工具。
  - BBC 的 [chaos-lambda](https://github.com/bbc/chaos-lambda) 是輕量的替代品，跑在 AWS Lambda 上。

## 常見陷阱與限制

- ⚠️ **把重要資料只存在單台 EC2 上**：機器一壞，資料就沒了。狀態要放在 RDS、S3、DynamoDB、EFS 等地方。
- ⚠️ **伺服器時區不是 UTC**：分散式系統的時間對不起來，日誌難以對照，夏令時間切換時還可能出現重複或消失的時段。
- 🔸 **時鐘偏移太多時 NTP 不會幫你拉回來**：原文提到，如果時間已經偏移很多（一般是超過 1000 秒），NTP 不會自動調整回來，要手動修正。
- 🔸 **日誌只存在伺服器本機**：機器被替換或故障時，日誌跟著消失，事後無法追查問題。
- 🔸 **代管日誌服務很貴**：資料量大時費用會快速增加，要預先估算。
- 🔸 **把 EBS 當開機磁碟並存放狀態**：會讓機器變成「寵物」，難以替換；而且 EBS 需要手動或自動重新掛載。

## 這幾年的變化

- 原文說 NTP 設定要自己確認；現在 AWS 提供 **Amazon Time Sync Service**，EC2 可以直接用它校時，Amazon Linux 2 和 Amazon Linux 2023 預設使用 **chrony** 搭配這個服務。
- 原文說用執行個體中繼資料服務取得機器資訊；現在官方強烈建議使用更安全的 **IMDSv2**（2019 年推出，需要先取得權杖再查詢），新的執行個體類型與 AMI 也越來越多預設只允許 IMDSv2。
- 原文說用 Chaos Monkey（Simian Army）；Simian Army 已不再維護，Chaos Monkey 獨立成另一個專案。AWS 現在也有官方的混沌工程服務 **AWS Fault Injection Service（FIS）**。
- 原文提到的日誌服務：部分已被收購或改名（例如 Scalyr 被 SentinelOne 收購、LogDNA 改名為 Mezmo），選用前請查最新狀況。AWS 自家的 **CloudWatch Logs** 功能也比當年強很多。
- 原文提到的開源 Elasticsearch：授權在 2021 年改變後，AWS 主導了開源分支 **OpenSearch**；ELK 和 OpenSearch 都是常見的日誌方案。
- 指標與監控方面，**OpenTelemetry** 已成為收集指標、日誌與追蹤資料的業界標準，AWS 也提供代管的 Prometheus 與 Grafana 服務。
- 容器方面：原文提到 ECS 與 EKS；現在還有 **Fargate**（不用管伺服器的容器執行環境）、**App Runner** 等選擇，容器化已是主流部署方式。
- 設定管理方面：原文列出的 Puppet、Chef、Ansible、SaltStack 仍存在，但隨著容器與不可變基礎設施普及，「進到機器裡改設定」的需求變少了。AWS 自家的 **Systems Manager** 也能做很多伺服器管理工作（例如不開 SSH 就能登入機器、批次執行指令）。

## 小測驗

<details>
<summary>Q1. 「把伺服器當牛，不要當寵物」是什麼意思？</summary>

伺服器要設計成可以隨時丟掉、隨時重建的，不要讓某一台變成獨一無二、需要細心照顧的存在。這樣某台機器意外消失時，系統影響很小，換一台新的就好。

</details>

<details>
<summary>Q2. 使用者上傳的照片，應該存在 EC2 機器的本機硬碟上嗎？</summary>

不應該。原文建議盡量不要在 EC2 上保存狀態，因為機器隨時可能被替換或故障。照片這類檔案應該存到 S3（或依需求用 EFS 等），讓機器本身保持可拋棄。

</details>

<details>
<summary>Q3. 台灣的團隊架伺服器，時區應該設成台灣時間（UTC+8）比較方便嗎？</summary>

不建議。原文說除非絕對必要，伺服器時區一律設成 UTC：不受夏令時間影響、分散式系統容易協調、日誌時間軸一致。需要看台灣時間時，自己在顯示或報表層換算即可。

</details>

## 延伸閱讀

- [原文：Managing Servers and Applications](https://github.com/open-guides/og-aws#managing-servers-and-applications)
- [原文：Tips for Managing Servers](https://github.com/open-guides/og-aws#tips-for-managing-servers)
- [The Twelve-Factor App](http://12factor.net/)
- [EC2 時間設定（官方文件）](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/set-time.html)
- [EC2 執行個體中繼資料（官方文件）](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-metadata.html)
