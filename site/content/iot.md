# IoT：讓各種裝置連上 AWS 雲端（AWS IoT Core 與 Greengrass）

> **一句話：** AWS IoT 是讓感測器、智慧家電、開發板這類「物聯網裝置」安全地和雲端互相傳訊息的平台。

## 這是什麼？

**物聯網（Internet of Things, IoT）** 指的是把各種「東西」接上網路：溫度感測器、智慧插座、工廠機器、手環、智慧音箱等。

**AWS IoT**（現在主要服務叫 **AWS IoT Core**）是一個平台，讓這些裝置或軟體應用程式可以和 AWS 雲端溝通。

### 生活比喻：大樓的廣播與信箱系統

想像一棟大樓裡有幾百個房間（裝置）：

- 大樓有一個**總機（Device Gateway，訊息代理）**，所有房間都透過它傳話。
- 傳話用的是「頻道」制：房間 A 對「3 樓溫度」這個頻道（**主題，Topic**）廣播，有訂閱這個頻道的人都會收到。這叫**發佈／訂閱（Pub/Sub）**。
- 每個房間要有**門禁卡（憑證）**才能用總機，卡片上也寫著它可以使用哪些頻道（**政策，Policy**）。
- 管理室有一本**住戶名冊（Registry）**，記錄每個房間的資料。
- 每個房間還有一張「狀態便條紙」（**裝置影子，Device Shadow**），記錄「冷氣現在是開的、溫度設 26 度」。就算房間暫時沒人（裝置離線），別人也能看便條紙、或在上面留下「請把溫度調到 24 度」，等房間回來時再照做。

### 裝置的類型

原文把和 IoT 服務互動的裝置粗分為：

- **只送出訊息**：例如 AWS IoT Button（一個按下去就送出訊息的按鈕）。
- **能送出、接收並處理訊息**：例如 **Raspberry Pi** 這類開發板（[快速入門](http://docs.aws.amazon.com/iot/latest/developerguide/iot-device-sdk-c.html)），或 Amazon Echo 這類 Alexa 智慧音箱（搭配 [Alexa Skills Kit](https://developer.amazon.com/alexa-skills-kit) 開發語音功能）。

AWS 提供了[主控台快速入門](http://docs.aws.amazon.com/iot/latest/developerguide/iot-gs.html)可以照著做。

## 什麼時候用？

- 適合：
  - 大量裝置要定期回傳資料到雲端（例如工廠感測器、農場溫濕度計）。
  - 要從雲端遠端控制裝置（例如手機 App 遠端開關冷氣）。
  - 裝置在網路不穩定的地方，需要在本地先處理（搭配 Greengrass）。
- 不適合 / 有更好的選擇：
  - 只有一兩台裝置、自己玩玩：可以用更簡單的方式（例如直接呼叫一個 API），不一定要用完整的 IoT 平台。（補充）
  - 已經大量使用其他雲端的 IoT 服務（例如 Azure IoT Hub）：要評估搬遷成本。
- **被綁住的程度**：原文指出，IoT 的綁定問題主要在裝置端：使用的**通訊協定**（例如 MQTT、AMQP）、**訊息格式**（例如 JSON 或十六進位）、以及**安全機制**（憑證）。裝置一旦出貨到客戶手上，要改就很困難。

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| IoT (Internet of Things) | 物聯網 | 把各種實體裝置接上網路 |
| Device / Thing | 裝置 / 物件 | 連上 AWS IoT 的設備或軟體 |
| Device Gateway / Message Broker | 裝置閘道 / 訊息代理 | 所有裝置傳訊息的「總機」 |
| Pub/Sub | 發佈 / 訂閱 | 傳送方對某個主題發訊息，訂閱該主題的人都收得到 |
| Topic | 主題 | 訊息的「頻道名稱」，例如 `home/livingroom/temp` |
| MQTT | MQTT 協定 | 物聯網最常用的輕量通訊協定，適合網路不穩、裝置效能低的情況 |
| QoS (Quality of Service) | 服務品質等級 | MQTT 中「保證送達」的等級：0、1、2 |
| Registry | 登錄檔（名冊） | 記錄所有裝置資料的地方 |
| Thing Type | 物件類型 | 一組可共用的裝置描述與設定範本 |
| Device Shadow | 裝置影子 | 用 JSON 文件記錄裝置的「目前狀態」和「期望狀態」 |
| Certificate | 憑證 | 裝置的「身分證」，用來證明自己是誰 |
| CA (Certificate Authority) | 憑證授權單位 | 發行憑證的單位，可以是 AWS 或你自己的 |
| Policy | 政策 | JSON 格式的授權規則，決定裝置能對哪些主題發佈或訂閱 |
| Rule | 規則 | 類似 SQL 的語法，篩選訊息並轉送到其他 AWS 服務 |
| Greengrass | Greengrass | 讓 AWS 的運算能力延伸到本地裝置的軟體 |

## IoT 的主要元件

原文整理了幾個核心元件：

- **IoT Things（物件）**：裝置在[名冊](http://docs.aws.amazon.com/iot/latest/developerguide/iot-thing-management.html)中的資料，可以用一份 JSON 文件記錄裝置狀態，這就是 [**裝置影子**](http://docs.aws.amazon.com/iot/latest/developerguide/iot-thing-shadows.html)。
  - 裝置的描述也可以存成 [**Thing Types（物件類型）**](http://docs.aws.amazon.com/iot/latest/developerguide/thing-types.html)，讓多台裝置共用同一套描述與設定，方便管理。
  - 🔸 注意：物件類型**建立後不能修改**，只能「標記為淘汰（deprecate）」。
- **IoT Certificates（憑證）**：負責**裝置身分驗證**。把一張唯一的憑證和一台裝置綁在一起（可以在主控台操作），並把憑證相關的金鑰放到實體裝置上。
  - 可以用 AWS 產生的憑證，也可以[註冊你自己的 CA](http://docs.aws.amazon.com/iot/latest/developerguide/device-certs-your-own.html)，自己發憑證再透過主控台或 CLI 綁到裝置上。參考：[Attach certificate to thing](http://docs.aws.amazon.com/iot/latest/developerguide/attach-cert-thing.html)
- **IoT Policies（政策）**：負責**授權**。政策是 JSON 檔，附加到一張或多張憑證上，決定這些裝置可以對哪些 MQTT 主題「發佈」和／或「訂閱」。參考：[Authorization](http://docs.aws.amazon.com/iot/latest/developerguide/authorization.html)
- **IoT Rules（規則）**：用類似 SQL 的語法，從裝置訊息中挑出需要的部分，再轉送到其他服務（例如存進 DynamoDB、觸發 Lambda）。參考：[IoT Rules](http://docs.aws.amazon.com/iot/latest/developerguide/iot-rules.html)

訊息的流向大致是：

1. 裝置用憑證連上裝置閘道（身分驗證）。
2. 政策檢查它能不能對某個主題發訊息（授權）。
3. 訊息發佈到主題，訂閱者收到訊息；裝置狀態也可更新到裝置影子。
4. 規則引擎篩選訊息，轉送到 Lambda、DynamoDB、Kinesis、S3 等服務。

官方的 [How AWS IoT Works](https://aws.amazon.com/iot/how-it-works/) 頁面有完整的流程圖。

## IoT Greengrass：把雲端能力帶到現場

**Greengrass** 是一套軟體，讓 AWS IoT 的能力延伸到「本地裝置」上。原文時代的重點：

- 可以**直接在本地裝置上執行 Lambda 函式**。
- 本地的 IoT 裝置之間可以**安全地互相溝通，不必經過雲端**。
- 內建本地的發佈／訂閱訊息管理器；**斷線時可以暫存訊息**，恢復連線後再和雲端同步，訊息不會遺失。
- 本地的 Lambda 可以由本地事件、雲端訊息或其他來源觸發。
- 提供本地網路內、以及本地與雲端之間的安全驗證和授權，也能透過網路**遠端更新（OTA）**本地的 Lambda 函式。
- Greengrass 核心軟體包含：訊息管理器、Lambda 執行環境、本地的裝置影子服務、以及管理部署設定的代理程式。
- **Greengrass 群組（Group）**：一組裝置設定、訂閱關係和 Lambda 函式的集合。群組裡的裝置不是「Greengrass 核心（Core）」，就是連到該核心的一般 IoT 裝置。
- Greengrass Core SDK 讓 Lambda 能發佈訊息、使用本地裝置影子、或呼叫其他部署的 Lambda。
- 🔸 原文提到：Greengrass Core SDK 只支援以 **QoS 0** 傳送 MQTT 訊息。

生活比喻：Greengrass 像在工廠裡設一個「現場主管」。平常大部分決策現場就能處理，不必每件事都打電話問總公司（雲端）；電話不通時，主管先把事情記下來，等恢復通訊再一起回報。

## 實用技巧

- **用按鈕入門**：原文建議可以用 [**AWS IoT Button**](https://aws.amazon.com/iot/button/) 開始玩：在 IoT 主控台點「connect AWS IoT button」，會帶你到 Lambda 主控台，輸入按鈕序號後就能綁定一個 Lambda 函式。（IoT Button 現已停產，見「這幾年的變化」。）
- **先搞清楚連線與協定**：要先了解你要接的裝置細節：怎麼保護連線、用什麼通訊協定等。各家雲端對 MQTT、AMQP、XMPP 等協定的支援差很多。AWS IoT 支援**加密的 MQTT**、**WebSockets** 和 **HTTPS**。
- **裝置安全是重點**：透過憑證來保護裝置，是這個領域的關鍵差異。2016 年 8 月 AWS 推出了[即時註冊（Just-in-Time Registration）](https://aws.amazon.com/blogs/iot/just-in-time-registration-of-device-certificates-on-aws-iot/)，裝置第一次連線時才自動註冊憑證，適合大量出貨的裝置。
- **搭配其他服務**：常見搭配 Lambda、Kinesis、DynamoDB，但不是必須。原文附了一個參考架構的[影片](https://www.youtube.com/watch?v=0Izh6ySpwb8/)。
- **測試工具**：
  - 入門可以用 IoT 主控台內建的**MQTT 測試用戶端**，直接對主題發送和接收訊息。
  - 在本機測試 MQTT 時，可以用開源的 [Mosquitto](https://mosquitto.org/download/) 當作本地訊息代理，搭配裝置或模擬器測試。
  - 想測試大量裝置的訊息負載，可以用 [MQTT 負載模擬器](https://github.com/awslabs/aws-iot-mqtt-load-generator)。

### 程式範例（原文推薦）

- [Simple Beer Service](https://github.com/awslabs/simplebeerservice)：結合 AWS IoT、Lambda 等服務的範例，意外地實用。
- [IoT-elf](https://github.com/awslabs/aws-iot-elf)：用 AWS IoT SDK 寫的簡潔 Python 範例。
- [Hackster 上的 IoT Button 專案](https://www.hackster.io/AmazonWebServices/products/aws-iot-button)：很多不同的專案程式碼。
- [5 個 IoT 程式範例](https://github.com/awslabs/aws-iot-examples/)：裝置模擬器、MQTT 範例、即時註冊、卡車模擬器、預測資料模擬器。
- Raspberry Pi 範例：[Beacon project](https://github.com/araobp/beacon/blob/master/README.md)、[GoPiGo](https://github.com/awslabs/aws-iotbot) 等。

（這些範例年代較久，部分可能已不再維護，當作概念參考即可。）

## 常見陷阱與限制

- 🔸 **確認協定的支援細節**：MQTT 有[三種 QoS 等級](https://dzone.com/articles/internet-things-mqtt-quality)：
  - **QoS 0**：最多送一次（送出就不管了，可能遺失）。
  - **QoS 1**：至少送一次（有確認，但可能重複）。
  - **QoS 2**：剛好送一次（需要四步驟確認）。
  - AWS IoT 支援 [QoS 0 和 QoS 1](http://docs.aws.amazon.com/iot/latest/developerguide/protocols.html)，**不支援 QoS 2**。這會影響你要自己寫多少程式來處理重複或遺失的訊息。
- 🔸 **IAM 與 IoT 政策的整合不夠成熟**：原文說，把 IAM 使用者或角色對應到 IoT 政策和裝置的生態還不成熟，常常要自己寫程式來實現安全需求。
- ⚠️ **每台裝置都要有自己的憑證**：常見錯誤是輕忽裝置安全。**每一台裝置都必須綁定唯一的憑證**，不要多台共用。可以自己產生憑證上傳，也可以用 AWS 產生的。建議閱讀 AWS 的[最佳實務](http://www.slideshare.net/AmazonWebServices/best-practices-of-iot-in-the-cloud)。
- 🔸 **一個帳號只有一個 IoT 閘道端點**：原文說每個 AWS 帳號只有一個 IoT 閘道端點（實際上是每個區域一個）。正式環境通常要用多個 AWS 帳號來區隔開發、測試、正式環境的裝置流量。（原文也提到 Azure IoT 可以在一個帳號設定多個端點。）
- 🔸 **注意各種限制**：包括訊息大小、類型、頻率，以及 IoT 規則的數量等[限制](http://docs.aws.amazon.com/iot/latest/developerguide/iot-limits.html)。

## 這幾年的變化

- **服務名稱**：原文說的「AWS IoT」核心功能，現在叫 **AWS IoT Core**，周邊還有 IoT Device Management、IoT Device Defender（安全監控）等服務。
- **IoT Button 已停產**：原文推薦的 AWS IoT Button 已停產，相關的 AWS IoT 1-Click 服務也已停止。入門現在建議用 Raspberry Pi、ESP32 等開發板，或直接用主控台的 MQTT 測試用戶端。
- **Greengrass V2**：原文介紹的是 Greengrass V1（以 Lambda 和「群組」為中心）。2020 年推出 **Greengrass V2**，改成以「元件（Component）」為單位部署，Lambda 不再是唯一方式，也更容易在本機開發。新專案應該用 V2；V1 已進入停止新功能的階段（確切終止時程請以官方公告為準）。
- **MQTT 5**：IoT Core 已支援 MQTT 5（2022 年起），提供更多功能；但**仍不支援 QoS 2**（請以官方文件為準）。
- **端點設定更彈性**：原文說一個帳號只有一個端點。現在可以用「網域設定（Domain Configuration）」建立自訂網域端點，但用多個帳號區隔環境仍是常見的好做法。
- **大量裝置佈建**：除了原文的即時註冊，現在還有「機群佈建（Fleet Provisioning）」等方式，讓工廠大量出貨的裝置第一次開機時自動取得憑證。
- **部分周邊服務收掉**：AWS 已宣布 **IoT Analytics**、**IoT Events** 等服務結束支援（時程請以 AWS 官方公告為準），規劃新專案時要避開。
- **競爭對手變化**：原文說 Google 只預覽了 Android Things 和 Weave。後來 Android Things 已停止，Google Cloud 的 IoT Core 服務也在 2023 年關閉。Azure IoT Hub 仍持續提供。

## 小測驗

<details>
<summary>Q1. 為什麼每一台 IoT 裝置都要有自己唯一的憑證，而不是全部共用一張？</summary>

因為憑證就是裝置的「身分證」。如果全部共用，只要有一台裝置被拆開、憑證被偷走，攻擊者就能冒充所有裝置；你也無法只停用那一台。每台一張，出事時只要撤銷那一張即可。

</details>

<details>
<summary>Q2. 冷氣暫時斷線時，手機 App 要它「調到 24 度」，AWS IoT 用什麼機制讓它恢復連線後照做？</summary>

用**裝置影子（Device Shadow）**。App 把「期望狀態：24 度」寫進裝置影子，冷氣重新連線時讀取影子，發現期望狀態和目前狀態不同，就照著調整，再回報新的狀態。

</details>

<details>
<summary>Q3. AWS IoT 支援 MQTT 的哪些 QoS 等級？這對寫程式有什麼影響？</summary>

支援 **QoS 0**（最多一次）和 **QoS 1**（至少一次），**不支援 QoS 2**（剛好一次）。所以用 QoS 1 時訊息可能重複，程式要自己處理重複訊息；需要「剛好一次」的話也得自己實作。

</details>

## 延伸閱讀

- [原文英文段落：IoT](https://github.com/open-guides/og-aws#iot)
- [AWS IoT 開發者指南（官方）](https://docs.aws.amazon.com/iot/latest/developerguide/)
- [AWS IoT 快速入門（官方）](http://docs.aws.amazon.com/iot/latest/developerguide/iot-gs.html)
- [AWS IoT Greengrass 首頁（官方）](https://aws.amazon.com/greengrass/)
