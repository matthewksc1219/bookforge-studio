# 更新紀錄 Changelog

## v1.3.1 — 2026-12-19（冇廣告版）

- 冇廣告版（Kenny 2026-12-19 22:59 定案）：移除廣告示範位、付費去廣告開關同只用嚟隱藏廣告嘅教會模式開關；唔賣廣告、冇付費牆，全部功能任何人都可以用。

## v1.3.0 — 2026-12-19（中英文全面改名）

- 改名：原名「合書工坊 BookForge Studio by LightSalt」改為「匯冊匠 FolioBinder by LightSalt」（簡體「汇册匠 FolioBinder by LightSalt」、英文「FolioBinder by LightSalt」）。原因：原英文名已有同名同類產品，舊候選 BookSmith／BookBinder／Tomeforge 查核亦已有同類產品使用；Kenny 決定中英文一齊改並採用推薦名。
- 同步更新：介面三語標題與文案、manifest、README 三語、全部 docs、CLI 改名 cli/foliobinder.py（prog foliobinder）、workflow 名稱與打包檔名（FolioBinder-web.zip／FolioBinder-cli.zip）、scripts/automate.py 打包名（FolioBinder-v1.3.0.zip）、範例作者名、圖示 aria-label／title（圖示本身無文字，保留）。
- 倉庫 slug 目標改為 foliobinder（GitHub 舊連結自動跳轉）。
- 查核狀態：新名快速查核未見完全同名同類產品，但未做正式商標／域名／社交查冊，唔宣稱已清權；公開推廣／收款前須正式查核。

## v1.2.0 — 2026-12-19（核心範本＋EPUB 元數據／無障礙）

- 書籍範本起步（產品比較缺口第一批）：新增 5 個原創範本——長者回憶錄（大字 14pt／寬行距）、家庭相冊文集、教會小冊子、學校教材／練習冊、小說／故事集；每範本含三語章節骨架（標題＋引導提示）同建議版面設定。套用只會將骨架加到現有章節後面、唔刪用戶內容，已有章節時先確認，可復原；一般模式 import 卡直接揀、即時跟介面語言。
- EPUB 3 元數據：封面卡新增「書籍資料」摺疊區（簡介／出版者／ISBN／主題），寫入 dc:description、dc:publisher、dc:subject（逐個）同 dc:date；ISBN 經 ISBN-10／13 校驗數字驗證，正確先用作 urn:isbn: 編號，唔正確改用自動編號並喺預檢提醒。HTML 匯出同步加 meta description／author。
- EPUB 無障礙元數據（只講真話）：按實際內容寫 schema:accessMode（textual／visual）、accessibilityFeature（tableOfContents／readingOrder）；只有全部圖片章都有圖說（替代文字）先宣稱 accessModeSufficient textual，唔宣稱任何 conformance。
- 預檢新增警告：圖片章未有圖說（替代文字）、ISBN 校驗唔通過；三語齊全。
- 名稱不變，商標／域名正式查核仍未完成；未驗：真機版面、EPUB 閱讀器實測、真 AI Key。

## v1.1.0 — 2026-12-19（無障礙／可靠性補強）

- 匯出前檢查清單加強：新增警告「目錄已關閉（多章）」「章節標題重複」「未填作者」，全部章節皆空列為錯誤；匯出（PDF／EPUB／DOCX／HTML／Markdown）遇錯誤會停止並提示修正、遇警告先彈確認清單先輸出，項目 JSON 備份不受影響。
- 無障礙：新增「減少動畫」手動開關（記住選擇，與系統 prefers-reduced-motion 並存）；鍵盤快捷鍵 Ctrl／⌘+Z 復原、Ctrl／⌘+Shift+Z 重做、Ctrl／⌘+S 保存、Alt+↑／↓ 移動章節、? 開關快捷鍵說明，說明收喺「設定同無障礙」。
- 三語新字串齊全（繁／簡／英）；名稱不變，商標／域名正式查核仍未完成。

## 未發布 — 2026-12-19（名稱更新）

- 英文名套用新名：合書工坊 BookForge Studio by LightSalt（中文「合書工坊」為主名）；標題、manifest、三語介面 appTitle、README、文件、品牌與 CLI 顯示名同步更新。倉庫名、URL、識別碼與打包檔名不變；商標／域名正式查核仍未完成。

## v1.0.0 — 2026-12-19

首個版本（試點，未公開發布、未收款）。

### 新增
- 多來源合併：文件（PDF／DOCX／TXT／Markdown／HTML）與圖片加入同一書稿，章節編排（新增／改名／排序／合併）。
- 書籍排版：封面、目錄、頁碼、版面尺寸與邊距、字體字級行距、章節樣式。
- OCR：Tesseract.js 本機辨識（繁體／簡體／英文語言包，首次使用需網絡下載），結果可編輯校對。
- 匯出：PDF／EPUB／HTML／Markdown／DOCX。
- 雙模式：一般模式（大字大掣三步）／進階模式（專業設定齊全），切換保留狀態並記住選擇。
- 三語介面：繁體中文（預設，香港用字）／簡體中文／英文，即時切換並記住。
- 不同人士模式：小朋友陪同、長者特大字、SEN 低刺激／專注、高對比、字體三檔、減少動畫、朗讀。
- AI Agent（可選，不多於 5 個 Key）：OCR 校正、校對潤飾、摘要／目錄、翻譯、排版建議；免費優先＋本地 Agent（Ollama／LM Studio 等）引導，Key 只存裝置。
- 廣告架構：免費版示範位（可關閉）；付費去廣告開關預留；教會模式永不賣廣告。
- CLI：指令版合併／轉換（見 README）。
- 文件：產品比較、平台建議、授權清單、AI 引導、私隱、名稱設計、用戶指南（三語）。

### 誠實限制
- 首次開啟需要網絡載入函式庫／OCR 語言包，不標示 100% 離線。
- 名稱「BookForge Studio」已有同名同類產品，正式查核未完成，公開前須處理（見 docs/NAME-AND-DESIGN.md）。
- 未驗：真機（手機／平板／桌面）版面與朗讀質素、真 AI Key 連線、印刷廠 PDF 驗收、商標／域名正式查核。
