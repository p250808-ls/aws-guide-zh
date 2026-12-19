# SES：AWS 的寄信服務

> **一句話：** SES（Simple Email Service）讓你的程式可以大量寄出電子郵件，例如註冊驗證信、訂單通知、電子報。

## 這是什麼？

**SES（Simple Email Service，簡單電子郵件服務）** 是 AWS 的寄信服務。原文的描述很簡短：它提供 **SMTP 端點**，讓你的應用程式可以直接串接來寄信。

- **SMTP（Simple Mail Transfer Protocol）**是寄送電子郵件的標準協定，幾乎所有程式語言和系統都支援。
- 除了 SMTP，SES 也可以透過 AWS 的 API（或 SDK）寄信。（補充）

### 生活比喻

SES 像一間「大量寄件的郵局」：

- 你把信交給郵局（SES），郵局負責送到對方信箱（Gmail、Outlook 等）。
- 郵局很在意「信譽」：如果你寄的信常常**退件**（地址不存在）或被收件人**檢舉為垃圾信**，郵局會限制甚至停止你寄信，因為這會害整間郵局被其他信箱服務當成垃圾信來源。

## 什麼時候用？

- 適合：
  - 網站或 App 的**交易型郵件**：註冊驗證、忘記密碼、訂單確認、出貨通知。
  - 系統通知信：例如監控告警（也常搭配 SNS）。
  - 行銷電子報（要特別注意收件人同意與退訂機制）。
  - （補充）SES 也可以**收信**，例如把寄到某個地址的信存進 S3 或觸發 Lambda 處理。
- 不適合 / 有更好的選擇：
  - 想要現成的電子報編輯器、名單管理介面：Mailchimp 等行銷工具比較方便（SES 偏向給工程師用）。（補充）
  - 只是要寄少量通知給自己：用 **SNS** 的電子郵件訂閱更簡單。（補充）
  - 公司員工日常收發信：那是 Gmail / Outlook 這類信箱服務，SES 不是信箱。（補充）

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| SMTP | 簡單郵件傳輸協定 | 寄電子郵件的標準方式 |
| SMTP Endpoint | SMTP 端點 | SES 接收你寄件請求的伺服器位址 |
| SMTP Credentials | SMTP 憑證 | 用 SMTP 寄信時要用的帳號密碼，**和 AWS API 金鑰不同** |
| Bounce | 退信 | 信寄不到（例如地址不存在）而被退回 |
| Complaint | 客訴（垃圾信檢舉） | 收件人按下「這是垃圾信」 |
| Sandbox | 沙箱模式 | 新帳號的預設限制模式，只能寄給已驗證的地址（補充） |
| Verified Identity | 已驗證身分 | 你證明自己擁有的寄件網域或電子郵件地址（補充） |
| DKIM / SPF / DMARC | 寄件者驗證機制 | 證明信真的是你寄的、避免被當成偽造信的 DNS 設定（補充） |
| SMTP Relay | SMTP 中繼 | 幫你轉送郵件的中間伺服器 |
| NAT Gateway | NAT 閘道 | 讓私有子網路的主機能連到網際網路的設備 |

## 實用技巧

- **及早處理退信**：一定要盡早做好退信處理。如果 SES 發現你的[退信太多](http://docs.aws.amazon.com/ses/latest/DeveloperGuide/best-practices-bounces-complaints.html)，可能會**停止你的寄信權限**。
  - （補充）常見做法：設定 SES 把退信和客訴通知送到 SNS，再由程式自動把有問題的地址從名單移除。
- **SMTP 憑證不是 AWS API 金鑰**：很多開發者會把 [SES 憑證](https://docs.aws.amazon.com/ses/latest/DeveloperGuide/using-credentials.html)和 AWS API 金鑰搞混。用 SMTP 寄信時，要使用專門產生的 [SMTP 憑證](https://docs.aws.amazon.com/ses/latest/DeveloperGuide/smtp-credentials.html)。
- （補充）**先驗證網域並設定 DKIM**：用自己的網域寄信，並設定 DKIM、SPF、DMARC，能大幅降低被當成垃圾信的機率。
- （補充）**新帳號要申請脫離沙箱**：新帳號預設在沙箱模式，只能寄給已驗證的地址，而且有寄送量限制。要正式寄給一般使用者，需要向 AWS 申請「正式環境存取（production access）」。
- （補充）**密碼不要寫進程式碼**：SMTP 憑證屬於機密資訊，應該放在環境變數或 AWS Secrets Manager 之類的地方。

## 常見陷阱與限制

- 🔸 **SES 的 SMTP 端點在網際網路上**：如果你的程式在「連不到網際網路」的地方（例如私有子網路，而且路由表沒有 NAT 閘道），就連不到 SES。
  - 原文的解法：在**能連網的子網路**架一台 **SMTP 中繼主機**，讓程式把信寄到這台中繼主機，再由它[轉寄給 SES](http://docs.aws.amazon.com/ses/latest/DeveloperGuide/send-email-smtp-existing-server.html)。
  - ⚠️ 如果你用的是**代理伺服器（proxy）**而不是 NAT，要先確認你的代理服務**支援 SMTP**。
  - 這個問題現在有更簡單的解法，見「這幾年的變化」。
- （補充）⚠️ **退信率、客訴率太高會被暫停**：這是 SES 最常見的出事原因。不要寄給買來的名單或很久沒用的舊名單。
- （補充）🔸 **有些網路環境會擋 25 號連接埠**：包括 EC2 預設會限制 25 號連接埠的對外流量，連 SES SMTP 時可改用 587 或 465 等連接埠（請以官方文件為準）。

## 這幾年的變化

- **私有子網路可以直接連 SES**：原文說私有子網路要架 SMTP 中繼主機。現在 SES 的 SMTP 介面支援 **VPC 端點（VPC Endpoint / PrivateLink）**，私有子網路裡的程式可以不經網際網路直接連到 SES（請以官方文件確認支援的區域與介面）。
- **SMTP 憑證的產生方式更新**：SMTP 憑證是從 IAM 使用者衍生出來的。AWS 已更新產生演算法，舊方式產生的 SMTP 憑證在部分區域無法使用，舊憑證可能需要重新產生（請以官方文件為準）。
- **SES API v2**：AWS 推出了新版的 SES API（v2），新的功能多半只在 v2 提供。
- **寄送品質工具**：新增了如 **Virtual Deliverability Manager**（2022 年推出）等工具，幫你分析送達率與信譽問題。
- **Mail Manager**：2024 年推出，用來管理收信、轉寄、封存等郵件流程。
- **各大信箱的新規定**：2024 年起，Gmail 和 Yahoo 對大量寄件者有更嚴格的要求，例如必須設定 SPF、DKIM、DMARC，行銷信要提供「一鍵退訂」，並控制垃圾信檢舉率。用 SES 寄大量郵件時一定要符合這些規定。
- **價格與免費額度**：原文沒寫價格。SES 的價格與免費額度這幾年有調整過，請以[官方價目表](https://aws.amazon.com/ses/pricing/)為準。

## 小測驗

<details>
<summary>Q1. 程式用 SMTP 透過 SES 寄信時，帳號密碼應該填 AWS 的 Access Key 嗎？</summary>

不是。要填 **SMTP 憑證**，這是專門為 SMTP 寄信產生的帳號密碼，和一般的 AWS API 金鑰不同。這是很多開發者常搞混的地方。

</details>

<details>
<summary>Q2. 為什麼原文說「要及早處理退信」？</summary>

因為 SES 很重視寄件信譽。如果退信（地址不存在等）太多，SES 可能會限制或停止你的寄信權限。應該自動把退信的地址從名單中移除。

</details>

<details>
<summary>Q3. 你的程式放在沒有 NAT 閘道的私有子網路，寄不出信。原文提出什麼解法？現在還有什麼選擇？</summary>

原文的解法：在能連網的子網路架一台 SMTP 中繼主機，程式把信寄給它，再由它轉寄給 SES。現在也可以建立 SES 的 **VPC 端點**，讓私有子網路直接連到 SES，不必經過網際網路。

</details>

## 延伸閱讀

- [原文英文段落：SES](https://github.com/open-guides/og-aws#ses)
- [SES 開發者指南：退信與客訴最佳實務（官方）](http://docs.aws.amazon.com/ses/latest/DeveloperGuide/best-practices-bounces-complaints.html)
- [SES SMTP 憑證說明（官方）](https://docs.aws.amazon.com/ses/latest/DeveloperGuide/smtp-credentials.html)
- [SES 常見問題（官方）](https://aws.amazon.com/ses/faqs/)
