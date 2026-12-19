# Security 與 IAM：帳號安全與權限管理

> **一句話：** IAM（Identity and Access Management）是 AWS 的「門禁系統」，決定誰可以登入、可以碰哪些資源、可以做哪些動作。

## 這是什麼？

架設任何東西之前，通常第一件事就是設定帳號和權限，所以原文把安全放在最前面講。

**IAM** 是 AWS 用來管理「身分」和「權限」的服務，而且免費。每個 AWS 管理者都至少要懂 IAM 的基本觀念，因為權限一旦設錯，後果可能非常嚴重。

**生活比喻：** 把 AWS 帳號想成一棟辦公大樓。

- **根使用者（Root User）** 是大樓的「萬能鑰匙」，什麼門都開得了。平常要鎖進保險箱，不要拿出來用。
- **IAM 使用者（User）** 是每位員工自己的門禁卡，卡上記錄是誰。
- **群組（Group）** 是部門，例如「工程部」，部門的人自動擁有同一組門禁權限。
- **角色（Role）** 是「臨時訪客證」，不屬於特定人，誰需要就暫時戴上，例如一台伺服器（EC2）需要讀取 S3，就戴上一張「可讀 S3」的訪客證。
- **政策（Policy）** 是寫在門禁系統裡的規則：「誰可以進哪幾扇門」。

### IAM 管哪些登入方式？

- **密碼（Password）**：真人登入網頁主控台（Console）用的帳號密碼。
- **存取金鑰（Access Key）**：給命令列工具或程式用。由兩段字串組成：一段是 ID（像 `AKIA` 開頭的一串大寫英數字），一段是 40 個字元的密鑰（Secret）。
  - `AKIA` 開頭是一般長期金鑰；`ASIA` 開頭是 STS 發的「臨時金鑰」，使用時還要多帶一個 `SessionToken`。完整前綴列表見[官方說明](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_identifiers.html#identifiers-prefixes)。
- **多因素驗證（Multi-factor authentication, MFA）**：除了密碼，還要手機 App 或實體鑰匙產生的一次性驗證碼。強烈建議開啟。

### 權限判斷的順序

IAM 判斷「能不能做」時，依照這個優先順序（[官方說明](http://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html)）：

1. **明確拒絕（Explicit deny）**：只要有任何一條規則說「不行」，就是不行，最嚴格的勝出。
2. **明確允許（Explicit allow）**：權限必須被明確給予才有。
3. **預設拒絕（Implicit deny）**：沒寫到的，一律不行。

白話：**預設什麼都不能做；有寫「可以」才可以；但只要有一條寫「不行」，就算別處寫「可以」也沒用。**

### 最小權限原則

每個人、每個服務只給它「完成工作所需的最少權限」。這叫[最小權限原則（principle of least privilege）](https://en.wikipedia.org/wiki/Principle_of_least_privilege)，是資安的基本功。

## 什麼時候用？

- 適合：**一定要用**。只要你有 AWS 帳號，就需要 IAM 來建立使用者、角色、設定權限。
- 適合：讓 EC2、Lambda 等服務安全地存取其他 AWS 資源（用角色，不要把金鑰寫死在程式裡）。
- 不適合 / 有更好的選擇：公司有很多員工要登入多個 AWS 帳號時，現在官方建議用 **IAM Identity Center**（舊名 AWS SSO）集中管理真人登入，而不是在每個帳號各建一堆 IAM 使用者（見「這幾年的變化」）。
- 不適合：管理「你的網站會員」的帳號密碼。那是 Amazon Cognito 之類服務的工作，IAM 是管「誰能操作 AWS」。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| IAM | 身分與存取管理 | AWS 的門禁系統，管帳號和權限 |
| Root User | 根使用者 | 註冊 AWS 時的那個 email 帳號，權限無限大，平常不要用 |
| IAM User | IAM 使用者 | 一個人或一個程式的身分 |
| Group | 群組 | 一組使用者，共用相同權限 |
| Role | 角色 | 可以被「暫時扮演」的身分，常給 EC2、Lambda 用 |
| Policy | 政策 | 用 JSON 寫的權限規則 |
| Managed Policy | 受管政策 | AWS 預先寫好的政策，可直接套用 |
| Access Key | 存取金鑰 | 程式或命令列登入 AWS 用的一組 ID + 密鑰 |
| STS | 安全權杖服務 | 發放臨時金鑰的服務 |
| MFA | 多因素驗證 | 密碼之外再加一層驗證碼 |
| CloudTrail | 操作紀錄 | 記錄「誰在什麼時候對 AWS 做了什麼」 |
| Instance Metadata | 執行個體中繼資料 | EC2 內部可查詢自己資訊（含角色臨時金鑰）的服務 |
| Least Privilege | 最小權限原則 | 只給剛好夠用的權限 |

## 實用技巧

- **從第一天起就替每個人建立獨立帳號**：一開始多花一點功夫，替每個人（和每個服務）建立自己的身分，再用群組分出不同權限等級（例如管理員、進階使用者）。好處是：有人離職或金鑰外洩時，只要撤銷那一個人的權限就好。也可以設定 [Active Directory 聯合登入](https://blogs.aws.amazon.com/security/post/Tx71TWXXJ3UI14/Enabling-Federation-to-AWS-using-Windows-Active-Directory-ADFS-and-SAML-2-0)，讓員工用公司帳號登入 AWS。
- **一定要開 [MFA](https://aws.amazon.com/iam/details/mfa/)**：越早開越好，等使用者多了再開會很麻煩。一般使用者可以用手機驗證 App（如 Google Authenticator）；根使用者建議用實體安全鑰匙。
- **嚴格限制高權限憑證**：在雲端，一組高權限金鑰外洩，可能等於整個公司「遊戲結束」。
  - **不要使用[根使用者](http://docs.aws.amazon.com/IAM/latest/UserGuide/id_root-user.html)**，除了剛開帳號的時候。日常工作請用 IAM 使用者或角色。
  - 根使用者的憑證最好「離線」保管：綁實體 MFA 裝置、放在安全的地方、很少使用。
- **馬上開啟 CloudTrail**：開帳號後最先該做的事之一就是[啟用 CloudTrail](https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-create-a-trail-using-the-console-first-time.html)。即使你不是資安專家，也沒理由不開，出事時才查得到「是誰做了什麼」。
- **EC2 用角色，不要放金鑰**：不要把 IAM 使用者的金鑰複製到伺服器上。改成[替 EC2 指派角色](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/iam-roles-for-amazon-ec2.html)，程式會自動從[執行個體中繼資料](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-metadata.html)取得臨時金鑰。
- **依環境切分角色**：開發、測試（staging）、正式（production）各用不同角色。這樣可以避免「開發機不小心連到正式資料庫」這類事故。
- **指定專人負責 IAM 政策**：系統變大後，權限會越來越複雜。指定一個人（加一個備援）負責審核所有 IAM 變更，可以避免很多嚴重的設定錯誤。
- **政策從可信範本改起**：IAM 政策的 JSON 語法複雜又容易寫錯。除非你很熟，否則請從 AWS 的[受管政策](https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_managed-vs-inline.html)或可信範例開始改。入門概念可看 [IAM Policies In A Nutshell](http://start.jcolemorrison.com/aws-iam-policies-in-a-nutshell/)。
- **用政策模擬器測試**：自己寫的政策，可以用 [IAM Policy Simulator](https://policysim.aws.amazon.com/home/index.jsp) 先測看看效果。
- **讀完官方最佳實務**：AWS 的 [IAM 最佳實務清單](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html)值得一開始就完整讀一遍。寫政策時可以開著[這份互動式 IAM 動作參考](https://iam.cloudonaut.io/)。
- **考慮用多個 AWS 帳號**：可以依專案或環境拆成多個帳號。要考慮的因素包括：使用者人數、隔離的重要性（資源上限、權限細緻度、安全、API 上限）、法規、工作負載、基礎架構規模，以及多帳號帶來的管理成本。另外 AWS 的 API 呼叫是[以帳號為單位限速](http://docs.aws.amazon.com/AWSEC2/latest/APIReference/query-api-troubleshooting.html#api-request-rate)，API 呼叫量大的系統拆帳號也有幫助。
- **其他安全服務**：
  - [**Inspector**](https://aws.amazon.com/inspector/)：自動化安全評估，找出常見的安全風險。
  - [**Trusted Advisor**](https://aws.amazon.com/blogs/aws/trusted-advisor-console-basic/)：提供 IAM、安全群組、MFA 等基本安全檢查；付費支援方案可看到更多檢查項目。
  - [**KMS**](https://aws.amazon.com/kms/)：管理加密金鑰，通常比自己保管金鑰安全得多。
  - [**AWS WAF**](https://aws.amazon.com/waf)：網頁應用程式防火牆，擋常見攻擊。
- **定期稽核安全設定**：原文推薦開源工具 [Security Monkey](https://github.com/Netflix/security_monkey) 和 [Scout2](https://github.com/nccgroup/Scout2)，也可以用 API 把設定匯出（例如 [SecConfig.py](https://gist.github.com/jlevy/cce1b44fc24f94599d0a4b3e613cc15d) 這類腳本），再定期比對變化。（這些工具的現況見「這幾年的變化」。）
- **持續追蹤資安新聞**：[AWS Security Blog](https://blogs.aws.amazon.com/security) 是 AWS 資安資訊最好的來源之一。

## 常見陷阱與限制

- ⚠️ **不要共用帳號密碼或金鑰**：新手最常見的錯誤，就是開一個帳號、一組金鑰，然後全公司一起用。這很方便，但非常危險：有人離職或金鑰外洩時，你沒辦法只撤銷「那一個人」的權限。
- ⚠️ **執行個體中繼資料有呼叫上限**：[中繼資料服務](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-metadata.html)會限制呼叫頻率。服務很多、大量使用角色時，可能會撞到上限。
  - 解法：讓程式把臨時金鑰在本機快取一小段時間（例如 2 分鐘）再重用，但要能自動更新。
  - 但不要快取太久，因為[臨時金鑰會過期](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/iam-roles-for-amazon-ec2.html#instance-metadata-security-credentials)。其他[動態中繼資料](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-metadata.html#dynamic-data-categories)也一樣。
- 🔸 **部分 IAM 操作比較慢**：有些 IAM 變更要好幾秒才會生效，因為 AWS 要把它同步到全球各區域。
- ⚠️ **不要讓關鍵流程依賴 IAM API**：原文提到 IAM API 的穩定度過去比中繼資料 API 低。例如「每次使用者登入伺服器時，都即時去 IAM 查他屬於哪個群組」，萬一 IAM API 出問題，所有人都會被鎖在門外。要先快取，或保留備用登入方式。
- ⚠️ **絕對不要把 AWS 金鑰放進 git**：網路上有機器人專門掃描 GitHub 找外洩的金鑰，被找到可能幾分鐘內就被拿去盜用（例如開大量機器挖礦）。可以用 [git-secrets](https://github.com/awslabs/git-secrets) 之類工具防止有人誤傳。
- 🔸 **原文說「MFA 無法用軟體強制」**：原文寫的時候只能靠公司規定。現在已可以用 IAM 政策條件要求 MFA，見下一節。

## 這幾年的變化

- **管理真人登入：** 原文建議「替每個人建立 IAM 使用者」。現在 AWS 官方最佳實務改為：**真人登入優先用 IAM Identity Center（原名 AWS SSO，2022 年改名）或外部身分提供者聯合登入，使用臨時憑證**；長期有效的 IAM 使用者金鑰能少用就少用。
- **MFA：** 原文說 MFA 無法用軟體強制。現在可以用 IAM 政策條件（`aws:MultiFactorAuthPresent`）要求使用 MFA；IAM 使用者和根使用者也可以綁多個 MFA 裝置，並支援通行金鑰（passkey）。此外，AWS 從 2024 年起陸續**強制根使用者開啟 MFA**。實際適用範圍請以 AWS 官方公告為準。
- **根使用者集中管理：** 2024 年底推出功能，讓使用 AWS Organizations 的公司可以集中管理、甚至移除成員帳號的根使用者憑證。
- **多帳號管理：** 原文說「要研究怎麼拆帳號」。現在標準做法是 **AWS Organizations**（集中管理多帳號、合併帳單）搭配 **服務控制政策（SCP）** 設定整個帳號的權限上限，以及 **AWS Control Tower** 快速建立多帳號環境。
- **中繼資料服務：** 2019 年推出 **IMDSv2**（需要先取得 token 才能查詢），比原本的 IMDSv1 更能防範 SSRF 攻擊。現在建議所有新 EC2 都強制使用 IMDSv2。
- **Inspector：** 2021 年推出全新版本（Inspector v2），改為自動持續掃描 EC2、容器映像檔、Lambda 的漏洞，和原文時代的版本差很多。
- **新的安全服務：** 原文沒提到但現在很常用的有：**GuardDuty**（威脅偵測）、**Security Hub**（集中看安全發現）、**IAM Access Analyzer**（找出對外開放的資源、依實際使用產生最小權限政策）。
- **稽核工具：** 原文推薦的 Netflix **Security Monkey 已停止維護**；**Scout2 已改名為 ScoutSuite**。
- **CloudTrail：** 現在帳號預設就有 90 天的「事件歷史」可查，但想長期保存，仍要自己建立 Trail 存到 S3。

## 小測驗

<details>
<summary>Q1. 公司剛開 AWS 帳號，大家可以共用註冊時的那個根使用者帳號嗎？</summary>

不行。根使用者權限無限大，應該鎖起來、開 MFA、平常不用。每個人要有自己的身分（現在建議用 IAM Identity Center），這樣有人離職或金鑰外洩時，才能只撤銷那一個人。

</details>

<details>
<summary>Q2. 一個使用者同時有「允許讀取 S3」和「拒絕讀取 S3」兩條政策，結果是什麼？</summary>

拒絕。IAM 的規則是「明確拒絕」最優先，只要有一條說不行，就是不行。

</details>

<details>
<summary>Q3. EC2 上的程式需要讀 S3，最好的做法是什麼？</summary>

替 EC2 指派一個 IAM 角色，讓程式自動從中繼資料服務取得臨時金鑰。不要把長期存取金鑰寫在程式或設定檔裡，更不要放進 git。

</details>

## 延伸閱讀

- [原文英文段落：Security and IAM](https://github.com/open-guides/og-aws#security-and-iam)
- [IAM 使用者指南](https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html)
- [IAM 安全最佳實務](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html)
- [IAM 常見問題](https://aws.amazon.com/iam/faqs/)
