# Step Functions：把多個步驟串成一條「自動化流程」

> **一句話：** Step Functions 讓你用流程圖的方式，把好幾個 Lambda 或其他服務串成一個有順序、有分支、會自動重試的工作流程。

## 這是什麼？

實際的工作通常不是一個步驟就做完。例如「處理一筆訂單」可能要：檢查庫存 → 扣款 → 通知倉庫出貨 → 寄確認信。如果某一步失敗，可能要重試，或改走另一條路。

如果把這些全部寫在同一個 Lambda 裡，程式會又長又難維護，也會碰到執行時間上限。Step Functions 的做法是：你畫出（或用 JSON 描述）一張**狀態機（state machine）**，每個方塊是一個步驟，方塊之間用箭頭連起來。Step Functions 負責照著流程圖一步一步執行，記下每一步的輸入輸出，失敗時依你的設定重試或轉向。

**生活比喻：** Step Functions 像「工廠的生產線流程表」加上一位「領班」。流程表寫清楚每個站做什麼、做完交給誰、出錯怎麼辦；領班（Step Functions）負責盯著每一件貨照流程走，並把每件貨走過哪些站都記錄下來。真正動手做事的是各站的工人（Lambda 或其他服務）。

## 什麼時候用？

- 適合：
  - 有好幾個步驟、有先後順序的工作（訂單處理、資料處理管線）
  - 需要分支判斷（如果 A 就做 X，否則做 Y）
  - 需要平行處理（同時做好幾件事，再匯合）
  - 需要等待（等 1 小時、等人工核准）
  - 需要可靠的重試與錯誤處理，並且想在主控台看到每一步的執行狀況
- 不適合 / 有更好的選擇：
  - 只有一個步驟的簡單工作：直接用 Lambda 就好
  - 單純的「訊息傳遞」或「事件廣播」：SQS、SNS、EventBridge 更適合
  - 大量高頻、每次只是很短的流程：標準流程按「狀態轉換」計費可能變貴，可考慮 Express Workflows（見「這幾年的變化」）

## 核心名詞

| 英文 | 中文 | 白話解釋 |
|---|---|---|
| State machine | 狀態機 | 整張流程圖，定義了有哪些步驟、怎麼串接 |
| State | 狀態 / 步驟 | 流程圖上的一個方塊 |
| Task | 任務 | 真正「做事」的步驟，常常是呼叫一個 Lambda |
| Activity | 活動 | 一種任務，由你自己在別處（例如自己的伺服器）實作，Step Functions 等它回報結果 |
| Choice | 選擇 | 分支判斷的步驟，依資料決定走哪條路 |
| Parallel | 平行 | 同時執行好幾條分支 |
| Wait | 等待 | 暫停一段時間或等到某個時間點 |
| Execution | 執行 | 狀態機跑一次就叫一次執行，有自己的輸入資料 |
| State transition | 狀態轉換 | 從一個步驟走到下一個步驟，標準流程以此計費 |
| Idempotent | 冪等 | 同一件事用同樣的輸入做很多次，結果都一樣，不會重複扣款之類 |
| Amazon States Language | 狀態機語言 | 用 JSON 描述狀態機的格式 |

## 實用技巧

- **支援多種流程結構：** 包括分支（Choice）、平行（Parallel）、等待（Wait）等。
- **任務不一定是 Lambda：** [任務（Task）](https://docs.aws.amazon.com/step-functions/latest/dg/concepts-tasks.html)是真正做事的節點，最常見是 Lambda；也可以是[活動（Activity）](https://docs.aws.amazon.com/step-functions/latest/dg/concepts-activities.html)，由你在任何地方用任何方式實作，做完再回報給 Step Functions。
- **資料會在步驟之間流動：** 狀態機有一份[資料](https://docs.aws.amazon.com/step-functions/latest/dg/concepts-state-machine-data.html)（JSON），從第一步一路傳下去，每一步都可以修改或加入新的欄位。
- **任務最好設計成「冪等」：** 也就是同樣的輸入重跑多次也不會出問題（例如不會重複扣款）。原因之一是除錯時你常會想用同一份輸入資料重跑整個流程。
- **用主控台重跑失敗的流程：** AWS 主控台可以看到每一步的執行狀態。要用相同資料重跑一次失敗的執行，步驟如下：
  1. 打開失敗的那次執行，選「Input（輸入）」分頁
  2. 複製輸入資料（JSON）
  3. 點上方麵包屑導覽中的狀態機名稱
  4. 開始一次新的執行，貼上剛才複製的輸入資料

### 狀態機長什麼樣子？（補充）

下面是一個極簡的狀態機範例（Amazon States Language，JSON 格式）：先呼叫一個 Lambda 檢查訂單，再依結果走不同分支。其中 `<檢查訂單的Lambda ARN>` 要換成你自己的函式。

```
{
  "StartAt": "CheckOrder",
  "States": {
    "CheckOrder": {
      "Type": "Task",
      "Resource": "<檢查訂單的Lambda ARN>",
      "Retry": [{ "ErrorEquals": ["States.ALL"], "MaxAttempts": 2 }],
      "Next": "IsValid"
    },
    "IsValid": {
      "Type": "Choice",
      "Choices": [{ "Variable": "$.valid", "BooleanEquals": true, "Next": "Done" }],
      "Default": "Rejected"
    },
    "Done": { "Type": "Succeed" },
    "Rejected": { "Type": "Fail" }
  }
}
```

白話說明：

1. `StartAt` 說從 `CheckOrder` 開始
2. `CheckOrder` 是任務，失敗時最多自動重試 2 次
3. `IsValid` 是選擇步驟：資料裡 `valid` 是 true 就走 `Done`（成功），否則走 `Rejected`（失敗）

## 常見陷阱與限制

- 🔸 **計費方式：** 原文說每月前 4,000 次狀態轉換免費，之後每 1,000 次轉換收 0.025 美元。流程步驟多、執行次數多時，費用要算清楚。價格請以 [AWS 官方價格頁](https://aws.amazon.com/step-functions/pricing/) 為準。
- 🔸 **注意 Lambda 的並行上限：** Step Functions 可以同時跑很多個執行，但背後呼叫的 Lambda 有並行數限制，可能被節流（throttling）。原文提到這個限制以前是整個帳號、每個區域共用，後來已可針對單一 Lambda 設定。
- ⚠️ **單次執行的事件數上限：** 一次執行最多 25,000 個事件（執行歷程紀錄），而每個步驟會產生好幾個事件。所以如果[用 Lambda 做迴圈](https://docs.aws.amazon.com/step-functions/latest/dg/tutorial-create-iterate-pattern-section.html)，大約跑 3,000 次左右就會碰到上限，必須[接續成一個新的執行](https://docs.aws.amazon.com/step-functions/latest/dg/tutorial-continue-new.html)繼續做。

## 這幾年的變化

- **兩種流程類型：** 原文只有一種流程（現在稱為 **Standard Workflows**）。2019 年推出 **Express Workflows**，適合大量、短時間（最長 5 分鐘）的流程，按執行次數與時間計費，而不是按狀態轉換，高頻情境通常便宜很多。
- **視覺化編輯：** 原文時期主要要手寫 JSON；2021 年推出 **Workflow Studio**，可以在主控台用拖拉方式畫流程。
- **直接呼叫 AWS 服務：** 原文說任務多半是 Lambda；2021 年起 Step Functions 可以透過 **AWS SDK 整合**直接呼叫兩百多個 AWS 服務的 API，很多「只是轉呼叫一下」的 Lambda 可以省掉。
- **大規模平行處理：** 原文說用 Lambda 做迴圈約 3,000 次就要接續新執行；現在有 **Map 狀態**，以及 2022 年推出的 **Distributed Map**，可以平行處理大量項目（例如 S3 裡的上百萬個檔案），每個子流程各自計算事件數，較不受單次 25,000 事件的限制。
- **單次執行的 25,000 事件上限仍存在**（Standard Workflows），長迴圈仍需注意，請以 AWS 官方文件為準。
- **資料處理語法：** 2024 年底起支援 **JSONata** 和**變數（variables）**，在步驟間轉換資料比以前方便。
- **Lambda 並行設定：** 原文提到的「單一函式並行上限」就是 Lambda 的 **Reserved Concurrency（保留並行）**，現已是常用功能。

## 小測驗

<details>
<summary>Q1. Step Functions 本身會執行商業邏輯嗎？真正做事的通常是誰？</summary>

Step Functions 主要負責「照流程圖指揮、記錄、重試」，真正做事的是「任務（Task）」，最常見是 Lambda 函式，也可以是你自己實作的活動（Activity），或直接呼叫其他 AWS 服務。

</details>

<details>
<summary>Q2. 為什麼建議把每個任務設計成「冪等」？</summary>

因為流程可能會被重試或重跑（例如除錯時用同一份輸入資料重跑一次）。如果任務是冪等的，重跑多次結果都一樣，不會發生重複扣款、重複寄信之類的問題。

</details>

<details>
<summary>Q3. 你用 Lambda 在 Step Functions 裡做了一個要跑 10,000 次的迴圈，可能會遇到什麼問題？</summary>

單次執行最多 25,000 個事件，每個步驟會產生多個事件，所以大約 3,000 次就會碰到上限。解法是在中途「接續成一個新的執行」，或改用 Map / Distributed Map 狀態做平行處理。

</details>

## 延伸閱讀

- [原文英文段落：Step Functions](https://github.com/open-guides/og-aws#step-functions)
- [Step Functions 開發者指南](http://docs.aws.amazon.com/step-functions/latest/dg/welcome.html)
- [Step Functions 價格](https://aws.amazon.com/step-functions/pricing/)
- [Step Functions FAQ](https://aws.amazon.com/step-functions/faqs/)
