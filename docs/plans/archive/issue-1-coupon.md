# Issue #1：結帳優惠碼

## 目標

在建立訂單時驗證優惠碼，將折扣快照寫入訂單，並依折扣後商品小計計算基本運費。

## 範圍

- 新增無資料庫依賴的 `src/utils/coupon.js`，集中優惠碼規則、大小寫正規化、門檻驗證、折扣計算與整數四捨五入。
- 訂單建立 API 接受選填 `couponCode`，無效、過期或不符合門檻時在交易前回 400。
- 訂單資料保存 `coupon_code` 與 `discount`，舊資料透過 migration 預設為 `null` 與 0。
- 以折扣後商品小計計算免運資格，但 `subtotal` 繼續代表原始商品小計；總額為原始小計減折扣再加運費。
- 訂單建立與詳情 API、JSDoc/OpenAPI、文件及測試同步。
- 不修改 `tests/acceptance/coupon.test.js`。

## 驗證

- 新增 Coupon 單元測試與 checkout integration 測試，覆蓋折扣規則、金額邊界、訂單快照與失敗原子性。
- 執行 unit、integration 和 `npm run test:acceptance -- coupon`。
- 生成並檢查 `openapi.json`。

## 完成後

將本計畫移至 `docs/plans/archive/`，開 PR 並在描述加入 `Closes #1`。Reviewer 如發現高嚴重度問題，先修正並重跑必要測試；最後把 issue 標籤改為 `in-review`。
