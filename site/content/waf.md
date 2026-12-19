# WAF：擋在網站前面的網路防火牆

> **一句話：** AWS WAF（Web Application Firewall，網頁應用程式防火牆）會檢查每一個進到網站的請求，依你設定的規則決定放行或擋下。

## 這是什麼？

網站每天都會收到大量請求，其中有些是正常使用者，有些則是壞人在嘗試攻擊，例如：

- **SQL 注入（SQL Injection）**：在表單裡偷塞資料庫指令，想偷資料或刪資料。
- **跨站腳本攻擊（XSS, Cross-Site Scripting）**：塞入惡意的 JavaScript，讓其他使用者中招。
- 機器人大量灌請求、爬資料、暴力試密碼。

WAF 就是放在網站入口的「檢查站」。每個請求進來時，WAF 會比對你設定的規則（例如「網址裡有可疑的 SQL 語法就擋」「這個 IP 一分鐘超過 1000 次就擋」），符合條件的就擋下或放行。

**生活比喻：** WAF 像大樓門口的保全。保全手上有一份「可疑人物特徵清單」，每個進門的人都會被看一眼，符合可疑特徵的就請他離開，其他人照常進出。

原文提到的重點：

- WAF 搭配 **CloudFront** 和 **ALB（Application Load Balancer，應用程式負載平衡器）** 使用。
- 支援 HTTP 和 HTTPS 請求。
- 支援 IPv4 和 IPv6。
- 強項是用「特徵比對」偵測 SQL 注入、XSS 這類常見攻擊。

## 什麼時候用？

- 適合：
  - 對外公開、有登入或表單功能的網站或 API。
  - 想擋掉特定國家、特定 IP，或限制請求頻率。
  - 需要符合資安規範（很多稽核要求要有 WAF）。
- 不適合 / 有更好的選擇：
  - 想擋大流量的 DDoS 攻擊：基本防護由 AWS Shield Standard 自動提供（免費），進階的用 Shield Advanced；WAF 主要處理的是「應用層」的惡意請求。
  - 只是要限制哪些電腦能連到伺服器的某個連接埠：用 VPC 的安全群組（Security Group）就好，不需要 WAF。
  - 純自學、沒有對外服務的練習環境：WAF 按規則數和請求數收費，不需要時不要開。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Web ACL | Web 存取控制清單 | 一整組規則的集合，掛在 CloudFront 或 ALB 上 |
| Rule | 規則 | 一條判斷條件，例如「來源 IP 在黑名單中」 |
| Rule Group | 規則群組 | 好幾條規則打包在一起，可以重複使用 |
| Managed Rules | 受管規則 | AWS 或資安廠商幫你寫好、會持續更新的規則包 |
| Rate-based Rule | 頻率限制規則 | 同一個 IP 在一段時間內請求太多次就擋 |
| Allow / Block / Count | 放行 / 擋下 / 只計數 | 規則命中時的動作；Count 只記錄不擋，適合先觀察 |
| SQL Injection | SQL 注入 | 在輸入欄位偷塞資料庫指令的攻擊 |
| XSS | 跨站腳本攻擊 | 在網頁中塞入惡意腳本的攻擊 |

## 實用技巧

**用 CloudTrail 查 WAF 的設定變更紀錄。** 誰在什麼時候改了 WAF 規則，可以透過 CloudTrail 的 API 呼叫紀錄查到。原文說這要在 CloudTrail 主控台開啟。

**可以記錄所有被檢查的請求。** 2018 年起 WAF 支援[完整請求日誌](https://aws.amazon.com/about-aws/whats-new/2018/08/aws-waf-launches-new-comprehensive-logging-functionality/)，可以看到每個請求被哪條規則命中、結果是放行還是擋下。排查「為什麼正常使用者被擋」時非常有用。

**新規則先用 Count 模式觀察。**（補充）規則一上線就設成 Block，很容易誤擋正常使用者。先設成 Count 跑幾天，看日誌確認沒有誤判，再改成 Block。

**先從受管規則開始。**（補充）自己寫規則需要資安知識。AWS 提供現成的受管規則包（例如常見攻擊防護、已知惡意 IP 清單），新手直接套用最省事。

## 常見陷阱與限制

🔸 **區域支援有限（原文時期）。** 原文寫到 2019 年 5 月時，WAF 只能用在 CloudFront 和 12 個商業區域。這個限制現在已大幅放寬，見下方「這幾年的變化」。

🔸 **WAF 不是萬靈丹。**（補充）WAF 只能擋「看得出特徵」的攻擊。程式本身的漏洞（例如權限檢查寫錯）還是要從程式修正。

🔸 **費用會隨規則和流量增加。**（補充）WAF 依 Web ACL 數量、規則數量和請求數量計費，部分進階受管規則（如機器人防護）另外收費。詳細請看 [WAF 價格頁](https://aws.amazon.com/waf/pricing)。

## 這幾年的變化

- **WAF Classic 已被新版取代：** 原文描述的是舊版 WAF（現在叫 WAF Classic）。2019 年底 AWS 推出新版 AWS WAF（常被稱為 WAFv2），規則寫法和管理方式都改了；WAF Classic 已經停止支援（2025 年），現在請一律使用新版。
- **支援的服務變多：** 原文說只搭配 CloudFront 和 ALB；現在還可以掛在 API Gateway、AppSync、Cognito 使用者集區、App Runner 等服務上（完整清單請以官方文件為準）。
- **區域限制已大幅放寬：** 原文說只有 12 個區域；現在 WAF 在絕大多數商業區域都可使用。
- **受管規則和進階防護：** 新版 WAF 提供 AWS 受管規則（AWS Managed Rules）、AWS Marketplace 上的廠商規則，還有付費的機器人防護（Bot Control）、帳號盜用防護等功能。
- **日誌更彈性：** 原文說可以記錄完整日誌；現在可以直接送到 CloudWatch Logs、S3 或 Kinesis Data Firehose。

## 小測驗

<details>
<summary>Q1. WAF 最擅長擋哪一類攻擊？</summary>

應用層、看得出特徵的攻擊，例如 SQL 注入、XSS、異常頻繁的請求。大規模的網路層 DDoS 主要由 AWS Shield 負責。

</details>

<details>
<summary>Q2. 新寫好一條規則，為什麼建議先設成 Count 而不是直接 Block？</summary>

Count 只記錄、不擋人。先觀察一段時間，從日誌確認這條規則不會誤擋正常使用者，再改成 Block，才不會一上線就害真正的客人連不進來。

</details>

<details>
<summary>Q3. 原文說 WAF 只搭配 CloudFront 和 ALB，現在還是這樣嗎？</summary>

不是。新版 AWS WAF 還能保護 API Gateway、AppSync、Cognito 使用者集區、App Runner 等服務，而且幾乎所有商業區域都能使用。原文描述的舊版（WAF Classic）已停止支援。

</details>

## 延伸閱讀

- [原文英文段落：WAF](https://github.com/open-guides/og-aws#waf)
- [AWS WAF 首頁（官方）](https://aws.amazon.com/waf/)
- [AWS WAF 常見問題（官方）](https://aws.amazon.com/waf/faq/)
- [AWS WAF 價格（官方）](https://aws.amazon.com/waf/pricing)
