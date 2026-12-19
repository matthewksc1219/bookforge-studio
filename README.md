# 合書工坊 BookForge Studio by LightSalt

多來源文件／圖片合併 → 章節編排 → 書籍排版 → PDF／EPUB／HTML／Markdown／DOCX 輸出。OCR 必備、本機優先、一般／進階雙模式、繁體／簡體／英文三語。適合教師、教會同工、長者回憶錄、家庭文集、自出版新手至專業編輯。

[简体中文](README.zh-CN.md) · [English](README.en.md) · [用戶指南](docs/USER-GUIDE.md)

## 功能

- **合併**：PDF、DOCX、TXT、Markdown、HTML、圖片加入同一書稿；拖放排序。
- **章節編排**：新增／改名／排序／合併章節，封面、目錄、頁碼自動生成。
- **排版**：版面尺寸、邊距、字體、字級、行距、章節樣式；印刷預覽。
- **範本起步**：5 個三語書籍範本（長者回憶錄大字、家庭相冊、教會小冊子、學校練習冊、小說），套用只加章節骨架、唔刪現有內容；EPUB 寫入簡介／出版者／ISBN（校驗後）／主題同誠實無障礙元數據。
- **OCR**：Tesseract.js 本機辨識繁體／簡體／英文，結果逐段編輯校對。
- **匯出**：PDF、EPUB、HTML、Markdown、DOCX。
- **AI Agent（可選，≤5 個 Key）**：OCR 校正、校對潤飾、摘要／目錄、翻譯、排版建議。免費優先（唔綁卡）、本地 Agent（Ollama／LM Studio／Jan／GPT4All／LocalAI／llama.cpp）私隱優先；無 Key 本機功能照常。見 [docs/AI-AGENTS.md](docs/AI-AGENTS.md)。

## 快速開始

1. 用瀏覽器開啟 `index.html`（或以本機伺服器／已部署網址開啟，PWA 可安裝）。
2. 一般模式三步：①加入素材 → ②編排章節 → ③匯出書本。
3. 需要專業控制時切換進階模式；語言、字體、模式選擇會記住。

> **首次開啟需要網絡載入函式庫／OCR 語言包，不標示 100% 離線。** 載入後快取可離線使用核心功能。

## 模式與不同人士

- 一般模式：大字大掣、少步驟，新手長者都用到。進階模式：專業功能齊全。
- 小朋友家長／教師陪同（圖多字少、隱藏 Key／廣告／外部連結）、長者特大字＋朗讀、SEN 低刺激／專注、高對比、字體三檔、減少動畫、鍵盤與螢幕閱讀器支援。

## 私隱、廣告與教會模式

- 檔案與 AI Key 只存用戶裝置，絕不上傳後端；匯出項目自動剔除 Key。見 [docs/PRIVACY.md](docs/PRIVACY.md)。
- 免費版預留廣告示範位（清楚標示、可關閉、長者／SEN／專注模式自動隱藏）；付費版冇廣告＋進階功能（預留開關，未收款）。**教會模式永不賣廣告**，免費版都冇。

## CLI

指令版位於 `cli/`，用法以 `cli --help` 輸出為準（合併／轉換／OCR 批次處理）。CLI 與 WebApp 共用格式規格；實際參數見程式內說明，未驗平台如實標示。

## 限制（誠實標示）

- 首次開啟需要網絡載入函式庫／OCR 語言包，不標示 100% 離線；瀏覽器儲存有容量上限，大書稿請分段備份。
- OCR 與 AI 結果可能有錯，重要內容人工校對；AI 費用自付，免費額度申請前查官網。
- 英文名「BookForge Studio by LightSalt」中嘅「BookForge Studio」已有同名同類產品，商標／域名正式查核未完成，公開前須處理（[docs/NAME-AND-DESIGN.md](docs/NAME-AND-DESIGN.md)）。
- 未驗事項：真機版面與朗讀質素、真 AI Key 連線、印刷廠 PDF 驗收。

## 文件

[產品比較](docs/PRODUCT-COMPARISON.md) · [平台建議](docs/PLATFORM-RECOMMENDATION.md) · [第三方授權](docs/LICENSES.md) · [AI 引導](docs/AI-AGENTS.md) · [私隱](docs/PRIVACY.md) · [名稱設計](docs/NAME-AND-DESIGN.md) · [更新紀錄](CHANGELOG.md)

## 授權

MIT（見 [LICENSE](LICENSE)）。第三方函式庫授權見 [docs/LICENSES.md](docs/LICENSES.md)。
