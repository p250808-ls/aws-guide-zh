# Certificate Manager：免費幫你管理 HTTPS 憑證

> **一句話：** AWS Certificate Manager（ACM）幫你申請、存放、自動續約 SSL/TLS 憑證，讓網站可以用 `https://` 安全連線。

## 這是什麼？

當你在瀏覽器網址列看到一個小鎖頭，代表這個網站有一張「SSL/TLS 憑證」。憑證證明「這個網站真的是它自稱的那個網域」，並讓你和網站之間的資料加密傳輸。

以前要弄一張憑證很麻煩：要付錢買、要手動安裝、一年後還要記得續約，忘了續約網站就會跳出嚇人的「不安全」警告。

ACM 就是 AWS 幫你處理這些麻煩事的服務：

- 可以直接**在 AWS 申請新憑證**（AWS 自己發的公開憑證不另外收費）。
- 也可以**匯入你在別處買的憑證**，統一管理。
- AWS 發的憑證會**自動續約**，不用自己記日期。

**生活比喻：** ACM 像是大樓管理處幫你辦「門牌證明」。你只要證明這個門牌（網域）真的是你的，管理處就幫你發證明、掛在門口，到期前還會自動幫你換新，你完全不用操心。

## 什麼時候用？

- 適合：
  - 你的網站放在 AWS 的負載平衡器（Load Balancer）、CloudFront、API Gateway 或 Elastic Beanstalk 後面，想要啟用 HTTPS。
  - 你不想再手動管理憑證的到期日。
- 不適合 / 有更好的選擇：
  - 你想把憑證裝在**自己的 EC2 伺服器上**（例如自己跑 Nginx）：AWS 發的憑證原本不能匯出，這種情況常用免費的 Let's Encrypt。（2025 年後 ACM 有推出「可匯出的公開憑證」付費選項，見下方「這幾年的變化」。）
  - IoT 裝置的憑證：AWS IoT 有自己的一套憑證機制。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| SSL/TLS Certificate | SSL/TLS 憑證 | 證明網站身分、讓連線加密的電子文件 |
| Domain Validated (DV) | 網域驗證型憑證 | 只驗證「你擁有這個網域」，不驗證公司身分。ACM 發的就是這種 |
| DNS Validation | DNS 驗證 | 在網域的 DNS 設定裡加一筆指定紀錄，證明網域是你的（推薦） |
| Email Validation | Email 驗證 | AWS 寄信到網域相關信箱，你點連結確認（較麻煩） |
| Wildcard Certificate | 萬用字元憑證 | 像 `*.example.com` 這樣，一張憑證涵蓋同一層的所有子網域 |
| Import | 匯入 | 把在別處買的憑證放進 ACM 管理 |
| Renewal | 續約 | 憑證到期前換發新的 |
| Region | 區域 | AWS 在世界各地的資料中心群，例如 us-east-1（維吉尼亞北部） |

## 實用技巧

**ACM 能用在哪些服務？** 原文列出：受管的負載平衡器（Load Balancers）、CloudFront、API Gateway、Elastic Beanstalk。也就是說，憑證是「掛」在這些 AWS 服務上，而不是你自己裝在伺服器裡。

**驗證方式優先選 DNS 驗證。** 申請憑證時要證明網域是你的，有兩種方法：

1. **DNS 驗證（推薦）**：在網域的 DNS 加一筆 CNAME 紀錄。如果你的網域就放在 Route 53，而且你有權限，主控台上按一個按鈕就能自動加好。網域不在 Route 53 的話，就要自己去 DNS 服務商那裡手動新增。
2. **Email 驗證**：AWS 會寄信到網域的管理信箱，你要一一點開確認。網域多的時候非常麻煩。

DNS 驗證的另一個好處：**續約時也能自動完成**，因為那筆 DNS 紀錄一直留著。

**測試用網域沒有設信箱？用 DNS 驗證就好。** 原文特別提到，以前很多人卡在測試網域收不到驗證信，現在改用 DNS 驗證就解決了。

**自動續約的流程。** ACM 續約 AWS 發的憑證時，會依序嘗試：
1. 連到你的網域看 HTTPS，確認正在使用的就是這張憑證；
2. 不行的話，檢查當初用來驗證的 DNS 紀錄是否還在；
3. 再不行，就改寄 Email 請你手動確認。

所以**驗證用的 DNS 紀錄不要刪掉**，否則續約可能卡住。

**萬用字元憑證只涵蓋「同一層」。** 例如一張 `*.bar.example.com` 的憑證：
- ✅ 可以用在 `foo.bar.example.com`
- ❌ 不能用在 `bar.example.com`（少一層）
- ❌ 不能用在 `www.bar.foo.example.com`（多一層或不同層）

需要的話，要把這些網域另外加進同一張憑證的申請清單裡。

**沒收到驗證信，先看垃圾信件匣。** 使用 Email 驗證時，AWS 會同時寄信給好幾個地址，有些防垃圾郵件系統會把它當成垃圾信。

## 常見陷阱與限制

⚠️ **CloudFront 用的憑證一定要在 us-east-1（維吉尼亞北部）申請或匯入。** 這是新手最常踩的坑：你在東京區申請的憑證，在 CloudFront 設定畫面裡根本看不到。

⚠️ **負載平衡器用的憑證必須和負載平衡器在同一個區域。** 憑證不能在區域之間搬移或複製。如果同一個網域在多個區域都有負載平衡器，每個區域都要各申請一張。

🔸 **ACM 發的憑證不能拿到 AWS 以外使用（鎖定效應）。** 原文寫得很清楚：AWS 發的憑證只能用在支援 ACM 的 AWS 服務上；但你**自己匯入**的憑證，原本的檔案還是可以在其他地方用。

🔸 **IoT 有自己的憑證方式。** AWS IoT 裝置憑證不是用 ACM 管理，請看 [IoT 的說明文件](http://docs.aws.amazon.com/iot/latest/developerguide/create-device-certificate.html)。

🔸 **一張憑證可放的網域數有上限。** 原文時期預設是 10 個，可以請 AWS 客服提高（原文說最多 100 個）。如果用 Email 驗證，每個網域都要各自點一次確認信，網域一多會很痛苦。

🔸 **不能在既有憑證上加減網域。** 想改網域清單，只能重新申請一張新憑證，並重新驗證所有網域。原文還提到，向客服申請提高上限時，可以在第一封信就聲明你了解這件事，省掉客服來回確認的時間。

## 這幾年的變化

- **Email 驗證不再查 WHOIS：** 原文說 Email 驗證會寄到 WHOIS 紀錄裡的聯絡信箱加上常見管理信箱；AWS 後來（約 2024 年）停止使用 WHOIS 查信箱，只寄到 `admin@`、`webmaster@` 這類常見管理信箱。這讓 DNS 驗證更顯得是首選。實際細節請以 AWS 官方文件為準。
- **可匯出的公開憑證：** 原文說 ACM 發的憑證不能拿到 AWS 外使用；2025 年 AWS 推出「可匯出的公開憑證」，付費後可以把憑證和私鑰匯出，裝在 EC2 或自己的伺服器上。一般的（不可匯出）公開憑證仍然免費。
- **私有憑證另有服務：** 企業內部用的私有憑證，現在由 AWS Private CA（以前叫 ACM Private CA）處理，這是付費服務。
- **更多服務支援 ACM：** 除了原文列的服務外，現在 App Runner、AWS Amplify 等服務也能使用 ACM 憑證（各服務支援情況請以官方文件為準）。
- **憑證效期越來越短：** 整個網路產業正在逐步縮短公開憑證的最長有效期。對 ACM 使用者影響不大，因為它會自動續約——這正是用 ACM 的好處。
- **「網域數上限」仍存在：** 每張憑證預設的網域數上限仍是 10 個，可申請提高；確切上限請以 AWS 官方文件為準。

## 小測驗

<details>
<summary>Q1. 你想讓 CloudFront 網站用 HTTPS，在東京區（ap-northeast-1）申請了 ACM 憑證，卻在 CloudFront 設定裡找不到它。為什麼？</summary>

因為 CloudFront 只認 **us-east-1（維吉尼亞北部）** 的 ACM 憑證。請切換到 us-east-1 重新申請（或匯入）憑證即可。

</details>

<details>
<summary>Q2. 一張 `*.shop.example.com` 的憑證，能不能用在 `shop.example.com`？</summary>

不能。萬用字元 `*` 只代表「剛好再多一層」，例如 `abc.shop.example.com`。`shop.example.com` 本身要另外加進憑證的網域清單。

</details>

<details>
<summary>Q3. 為什麼比較推薦 DNS 驗證而不是 Email 驗證？</summary>

DNS 驗證只要加一筆 DNS 紀錄（網域在 Route 53 的話一鍵完成），而且紀錄留著，之後續約可以自動完成。Email 驗證則要收信、點連結，網域多時每個都要點，還可能被當成垃圾信，續約時也可能又要你手動確認。

</details>

## 延伸閱讀

- [原文英文段落：Certificate Manager](https://github.com/open-guides/og-aws#certificate-manager)
- [ACM 使用者指南（官方）](http://docs.aws.amazon.com/acm/latest/userguide/acm-overview.html)
- [ACM 的 DNS 驗證說明（官方）](https://docs.aws.amazon.com/acm/latest/userguide/gs-acm-validate-dns.html)
- [ACM 價格（官方）](https://aws.amazon.com/certificate-manager/pricing/)
