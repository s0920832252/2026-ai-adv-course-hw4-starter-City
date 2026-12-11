---
name: work-issue
description: 完成指定 GitHub Issue 的實作、測試、文件更新、PR review，最後標記 in-review 並停止，不合併 PR。
argument-hint: "<issue 編號>"
disable-model-invocation: true
---

# Work Issue

依使用者提供的 Issue 編號，完成以下流程。呼叫格式為 `/work-issue <編號>`，例如 `/work-issue 12`。只處理指定編號；不得自行改成最新 Issue。開始前解析參數為正整數，缺漏或格式錯誤時先回報正確格式。

## 目標與停止點

完成 Issue 要求、相關測試和文件，建立並 review 一個以 `main` 為基底的 PR，然後把 Issue 標記為 `in-review`。完成標籤更新並確認結果後立即停止。**不得合併 PR**，也不得啟用自動合併、關閉 Issue、刪除分支或直接推送到 `main`。

## 執行步驟

### 1. 驗證 Issue 與 GitHub 儲存庫

1. 從目前專案 Git remote 確認 GitHub 儲存庫，使用已登入的 GitHub 身分讀取指定 Issue、狀態、作者、標題、本文、驗收條件和標籤。
2. 確認 Issue 是開啟狀態、由目前登入者建立，且帶有 `ready` 標籤。確認當前登入者可從 `gh auth status` / GitHub 回應辨識；不能只依賴本機 git 設定中的姓名或 email。
3. 任一條件不成立、Issue 不存在、儲存庫不明確或權限不足時，不要改標籤、建立分支或編輯檔案；回報具體原因並停止。
4. 確認通過後，把 Issue 標籤由 `ready` 改為 `in-progress`，保留其他原有標籤，並讀回確認。

### 2. 從最新 main 建立工作分支

1. 檢查工作樹與 index。若有使用者未提交的變更，先辨識並保留；不得 reset、clean、stash、覆寫或把不相關變更帶進本次提交。若無法安全隔離，停止並說明。
2. 確認 remote 是預期的 Issue 儲存庫，fetch 最新 `origin/main`，從該最新提交建立 `issue-<編號>-<名稱>` 分支。名稱取自 Issue 標題，使用簡潔、穩定的小寫 kebab-case 英文 slug（例如「結帳優惠碼」可用 `coupon`）。
3. 若同名分支已存在，不要覆寫或強制重設；先確認其來源與內容。不能證明它可安全重用時，停止並回報。
4. 不得在 `main` 上實作或推送，也不得以 force push 覆蓋遠端歷史。

### 3. 理解需求並實作

1. 閱讀 Issue 驗收條件及相關程式、測試、文件，按專案 `AGENTS.md`、`docs/DEVELOPMENT.md`、`docs/TESTING.md` 與既有架構執行。
2. 只做完成此 Issue 所需的最小範圍變更。遵守 API 回應格式、認證、交易、資料庫等專案規則；不引入無關重構。
3. 新增或更新適當的 Unit 或 Integration Test，覆蓋需求及重要邊界情況。若 Issue 指定既有 acceptance test 作為驗收依據，將其視為唯讀，不修改測試來讓實作通過。
4. 專案功能開發需在 `docs/plans/` 記錄計畫，完成後移至 `docs/plans/archive/`。
5. 資料庫測試只能使用記憶體或獨立 SQLite；不得修改專案 `database.sqlite`。Playwright E2E 會寫入開發 DB 並連接綠界 staging；除非 Issue 明確要求且環境已按專案指示啟動，否則不要執行。

### 4. 委派並完成測試

使用 `test-runner` sub-agent 執行並回報下列各項結果：

- `npm run test:unit`
- `npm run test:integration`
- 此 Issue 的 acceptance test。Issue A 的命令是 `npm run test:acceptance -- coupon`；其他 Issue 依 Issue 本文或專案測試命名確認正確命令，不得猜測後宣稱通過。

等待 test-runner 回報具體命令、通過/失敗摘要和錯誤線索。任一測試失敗時，分析並修正本次變更造成的問題，再委派重跑上述完整測試組；如果環境或其他既存問題阻止執行，明確記錄，不能宣稱通過。不得以跳過測試、改 acceptance test 或修改正式資料庫作為解法。

### 5. 更新文件與 OpenAPI

更新與行為變更相符的文件（例如功能說明、變更紀錄、API 文件）。如果 API 規格有變動，更新 JSDoc 並執行 `npm run openapi` 產生 `openapi.json`，檢查生成結果與實際行為一致。確認計畫已移至 `docs/plans/archive/`。不要更新無關文件或產生不屬於版本控制的 Postman collection。

### 6. 檢查差異、提交、推送並開 PR

1. 檢查完整 diff、狀態與測試摘要，確認沒有機密、資料庫檔案、臨時輸出或其他人的修改被加入。
2. 只提交本 Issue 所需檔案，提交到 `issue-<編號>-<名稱>` 分支；推送該分支，不推送 `main`。
3. 建立以 `main` 為 base 的 PR。PR 標題清楚描述變更；內文包含摘要、測試命令/結果，並必須包含 `Closes #<編號>`。
4. 確認 PR 已建立、仍為 open，且 base/head 正確。不要合併。

### 7. 委派 PR reviewer 並處理高嚴重度問題

1. PR 建立後，委派 `code-reviewer` sub-agent 檢查 PR diff、Issue 驗收條件、相關測試與文件。要求逐項回報問題、檔案位置、嚴重度及理由；沒有問題也要明確回報。
2. 若改動涉及認證、付款、授權、敏感資料或其他明顯資安面向，也委派 `security-reviewer` 補充檢查。
3. 修正 reviewer 回報的所有「高」嚴重度問題。將修正提交並推送同一分支，重跑 unit、integration 與本 Issue acceptance test，再請 reviewer 複查修正。
4. 中低嚴重度意見可依 Issue 範圍與實際影響處理；不得因追求無關完美而擴大功能。若 reviewer 對高嚴重度問題有未解疑慮，不得將 Issue 改為 `in-review`；回報阻礙並停止於目前狀態。

### 8. 標記 in-review 並停止

確認 PR open、review 已回報且沒有未處理的高嚴重度問題、測試結果已核對後，把 Issue 的 `in-progress` 改為 `in-review`，保留其他標籤並讀回驗證。最後回報 Issue、分支、PR 連結、reviewer 結論、測試結果和標籤狀態，然後停止。

## 必須遵守的邊界

- **PR 不得合併**：不執行 merge/squash/rebase merge，不啟用 auto-merge，不關閉 Issue，不刪除分支。人工合併由使用者決定。
- 不得略過「Issue 由目前使用者建立、open、帶 `ready`」的前置檢查，也不得自行挑選其他 Issue。
- 不得丟棄或覆寫使用者工作，不得強制推送，不得直接修改 `main`。
- 不得修改指定的 acceptance test 來遷就程式，也不得讓測試寫入專案 `database.sqlite`。
- 不得把未執行、失敗或被跳過的測試描述成通過；sub-agent 必須回報結果，主流程需核對後才能繼續。
- GitHub 標籤、推送及 PR 等外部變更只能針對此 Issue 與本次分支/PR；保留其他標籤與其他人的工作。
- 若 GitHub 身分、權限、儲存庫、驗收命令或工作樹狀態不明而無法安全前進，保留現況並清楚回報，不要猜測或做破壞性操作。
