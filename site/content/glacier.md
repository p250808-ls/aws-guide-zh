# Glacier：超便宜但取件很慢的冷凍倉庫（現為 S3 Glacier 儲存類別）

> **一句話：** Glacier 是專門存「幾乎不會再拿出來看」資料的低價封存服務，價格比一般 S3 便宜很多，但取回資料可能要等好幾個小時。

## 這是什麼？

Glacier 是比 S3 更便宜的儲存選擇，適合很少存取的資料，例如封存檔、法規要求保存的紀錄、舊的備份。代價是：要把資料拿回來時，通常要等好幾個小時（原文說一般是 [3–5 小時](https://aws.amazon.com/glacier/faqs/#dataretrievals)）。

**生活比喻：** S3 像家裡的書櫃，想拿書隨手就有；Glacier 像是郊外的「冷凍倉儲」，租金超便宜，但要拿東西得先打電話預約，倉儲人員幾個小時後才把箱子送出來。而且每存、每取一箱都要收手續費，所以最好把小東西先裝箱再送去。

幾個重點：

- AWS [從未公開](https://en.wikipedia.org/wiki/Amazon_Glacier#Storage) Glacier 用的是什麼儲存媒體，可能是低轉速硬碟，甚至是磁帶。
- 更便宜的一層叫 **Glacier Deep Archive（深度封存）**，[原文說](https://aws.amazon.com/blogs/aws/new-amazon-s3-storage-class-glacier-deep-archive/)取回約要 12 小時，但價格大約每 PB 每月一千美元左右。
- **名稱提醒：** 原文寫的是獨立服務「Amazon Glacier」（用「保管庫 vault」存資料）。現在一般人使用的是 **S3 的 Glacier 儲存類別**：資料還是放在 S3 儲存貯體（bucket）裡，只是把物件的「儲存類別」設成 Glacier，或用生命週期規則自動轉過去。詳見「這幾年的變化」。

## 什麼時候用？

- 適合：
  - 法規或公司規定要保存好幾年、但幾乎不會查閱的資料（例如帳務紀錄、醫療影像封存）。
  - 長期備份的「最後一道防線」。
  - 已結案的專案素材、舊的記錄檔。
- 不適合 / 有更好的選擇：
  - 經常需要讀取的資料 → 用 S3 Standard。
  - 偶爾才讀、但讀的時候要馬上拿到 → 用 S3 Standard-IA，或 S3 Glacier Instant Retrieval（毫秒取回）。
  - 不知道存取頻率 → 用 S3 Intelligent-Tiering，讓 AWS 自動幫你搬。
  - 大量很小的檔案 → 每個檔案都有固定成本和額外空間，先打包壓縮再放進來，否則可能反而更貴。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Archive | 封存 / 封存檔 | 長期保存、很少取用的資料 |
| Storage class | 儲存類別 | S3 物件的「存放等級」，決定價格與取用速度 |
| Retrieval | 取回 | 把封存的資料「解凍」出來，才能下載 |
| Retrieval tier | 取回速度等級 | Expedited（加急）、Standard（標準）、Bulk（大量）三種，越快越貴 |
| Vault | 保管庫 | 舊版獨立 Glacier 服務存放封存檔的地方 |
| Lifecycle rule | 生命週期規則 | 設定「放幾天後自動轉成較便宜的儲存類別」 |
| Deep Archive | 深度封存 | 最便宜、取回最慢的一層 |
| Break-even point | 損益平衡點 | 搬過去的手續費被省下的儲存費賺回來的時間點 |

## 實用技巧

- **資料量超大時可以「寄硬碟」：** 原文提到可以把資料存在 USB 或 eSATA 硬碟，實體[寄給 Amazon](https://aws.amazon.com/blogs/aws/send-us-that-data/)，由他們匯入 Glacier。現在這類實體搬運服務改由 AWS Snow 系列處理，但產品線近年有調整，請以官方文件為準。
- **先打包再上傳：** （由原文陷阱整理）大量小檔案請先用 zip、tar 等打包成大檔再封存，可以大幅降低請求費和額外空間成本。
- **用生命週期規則自動轉存：** （補充）在 S3 設定「物件建立 N 天後轉到 Glacier 類別」，就不用手動搬。
- **取回時選對速度：** （補充）不急的大量資料選便宜的 Bulk，急用才選 Expedited。

## 常見陷阱與限制

- 🔸 **取回非常慢：** 名字就叫 Glacier（冰河），取回資料慢得像冰河在移動，一般要 3–5 小時或更久。要先發出取回請求、等它準備好，才能下載。
- 🔸 **每個檔案都有固定成本：** 每次上傳（PUT）或下載（GET）都要付請求費，而且原文說每個檔案還有 32 KB 的額外儲存開銷。大量小檔案進出 Glacier 可能非常貴，**建議先打包成大檔再上傳**。
- 💸 **從 S3 轉存到 Glacier 也要錢：** 原文提到每 1,000 個轉存請求要 [0.05 美元](https://aws.amazon.com/s3/pricing/)（原文時代的價格）。如果你有大量的小物件，可能要[很久才能回本](https://alestic.com/2012/12/s3-glacier-costs/)（一次性的轉存費 vs. 每月省下的儲存費）。先算清楚再搬。
- ⚠️ **最短儲存期限：** （補充）Glacier 類別有最短計費天數（例如 Flexible Retrieval 90 天、Deep Archive 180 天），提早刪除還是要付滿這段時間的費用。確切天數請以 AWS 官方價格頁為準。

## 這幾年的變化

- **現在叫「S3 Glacier 儲存類別」，而且有三種：** 原文時代 Glacier 主要是獨立服務。現在 AWS 把它整合成 S3 的儲存類別，分成：
  - **S3 Glacier Instant Retrieval（即時取回，2021 推出）：** 存取時毫秒取回，適合一季才看一次、但要馬上拿到的資料。
  - **S3 Glacier Flexible Retrieval（彈性取回）：** 就是原本的「S3 Glacier」改名而來，取回從幾分鐘（加急）到數小時（標準約 3–5 小時，大量約 5–12 小時）。
  - **S3 Glacier Deep Archive（深度封存，2019 推出）：** 最便宜，取回通常在 12 小時內（大量取回可能到 48 小時）。
- **原本的獨立 Glacier（vault）服務不建議新用戶使用：** AWS 已宣布舊的獨立 Glacier 服務（現稱 Amazon Glacier，用 vault 那一套 API）不再開放給新客戶（約 2025 年底起），既有用戶仍可繼續使用。新專案請直接用 S3 的 Glacier 儲存類別。確切時程與條件請以 AWS 官方公告為準。
- **小物件不再預設轉存：** 原文提醒小物件轉存不划算。AWS 後來也調整了 S3 生命週期的預設行為：小於 128 KB 的物件預設不會被轉到其他儲存類別，以避免這種「越轉越貴」的情況。
- **價格持續調整：** 原文的 0.05 美元 / 1,000 請求、Deep Archive 約每 PB 每月一千美元等數字，都可能已經改變，請以 [S3 價格頁](https://aws.amazon.com/s3/pricing/) 為準。

## 小測驗

<details>
<summary>Q1. 我有一百萬個 5 KB 的小記錄檔要長期封存，直接一個一個丟到 Glacier 好嗎？</summary>

不好。每個檔案都有固定的請求費和額外的儲存開銷，一百萬個小檔案會讓成本暴增，甚至比不封存還貴。應該先把它們打包壓縮成少數幾個大檔，再放進 Glacier 類別。

</details>

<details>
<summary>Q2. 我的資料一年只看一兩次，但每次查都希望馬上拿到，應該選哪個儲存類別？</summary>

可以選 S3 Glacier Instant Retrieval。它的儲存價格接近封存等級，但取回是毫秒等級，不用等好幾個小時。如果可以接受等待，Flexible Retrieval 或 Deep Archive 更便宜。

</details>

<details>
<summary>Q3. 原文說的「Glacier」和現在說的「S3 Glacier Flexible Retrieval」有什麼關係？</summary>

S3 Glacier Flexible Retrieval 就是原本「S3 Glacier」儲存類別改名而來。現在 Glacier 主要以 S3 儲存類別的形式使用，資料放在 S3 儲存貯體裡；原本那套獨立的 vault 服務已不再開放給新客戶。

</details>

## 延伸閱讀

- [原文英文段落：Glacier](https://github.com/open-guides/og-aws#glacier)
- [S3 Glacier 儲存類別介紹](https://aws.amazon.com/s3/storage-classes/glacier/)
- [S3 儲存類別說明（官方使用者指南）](https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html)
- [S3 價格](https://aws.amazon.com/s3/pricing/)
