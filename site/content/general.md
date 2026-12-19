# AWS 一般資訊：先看懂全貌再動手

> **一句話：** 這章幫你搞清楚「AWS 是什麼、什麼時候該用、這麼多服務該先學哪些」，以及區域、合規、求助管道等共通觀念。

## 這是什麼？

AWS（Amazon Web Services）是 Amazon 的雲端運算服務，也是全球規模最大的**公有雲（public cloud）**供應商。

- **公有雲**：任何人都能註冊使用，例如 AWS、Google Cloud、Microsoft Azure。
- **私有雲（private cloud）**：一個組織（通常是大公司）自己內部建的雲。
- **混合雲（hybrid cloud）**：公有雲加私有雲（或自家機房）一起用，很多公司是這樣。

AWS 最核心的是**基礎設施即服務（Infrastructure as a Service, IaaS）**：租給你虛擬機器和周邊設施（網路、硬碟等），軟體由你自己裝。另外還有兩種常見模式：

- **平台即服務（Platform as a Service, PaaS）**：你只交出程式，平台幫你部署和執行，例如 Heroku。
- **軟體即服務（Software as a Service, SaaS）**：直接用現成的雲端軟體，例如 Gmail。

AWS 也有一些屬於 PaaS、SaaS 的產品，但主力是 IaaS。

**生活比喻：** 自己買伺服器像「買房子」，要一次付一大筆錢、自己修水電；用 AWS 像「租房子而且可以按小時租」，房間不夠就多租幾間，用不到就退租。用商業術語講，就是從**資本支出（CapEx）**變成**營運支出（OpEx）**：不用先買設備，用多少付多少（不過預先買斷的方案，例如預留執行個體，仍比較接近資本支出）。

## 什麼時候用？

原文列出一串「如果以下都成立，AWS 很可能適合你的公司」的條件：

- 適合：
  - 你要做的系統或產品**可能需要擴充規模**。
  - 團隊**有技術能力**。
  - 你想要**最有彈性的工具**。
  - 你**沒有被其他基礎設施深度綁住**。
  - 沒有內部規定、法規或合規理由**禁止使用公有雲**。
  - 你的技術**不是以微軟為主**（以微軟為主通常選 Azure）。
  - 沒有特別理由一定要用 Google Cloud。
  - 你**負擔得起、管得住、或能談判**它略高的費用。
- 不適合 / 有更好的選擇：
  - **只想架一個簡單的服務、又不想花時間管維運**：考慮 PaaS，例如 Heroku。AWS 自己的 PaaS（Elastic Beanstalk）對簡單需求來說反而比較複雜。
  - **只想放一個網站或部落格**：一般的網站代管（web hosting）服務就夠了。
  - **需要直接控制實體硬體**（舊系統、效能或特殊合規需求）：傳統的代管主機（managed hosting）可能更合適，不過很多新創公司會覺得這種做法比較老派。
  - **規模大到一定程度**：自己管機房可能更省錢，例如 Dropbox 就曾從 AWS 搬到自己的基礎設施。

原文也提醒：實務上，大多數新創公司和不少大型企業都能從 AWS 受益；很多大企業也正逐步把內部系統搬到 Azure、Google Cloud 和 AWS。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Region | 區域 | AWS 在世界各地的一個地理位置（例如東京、新加坡），彼此獨立 |
| Availability Zone (AZ) | 可用區域 | 同一個區域裡、實體上分開的機房群；一個出事不影響另一個 |
| Edge Location | 節點位置 | 分布更廣的小據點，用來讓 CloudFront 等服務離使用者更近、更快 |
| Endpoint | 端點 | 每個服務在每個區域的 API 網址，程式要透過它跟 AWS 溝通 |
| ARN (Amazon Resource Name) | Amazon 資源名稱 | 每個資源的「身分證字號」，以 `arn:` 開頭，常用在 IAM 權限設定 |
| IaaS / PaaS / SaaS | 基礎設施 / 平台 / 軟體即服務 | 雲端服務的三種層次，越往後你要管的越少 |
| Lock-in | 綁定 | 太依賴某家廠商的專屬服務，以後很難搬走 |
| Shared Responsibility Model | 共同責任模型 | 資安責任一部分歸 AWS（機房、硬體），一部分歸你（設定、資料、帳號） |
| Service Limit / Quota | 服務限制 / 配額 | 每個帳號能用的資源上限，避免意外花大錢 |

## AWS 和其他選擇怎麼比？

### 🔹 不要只認識 EC2

大多數人最熟的是 EC2（虛擬伺服器），頂多再加上 S3 和負載平衡器。但 AWS 的產品早就遠超過基本的 IaaS。很多公司沒有好好認識其他服務，原因包括：服務數量暴增、服務新又複雜、品牌名稱混亂、怕被綁住。原文建議技術決策者要了解 AWS 服務的廣度，再做有根據的選擇。

### 🚪 AWS 與其他雲端供應商

- **Google Cloud Platform（GCP）**：比 AWS 晚進市場，但資源雄厚、市占持續成長。
  - 不是每個 AWS 服務在 GCP 都有對應，反之亦然。GCP 在機器學習 API（影像、語音、自然語言）較早有特色。
  - 原文舉例：Spotify 曾從 AWS 搬到 Google Cloud。不過一旦系統跑起來，換雲端並不常見。
  - **網路設計差異**：GCP 的 VPC 預設是**全球的**（子網路分在各區域）；AWS 的 VPC 只能在**單一區域**內。如果你一開始就要做跨地區複寫，GCP 在這點比較方便。GCP 也能讓多個專案共用一個 VPC，AWS 則通常要用對等連線（peering）串起來。
- **Microsoft Azure**：以微軟技術為主的公司幾乎都選它，而且它也很重視 Linux。
- **中國市場**：AWS 在中國規模相對小，市場由阿里雲（Alibaba Cloud）主導。
- **其他雲端**：例如 DigitalOcean，有時更容易用、支援更貼心或更便宜，但產品廣度和市占都比不上 AWS。
- **傳統代管業者**：例如 Rackspace，也有提供雲端方案。

### 複雜度

AWS 可以讓你的系統長到跟最大的公司一樣大，但規模一大，就需要很深的知識和經驗。**就算是很簡單的需求，要在 AWS 上「做對」，通常也比在 Heroku 或 DigitalOcean 這類簡單平台需要更多知識。**

### 地理位置

- AWS 在全球多個地理位置有資料中心，稱為**區域（Region）**，另外還有更多**節點位置（Edge Location）**，讓 CloudFront 這類服務降低延遲。
- 最新的區域清單請看 AWS 官方的[全球基礎設施頁面](https://aws.amazon.com/about-aws/global-infrastructure/)。
- 如果你的系統必須跟某個外部服務「實體上很近」（例如廣告交易平台要求極低延遲），能不能用 AWS 要看那附近有沒有區域。

### ⛓ 綁定（Lock-in）

- 綁定可能完全沒問題，也可能是重大風險。重點是**有意識地做決定**，並考慮費用、營運、業務持續性與競爭上的風險。
- 原則：**用越多 AWS 專屬服務，綁得越深**，以後換供應商要花的時間和錢越多。
- **容易搬家的**：虛擬伺服器、標準資料庫（EC2、RDS 的 MySQL/PostgreSQL、EMR、ElastiCache 大致都有對應的開源或其他廠商方案）。
- **AWS 專屬但別家有類似品的**：負載平衡器、IAM。
- **幾乎沒有對等替代品的**（原文當時的判斷）：Lambda、API Gateway、Kinesis、Redshift、DynamoDB。
- 關鍵問題：工程師是不是正在**圍繞著非開源、不可替換的 AWS 服務**設計整個系統？
- 原文也提到有些公司遇過費用失控、被「雲端監獄」困住的故事。

### 混用與混合雲

- **混用多家**：很多客戶把 AWS 和其他服務一起用。例如舊系統或機密資料放在代管業者，其他放 AWS；或只用 S3，其他都在別家。不過從零開始的小新創，通常只選 AWS 或 Google Cloud 其中一家。
- **混合雲**：大型企業常見「私有雲或自家機房 + AWS」的混合部署。

### 誰在用？

原文當時列出的 AWS 客戶包括 Netflix、Pinterest、Airbnb、Expedia、Yelp 等；Azure 有 NBC Universal、3M 等；Google Cloud 有 Snapchat、Best Buy 等。（客戶名單會變動，僅供參考。）

## 該用哪些服務？

原文當時說 AWS 大約有一百個服務。多數客戶的狀況是：**少數幾個重度使用、幾個輕度使用，其餘完全不用**。而且**不是 AWS 有的服務你就該用**：有些服務用途很窄、不成熟、太有主見或限制很多，自己做可能更好。

原文把服務分成以下幾類（括號內是原文標記）：

### 1. 必學的基礎設施（中小型使用者最先要懂的）

- **IAM**：帳號與身分（一開始就要想清楚！）
- **EC2**：虛擬伺服器，以及相關元件：
  - **AMI**：機器映像檔（開機用的範本）
  - **負載平衡器**：CLB、ALB
  - **Auto Scaling**：依負載自動增減伺服器
  - **EBS**：掛在網路上的硬碟
  - **彈性 IP（Elastic IP）**：固定的 IP 位址
- **S3**：檔案儲存
- **Route 53**：DNS 與網域註冊
- **VPC**：虛擬網路與網路安全（你一定會用到）
- **CloudFront**：內容傳遞網路（CDN）
- **CloudWatch**：監控、警示、通知

### 2. 代管服務（你也能自己架，但交給 AWS 管）

- **RDS**：代管關聯式資料庫（MySQL、PostgreSQL、Amazon 自家的 Aurora）
- **EMR**：代管 Hadoop（大數據運算）
- **Elasticsearch**：代管搜尋引擎
- **ElastiCache**：代管 Redis 與 Memcached（快取）

### 3. 選用但重要的基礎設施

比較少人知道，但很有用。你可能有正當理由選別的方案，要仔細評估：

- ⛓ **Lambda**：「無伺服器」執行小型程式
- **CloudTrail**：記錄所有 AWS API 操作，用於稽核（常被忽略，但很重要）
- ⛓🕍 **CloudFormation**：用範本描述並建立一整組 AWS 資源
- 🕍 **Elastic Beanstalk**：PaaS 方式部署 Java、.NET、PHP、Node.js、Python、Ruby、Go、Docker 應用程式
- 🐥 **EFS**：網路檔案系統（相容 NFSv4.1）
- ⛓🕍 **ECS**：Docker 容器叢集管理（Docker 也可以不透過 ECS 直接用）
- 🕍 **EKS**：Kubernetes 容器叢集管理
- ⛓ **ECR**：私有的 Docker 映像檔倉庫
- 🐥 **Config**：記錄 AWS 設定的清單、歷史與變更通知
- 🐥 **X-Ray**：分散式應用程式（例如微服務）的追蹤與除錯

### 4. 特定用途的基礎設施

針對特定情境，符合需求才評估。很多是 AWS 專屬架構，容易被綁定：

- ⛓ **DynamoDB**：低延遲的 NoSQL 鍵值資料庫
- ⛓ **Glacier**：比 S3 慢但便宜的封存儲存
- ⛓ **Kinesis**：串流資料服務
- ⛓ **SQS**：訊息佇列
- ⛓ **Redshift**：資料倉儲
- 🐥 **QuickSight**：商業智慧（BI）報表
- **SES**：收發行銷或交易用的電子郵件
- ⛓ **API Gateway**：代理、管理、保護 API 呼叫
- ⛓ **IoT**：裝置與 AWS 之間的雙向通訊（HTTP、WebSocket、MQTT）
- ⛓ **WAF**：網站應用程式防火牆
- ⛓ **KMS**：安全保存與管理加密金鑰
- **Inspector**：資安檢查
- **Trusted Advisor**：自動給你省錢或改善的建議
- 🐥 **Certificate Manager**：管理 SSL/TLS 憑證
- 🐥⛓ **Fargate**：不用管伺服器就能跑容器（給 ECS、EKS 用）

### 5. 複合型服務

解決複雜問題的完整服務，可能讓你綁定。大公司可能已經有自己的團隊在做：

- **Machine Learning**：機器學習模型訓練與分類
- **Lex**：語音辨識與自然語言理解
- **Polly**：文字轉語音
- **Rekognition**：影像辨識
- ⛓🕍 **Data Pipeline**：代管的資料搬移與轉換（ETL）
- ⛓🕍 **SWF**：分散式工作流程的狀態追蹤
- ⛓🕍 **Lumberyard**：3D 遊戲引擎

### 6. 行動 App 開發

- **SNS**：App 推播與其他通知
- ⛓🕍 **Cognito**：使用者登入（可用 Facebook、Twitter 等帳號）
- **Device Farm**：在雲端用真實手機測試 App
- **Mobile Analytics**：App 使用分析
- 🕍 **Mobile Hub**：完整的行動 App 框架

### 7. 企業服務

有大量企業雲端或混合雲需求時才相關：

- **AppStream**：在雲端執行 Windows 應用程式
- **WorkSpaces**：雲端 Windows 桌面
- **WorkDocs**：企業文件分享
- **WorkMail**：企業郵件與行事曆
- **Directory Service**：雲端上的 Microsoft Active Directory
- **Direct Connect**：公司機房到 AWS 的專線
- **Storage Gateway**：自家 IT 與雲端儲存之間的橋樑
- **Service Catalog**：IT 服務核准與合規

### 8. 大概不用知道的服務

原文非正式調查發現這些服務用的人不多，而且通常有原因：

- **Snowball**：用實體設備寄送 PB 級資料進出 AWS
- **Snowmobile**：EB 級資料，用整台貨櫃車載硬碟
- **CodeCommit**：Git 服務（你大概已經在用 GitHub）
- 🕍 **CodePipeline**：持續整合（你大概已經有其他方案）
- 🕍 **CodeDeploy**：把程式部署到 EC2（同上）
- 🕍 **OpsWorks**：用 Chef 或 Puppet 管理部署

> 想看更白話的服務介紹，原文推薦 [AWS in Plain English](https://www.expeditedssl.com/aws-in-plain-english)（內容也較舊）。

## 服務對照表：AWS 與其他選擇

原文整理了一張「AWS 服務 ↔ 其他雲 ↔ 開源自建」的對照表。下面是精簡後的中文版。**注意：這是原文當時（約 2017–2020 年）的對照，很多名稱已改，而且每一格之間都有細微功能差異，只能當粗略參考。**

| 用途 | AWS | Google Cloud | Microsoft Azure | 其他廠商 / 開源自建 |
|---|---|---|---|---|
| 虛擬伺服器 | EC2 | Compute Engine | Virtual Machines | DigitalOcean；OpenStack |
| PaaS 平台 | Elastic Beanstalk | App Engine | Web Apps | Heroku；Cloud Foundry |
| 無伺服器 / 微服務 | Lambda、API Gateway | Cloud Functions | Functions | 開源 API 閘道：Kong、Tyk |
| 容器叢集管理 | ECS、EKS、Fargate | Kubernetes Engine | Container Service | Kubernetes、Mesos |
| 物件儲存 | S3 | Cloud Storage | Storage Account | DigitalOcean Spaces；MinIO、Swift |
| 區塊儲存（硬碟） | EBS | Persistent Disk | Storage Account | DigitalOcean Volumes；NFS |
| 關聯式資料庫 | RDS | Cloud SQL | SQL Database | MySQL、PostgreSQL |
| 分散式關聯資料庫 | （原文當時無） | Cloud Spanner | PostgreSQL Hyperscale (Citus) | CockroachDB |
| 鍵值 / 欄式資料庫 | DynamoDB | Cloud Datastore | Tables、DocumentDB | Cassandra、CouchDB、Redis |
| 記憶體快取 | ElastiCache | App Engine Memcache | Redis Cache | Memcached、Redis |
| 搜尋 | CloudSearch、Elasticsearch | — | Search | Algolia、Elastic Cloud；Elasticsearch、Solr |
| 資料倉儲 | Redshift | BigQuery | SQL Data Warehouse | Oracle、IBM、SAP；Greenplum |
| 商業智慧報表 | QuickSight | Data Studio | Power BI | Tableau |
| 訊息傳遞 | SQS、SNS、IoT | Pub/Sub | Service Bus | RabbitMQ、Kafka |
| 串流資料 | Kinesis | Dataflow | Event Hubs | Kafka Streams、Flink、Spark Streaming |
| MapReduce 大數據 | EMR | Dataproc | HDInsight | Hadoop |
| 監控 | CloudWatch | Stackdriver Monitoring | Monitor | Prometheus |
| 追蹤（Tracing） | X-Ray | Stackdriver Trace | Application Insights | Datadog、New Relic；Zipkin、Jaeger |
| 指標管理與圖表 | — | — | Application Insights | Graphite、InfluxDB、Grafana、Prometheus |
| CDN | CloudFront | Cloud CDN | CDN | Akamai、Fastly、Cloudflare |
| 負載平衡 | CLB / ALB | Load Balancing | Load Balancer、Application Gateway | nginx、HAProxy |
| DNS | Route 53 | Cloud DNS | DNS | BIND |
| 電子郵件寄送 | SES | — | — | SendGrid、Postmark |
| Git 程式碼代管 | CodeCommit | Cloud Source Repositories | Visual Studio Team Services | GitHub、Bitbucket；GitLab |
| 使用者登入驗證 | Cognito | Firebase Authentication | Azure Active Directory | — |
| 行動 App 分析 | Mobile Analytics | Firebase Analytics | HockeyApp | Mixpanel |
| 行動 App 測試 | Device Farm | Firebase Test Lab | Xamarin Test Cloud | BrowserStack、Sauce Labs |
| SSL/TLS 憑證 | Certificate Manager | — | — | Let's Encrypt 等憑證機構 |
| 語音辨識 / 語意理解 | Transcribe、Lex | Speech API、Natural Language API | Cognitive Services | spaCy、Apache OpenNLP |
| 文字轉語音 | Polly | — | — | eSpeak、MaryTTS |
| 影像辨識 | Rekognition | Vision API | Cognitive Services | TensorFlow、OpenCV |
| 文字辨識（OCR） | Textract（文件）、Rekognition（照片） | Cloud Vision API | Computer Vision API | Tesseract |
| 翻譯 | Translate | Translate | Translator Text API | Apertium |
| 檔案分享同步 | WorkDocs | Google Docs | OneDrive | Dropbox、Box；ownCloud |
| 機器學習平台 | SageMaker | ML Engine、AutoML | ML Studio | — |
| 敏感資料防外洩 | Macie | Cloud DLP | Information Protection | — |

原文另外有「Google 內部系統」一欄（例如 Borg、Bigtable、Spanner、MapReduce），那是 Google 自用的系統，有興趣可看原文表格與論文連結。另外，原文把 DynamoDB 列為「分散式鎖」的一種**較弱**選擇，正式的鎖管理通常用 ZooKeeper、etcd、Consul。

## 產品成熟度與發布時間

原文強調：**要知道每個 AWS 產品的成熟度**。新服務可能還不穩、功能少、文件不全。原文附了一張大表，列出每個服務的首次發布時間、是否正式可用、有沒有 CLI 支援、是否符合 HIPAA、PCI-DSS。

幾個重點：

- **最早期的服務**：SQS（2006-07）、S3（2006-03）、EC2（2006-08）——這三個是 AWS 的元老。
- **2009–2012 年**：CloudWatch、VPC、RDS、SNS、EMR、IAM、Route 53、Elastic Beanstalk、CloudFormation、DynamoDB、Glacier 等陸續推出。
- **2014 年**：Lambda、ECS、KMS、CodeDeploy。
- **2015–2016 年**（原文標為 🐥 較新）：API Gateway、EFS、IoT、WAF、Certificate Manager、Athena、Batch、Rekognition、Polly、X-Ray 等。
- **2018 年**：EKS。
- **已淘汰或接近淘汰**（原文當時）：SimpleDB 被標為「接近淘汰」，Flexible Payments Service 已退役，Silk、Fulfillment Web Service 狀態不明。
- 並非每個服務在每個區域都有，可查官方的[區域服務清單](https://aws.amazon.com/about-aws/global-infrastructure/regional-product-services/)。
- 合規欄位有很多附註，例如原文當時：RDS 只有部分資料庫引擎符合 HIPAA、API Gateway 的快取功能不在 HIPAA 範圍內。**合規範圍變動很頻繁，請以官方最新清單為準。**

## 合規（Compliance）

- 很多應用程式對可靠性、資安、資料隱私有嚴格要求。AWS 的[合規頁面](https://aws.amazon.com/compliance/)列出它取得的認證，例如 **PCI DSS Level 1**（信用卡資料）、**SOC 1、2、3**、**HIPAA**（美國醫療資料）、**ISO 9001** 等。
- **共同責任模型（Shared Responsibility Model）**：雲端資安是雙方一起負責。AWS 負責「雲端本身」的安全（機房、硬體、底層網路），你負責「你放在雲端上的東西」的安全（帳號權限、設定、資料加密）。**AWS 有合規認證，不代表你的系統自動合規。**
- 需求很大時，可以找專門協助 AWS 合規、資安、稽核的第三方廠商。
- 原文提到：在中國境內通常可以連到中國境外的 AWS，但偶爾會不穩；中國境內也有獨立營運的 AWS 區域。

## 取得協助與支援

- **論壇**：很多問題先搜尋社群討論，看是不是已知問題。
- **付費支援（Premium Support）**：AWS 有好幾個等級。
  - 原文當時：最低的「Developer」等級可以開支援工單，回應時間 12 到 24 小時，最低月費 29 美元，用量大時改成依帳單金額的百分比計費。（**價格與等級請以官方最新頁面為準。**）
  - 更高等級很貴，可能讓帳單增加最多約 10%。很多大公司也從不買這個等級，它比較適合需要快速處理深層問題的中大型公司。
  - 更大的客戶可買企業支援，有專屬技術客戶經理（TAM）和更短的回應時間承諾。
  - 原文坦白說：付費支援好不好用有爭議，支援人員不一定有足夠資訊或權限解決你的問題。
- 🔹 **彈性架構可以減少對支援的依賴**：你不應該常常靠 AWS 解決問題。例如：
  - 能輕鬆重建一台新伺服器，就不用急著解決某台 EC2 上罕見的核心問題。
  - EBS 有最近的快照，就能在支援處理前自己還原。
  - 一個可用區域出問題，你應該能切到另一個可用區域。
- **客戶經理（Account Manager）**：每月花費達到數千美元以上時，可能會被分配（或可以主動要求）專屬客戶經理。就算沒買付費支援也很有幫助，建議跟他們建立好關係；公司這邊指定**單一窗口**，避免讓對方混亂。
- **聯絡 AWS**：官方[聯絡頁面](https://aws.amazon.com/contact-us/)。
- **顧問與代管服務**：AWS 有很多[顧問合作夥伴](https://aws.amazon.com/partners/consulting/)和代管服務夥伴。大型顧問不便宜，但可能幫你一開始就把架構做對，長期反而省錢。
- **AWS 專業服務（Professional Services）**：AWS 自己也提供顧問服務。

## 常見陷阱與限制

- 🔸 **服務限制（Limits / Quotas）**：很多資源都有數量上限。這其實是好事，避免你不小心花大錢。要提高上限需要申請；有些很容易提高，有些不行，而且**不是所有限制都有公開**。
  - **查目前的限制和用量**：有些可以從服務 API 查，有些從 Trusted Advisor 查，有些都不行只能問支援。原文推薦開源工具 [awslimitchecker](https://github.com/jantman/awslimitchecker) 自動檢查。
- 🔸 **服務條款很長**：[AWS 服務條款](https://aws.amazon.com/service-terms/)大部分是制式內容，但有每個服務的重要限制。特別是：**很多 AWS 服務禁止用在攸關生命安全的系統**。（原文還幽默地提到條款裡有一條關於「殭屍末日」的例外條款。）
- 🔸 **原文在「什麼時候用」提到的費用問題**：AWS 費用通常比簡單平台略高，帳單管理是很大的主題，另有專章說明。

## 相關主題

- [OpenStack](https://www.openstack.org/)：開源的私有雲方案，一些不想用公有雲的大公司會採用。

## 這幾年的變化

- **服務數量**：原文說「大約一百個」；現在 AWS 已超過兩百個服務。
- **區域**：原文說「十幾個區域」；現在已有三十多個區域。2025 年 AWS 也在台灣開設了亞太（台北）區域。最新數量請以[官方全球基礎設施頁面](https://aws.amazon.com/about-aws/global-infrastructure/)為準。
- **市占與營收數字**：原文引用 2016 年市占 31%、2020 年第一季的營收數字，都已過時。AWS 目前仍是最大的公有雲供應商，但精確數字請查最新報告。
- **服務改名、停止或被取代**（原文列表中的服務）：
  - 原文說 Elasticsearch Service；現在已改名為 **Amazon OpenSearch Service**（2021 年）。
  - 原文說 Mobile Hub、Mobile Analytics；現在 Mobile Hub 已被 **AWS Amplify** 取代，Mobile Analytics 早已併入 Pinpoint。
  - 原文說 OpsWorks；現在 OpsWorks（Stacks、Chef Automate、Puppet Enterprise）已於 **2024 年停止服務**。
  - 原文說 Lumberyard；現在已轉為開源的 **Open 3D Engine（O3DE）**，交由 Linux 基金會管理。
  - 原文說 Glacier 是獨立服務；現在主要以 **S3 Glacier 儲存類別**的形式使用。
  - 原文說 Kinesis Firehose；現在改名為 **Amazon Data Firehose**。
  - 原文說 Machine Learning（舊版）；現在機器學習主力是 **SageMaker**，生成式 AI 則有 **Amazon Bedrock**（2023 年推出）。
  - 原文說 WorkDocs；WorkDocs 已於 2025 年停止支援。
  - 原文說 Snowmobile；Snowmobile 已不再提供。
  - 原文說 Data Pipeline、CodeCommit；這兩個在 2024 年起都曾宣布不再開放給新客戶，後續政策有調整，**請以官方最新公告為準**。
  - 原文說 Alexa Top Sites、Alexa Web Information Service；Alexa.com 已於 2022 年關閉，這些服務也隨之結束。
- **其他雲的名稱也改了**：Google 的 Container Engine 現在叫 GKE、Stackdriver 現在是 Google Cloud Observability、Data Studio 改名 Looker Studio、Cloud Datastore 已併入 Firestore；微軟的 Azure Active Directory 改名 **Microsoft Entra ID**、Visual Studio Team Services 改名 **Azure DevOps**。
- **綁定的判斷**：原文說 Lambda、DynamoDB 等「沒有對等替代品」；現在各大雲都有類似的無伺服器函式與 NoSQL 服務，但程式碼與設定仍無法直接搬，綁定的觀念仍然適用。
- **求助管道**：原文說「AWS 論壇」；現在官方社群問答平台是 **AWS re:Post**（2021 年推出，取代舊論壇）。
- **服務限制**：原文說要開支援工單申請提高上限；現在大部分可以在 **Service Quotas** 主控台直接查詢和申請。
- **合規**：AWS 的合規認證清單和各服務的合規範圍一直在增加，請查官方的「Services in Scope」頁面。

## 小測驗

<details>
<summary>Q1. 公司只是想架一個簡單的部落格網站，原文建議直接用 AWS 嗎？</summary>

不一定。原文說如果主要目標只是放網站或部落格、不打算開發複雜的服務，一般網站代管服務就夠了；想少管維運的簡單服務也可以考慮 Heroku 這類 PaaS。AWS 很強大，但即使是簡單需求，要「做對」也需要更多知識。

</details>

<details>
<summary>Q2. 區域（Region）和可用區域（AZ）有什麼差別？</summary>

區域是一個地理位置（例如東京），彼此獨立；可用區域是同一個區域裡實體分開的機房群，彼此用低延遲網路連接，一個遇到災害不應影響另一個。要做高可用，第一步通常是把服務分散在多個可用區域。

</details>

<details>
<summary>Q3. AWS 已經通過 PCI DSS、HIPAA 等認證，我的系統是不是就自動合規了？</summary>

不是。依照共同責任模型，AWS 負責雲端本身（機房、硬體、底層）的安全，你要負責自己的設定、帳號權限、資料保護等。AWS 的認證只是基礎，你自己的部分仍要符合規範。

</details>

## 延伸閱讀

- [原文：General Information](https://github.com/open-guides/og-aws#general-information)
- [原文：Which Services to Use](https://github.com/open-guides/og-aws#which-services-to-use)
- [原文：Service Matrix](https://github.com/open-guides/og-aws#service-matrix)
- [AWS 全球基礎設施（區域與可用區域）](https://aws.amazon.com/about-aws/global-infrastructure/)
- [AWS 共同責任模型](https://aws.amazon.com/compliance/shared-responsibility-model/)
- [AWS General Reference（共通觀念、端點、ARN）](https://docs.aws.amazon.com/general/latest/gr/Welcome.html)
