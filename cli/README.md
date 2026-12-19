# 匯冊匠 FolioBinder by LightSalt — CLI

版本 Version: 1.0.0 · Python 3.9+（標準庫為主，零必裝依賴）

---

## 繁體中文

批量合併 TXT／Markdown／HTML／PDF／圖片清單，排版成書，輸出 HTML、Markdown、EPUB（真打包）或項目 JSON。章節標題可由首行標題或檔名取得。

### 用法

```bash
python3 cli/foliobinder.py --help
python3 cli/foliobinder.py --version

# 合併成 EPUB（格式由副檔名推斷）
python3 cli/foliobinder.py merge ch1.txt ch2.md --title 我的書 --author 作者 -o mybook.epub

# 整個目錄批量合併（按檔名排序）＋圖片清單，輸出 HTML
python3 cli/foliobinder.py merge ./chapters --image-list images.txt --format html -o book.html

# 輸出 Markdown／項目 JSON
python3 cli/foliobinder.py merge a.txt b.txt --format md -o book.md
python3 cli/foliobinder.py merge a.txt b.txt --format json -o project.json

# 只做檢查（章節數、字數、估算頁數、空章、重覆標題、圖片缺失）
python3 cli/foliobinder.py preflight ./chapters --page-size A5

# OCR（需系統 tesseract；冇引擎會誠實報錯並畀安裝指引，唔會假裝成功）
python3 cli/foliobinder.py ocr scan.png --lang chi_tra+chi_sim+eng -o scan.txt
python3 cli/foliobinder.py merge ./pages --ocr-images -o book.epub   # 圖片章節同時 OCR

# PDF 抽字（需 pypdf；未裝會誠實提示 pip install pypdf）
python3 cli/foliobinder.py extract-pdf notes.pdf -o notes.txt
```

### 選項重點

| 選項 | 說明 |
| --- | --- |
| `--title-from auto\|filename\|first-line` | 章節標題來源（預設 auto：Markdown `#`／HTML `<h1>`／短首行優先，否則用檔名） |
| `--image-list FILE` | 圖片清單：一行一張圖片路徑，`#` 開頭為註解 |
| `--page-size A4\|A5\|B5\|Letter` | 版面尺寸，用於頁數估算與 HTML `@page` |
| `--lang zh-Hant\|zh-CN\|en` | 書籍語言標籤 |
| `--no-toc` | 不加目錄 |
| `--preflight` | 輸出前顯示檢查報告；檢查失敗不輸出 |

### 誠實限制

- OCR 需要系統安裝 tesseract 及語言包（`chi_tra`／`chi_sim`／`eng`）；CLI 只會偵測並呼叫，唔會內置假 OCR。
- PDF 抽字需要 `pip install pypdf`（或 PyPDF2）；掃描圖像 PDF 抽唔到文字，會提示改用 OCR。
- HTML 輸入會抽取純文字段落（去除 script／style），唔保留原版面樣式；圖片以檔名引用，EPUB 則會真正嵌入圖片。
- 頁數為估算（按版面每頁字數＋每章另起一頁），唔係排版引擎實測。

---

## 简体中文

批量合并 TXT／Markdown／HTML／PDF／图片清单，排版成书，输出 HTML、Markdown、EPUB（真打包）或项目 JSON。章节标题可由首行标题或文件名取得。

```bash
python3 cli/foliobinder.py merge ch1.txt ch2.md --title 我的书 -o mybook.epub
python3 cli/foliobinder.py merge ./chapters --image-list images.txt --format html -o book.html
python3 cli/foliobinder.py preflight ./chapters
python3 cli/foliobinder.py ocr scan.png --lang chi_sim+eng -o scan.txt
python3 cli/foliobinder.py extract-pdf notes.pdf -o notes.txt
```

诚实限制：OCR 需系统 tesseract 及语言包，缺失时报错并给出安装指引，不假装成功；PDF 抽字需 `pip install pypdf`；HTML 输入只抽取纯文本段落；页数为估算。

---

## English

Batch-merge TXT / Markdown / HTML / PDF files and image lists into a book, and export HTML, Markdown, a real EPUB package, or project JSON. Chapter titles come from the first-line heading or the filename.

```bash
python3 cli/foliobinder.py merge ch1.txt ch2.md --title "My Book" -o mybook.epub
python3 cli/foliobinder.py merge ./chapters --image-list images.txt --format html -o book.html
python3 cli/foliobinder.py preflight ./chapters
python3 cli/foliobinder.py ocr scan.png --lang eng -o scan.txt
python3 cli/foliobinder.py extract-pdf notes.pdf -o notes.txt
```

Honest limits: OCR needs a system `tesseract` with language data — if missing, the CLI errors with install guidance instead of faking results. PDF text extraction needs `pip install pypdf`. HTML input is reduced to plain-text paragraphs. Page counts are estimates.
