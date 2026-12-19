# Direct Connect：從你家機房直通 AWS 的專線

> **一句話：** Direct Connect 是一條從你公司（或機房）拉到 AWS 的「私人專線」，不走一般網際網路，速度更穩定。

## 這是什麼？

一般情況下，你的公司要連到 AWS，是透過網際網路（就像大家一起擠公路）。網路塞車時，速度就會忽快忽慢。

**Direct Connect** 則是幫你在公司和 AWS 之間「蓋一條專用道路」：

- 只有你的車可以走，不跟別人搶。
- 速度和延遲比較穩定、可以預期。
- 資料不經過公開網際網路（但要注意：專線本身「預設不加密」，見下方）。

生活比喻：網際網路像公車，便宜、到處都能搭，但尖峰時段很擠；Direct Connect 像包下一台專屬接駁車，比較貴、要事先安排，但每次都很穩定準時。

實際上，這條專線是接到 AWS 指定的「Direct Connect 機房據點（location）」，再進到 AWS 的網路。如果你的機房業者剛好是 AWS 的合作夥伴，設定會簡單很多。

## 什麼時候用？

- 適合：
  - 公司有自己的機房或辦公室網路，要長期、大量地跟 AWS 交換資料。
  - 需要穩定、可預期的網路效能（原文說每條連線 **1 Gbps** 或 **10 Gbps**）。
  - 把公司內部網路和 AWS 的 VPC「接在一起」，變成像同一個內部網路。
  - 例：讓 EC2 主機也能使用公司內部的帳號驗證系統（LDAP、Kerberos）。
  - 例：有些服務因為法規、金融規定或舊系統的原因必須留在 AWS 以外，但又要讓 VPC 裡的程式能呼叫它。
- 不適合 / 有更好的選擇：
  - 個人學習、小型專案：完全用不到，一般網際網路就夠了。
  - 只是想讓公司和 AWS 安全互連、流量不大：用 **Site-to-Site VPN**（透過網際網路的加密通道）比較便宜、幾分鐘就能建好。（補充）
  - 急著要用：申請實體專線通常需要數週以上的時間。（補充）

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Direct Connect (DX) | 專線連線 | 從你的網路到 AWS 的私人實體線路 |
| Colocation / Data Center | 主機代管機房 / 資料中心 | 放你公司伺服器的機房 |
| Direct Connect Location | Direct Connect 據點 | AWS 和合作機房接線的地方，你的線要拉到這裡 |
| Partner | 合作夥伴 | 已經跟 AWS 接好線的電信或機房業者，透過他們申請比較快 |
| Dedicated Connection | 專屬連線 | 整條實體線路是你獨享的 |
| Hosted Connection | 託管連線 | 由合作夥伴分一段頻寬給你，可選較小的速度（補充） |
| Virtual Interface (VIF) | 虛擬介面 | 在專線上切出的「邏輯通道」，例如一條通往 VPC、一條通往 S3 等公開服務（補充） |
| VPC | 虛擬私有雲 | 你在 AWS 上的私人網路 |
| Peering | 對接 / 互連 | 把兩個網路接起來，讓彼此可以互相連線 |
| Site-to-Site VPN | 站對站 VPN | 透過網際網路建立的加密通道，Direct Connect 的便宜替代或備援方案 |

## 實用技巧

- **找合作夥伴會快很多**：如果你的機房和 AWS 有[合作關係](https://aws.amazon.com/directconnect/partners/)，申請和設定流程會簡化很多。
- **要「穩定」就用它**：Direct Connect 的主要價值是**一致、可預期的網路效能**（原文：每條連線 1 Gbps 或 10 Gbps）。
- **讓公司網路和 VPC 互通**：可以把主機代管機房、公司網路或實體資料中心，跟一個或多個 VPC 接在一起。原文舉的例子：
  - 把公司的 LDAP 或 Kerberos（帳號驗證系統）延伸到 VPC 裡的 EC2 主機。
  - 因財務、法規或舊系統原因不能搬上 AWS 的服務，可以讓 VPC 裡的程式直接呼叫。
- （補充）**一條線不夠保險**：重要系統建議至少拉兩條專線（最好在不同據點），或用 Site-to-Site VPN 當備援。單一條專線斷了，整個連線就斷了。

## 常見陷阱與限制

原文沒有這部分，以下為補充重點：

- ⚠️ （補充）**專線預設不加密**：「私人線路」不等於「加密」。如果資料很敏感，可以在專線上再跑 VPN，或使用支援的加密方式（例如 MACsec，限特定速度與據點，請以官方文件為準）。
- 🔸 （補充）**建置時間長**：實體線路需要機房、電信業者配合，從申請到能用常常要數週甚至更久，不適合臨時需求。
- 🔸 （補充）**費用不只一種**：除了 AWS 的連接埠時數費和資料傳出費，還有機房、電信業者的線路費用，要一起估算。

## 這幾年的變化

- **速度選擇變多**：原文說每條連線是 1 Gbps 或 10 Gbps。現在專屬連線還有 **100 Gbps** 等更高速的選項；透過合作夥伴的託管連線則可以選較小的頻寬（例如幾十、幾百 Mbps）。實際可選速度與據點請以 AWS 官方文件為準。
- **Direct Connect Gateway**：原文時代，一條專線大多對應同一個區域的 VPC。後來推出的 Direct Connect Gateway，讓一條專線可以連到多個區域的多個 VPC。
- **搭配 Transit Gateway**：現在常見架構是 Direct Connect 接 Transit Gateway（中央路由器），再由它連到很多個 VPC，管理比較簡單。
- **MACsec 加密**：部分高速專屬連線支援 MACsec 加密（2021 年起陸續推出），補上「專線不加密」的缺口。
- **SiteLink**：可以讓你在不同地點的辦公室，透過 AWS 的骨幹網路互相連線，不必經過 AWS 區域（2021 年推出）。

## 小測驗

<details>
<summary>Q1. Direct Connect 跟一般透過網際網路連到 AWS 相比，最主要的好處是什麼？</summary>

網路效能**穩定、可預期**。因為是專用線路，不跟網際網路上其他流量搶頻寬，速度和延遲比較一致。

</details>

<details>
<summary>Q2. 「用了 Direct Connect，資料就一定是加密的」這句話對嗎？</summary>

不對。Direct Connect 是私人線路，不經過公開網際網路，但**預設並不加密**。若資料敏感，要另外在上面跑 VPN 或使用支援的加密方式（例如 MACsec）。

</details>

<details>
<summary>Q3. 一家小公司只是偶爾要從辦公室安全地連到 AWS 上的幾台主機，流量不大，比較適合用什麼？</summary>

比較適合用 **Site-to-Site VPN**。它透過網際網路建立加密通道，便宜、建置快。Direct Connect 適合大量、長期、需要穩定效能的情境，而且申請要花比較長的時間。

</details>

## 延伸閱讀

- [原文英文段落：DirectConnect](https://github.com/open-guides/og-aws#directconnect)
- [Direct Connect 使用者指南（官方）](http://docs.aws.amazon.com/directconnect/latest/UserGuide/)
- [Direct Connect 常見問題（官方）](https://aws.amazon.com/directconnect/faqs/)
- [Direct Connect 合作夥伴（官方）](https://aws.amazon.com/directconnect/partners/)
