# Elastic IP：可以帶著走的固定公有 IP

> **一句話：** Elastic IP（彈性 IP）是你向 AWS「租」來的固定公有 IPv4 位址，可以綁在 EC2 上，機器換了也能把同一個 IP 轉過去。

## 這是什麼？

一般 EC2 開機時拿到的公有 IP 是臨時的，停機再開機就可能換成另一個。Elastic IP 則是「登記在你帳號名下」的固定 IP，只要你不釋放（release），它就一直是你的，可以隨時綁到某台 EC2（或網路介面）上，也可以改綁到另一台。

**生活比喻：** 一般的公有 IP 像是飯店房間號碼，每次入住都不一樣；Elastic IP 像是你自己申請的「市話號碼」，搬家（換機器）時可以把號碼一起帶走，朋友打同一支電話還是找得到你。不過這支號碼是要月租費的。

## 什麼時候用？

- 適合：
  - 客戶或合作廠商要求「固定 IP」才能加進防火牆白名單。
  - 你的服務需要一個不會變的對外 IP（例如對外連線的 NAT Gateway、NLB 的固定入口）。
  - 練習時只有一台 EC2，又不想每次重開機 IP 都變。
- 不適合 / 有更好的選擇：
  - **大多數網站應該用負載平衡器，而不是 Elastic IP：** 原文明確建議優先使用負載平衡器（理由見下面技巧）。
  - 只是想用好記的名字連到伺服器 → 用 DNS（Route 53）網域名稱，不一定需要固定 IP。
  - 新的網路設計 → 可以評估改用 IPv6（不用付公有 IPv4 費用）。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| Elastic IP (EIP) | 彈性 IP | 帳號名下的固定公有 IPv4 位址 |
| Public IP | 公有 IP | 網際網路上看得到的 IP |
| Allocate | 配置 | 向 AWS 申請一個 Elastic IP |
| Associate | 關聯 / 綁定 | 把 Elastic IP 綁到某台 EC2 或網路介面 |
| Release | 釋放 | 把 Elastic IP 還給 AWS，之後就不是你的了 |
| CIDR block | CIDR 區塊 | 一段連續的 IP 範圍，例如 `203.0.113.0/24` |
| BYOIP | 自帶 IP | Bring Your Own IP，把自己公司擁有的 IP 範圍搬進 AWS 使用 |
| Route 53 alias | Route 53 別名紀錄 | 讓網域直接指向 AWS 資源（如負載平衡器），不用寫死 IP |

## 實用技巧

- **優先用負載平衡器，而不是 Elastic IP：** 單台機器時，很多人會綁一個 Elastic IP、設個 DNS 名稱就上線了。但大多數情況，原文建議改用負載平衡器（本站有專章）：
  - 在負載平衡器加減機器很容易，而且比把 Elastic IP 改綁到別台機器更快。
  - DNS 指向負載平衡器比指向手動管理的 IP 方便；還可以用 Route 53 別名紀錄，更好改、更好管理。
  - 但有些情況真的需要固定 IP（例如客戶要求），這時才用 Elastic IP。
- **數量上限：** 原文說每個帳號預設只能有 5 個 Elastic IP（正確說法是**每個區域** 5 個），可以[申請提高](https://console.aws.amazon.com/support/home#/case/create?issueType=service-limit-increase&limitType=service-code-elastic-ips-ec2-classic)（現在可透過 Service Quotas 申請）。
- **原文的收費說明（已過時）：** 原文說 Elastic IP 綁在運作中的資源上時[不額外收費](https://aws.amazon.com/ec2/pricing/on-demand/#Elastic_IP_Addresses)，閒置沒綁時才會收一點小時費，目的是防止有人囤積 IP。**這在 2024 年已經改變，請看下方「這幾年的變化」。**

## 常見陷阱與限制

- 🔸 **沒辦法指定拿一段連續 IP：** 官方[沒有辦法](https://forums.aws.amazon.com/thread.jspa?threadID=171550)保證你一次配置到連續的一段 IP（有時客戶希望你給一整段 IP 範圍讓他加白名單）。一次配置多個時，可能剛好有幾個在同一段，但純屬運氣。如果這很重要，可以考慮[自帶 IP（BYOIP）](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-byoip.html)，但流程比較複雜。
- 🔸 **非官方的做法：** 原文提到，如果你有企業級支援（Enterprise Support），可以附上業務理由，請客戶經理試著幫你配置一段連續 IP。這只是「盡力而為」，原文說要有被拒絕的心理準備。
- ⚠️ **練習完記得釋放：** （補充）不用的 Elastic IP 要「釋放」而不只是「解除綁定」，否則會一直被收費。
- ⚠️ **釋放後就拿不回來：** （補充）IP 一旦釋放，通常就會被分配給別人，不保證能拿回同一個。正式環境在用的 IP 要小心不要誤刪。

## 這幾年的變化

- ⚠️ **公有 IPv4 位址全面收費（2024 年 2 月 1 日起）：** 原文說「有在使用的 Elastic IP 不額外收費」，現在已經不是這樣。自 2024 年 2 月 1 日起，AWS 對**所有**公有 IPv4 位址按小時收費，不論是否綁定在運作中的資源上，也不論是 Elastic IP 還是 EC2 自動分配的公有 IP。公告的價格是每個 IP 每小時 0.005 美元（約每月 3.6 美元），實際價格請以 AWS 官方價格頁為準。這表示：
  - 閒置的 Elastic IP、EC2 自動配的公有 IP、對外的負載平衡器、NAT Gateway 的 IP，都會產生費用。
  - 可以用 Amazon VPC IP Address Manager（IPAM）或帳單報表查看你有多少公有 IPv4 在收費。
  - 能用 IPv6 或私有網路的地方，可以減少公有 IPv4 的使用量來省錢。
- **EC2-Classic 已退役：** 原文的申請連結裡出現的 EC2-Classic 已在 2023 年退役，現在 Elastic IP 都屬於 VPC。
- **限制按區域計算：** 預設上限是每個區域 5 個，可透過 Service Quotas 申請提高。

## 小測驗

<details>
<summary>Q1. 原文說「Elastic IP 綁在運作中的機器上就不收費」，現在還是這樣嗎？</summary>

不是。從 2024 年 2 月 1 日起，AWS 對所有公有 IPv4 位址按小時收費，包含正在使用中的 Elastic IP。所以不用的 IP 要釋放，能用 IPv6 或私有網路的地方也可以考慮。

</details>

<details>
<summary>Q2. 我的網站有兩台伺服器，要讓使用者用網域連進來，應該各綁一個 Elastic IP 嗎？</summary>

通常不建議。比較好的做法是在前面放一個負載平衡器，再用 Route 53 別名紀錄讓網域指向負載平衡器。這樣加減機器很容易，也不用手動管理 IP。

</details>

<details>
<summary>Q3. 客戶要求我們給一整段連續的 IP 範圍讓他加白名單，Elastic IP 做得到嗎？</summary>

官方沒有辦法保證配置到連續的 IP 範圍。如果一定需要，可以考慮把自己擁有的 IP 範圍帶進 AWS（BYOIP），或改用少數幾個固定 IP（例如 NLB 綁 Elastic IP）讓客戶個別加入白名單。

</details>

## 延伸閱讀

- [原文英文段落：Elastic IPs](https://github.com/open-guides/og-aws#elastic-ips)
- [Elastic IP 位址官方文件](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/elastic-ip-addresses-eip.html)
- [VPC 價格（含公有 IPv4 位址費用）](https://aws.amazon.com/vpc/pricing/)
- [自帶 IP（BYOIP）說明](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-byoip.html)
