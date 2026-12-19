# AMI：EC2 的開機映像檔

> **一句話：** AMI（Amazon Machine Image）是開 EC2 時用的「系統範本」，裡面裝好了作業系統和軟體，用它可以快速複製出一模一樣的伺服器。

## 這是什麼？

**AMI** 是「不可修改（immutable）」的映像檔，用來開出預先設定好的 EC2 執行個體。

**生活比喻：** AMI 像「餅乾模具」或「電腦還原光碟」。

- 用同一個模具，可以壓出無數片形狀一樣的餅乾（EC2 機器）。
- 模具本身不會變。想改形狀，就要做一個新模具（建立新 AMI）。
- 你可以用別人做好的模具（公開 AMI、官方 AMI），也可以自己做（自訂 AMI）。

### AMI 的來源

- **公開 AMI**：可以免費使用（共享／社群 AMI），或在 [**AWS Marketplace**](http://aws.amazon.com/marketplace) 買賣（例如預裝好商業軟體的 AMI）。
- **私人 AMI**：只有你（或你分享的帳號）看得到。
- **作業系統官方 AMI**：很多作業系統廠商都有發布基礎 AMI。例如 Ubuntu 可用 [Ubuntu AMI Finder](https://cloud-images.ubuntu.com/locator/ec2/) 查詢；AWS 也有自家的 [Amazon Linux AMI](https://aws.amazon.com/amazon-linux-ami/)。

## 什麼時候用？

- 適合：**每次開 EC2 都會用到**，你一定要選一個 AMI。
- 適合：把「裝好軟體、設定好」的機器存成自訂 AMI，之後要多開幾台一模一樣的機器時直接用。
- 適合：搭配 Auto Scaling，讓新機器開機就能馬上工作。
- 不適合 / 有更好的選擇：
  - 需要頻繁更新應用程式版本時，每次都重做 AMI 會很累。可以考慮只把基礎環境做進 AMI，應用程式在開機時再安裝，或改用容器（Docker）。
  - 只是想備份單一顆硬碟資料時，用 EBS 快照就好。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| AMI | 機器映像檔 | 開 EC2 用的系統範本 |
| Public / Private AMI | 公開／私人 AMI | 所有人可用，或只有自己可用 |
| AWS Marketplace | AWS 市集 | 買賣 AMI 和軟體的商店 |
| EBS-backed | EBS 支援 | 根磁碟是 EBS 的 AMI，開機快、可停機 |
| Instance store-backed | 執行個體儲存支援 | 根磁碟是本機暫存碟的 AMI，舊式做法 |
| Snapshot | 快照 | 硬碟某一刻的備份，自訂 AMI 就是用快照做的 |
| AMI Copy | AMI 複製 | 把 AMI 複製到其他區域 |
| Bake | 烘焙 | 把軟體和設定預先「做進」AMI 裡 |
| Packer | Packer | 自動建立 AMI 的開源工具 |
| cloud-init | cloud-init | Linux 機器第一次開機時自動做設定的程式 |
| Tag | 標籤 | 貼在資源上的標記，例如版本號 |

## 實用技巧

- **AMI 要和你的部署方式相符**：AMI 依下列條件分別建立，選用或製作時要對上：
  - 根磁碟是 EBS 還是執行個體儲存
  - [虛擬化類型](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/virtualization_types.html)：PV 或 HVM
  - 架構：32 位元（`i386`）或 64 位元（`amd64`）
- **現代標準組合**：**64 位元 + EBS 支援 + HVM**。
- **自己做 AMI**：把一台改好的 EC2 [拍快照做成 AMI](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/creating-an-ami-ebs.html)即可。
- **EBS 支援的 AMI 開機比較快**：映像資料直接在 EBS 裡，不用再從 S3 拉，所以[開機比執行個體儲存型快很多](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ComponentsAMIs.html#storage-for-the-root-device)。
- **AMI 是分區域的**：東京的 AMI 不能直接在新加坡用。要在當地區域找 AMI，或用 [AMI Copy](https://aws.amazon.com/about-aws/whats-new/2013/03/12/announcing-ami-copy-for-amazon-ec2/) 複製過去。同一個作業系統在不同區域的 AMI ID 也不同。
- **用標籤管理版本**：[替 AMI 加標籤](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/Using_Tags.html)，標記版本和用途，方便管理生命週期（哪些該淘汰）。
- **要「烘焙」多少進 AMI？** 這是取捨：
  - **烘得少**（例如只裝設定管理工具，開機後再下載安裝所有軟體）：AMI 數量少、不常要更新；但開機後要等比較久才能用，而且開機時安裝失敗的機會較高。
  - **烘得中等**（預裝常用軟體，開機時再載入設定）：開機較快、出錯機會少；但需要一套可靠的 AMI 製作流程。
  - **烘得多**（全部軟體甚至環境設定都裝好）：開機最快、幾乎不會出錯；但每次更新軟體或設定都要重做 AMI，製作流程更複雜。
- **怎麼選？** 取決於你需要多快擴充容量，以及團隊和產品的成熟度：
  - 開機越快，自動擴展時需要預留的備用容量越少，也越能應付突發流量。所以**用 Auto Scaling 的服務，建議多烘一點進 AMI，並用 EBS 支援型**。
  - 系統變大後，常見做法是「分層製作」：一個不常更新的「共用基礎 AMI」，再加上常常更新的「服務專用 AMI」（裝各自的應用程式）。
- 更多 AMI 製作策略可參考 [Netflix 的分享](http://techblog.netflix.com/2013/03/ami-creation-with-aminator.html)。
- **用 [Packer](https://packer.io/) 自動化**：用程式設定檔描述 AMI 內容，自動建立，避免手動操作出錯。
- **Red Hat 授權搬家**：如果你已經有 Red Hat（RHEL）的地端訂閱，可以透過 Red Hat 的 [Cloud Access 計畫](https://www.redhat.com/en/technologies/cloud-computing/cloud-access)把部分訂閱移到 AWS，避免重複付 RHEL 授權費。

## 常見陷阱與限制

- 🔸 **Amazon Linux 套件版本不固定**：原文時代的 Amazon Linux（第一代）[預設](https://aws.amazon.com/amazon-linux-ami/faqs/#lock)會指向套件庫的最新版本，所以未來更新時可能裝到「有破壞性變更」的新版本。
  - 如果你在做 AMI 時就把更新裝好，問題會在「做 AMI」那一步被發現，而不是在正式機器上。
  - Amazon Linux 有「啟動時鎖定（lock on launch）」功能，可以把機器鎖在某個主要版本的套件庫，減少意外，但也就不會自動拿到新套件。搭配「由你決定何時升級 AMI」的流程，可以更好地控制更新時機。
- 🔸 **cloud-init 可能蓋掉你的設定**：你手動或用 Packer、Ansible 改了某些系統設定（例如 sshd）後做成 AMI，新機器第一次開機時，**cloud-init 可能把你的修改又覆蓋回預設值**。
  - cloud-init 的設定檔通常在 `/etc/cloud/` 底下（各發行版的檔案不同）。自製 AMI 前要仔細檢查。
  - 這屬於進階設定，修改前請先在測試環境試過。完整說明見 [cloud-init 官方文件](https://cloudinit.readthedocs.io/en/latest/)。
- 🔸 **（補充）AMI 和快照會一直收費**：AMI 背後的 EBS 快照會收儲存費。不用的舊 AMI 要「取消註冊（deregister）」並刪除對應的快照，否則會一直付錢。

## 這幾年的變化

- **Amazon Linux 版本：** 原文談的是 Amazon Linux 第一代（已於 2023 年底結束支援）。現在新機器建議用 **Amazon Linux 2023**。它改用**版本化的套件庫**：預設會鎖定在 AMI 對應的版本，要升級時由你明確指定，比原文說的「lock on launch」更容易控制。
- **官方 AMI 製作服務：** 2019 年推出 **EC2 Image Builder**，可以在 AWS 上自動建立、測試、發布 AMI（也能做容器映像檔），不一定要自己架 Packer 流程。Packer 仍然很多人用。
- **AMI 生命週期管理：** 現在可以設定 **AMI 淘汰日期（deprecation）**，讓舊 AMI 不再出現在搜尋中；**資源回收筒（Recycle Bin）** 可以救回誤刪的 AMI 和快照；**Data Lifecycle Manager** 可以自動建立和清理 AMI。
- **封鎖公開分享：** 2023 年推出「封鎖 AMI 公開存取」設定，防止不小心把私人 AMI 公開給全世界。新帳號是否預設開啟，請以官方文件為準。
- **找最新官方 AMI：** 現在可以用 **Systems Manager 參數存放區（Parameter Store）的公開參數**查到各區域最新的 Amazon Linux、Windows 等 AMI ID，不必手動查表。
- **PV 和 32 位元：** 已基本淘汰，現在建立的 AMI 都是 64 位元 HVM。另外多了 **ARM64（Graviton）** 架構的 AMI，選 AMI 時要注意 x86_64 和 arm64 的差別。

## 小測驗

<details>
<summary>Q1. 你在東京區域做了一個自訂 AMI，想在新加坡區域用它開機器，可以直接用嗎？</summary>

不行。AMI 是分區域的，必須先用 AMI Copy 把它複製到新加坡區域，複製後會有新的 AMI ID。

</details>

<details>
<summary>Q2. 一個需要在流量暴增時「幾十秒內就能加機器」的服務，AMI 應該烘得多還是烘得少？</summary>

烘得多。把軟體預先裝進 AMI、並使用 EBS 支援型，開機後很快就能上線，自動擴展才跟得上突發流量。代價是每次更新軟體都要重做 AMI，所以要有自動化流程（例如 Packer 或 EC2 Image Builder）。

</details>

<details>
<summary>Q3. 你改好 sshd 設定做成 AMI，開新機器後設定卻變回預設值，可能是什麼原因？</summary>

很可能是 cloud-init 在第一次開機時覆蓋了設定。要檢查 `/etc/cloud/` 下的設定檔，調整 cloud-init 對應的選項，並在測試環境先驗證。

</details>

## 延伸閱讀

- [原文英文段落：AMIs](https://github.com/open-guides/og-aws#amis)
- [Amazon Machine Images (AMI) 官方說明](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/AMIs.html)
- [從 EBS 支援的執行個體建立 AMI](http://docs.aws.amazon.com/AWSEC2/latest/UserGuide/creating-an-ami-ebs.html)
- [EC2 Image Builder](https://aws.amazon.com/image-builder/)
