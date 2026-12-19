# 帳單與成本管理：看懂 AWS 怎麼收錢、怎麼省錢

> **一句話：** AWS 是「用多少付多少」，方便但也容易一不小心就爆帳單；這章教你怎麼看清楚錢花在哪、怎麼預防意外帳單、以及怎麼省錢。

> 💡 **自學者請先看：** 如果你只是自己學 AWS，最重要的是下面的「自學者防止爆帳單清單」。先照著做一次，再開始玩其他服務。

## 這是什麼？

AWS 的收費像水電費：開著就計費，用越多付越多。好處是不用一次買一堆伺服器；壞處是**忘了關的東西會一直收錢**，而且有些費用藏得很深（例如資料傳輸費），月底才在帳單上看到。

AWS 提供一組「帳單與成本管理（Billing and Cost Management）」工具，幫你：

- 看清楚錢花在哪個服務、哪個專案。
- 在花太多之前通知你。
- 找出可以省錢的地方。

**生活比喻：** 像家裡的電費。冷氣開著不關，帳單就會很可怕。帳單工具就像智慧電表：可以看到每個電器用了多少電，超過一個金額就傳訊息提醒你。

## 自學者防止爆帳單清單

這一節是本站補充的，專門給自學的人。**開始動手玩 AWS 之前，請先做完前 5 項。**

### 開帳號後馬上做

1. **保護根使用者（Root User）帳號。** 根帳號是你註冊時用的 Email，權限最大。請幫它開啟**多重要素驗證（MFA）**，平常不要用它登入，改建一個 IAM 使用者或使用 IAM Identity Center 來操作。帳號被盜用是最可怕的爆帳單原因（壞人會開一堆機器挖礦）。
2. **建立預算警示（AWS Budgets）。** 到「Billing and Cost Management」→「Budgets」，建立一個每月預算，例如 5 美元或 10 美元。設定「實際花費超過 80%」和「預測花費超過 100%」時寄 Email 給你。AWS 有提供「零花費預算（Zero spend budget）」範本，一有任何花費就通知你，很適合只想用免費額度的人。
3. **開啟 Free Tier 使用量提醒。** 在帳單偏好設定中，開啟「接收免費方案使用量警示」，快用完免費額度時會寄信給你。
4. **開啟成本異常偵測（Cost Anomaly Detection）。** 它會自動學習你平常的花費，出現異常暴增時通知你。
5. **確認通知 Email 收得到。** 有些警示透過 SNS 寄信，記得點確認信，也檢查垃圾信件匣。

### 每次動手練習時

6. **先查清楚這個服務怎麼收費、有沒有免費額度。** 看服務的 Pricing 頁面，或用 [AWS Pricing Calculator](https://calculator.aws/) 試算。
7. **固定用同一個區域練習。** 例如固定用東京或台北區域。很多人忘記在別的區域開過東西，因為主控台預設只顯示目前區域的資源。
8. **幫資源加標籤（Tag）。** 例如 `project=learning`，之後比較好找出來、算花費。
9. **選最小的規格。** EC2 選 Free Tier 適用的小型執行個體，資料庫選最小的規格、單一可用區域。

### 練習完一定要做

10. **用完就刪除，不是「停止」而已。** 例如 EC2 停止後不收運算費，但 EBS 硬碟和快照還是會收錢。不再需要就「終止（Terminate）」並刪除相關的硬碟和快照。
11. **特別注意這些「關不掉就一直收錢」的東西：**
    - **NAT Gateway**：按小時計費，加上處理流量的費用，很多新手被這個咬到。
    - **公有 IPv4 位址 / 彈性 IP（Elastic IP）**：2024 年起每個公有 IPv4 位址都按小時收費。
    - **負載平衡器（Load Balancer）**：只要存在就按小時收費。
    - **RDS 資料庫**：停止後最多 7 天會自動重新啟動。不用了就刪除（可先做快照）。
    - **EBS 磁碟區和快照**、**S3 裡的大檔案**、**CloudWatch Logs 日誌**。
    - **EKS 叢集、OpenSearch 網域、Redshift 叢集**：這些即使沒在用也很貴。
12. **用 CloudFormation 或 CDK 建資源。**（進階）用程式碼建立的整組資源，可以一鍵整組刪除，不會漏掉。
13. **每週看一次帳單。** 到「Bills」或「Cost Explorer」看看本月花費，看到不認識的項目立刻查清楚。
14. **不玩了就關閉帳號。** 確定不再使用時，可以在帳戶設定中關閉帳號（關閉前請先確認資源都已刪除、沒有未付款項）。

### 真的爆帳單了怎麼辦？

- 立刻找出並刪除花錢的資源（Cost Explorer 依「服務」和「區域」分組來找）。
- 如果懷疑帳號被盜，馬上改密碼、刪除不認識的存取金鑰、開 MFA。
- **聯絡 AWS Support（帳單問題可以免費開案件）**，說明你是學習用途、是意外產生的費用。AWS 對第一次的意外費用常會酌情處理，但**不保證**，以 AWS 回覆為準。

## 看清楚成本：帳單與成本可視化

原文重點整理：

**免費方案（Free Tier）。** AWS 提供[免費方案](https://aws.amazon.com/free/)，可以免費使用少量資源，例如小型執行個體和少量儲存空間。原文時期，很多服務只在帳號建立後前 12 個月免費，有些則永久免費。原文也提到，如果是舊帳號，可以註冊新帳號來取得免費額度。新創公司若加入特定投資機構或加速器，還能透過 [AWS Activate](https://aws.amazon.com/activate/) 拿到更多免費額度。（免費方案在 2025 年有大改，見「這幾年的變化」。）

**帳單警示。** 可以設定[帳單警示](http://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-alarms.html)，在花費超出預期（例如超過免費額度）時通知你，也可以設定得[更細](https://wblinks.com/notes/aws-tips-i-wish-id-known-before-i-started/#billing)。

**Cost Explorer。** AWS 提供 [Cost Explorer](http://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/cost-explorer-what-is.html)，用圖表看花費趨勢，可以依服務、區域、標籤分組。

**主控台常常不夠用。** 原文坦白說，AWS 主控台和帳單工具常常無法讓你完全看清楚成本；帳號很大時，帳單主控台還可能很慢或逾時。

**工具（原文時期）：**
- 原文推薦開啟帳單報表，搭配開源工具 Teevity Ice（原本是 Netflix 寫的）分析使用量；但 Ice 不會計算預留執行個體的攤提成本。
- 其他工具：Security Monkey、Cloud Custodian。
- 用 AWS 試算工具（原文時期叫 Simple Monthly Calculator）估算每月費用。實際帳單依實際用量計算，可能與估算不同。

**第三方服務。** 有些公司專門幫你分析或降低 AWS 帳單，例如 Cloudability、CloudHealth、ParkMyCloud。有些按帳單金額的百分比收費，可能不便宜。

**Trusted Advisor。** [Trusted Advisor](https://aws.amazon.com/premiumsupport/trustedadvisor/) 會檢查你的帳號，提出省錢等建議（完整檢查項目需要付費支援方案）。

**不要害怕問客戶經理。** 原文說，幫你降低帳單、讓你開心地繼續用 AWS，本來就是他們的工作。（個人自學者通常沒有專屬客戶經理，可以改開帳單支援案件。）

**用標籤追蹤成本。** 基礎架構越來越大時，要知道錢花在哪，強烈建議幫資源[加標籤](https://aws.amazon.com/blogs/aws/resource-groups-and-tagging/)並分組。[設定成本分配標籤](http://aws.amazon.com/blogs/aws/aws-cost-allocation/)後，就能依部門、產品、工程師等方式查看花費。

**原始帳單資料。** 如果要自己深入分析，或交給第三方分析服務，可以開啟詳細帳單報表（現在已被新的報表取代，見下方）。

**多帳號整合帳單。** 可以用[整合帳單（Consolidated Billing）](http://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/consolidated-billing.html)把多個帳號的費用合併到一個帳號付款，並用 [AWS Organizations](https://aws.amazon.com/organizations/) 集中管理多個帳號。

## 資料傳輸費用：最容易被忽略的錢

原文說，網路流量大的系統，**資料傳輸費常常占 AWS 帳單很大一部分**。而且同一可用區域內、同區域內、跨區域、進出網際網路，費用差很多，完全取決於你的架構怎麼設計。

**基本概念：**（補充）
- 資料**傳進** AWS（從網際網路上傳）通常免費。
- 資料**傳出**到網際網路要收費（每月有一定的免費額度）。
- AWS 內部傳輸也可能收費，取決於是否跨可用區域或跨區域。

**常見陷阱：**

🔸 **可用區域之間的流量。** 原文說，EC2 在可用區域之間的流量，收費上就像跨區域一樣（實際費率不同，但都要收費）。例如為了高可用性把 Cassandra 資料庫叢集分散到多個可用區域，對可靠度有幫助，但網路費可能很傷。

🔸 **不必要地使用公有 IP。** 如果透過彈性 IP 或公有 IP 位址連到 EC2，就算來源和目的地在同一個可用區域，也會產生網路費用。內部通訊請用私有 IP。

🔸 **NAT Gateway 的資料處理費。** 受管的 NAT Gateway 讓私有子網路可以連出網際網路，但除了一般的資料傳輸費，還要再加一筆「資料處理費」（原文時期為每 GB 4.5 美分，依區域不同）。流量大到一定程度時，自己架 NAT 執行個體會便宜很多。

🔸 **有些服務的跨可用區域流量是免費的。** 例如 EFS、RDS（多可用區域的同步複製）、MSK 等。這是這些服務「隱藏的好處」。

原文還附了一張資料傳輸費用總覽圖，可以到[原文的資料傳輸段落](https://github.com/open-guides/og-aws#aws-data-transfer-costs)查看。

## EC2 成本管理

**投入多少工程時間來省錢，要看規模。** 原文說，EC2 的成本管理是「工程投入」和「AWS 花費」之間的取捨。如果你的 EC2 費用不高，很多省錢技巧不值得花工程時間；但如果費用會超過一個工程師的薪水，就很值得認真投資。

### 三種主要的購買方式

| 方式 | 白話說明 | 適合 |
|---|---|---|
| 隨需（On-Demand） | 用多少付多少，最彈性但最貴 | 剛開始、用量不確定 |
| Spot 執行個體 | AWS 的閒置機器，常常便宜很多，但可能被收回（會先給 2 分鐘警告） | 可以中斷、可重跑的工作 |
| 預留執行個體（Reserved Instances, RI） | 承諾使用 1 或 3 年換取折扣 | 長期穩定、可預測的用量 |

### Spot 執行個體

- **很便宜，但可能被收回。** Spot 常常比隨需便宜好幾倍，代價是 AWS 需要時可能幾乎沒有預警就收回。
- **適合無狀態、可以重啟的工作。** 資料不會只存在那台機器上、被中斷可以重跑的工作，就適合用 Spot。
- **代價是複雜度。** 便宜的背後，是要處理「機器隨時可能不見」的複雜度。
- **價格依執行個體類型和可用區域而不同。** 同一種類型在不同可用區域可能價差很大；規格相近的不同類型，價格也可能差很多。大型執行個體在 Spot 市場也不一定比較貴，多比較幾種。
- **2 分鐘中斷通知。** 可以透過執行個體的 metadata 或 CloudWatch 事件（現在叫 EventBridge），在被收回前 2 分鐘收到通知。
- **先確認用量模式適合 Spot。** 不要還沒確認適不適合，就投入大量心力開發管理工具。

原文時期的 Spot 是「出價」制：你設定願意付的最高價格，只付市場價；市場價超過你的出價時，機器會被收回。**這個機制在 2017 年底已經改了**，見「這幾年的變化」。

### Spot Fleet（Spot 機群）

用 [Spot Fleet](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/spot-fleet.html) 同時跨多種執行個體類型、多個可用區域請求 Spot，可以更省錢又更穩定。Spot Fleet 會盡量維持你指定的總容量：某種類型變貴或被收回，就自動換成其他類型、其他位置的機器。

### Spot 使用的最佳實務（原文重點）

- **先分析你的應用程式。** 弄清楚最少需要多少 CPU、記憶體、硬碟。知道最低需求後，就不必綁死在某一種執行個體類型，可以在多種類型中挑最便宜的（例如需要 4 核心，就從所有 4 核心以上的類型中挑）。
- **監控 Spot 價格。** 可以透過 AWS CLI 或 API 查詢歷史價格，依照「最省錢」「最穩定」「效能最可預測」等目標設計挑選策略。
- **資源池化（Pooling）。** 如果有上百個週期性的尖峰工作（例如 Spark、MapReduce），可以維持一個 Spot 機器池重複使用，而不是每次重新申請。原文提到，取得一台 Spot 可能要 2–10 分鐘，而典型的池化做法能省下約 45–60% 的成本，並減少約 40% 的取得時間（數據來自原文引用的經驗）。Netflix 有詳細分享：[第一部分](http://techblog.netflix.com/2015/09/creating-your-own-ec2-spot-market.html)、[第二部分](http://techblog.netflix.com/2015/11/creating-your-own-ec2-spot-market-part-2.html)。

### Spot 管理的陷阱

- 🔸 **壽命沒有保證。** Spot 不適合有嚴格服務等級要求（SLA）、時間敏感的工作。AWS 會在收回前 2 分鐘通知。
- 🔸 **價格 API 的資料粒度會變。** 查詢時間範圍越長，回傳的資料越粗，不要假設每個時間點都有資料。
- ⚠️ **不要過度設計。** 原文特別強調：如果你只有幾台機器、成本可以接受，**不要**去做複雜的 Spot 管理。為了省幾百美元而建立和維護一整套系統，完全不值得。

### 預留執行個體（Reserved Instances）

- **承諾換折扣。** 承諾在特定區域、使用特定類型的執行個體 1 或 3 年，換取明顯折扣；選擇「部分預付」或「全額預付」還能再便宜一些。
- **適合可預測的長期用量。** 但要小心：架構改變後，需求可能也跟著變，長期合約可能變成負擔。
- **標準型和可轉換型。** 有[標準型（Standard）和可轉換型（Convertible）](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/reserved-instances-types.html)兩種。多買的標準型 RI 可以在 [RI 市集](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ri-market-selling-guide.html)賣給其他客戶。
- **RI 是帳單上的折扣，不是綁定某台機器。** 只要帳號裡有符合條件的用量，折扣就會自動套用。
- 📜 原文提到有零星回報：一次買的多個可轉換型 RI，可能必須一起轉換。

### 多帳號與其他省錢技巧

- **整合帳單可以共用 RI。** 多個帳號用整合帳單連在一起時，一個帳號沒用完的 RI 時數，可以套用到其他帳號符合條件的用量上。
- **注意可用區域名稱的陷阱。** 原文時期 RI 綁定可用區域，而每個帳號的可用區域字母對應不同（見「高可用性」章節），跨帳號共用時要特別注意。
- **用 Auto Scaling 讓機器數量跟著需求變化**，不用的時候自動縮小，省下閒置的錢。
- **RHEL 授權。** 如果你已有 Red Hat 的地端訂閱，可以透過 Red Hat 的 [Cloud Access 計畫](https://www.redhat.com/en/technologies/cloud-computing/cloud-access)移轉到 AWS，省下 AWS 上的 RHEL 授權費。

## 這幾年的變化

這一章的原文變化特別多，請特別注意：

- **免費方案大改（2025 年 7 月）：** 原文說新帳號前 12 個月可用免費方案；2025 年 7 月 15 日之後建立的新帳號，改成**註冊送最多 200 美元抵用金**（註冊時 100 美元，完成指定的入門活動再拿最多 100 美元），並可選擇「免費方案」或「付費方案」。免費方案大約 6 個月或抵用金用完就結束，之後必須升級成付費帳號，否則帳號會被關閉；部分服務在免費方案中無法使用。另外仍有部分服務提供「永久免費」額度。這是重大改變，**細節請以 [AWS 免費方案頁面](https://aws.amazon.com/free/) 為準**。
- **原文說「舊帳號可以開新帳號拿免費額度」：** 這種做法可能違反 AWS 的使用規定，也不建議這樣做，請以官方條款為準。
- **AWS Budgets 和成本異常偵測：** 原文只提到帳單警示；現在推薦用 **AWS Budgets**（可設定實際與預測花費警示）和 **Cost Anomaly Detection**（2020 年推出，免費）。
- **試算工具改名：** 原文的 Simple Monthly Calculator 已停用，現在請用 **[AWS Pricing Calculator](https://calculator.aws/)**。
- **報表改版：** 原文的「詳細帳單報表（Detailed Billing Report）」已停用，被 **成本與用量報告（Cost and Usage Report, CUR）** 取代，現在又有更新的 **Data Exports（CUR 2.0）**。
- **原文推薦的開源工具 Teevity Ice 已不再維護。**
- **Savings Plans（2019）：** 現在比 RI 更推薦的長期折扣方式。承諾「每小時花多少錢」換折扣，不用綁定特定執行個體類型，Compute Savings Plans 還能套用到 Fargate 和 Lambda。
- **RI 不再必須綁定可用區域：** 現在的「區域型 RI」可以套用到該區域任何可用區域，原文提到的跨帳號可用區域名稱問題已經不那麼重要。
- **Spot 不用出價了（2017 年底）：** 原文描述的「出價」機制已取消。現在 Spot 價格變動較平緩，依長期供需調整；你直接用目前的 Spot 價格購買，可以選擇性設定最高價格。機器被收回的原因主要是 AWS 需要拿回容量，而不是有人出價比你高。原文的「Bid Advisor」現在叫 **Spot Instance Advisor**。
- **Spot Fleet 有更新的選擇：** 現在一般建議用 **EC2 Auto Scaling 群組的混合執行個體政策** 或 **EC2 Fleet** 來管理 Spot。
- **公有 IPv4 開始收費（2024 年 2 月）：** 原文沒提到，但現在每個公有 IPv4 位址（不論有沒有在用）都按小時收費，自學者最容易忽略。
- **資料傳出的免費額度提高：** 2021 年底起，每月傳出到網際網路的前 100 GB 免費（全帳號、多數區域合計，詳細以官方為準）。
- **新的省錢建議工具：** **AWS Compute Optimizer** 會建議你把機器換成更合適的規格；Cost Explorer 也有 RI 和 Savings Plans 的購買建議。
- **雲端成本管理產品整併：** 原文提到的 CloudHealth 被 VMware 收購（後屬 Broadcom），Cloudability 被 Apptio 收購（後屬 IBM），ParkMyCloud 被 Flexera 收購。

## 小測驗

<details>
<summary>Q1. 你剛開好 AWS 帳號，準備開始自學。在建立任何資源之前，最該先做哪兩件事？</summary>

一是幫根使用者開啟 MFA，並改用 IAM 使用者（或 IAM Identity Center）操作，避免帳號被盜；二是用 AWS Budgets 建立預算警示（例如零花費預算或每月 5 美元），有花費時就寄 Email 通知你。

</details>

<details>
<summary>Q2. 練習完把 EC2 執行個體「停止（Stop）」了，為什麼帳單上還是有費用？</summary>

停止的 EC2 不收運算費，但附掛的 EBS 硬碟、快照、彈性 IP / 公有 IPv4 位址等資源還在，會繼續收費。不再需要就要終止執行個體，並刪除相關的硬碟、快照和 IP。

</details>

<details>
<summary>Q3. Spot 執行個體和預留執行個體（RI）分別適合什麼情況？</summary>

Spot 適合可以被中斷、可以重跑的工作（例如批次處理），非常便宜但可能被收回；RI（或現在更常用的 Savings Plans）適合長期穩定、可預測的用量，用 1 或 3 年的承諾換取折扣。

</details>

## 延伸閱讀

- [原文英文段落：Billing and Cost Management](https://github.com/open-guides/og-aws#billing-and-cost-management)
- [AWS 免費方案（官方）](https://aws.amazon.com/free/)
- [AWS Budgets 說明（官方）](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html)
- [AWS Pricing Calculator（官方）](https://calculator.aws/)
