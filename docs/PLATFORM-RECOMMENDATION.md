# 上載／發布平台建議：《匯冊匠 FolioBinder by LightSalt》

查核日期：2026-12-19。費用隨平台政策變動，發布前查官網。**建議不等於公開上載授權**：任何公開發布、改公開倉庫、商店上架、收款，逐次經 Kenny 批准。正式收款前先處理商業登記／稅務（香港），並核實名稱商標。

## 比較表

| 平台 | 受眾 | 費用 | 審核 | 地區 | 變現 | 私隱 |
|---|---|---|---|---|---|---|
| GitHub（私人倉庫＋Releases） | 開發者、試點用戶 | 免費（私人倉庫）；Actions 額度內免費 | 無上架審核 | 全球（受制裁地區除外） | 無直接收款 | 私人倉庫不公開；Release 附件下載需權限 |
| GitHub Pages | 一般網頁用戶 | 免費（公開倉庫）；站點上限約 1GB、頻寬軟上限約 100GB/月 | 無 | 全球 | 廣告需自行接（AdSense 另審）；GitHub 指 Pages 不宜作商業營運主站 | 公開站，勿放私密內容 |
| Cloudflare Pages | 一般網頁用戶、香港速度佳 | 免費版：靜態請求免費不限、500 builds/月、單檔 25MiB、20,000 檔 | 無 | 全球 CDN | 自行接廣告／收款 | 可加存取控制；分析可選關 |
| itch.io | 獨立創作者、工具／遊戲用戶 | 免費上架；平台分成自訂（預設 10%，可 0%）＋付款處理約 2.9%+US$0.30 | 輕量（內容政策） | 全球 | 直接售賣／自由定價，PayPal／Stripe | 用戶資料由平台處理 |
| Microsoft Store | Windows 用戶 | 個人開發者註冊費已免（據 2026 來源）；App 分成約 15%（遊戲 12%），自帶付款可保留 100%（非遊戲） | 有審核（封裝、政策） | 全球多地區 | 付費／IAP | 需開發者帳號身份驗證 |
| Mac App Store | macOS 用戶 | Apple Developer Program US$99/年；分成 30%，小型企業計劃 15%（年收入低於 US$100 萬） | 嚴格審核（沙盒、公證） | 全球 | 付費／IAP | 需 Apple 帳號與稅務資料 |
| Google Play | Android 用戶 | 一次性 US$25 註冊；分成約 15%（首 US$100 萬）至 30%；新個人帳號或需封閉測試（12 測試員 14 日，據來源） | 有審核 | 全球（部分地區受限） | 付費／IAP／廣告 | 需開發者身份與資料安全申報 |
| Gumroad | 創作者、數碼產品買家 | 免費開店；每筆約 10%+US$0.50（Merchant of Record，處理全球 VAT/GST） | 輕量 | 全球收款（支援地區查官網） | 直接售賣授權／檔案 | 平台處理付款資料 |

## 首選與後備（按階段）

1. **試點階段（現在）首選：GitHub 倉庫**（matthewksc1219/foliobinder）派發試點版，收集真實文件測試回饋；後備：itch.io 私人／密碼頁派發。未收款、未公開部署 WebApp。
2. **公開 WebApp 首選：Cloudflare Pages**（香港速度、免費額度寬、單檔上限夠用、Kenny 已有 Cloudflare 經驗）；後備：GitHub Pages（注意商業營運限制，適合作鏡像／文件站）。
3. **桌面／行動商店（有需求先做）**：先 Microsoft Store（免費註冊、分成低、可自帶付款），後 Mac App Store（US$99/年＋審核成本），Google Play 視 Android 需求。PWA 可先覆蓋流動裝置，唔急原生封裝。
4. **收款（處理商業登記／稅務後）首選：Gumroad**（MoR 處理稅務、分成透明）或 itch.io（分成自訂）；商店內購只在上架商店時用。

## 廣告與付費版

- 免費 WebApp 版可預留 Google AdSense 等廣告位架構（清楚標示、可關閉、長者／SEN／專注模式自動隱藏、唔阻主要功能）；付費版冇廣告＋進階功能。
- **教會模式永不賣廣告**（免費版都冇）；兒童／SEN 等敏感模式不賣個人化廣告。
- 真廣告要 Kenny 本人申請帳戶、審核通過並逐次批准先接；不填假發布商編號。

## 發布前清單

- [ ] 名稱商標／域名／社交帳號正式查核（見 NAME-AND-DESIGN.md；新名快速查核未見完全同名同類，但未正式查冊，公開推廣／收款前必須處理）
- [ ] 商業登記／稅務（收款前）；平台稅務表格
- [ ] 私隱政策、私隱標籤／資料安全申報與實際行為一致
- [ ] 密鑰／私人資料掃描；第三方授權清單齊全（LICENSES.md）
- [ ] Kenny 逐次批准：平台、標題、時間、價格

## 來源（查核 2026-12-19）

- 平台費用總覽：https://vbgnt.com/blog/how-much-does-it-cost-to-publish-a-game/ ；https://licenseseat.com/sell-software-online ；https://freelancesites.net/professions/app-and-game-developers
- Pages 限制：https://unhurried-work.pages.dev/zero-dollar-stack-launch-first-app-free/
- 未核實：各平台香港收款／提款細節、Microsoft Store 個人註冊現行費用（來源指已免，申請時查官網）、Google Play 新帳號測試要求適用範圍。
