# 訂單篩選與分頁實作計畫

## 目標

為會員訂單列表新增狀態篩選與分頁，維持只查詢當前會員資料，並同步更新前端資料讀取、測試、OpenAPI 與功能文件。

## 範圍

- 驗證 `status` 僅接受 `pending`、`paid`、`failed`；`page` 與 `limit` 必須為正整數，`limit` 上限為 50。
- 以會員 ID 限定資料與總筆數，按建立時間由新到舊排序。
- 回傳 `{ orders, pagination: { page, limit, total, totalPages } }`。
- 新增 Unit/API 測試，不修改 `tests/acceptance/`。
- 更新 JSDoc、生成 OpenAPI，更新功能與變更文件。

## 驗證

- `npm run test:unit`
- `npm run test:integration`
- `npm run test:acceptance -- order-filter`

## 完成結果

- 會員訂單 API 已實作狀態篩選、嚴格分頁參數驗證、每頁最多 50 筆與會員資料隔離。
- Unit、Integration 與 Issue acceptance test 均通過。
- OpenAPI 規格已由 JSDoc 重新生成。
