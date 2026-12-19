# CloudFormation：用「設計圖檔案」自動建立整套 AWS 資源

> **一句話：** 你把需要的 AWS 資源（伺服器、資料庫、網路…）寫在一份範本檔裡，CloudFormation 就照著範本一次幫你建好、改好或刪掉。

## 這是什麼？

在 AWS 主控台用滑鼠一個一個點出資源，第一次還好，但要在「測試環境」「正式環境」各建一套一模一樣的，或是三個月後要記得當初怎麼設定的，就很痛苦。

CloudFormation 的做法是「**基礎設施即程式碼（Infrastructure as Code, IaC）**」：

1. 你用 JSON 或 YAML 寫一份**範本（template）**，描述要哪些資源、怎麼設定
2. 把範本交給 CloudFormation，它會建立一個**堆疊（stack）**，也就是這一組資源的集合
3. 之後要修改，就改範本再更新堆疊；要全部移除，刪掉堆疊就好

CloudFormation 本身**不另外收費**，你只付它建立出來的資源費用。

**生活比喻：** CloudFormation 像「IKEA 組裝說明書 + 自動組裝機器人」。說明書（範本）寫清楚要哪些零件、怎麼組；機器人（CloudFormation）照著組出一整套家具（堆疊）。想在另一個房間（另一個帳號或區域）再組一套一模一樣的，拿同一份說明書就行。

## 什麼時候用？

- 適合：
  - 需要在多個環境（開發、測試、正式）或多個帳號、區域建立相同的架構
  - 想把基礎設施設定放進版本控制（例如 Git），隨時能回到過去的狀態
  - 團隊合作時，希望每個變更都看得到、審得到
  - 搭配 SAM 部署 Lambda、API Gateway 等無伺服器應用
- 不適合 / 有更好的選擇：
  - 只是自己隨手試用一下某個服務（用主控台點一點就好）
  - 要同時管理 AWS 以外的雲端：Terraform、Pulumi 等工具可跨平台
  - 偏好用一般程式語言（Python、TypeScript）寫基礎設施：可用 AWS CDK（底層仍產生 CloudFormation 範本）或 Pulumi

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Infrastructure as Code (IaC) | 基礎設施即程式碼 | 用文字檔描述基礎設施，而不是手動點選 |
| Template | 範本 | JSON 或 YAML 檔，描述要建立哪些資源 |
| Stack | 堆疊 | 依一份範本建立出來的一整組資源 |
| Resource | 資源 | 範本中的一個 AWS 東西，例如一台 EC2、一個 S3 bucket |
| Parameter | 參數 | 建立堆疊時才填的值，例如環境名稱、機器大小 |
| Output | 輸出 | 堆疊建好後對外公布的值，例如資料庫的位址 |
| Cross-stack reference | 跨堆疊參照 | 一個堆疊引用另一個堆疊的輸出值 |
| Condition | 條件 | 範本中的 if-else 判斷，例如正式環境才建某資源 |
| Custom resource | 自訂資源 | 用 Lambda 執行任意程式，處理範本原生不支援的事 |
| Stack policy | 堆疊政策 | 規定更新時哪些資源不准被改或被刪 |
| Termination protection | 終止保護 | 開啟後堆疊不能被直接刪除 |
| DeletionPolicy | 刪除政策 | 設定某資源在堆疊刪除時要保留下來 |
| StackSets | 堆疊集 | 把同一個堆疊一次部署到多個帳號或多個區域 |
| Drift detection | 漂移偵測 | 檢查有沒有人在 CloudFormation 以外手動改過資源 |
| SAM | 無伺服器應用程式模型 | CloudFormation 的簡化寫法，專門給 Lambda 等無伺服器應用 |

## 實用技巧

- **在不同帳號驗證堆疊：** CloudFormation 最強的地方，就是能把同一個堆疊部署到不同帳號和區域。常見做法是依序部署到各個階段（開發 → 測試 → 正式），最後才上正式環境。
- **先跑 `validate-template`：** 部署前先檢查語法，避免部署到一半才發現打錯字，浪費時間。
- **用自訂資源補足不支援的功能：** CloudFormation 有時跟不上新服務或新功能。遇到範本無法定義的東西，可以用[自訂資源（custom resources）](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/template-custom-resources.html)，在堆疊建立或更新時呼叫 Lambda 執行任意程式。
- **自訂資源很好用：** 可以做健全性檢查、初始化 DynamoDB 資料表或 S3 bucket、清理舊的 CloudWatch 日誌等。用 JavaScript 寫自訂資源，可參考[官方範例](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/walkthrough-custom-resources-lambda-lookup-amiids.html)。
- **視覺化設計工具：** 原文提到 CloudFormation 有[範本設計工具（Designer）](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/working-with-templates-cfn-designer-walkthrough-createbasicwebserver.html)，剛開始學語法時有幫助。（現已由新工具取代，見「這幾年的變化」。）
- **StackSets：** 原文說可以用 [StackSets](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/stacksets-concepts.html) 在單一範本中部署整個應用。補充說明：StackSets 更準確的用途是「把同一個堆疊一次部署到多個帳號、多個區域」。
- **無伺服器應用用 SAM：** 開發 Lambda、API Gateway 應用時，可以用簡化格式 [SAM](https://github.com/awslabs/serverless-application-model)。
- ⚠️ **設定嚴格的堆疊政策：** 沒有[堆疊政策（stack policy）](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/protect-stack-resources.html)時，一次更新就可能不小心刪掉正式環境的資源，造成嚴重停機。
- ⚠️ **所有堆疊都開啟終止保護：** 開啟[終止保護（termination protection）](https://aws.amazon.com/about-aws/whats-new/2017/09/aws-cloudformation-provides-stack-termination-protection/)，避免誤刪整個堆疊。
- **範本參考手冊必備：** [範本參考文件](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/template-reference.html)是查「什麼能寫、什麼不能寫」最重要的資料。
- **用 Python 產生範本：** [Troposphere](https://github.com/cloudtools/troposphere) 是 Python 函式庫，讓你用 Python 寫出 CloudFormation 範本，有內建錯誤檢查；搭配 [awacs](https://github.com/cloudtools/awacs) 可以用 Python 產生 IAM 權限政策。
- **管理多個堆疊：** [stacker](http://stacker.readthedocs.io/en/latest/) 是 Python 工具，方便在多個環境中定義、設定並管理堆疊之間的相依關係。
- **把共用的層拆成可重複使用的範本：** 如果多個堆疊有相似的層（例如都要一樣的網路設定），可以拆成獨立範本，再用 [`AWS::CloudFormation::Stack`](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/aws-properties-stack.html)（巢狀堆疊）引用。
- 🔸 **不要把可能變動的值寫死：** 盡量用堆疊參數，並給預設值。
- **YAML 已直接支援：** 2016 年以前只能用難讀難除錯的 JSON；現在已[直接支援 YAML](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/template-formats.html)，可讀性好很多。
- **用 Outputs 匯出重要的 ID：** 在範本中定義 [Outputs](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/outputs-section-structure.html)，把資源實際的名稱或 ID 公布出來。這些值可以用 `DescribeStacks` API 取得，也能透過[跨堆疊參照](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/walkthrough-crossstackref.html)給其他堆疊使用。
  - 注意：一旦有別的堆疊匯入了你的輸出值，CloudFormation 會記住這個相依關係。在所有匯入它的堆疊移除之前，你無法刪除提供輸出值的堆疊。
- **狀態變化發 SNS 通知：** 可以設定堆疊狀態改變時[發送 SNS 通知](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/cfn-console-add-tags.html)，建置失敗時能自動處理或寄信通知相關人員。
- **用條件寫多環境範本：** CloudFormation 支援[條件（conditions）](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/conditions-section-structure.html)。常見做法是傳入一個[參數](https://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/parameters-section-structure.html)例如 `env`，再用 if-else 依環境帶入不同的 VPC ID、安全群組 ID、AMI 名稱，讓同一份範本通用於各環境。
- **範本一定要版本控制：** 在雲端上，「應用程式」等於「程式碼 + 它所在的基礎設施」。兩者都進版本控制，出問題時就能輕鬆回到已知正常的狀態。
- **避免把資源名稱寫死：** 例如 DynamoDB 資料表名稱。同一帳號部署多個堆疊時，固定名稱會互相衝突。改用資源參照（讓 CloudFormation 自動命名）。
- **重要資源設 DeletionPolicy：** 對絕對不能被刪的資源（例如存有重要資料、難以重建的 DynamoDB 資料表，或對外公開的 API Gateway），設定 `DeletionPolicy`，就算堆疊被刪也會保留這個資源。

範例：在 YAML 範本中保留一個 DynamoDB 資料表

```
Resources:
  MyTable:
    Type: AWS::DynamoDB::Table
    DeletionPolicy: Retain
    Properties:
      # 其他設定省略
```

### 替代方案與綁定程度

- HashiCorp 的 [Terraform](https://www.terraform.io/) 是第三方替代工具，除了 AWS 還支援 [Azure](https://registry.terraform.io/providers/hashicorp/azurerm/latest)、[OpenStack](https://www.terraform.io/docs/providers/openstack/) 等平台。
- 🔸 原文提到某些 AWS 功能 Terraform 可能還不支援，這時可能要在 Terraform 中嵌入 CloudFormation 範本。
- [Pulumi](https://www.pulumi.com/) 讓團隊可以用一般程式語言，在任何雲端上定義基礎設施。

## 常見陷阱與限制

- 🔸 **狀態多、錯誤訊息差：** 一個堆疊可能處於[很多種狀態](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/using-cfn-describing-stacks.html)，錯誤回報通常不清楚，常需要「觀察 → 修改 → 重新部署」好幾輪才能寫出可用的範本。
- 🔸 **某些跨區域操作做不到：** 例如[跨區域的 SNS 訂閱](https://github.com/serverless/serverless/issues/3676)，必須靠自訂資源。
- 🔸 **手動資源和範本資源混在一起：** 雖然有時無法避免，但最好讓所有資源都由 CloudFormation 管理，主控台只給唯讀權限。
- ⚠️ **在 CloudFormation 以外手動改資源，可能讓堆疊卡住：** 堆疊可能卡在 `UPDATE_ROLLBACK_FAILED` 狀態。可以用 [continue-update-rollback 指令](https://aws.amazon.com/blogs/devops/continue-rolling-back-an-update-for-aws-cloudformation-stacks-in-the-update_rollback_failed-state/)救回來（主控台或 CLI 都能執行）；如果這個指令也失敗，CLI 的 [`--resources-to-skip`](http://docs.aws.amazon.com/cli/latest/reference/cloudformation/continue-update-rollback.html) 參數可以跳過有問題的資源。也可以用[漂移偵測（Drift Detection）](https://aws.amazon.com/blogs/aws/new-cloudformation-drift-detection/)找出有誰在外部改過資源。
- 🔸 **好用但複雜：** CloudFormation 有不少痛點。很多公司改用其他方案；也有很多公司在用，但搭配了大量額外工具。
- 🔸 **可能很慢：** 尤其是 CloudFront 發佈和 Route 53 紀錄之類的資源，建立或更新常要等很久。
- 🔸 **很難從現有資源反推範本（原文時期）：** AWS 曾提供 [CloudFormer](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/cfn-using-cloudformer.html) 工具，但非常難用，而且很久沒更新，不支援很多新服務，例如產生的 DynamoDB 資料表不會包含 TTL 和自動擴展設定。第三方工具 [Former2](https://github.com/iann0036/former2) 支援的資源較多。（現在有官方新工具，見下節。）
- 🔸 **很多人乾脆不用：** 因為上述限制，不少人改用自己維護的腳本（Boto、Bash、Ansible 等）或基於 Docker 的方案（例如 Convox）。
- 🔸 **大型堆疊會撞到 API 速率限制：** 例如原文提到（2018-01）API Gateway 的 `CreateDeployment` 預設每分鐘只能呼叫 3 次、CloudWatch 的 `PutMetricAlarm` 每秒 3 次，中型堆疊就可能超過。解法之一是用 `DependsOn` 讓資源依序建立，避免同時大量呼叫。
- 🔸 **刪除不夠乾淨：** 有些資源刪除堆疊後仍會留下痕跡。例如 Lambda 自動產生的 CloudWatch 日誌群組預設永不過期，堆疊刪掉了它還在（持續佔空間、可能產生費用）。

## 這幾年的變化

- **CloudFormer 已不推薦使用：** 原文說從現有資源產生範本很難；2024 年推出 **IaC generator（基礎設施即程式碼產生器）**，可以掃描帳號中現有的資源，產生 CloudFormation 範本。另外 2019 年起也支援 **資源匯入（resource import）**，可以把手動建立的資源納入堆疊管理。
- **Designer 被取代：** 原文提到的視覺化 Designer，已由 **AWS Infrastructure Composer**（前身為 Application Composer）取代，細節請以 AWS 官方文件為準。
- **漂移偵測已是正式功能：** 原文說是「新功能」的 Drift Detection（2018 年推出），現在已是標準功能。
- **CDK 普及：** 2019 年 **AWS CDK（Cloud Development Kit）** 正式推出，可以用 TypeScript、Python、Java 等一般程式語言寫基礎設施，最後轉成 CloudFormation 範本部署。CDK 已大幅取代原文提到的 Troposphere、stacker 等工具的使用情境。
- **品質與規則檢查：** 社群工具 **cfn-lint** 可以比 `validate-template` 抓到更多錯誤；2022 年推出 **CloudFormation Hooks**，可在資源建立前自動檢查是否符合公司規範。
- **變更預覽：** 現在一般建議用**變更集（Change sets）**先預覽「這次更新會改到、取代或刪除哪些資源」，再決定是否執行。
- **Terraform 授權改變：** 2023 年 HashiCorp 把 Terraform 改為 BSL 授權，社群因此分出開源的 **OpenTofu**。選工具時可以留意。
- **API 速率限制：** 原文提到的 API Gateway、CloudWatch 速率限制數字是 2018 年的，現在可能已不同，請以 AWS 官方文件為準。

## 小測驗

<details>
<summary>Q1. 什麼是「堆疊（stack）」？刪除一個堆疊會發生什麼事？</summary>

堆疊是依照一份 CloudFormation 範本建立出來的一整組 AWS 資源。刪除堆疊時，CloudFormation 會把它建立的資源一起刪除；除非某個資源設定了 `DeletionPolicy: Retain`，那個資源就會被保留。開啟終止保護則可以防止堆疊被直接刪除。

</details>

<details>
<summary>Q2. 有人在主控台手動修改了 CloudFormation 建立的資源，可能造成什麼問題？怎麼發現？</summary>

範本和實際狀態不一致，之後更新堆疊可能失敗，甚至卡在 `UPDATE_ROLLBACK_FAILED` 狀態。可以用「漂移偵測（Drift Detection）」找出被手動改過的資源；卡住時可用 continue-update-rollback 指令恢復。

</details>

<details>
<summary>Q3. 為什麼原文建議不要在範本中把資源名稱（例如 DynamoDB 資料表名稱）寫死？</summary>

因為同一個帳號裡部署多個堆疊（例如多個測試環境）時，固定名稱會互相衝突，導致部署失敗。讓 CloudFormation 自動命名，再用參照或 Outputs 取得實際名稱，比較不會出錯。

</details>

## 延伸閱讀

- [原文英文段落：CloudFormation](https://github.com/open-guides/og-aws#cloudformation)
- [CloudFormation 使用者指南](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/)
- [CloudFormation 範本參考](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/template-reference.html)
- [保護堆疊資源（Stack policy）](http://docs.aws.amazon.com/AWSCloudFormation/latest/UserGuide/protect-stack-resources.html)
