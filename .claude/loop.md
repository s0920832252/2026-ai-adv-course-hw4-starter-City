# Issue Loop

每次呼叫 `/loop` 只執行一輪。開始時確認目前專案、GitHub repo 與登入身分；完成一件事後立即結束，不要自行重複呼叫、等待或建立 shell loop。

## 範圍

- 只處理目前登入 GitHub 使用者建立、狀態為 open 的 Issue。
- 先用 `gh issue list --author @me --state open` 列出候選 Issue。
- 若查詢結果為空，先用 `gh auth status` 與 `gh api user --jq .login` 確認登入帳號，再用該帳號名稱作為 `--author` 重查；逐筆確認 Issue 作者與登入帳號相同。不可改成搜尋所有作者。
- 同時最多處理一個 Issue；不可合併 PR，也不可修改 `tests/acceptance/` 內的任何檔案。

## 每輪判斷順序

### 1. 有 `in-progress`

先查看 Issue 留言、相關 PR 與目前工作狀態，判斷上一輪是否仍在執行或已正常完成。若上一輪仍在執行，跳過本輪。若確認上一輪異常中斷、沒有正常結束，先在該 Issue 留言說明中斷狀況，再將標籤改為 `needs-human`，然後結束本輪。不得同時開始另一個 Issue。

### 2. 有 `in-review`

找出關聯 PR，執行 `gh pr checks <PR 編號>`。

- CI 執行中或全部通過：等待 CI 或人工合併，本輪不領新的 Issue，不留言。
- CI 失敗：先讀取 Issue 上既有的 `Loop 回報`，計算已進行的 CI 修正輪數。若再修正會超過 3 輪，留言說明並把標籤改為 `needs-human`，然後結束本輪。
- 未超過上限：對每個失敗的 run 執行 `gh run view <run id> --log-failed`，將 log 交給 `test-runner` agent 分析；依分析修正後執行相關驗證並推送至原分支。不可合併 PR。完成本輪修正與推送後，在 Issue 留言回報，然後結束本輪。

### 3. 有 `ready`

若沒有 `in-progress` 或 `in-review`，從本人建立的 open Issues 中選 `createdAt` 最早且帶有 `ready` 標籤的一件，執行 `/work-issue <編號>`。每輪只領一件。遵守 `/work-issue` 的前置驗證、測試、review、文件、分支及 PR 規範；不得合併 PR、不得修改 `tests/acceptance/`。

### 4. 沒有符合條件的 Issue

本輪不做事、不留言，立即結束，等待下一次由使用者設定的排程觸發。作業完成後由使用者手動取消排程。

## 回報與防重複

本輪有動作時，在該 Issue 留下一則留言。先查閱既有回報，避免重複留言或重複執行；輪數依該 Issue 上既有 `Loop 回報` 遞增。

```text
Loop 回報｜Issue #<編號>｜第 <N> 輪
- 本輪動作：
- CI 狀態：
- 下一步：
```

本輪沒有動作時，不留言。
