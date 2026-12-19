# 第三方函式庫授權清單

查核日期：2026-12-19。原則：只用與 MIT 產品相容的寬鬆授權（MIT／BSD／Apache-2.0）；GPL／AGPL 程式碼不複用、不連結，只借鑑設計。實際打包時以所用版本的 LICENSE 原文為準，並保留版權與授權聲明；版本升級要重新核對。

| 函式庫 | 用途 | 授權 | 相容性／備註 |
|---|---|---|---|
| PDF.js（pdfjs-dist，Mozilla） | PDF 渲染、抽文字、預覽 | Apache-2.0 | 相容；保留 NOTICE；內置字體／cMap 另有授權，隨套件附帶 |
| Tesseract.js＋tesseract.js-core（Project Naptha） | 瀏覽器 OCR | Apache-2.0 | 相容；OCR 語言包（traineddata）授權隨資料包核對，首次使用需網絡下載 |
| mammoth（mammoth.js） | DOCX → HTML／文字 | BSD-2-Clause | 相容；保留版權聲明 |
| JSZip | ZIP 容器（EPUB／DOCX／匯出） | MIT 或 GPL-3.0-or-later 雙授權 | **選用 MIT**；文件與程式註明 elect MIT；其依賴 pako 為 MIT AND Zlib |
| pdf-lib（+@pdf-lib/fontkit 如用） | 建立／合併／改 PDF、嵌字 | MIT | 相容 |
| Paged.js | HTML/CSS 分頁、印刷預覽 | MIT | 相容；內嵌 source-map（BSD-3）、CSS.escape（MIT）保留聲明 |
| epub.js（FuturePress） | EPUB 預覽渲染（可選） | BSD-2-Clause（package.json 宣告；GitHub 授權偵測顯示 Other/NOASSERTION） | 採用前核對倉庫 LICENSE 原文；未核對前列為可選、非必需依賴 |
| js-epub 類 EPUB 產生套件 | 產生 EPUB（可選） | 未核實（同名套件多個） | 未逐個核對前不採用；預設以 JSZip 自建 EPUB 結構 |
| docx（DOCX 產生，如用） | 匯出 DOCX | MIT（據多個授權清單） | 採用時核對版本原文 |
| marked／turndown 類（如用） | Markdown 轉換 | MIT（據授權清單） | 採用時核對版本原文 |

## 不採用（授權不相容或風險）

- Scribus／Calibre／Sigil（GPL）：只借鑑設計，不複用程式碼。
- MuPDF／Ghostscript（AGPL 雙授權）：不採用，除非另購商業授權並經批准。
- 任何 CC-BY-NC、非商業、專有模型權重或字體：不內置；字體只用開源授權（如 OFL）並附聲明，用戶自備字體自行負責授權。

## 用戶內容與 AI

- 用戶文件、圖片、書稿版權屬用戶或其權利人；本產品不取得任何權利。
- AI Agent 由用戶自備 Key／本地運行，輸出使用須遵守該供應商條款；AI 內容可能有錯，用戶發布前自行核對。
- OCR／排版結果不保證準確；重要文件請人工校對。

## 來源（查核 2026-12-19）

- https://byhand.tools/licenses （pdf-lib MIT、pdfjs-dist Apache-2.0、tesseract.js Apache-2.0、mammoth BSD-2、JSZip 雙授權）
- https://stayputpdf.com/open-source-licenses ；https://onemilliontools.com/licenses
- Paged.js MIT：https://Pagedjs.org/en/documentation/1-the-big-picture/
- epub.js BSD-2：https://github.com/futurepress/epub.js/ ；https://hysenlabs.com/projects/futurepress-epub-js
