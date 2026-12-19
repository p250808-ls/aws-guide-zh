# KMS：代管加密金鑰的保險箱

> **一句話：** KMS 是 AWS 幫你建立、保管加密金鑰並記錄每次使用的服務，讓你不用自己想辦法藏好金鑰。

## 這是什麼？

把資料加密，就像把東西鎖起來；但真正麻煩的是「鑰匙要放哪裡」。鑰匙放在程式碼裡、放在伺服器上，都可能被偷。

**KMS（Key Management Service，金鑰管理服務）** 就是 AWS 幫你保管鑰匙的地方：

- 金鑰在 KMS 裡產生，主金鑰本身**永遠不會離開 KMS**
- 你要加密或解密時，把資料交給 KMS 處理，或向 KMS 要一把「資料金鑰」自己用
- 誰可以用哪把金鑰，由**金鑰政策**和 **IAM 政策**控制
- 每次使用都可以透過 CloudTrail 留下紀錄，方便稽核

很多 AWS 服務（EBS、S3、RDS、Redshift 等）都和 KMS 整合，勾選一下就能用 KMS 金鑰加密資料。

**生活比喻：** KMS 像銀行的「保管箱櫃台」。主鑰匙放在銀行金庫裡，你永遠拿不到；你需要開鎖時，拿東西到櫃台請行員代為處理，或領一把「臨時小鑰匙」（資料金鑰）。每次誰來辦、辦了什麼，櫃台都有登記簿（CloudTrail）。

## 什麼時候用？

- 適合：
  - 想讓 S3、EBS、RDS 等服務的資料加密，並且自己掌控金鑰權限
  - 需要記錄「誰在什麼時候用了哪把金鑰」以符合法規或稽核需求
  - 應用程式需要加密敏感資料（例如個資），但不想自己管理金鑰
  - 一開始就想建立良好的金鑰管理習慣
- 不適合 / 有更好的選擇：
  - 只是要存放密碼、API 金鑰等「機密值」本身：用 **Secrets Manager** 或 **Systems Manager Parameter Store** 更方便（它們背後也使用 KMS 加密）
  - 法規要求專屬的硬體安全模組（HSM），且需要自己完全控制：可考慮 **CloudHSM**
  - 直接把大量資料丟給 KMS 加密：KMS 的 Encrypt API 有大小限制，要改用資料金鑰（見下方）

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| KMS key（舊稱 CMK, Customer Master Key） | KMS 金鑰 / 主金鑰 | 放在 KMS 裡、永遠不離開 KMS 的主鑰匙 |
| Data key | 資料金鑰 | 由主金鑰產生、交給你在自己程式裡加密大量資料的小鑰匙 |
| Envelope encryption | 信封加密 | 用資料金鑰加密資料，再用主金鑰加密資料金鑰，像把鑰匙裝進上鎖的信封 |
| Encrypt / Decrypt API | 加密 / 解密 API | 把資料交給 KMS 直接加密或解密 |
| GenerateDataKey API | 產生資料金鑰 API | 向 KMS 要一把新的資料金鑰（同時拿到明文版和加密版） |
| Key policy | 金鑰政策 | 附在金鑰上的權限規則，決定誰能管理、誰能使用 |
| IAM policy | IAM 政策 | 附在使用者或角色上的權限規則 |
| CloudTrail | CloudTrail（操作紀錄服務） | 記錄 AWS API 呼叫的服務，可用來稽核金鑰使用 |
| Region | 區域 | AWS 的地理區域，KMS 金鑰預設只能在建立它的區域使用 |
| Key rotation | 金鑰輪替 | 定期更換金鑰的密碼學內容，降低長期使用的風險 |

## 實用技巧

- **服務整合：** KMS [和許多 AWS 服務整合](http://docs.aws.amazon.com/kms/latest/developerguide/service-integration.html)，原文列出 EBS、Elastic Transcoder、EMR、Redshift、RDS、SES、S3、WorkMail 和 WorkSpaces。（現在已超過百項，見下節。）
- **加密 API：** [Encrypt](http://docs.aws.amazon.com/kms/latest/APIReference/API_Encrypt.html) 和 [Decrypt](http://docs.aws.amazon.com/kms/latest/APIReference/API_Decrypt.html) API 讓你在 KMS 服務端加解密資料，主金鑰內容完全不會暴露給你。
- **資料金鑰：** [GenerateDataKey](http://docs.aws.amazon.com/kms/latest/developerguide/concepts.html#data-keys) API 會從主金鑰產生一把新的資料金鑰，並把內容交給你，讓你在自己的應用程式中加解密任意大小的資料。注意：**KMS 不會幫你保存、管理或追蹤資料金鑰**，這部分由你的應用程式負責（通常把「加密過的資料金鑰」和資料存在一起）。
- **開啟 CloudTrail 稽核：** 打開 CloudTrail，就能記錄所有 KMS API 事件，知道誰在什麼時候用了哪把金鑰。
- **用政策控制權限：** 用[金鑰政策](http://docs.aws.amazon.com/kms/latest/developerguide/key-policies.html)和 [IAM 政策](http://docs.aws.amazon.com/kms/latest/developerguide/iam-policies.html)給不同層級的權限。例如可以寫一個 IAM 政策，[只允許某使用者用特定金鑰加密和解密](http://docs.aws.amazon.com/kms/latest/developerguide/iam-policies.html#iam-policy-example-encrypt-decrypt-specific-cmks)。
- **一開始就用 KMS：** 很多公司自己土法煉鋼管理金鑰，但原文強烈建議從一開始就用 KMS 這類服務，因為它會促使你採用更安全的設計，也讓金鑰管理的政策與流程更完善。
- **延伸學習資源：**
  - [AWS 加密與金鑰管理簡報](http://www.slideshare.net/AmazonWebServices/encryption-and-key-management-in-aws)：動機與概觀
  - [KMS 密碼學細節白皮書](https://d0.awsstatic.com/whitepapers/KMS-Cryptographic-Details.pdf)：想深入了解技術細節
  - [Convox 部落格文章](https://convox.com/blog/encryption-at-rest)：說明為什麼以及如何用 KMS 做靜態資料加密

### 信封加密的流程（補充）

用資料金鑰加密大量資料的標準流程：

1. 程式呼叫 `GenerateDataKey`，KMS 回傳兩樣東西：「明文資料金鑰」和「用主金鑰加密過的資料金鑰」
2. 程式用明文資料金鑰在本機加密你的資料
3. 立刻把明文資料金鑰從記憶體丟掉
4. 把「加密後的資料」和「加密過的資料金鑰」存在一起
5. 要解密時，把「加密過的資料金鑰」交給 KMS 的 `Decrypt`，拿回明文資料金鑰，再用它解開資料

這樣主金鑰從頭到尾都沒離開 KMS，而且大量資料不用傳給 KMS，速度快也不受 4 KB 限制。S3、EBS 等服務背後用的也是這個方法。

## 常見陷阱與限制

- 🔸 **Encrypt API 只能處理小於 4 KB 的資料：** 較大的資料要用[資料金鑰](http://docs.aws.amazon.com/kms/latest/developerguide/concepts.html#data-keys)在應用程式中自行加密（信封加密）。
- 🔸 **稽核事件不在 CloudTrail 查詢 API 裡（原文時期）：** 原文說 KMS 的稽核事件無法用 [CloudTrail Lookup Events API](http://docs.aws.amazon.com/awscloudtrail/latest/APIReference/API_LookupEvents.html) 查到，必須去翻 CloudTrail 存在 S3 的原始 `.json.gz` 檔。目前的行為請以 AWS 官方文件為準。
- 🔸 **S3 分段上傳需要額外權限：** 用 KMS 加密 S3 的分段上傳（multi-part upload）時，金鑰政策除了 `kms:Encrypt`，還要允許 `kms:Decrypt` 和 `kms:GenerateDataKey*`，否則上傳會失敗並出現「AccessDenied」錯誤。
- 🔸 **金鑰綁定區域（原文時期）：** KMS 金鑰只存在、也只能在建立它的區域使用，不能轉移到其他區域。（現在有多區域金鑰，見下節。）
- ⚠️ **金鑰政策一定要讓「某人」能管理金鑰：** 如果建立金鑰時沒有授權任何人管理它，就只能聯絡 AWS 客服重設金鑰政策。參考：[降低金鑰變得無法管理的風險](https://docs.aws.amazon.com/kms/latest/developerguide/key-policies.html#key-policy-default-allow-root-enable-iam)
- ⚠️ **刪掉再重建同名的使用者或角色，權限不會回來：** 如果在金鑰政策中授權給某個 IAM 使用者或角色，之後刪除它再建一個同名的，新的使用者或角色**不會**自動擁有金鑰權限（因為政策記的是內部唯一 ID，不是名字）。
- 🔸 **（補充）刪除金鑰無法復原：** KMS 金鑰刪除前會有一段等待期（可設定天數），等待期過後金鑰就永久消失，用它加密的資料也再也解不開。不確定時，先「停用」而不是「刪除」。

## 這幾年的變化

- **名稱改了：** 原文說的「master key」或 CMK（Customer Master Key），2021 年起官方改稱 **KMS key**。
- **多區域金鑰：** 原文說金鑰不能轉移到其他區域；2021 年推出 **多區域金鑰（Multi-Region keys）**，可以在不同區域建立共用相同金鑰內容的「複本」，方便跨區域加解密。一般的單區域金鑰仍然不能搬移。
- **金鑰類型變多：** 除了原本的對稱金鑰，2019 年起支援**非對稱金鑰**（可用於數位簽章、公開金鑰加密），2022 年起支援 **HMAC 金鑰**。
- **金鑰輪替更彈性：** 以前自動輪替固定為每年一次；2024 年起可以自訂輪替週期，也可以隨時手動「立即輪替」。細節請以 AWS 官方文件為準。
- **外部金鑰：** 2022 年推出 **External Key Store（XKS）**，讓金鑰可以放在 AWS 以外你自己的金鑰管理系統中。
- **整合的服務大增：** 原文列出約十項整合服務，現在已有上百個 AWS 服務支援 KMS 加密。
- **防止鎖死的保護：** 現在建立或修改金鑰政策時，KMS 預設會做「政策鎖死安全檢查」，降低原文提到「沒人能管理金鑰」的風險（除非你刻意略過這個檢查）。
- **Encrypt API 的 4 KB 上限仍然存在**，大量資料仍應使用資料金鑰。

## 小測驗

<details>
<summary>Q1. 要加密一個 50 MB 的檔案，可以直接呼叫 KMS 的 Encrypt API 嗎？應該怎麼做？</summary>

不行，Encrypt API 只能處理小於 4 KB 的資料。正確做法是「信封加密」：先用 GenerateDataKey 向 KMS 要一把資料金鑰，用它在自己的程式裡加密檔案，再把「加密過的資料金鑰」和加密後的檔案存在一起。要解密時，再請 KMS 解開資料金鑰。

</details>

<details>
<summary>Q2. 金鑰政策授權給角色 `app-role`，後來這個角色被刪掉又重新建立同名角色，新角色能用這把金鑰嗎？</summary>

不能自動使用。金鑰政策記錄的是原本角色的內部唯一 ID，不是名字；新角色雖然同名，但 ID 不同，需要重新在金鑰政策中授權。

</details>

<details>
<summary>Q3. 為什麼建議開啟 CloudTrail 搭配 KMS 使用？</summary>

CloudTrail 會記錄所有 KMS API 呼叫，讓你知道誰在什麼時間、用哪把金鑰做了加密或解密。這對安全稽核、追查異常存取、符合法規都非常重要。

</details>

## 延伸閱讀

- [原文英文段落：KMS](https://github.com/open-guides/og-aws#kms)
- [KMS 開發者指南](http://docs.aws.amazon.com/kms/latest/developerguide/)
- [KMS 金鑰政策](http://docs.aws.amazon.com/kms/latest/developerguide/key-policies.html)
- [KMS 價格](https://aws.amazon.com/kms/pricing/)
