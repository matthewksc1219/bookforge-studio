#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
合書工坊 BookForge Studio by LightSalt CLI v1.0.0
繁體中文：批量合併 TXT／Markdown／HTML／圖片清單，輸出 HTML／Markdown／EPUB／項目 JSON。
简体中文：批量合并 TXT／Markdown／HTML／图片清单，输出 HTML／Markdown／EPUB／项目 JSON。
English: Batch-merge TXT/Markdown/HTML/image lists into HTML, Markdown, EPUB or project JSON.

標準庫為主；OCR 需系統 tesseract，PDF 抽字需 pypdf／PyPDF2，缺失時誠實報錯，絕不假裝成功。
"""
from __future__ import annotations

import argparse
import html as html_lib
import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import zipfile
from dataclasses import dataclass, field
from html.parser import HTMLParser
from pathlib import Path

VERSION = "1.0.0"
APP_NAME = "合書工坊 BookForge Studio by LightSalt"
TEXT_EXTS = {".txt", ".md", ".markdown", ".html", ".htm"}
IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".svg"}
PAGE_CHARS = {"A4": 1800, "A5": 1100, "B5": 1400, "Letter": 1700}


# ---------------------------------------------------------------- utilities
def word_count(text: str) -> int:
    """CJK 字逐字計，拉丁詞逐詞計。"""
    cjk = len(re.findall(r"[㐀-鿿぀-ヿ가-힯]", text or ""))
    latin = len(re.findall(r"[A-Za-z0-9]+(?:['-][A-Za-z0-9]+)*", text or ""))
    return cjk + latin


def estimate_pages(chapters, page_size: str = "A5") -> int:
    per = PAGE_CHARS.get(page_size, 1100)
    total = sum(word_count(c.content) for c in chapters)
    # 每章另起一頁，至少 1 頁
    return max(1, sum(max(1, -(-word_count(c.content) // per)) for c in chapters)) if chapters else 0


def sanitize_filename(name: str, fallback: str = "bookforge") -> str:
    name = re.sub(r'[\\/:*?"<>|\x00-\x1f]', "_", (name or "").strip())
    name = re.sub(r"\s+", " ", name).strip(" .")
    return (name[:120].strip(" .") or fallback)


def prettify_stem(stem: str) -> str:
    s = re.sub(r"^\d+[\s._\-、）)]*", "", stem)
    s = re.sub(r"[_\-]+", " ", s).strip()
    return s or stem


class _TextExtractor(HTMLParser):
    """HTML → 純文字段落，同時抓 <title>／首個 <h1>。"""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts, self.title, self.h1 = [], "", ""
        self._skip = 0
        self._capture = None

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "noscript"):
            self._skip += 1
        elif tag in ("title", "h1") and not getattr(self, tag):
            self._capture = tag
        elif tag in ("p", "br", "div", "li", "h1", "h2", "h3", "h4", "tr"):
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript") and self._skip:
            self._skip -= 1
        if tag == self._capture:
            self._capture = None
        if tag in ("p", "div", "li", "h1", "h2", "h3", "h4"):
            self.parts.append("\n")

    def handle_data(self, data):
        if self._skip:
            return
        if self._capture:
            setattr(self, self._capture, (getattr(self, self._capture) + data).strip())
        self.parts.append(data)

    def text(self) -> str:
        raw = "".join(self.parts)
        lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in raw.splitlines()]
        out, blank = [], False
        for ln in lines:
            if ln:
                out.append(ln)
                blank = False
            elif out and not blank:
                out.append("")
                blank = True
        return "\n".join(out).strip()


@dataclass
class Chapter:
    title: str
    content: str = ""
    source: str = ""
    kind: str = "text"  # text | image
    image_path: str = ""

    @property
    def words(self) -> int:
        return word_count(self.content)


# ---------------------------------------------------------------- OCR / PDF
OCR_INSTALL_GUIDE = (
    "錯誤：找不到 tesseract OCR 引擎，未能辨識圖片文字（不會假裝成功）。\n"
    "错误：找不到 tesseract OCR 引擎，未能识别图片文字（不会假装成功）。\n"
    "Error: tesseract OCR engine not found; no text was recognised (not faking success).\n"
    "安裝指引 / 安装指引 / Install:\n"
    "  macOS:   brew install tesseract tesseract-lang\n"
    "  Ubuntu:  sudo apt install tesseract-ocr tesseract-ocr-chi-tra tesseract-ocr-chi-sim\n"
    "  Windows: https://github.com/UB-Mannheim/tesseract/wiki （安裝時勾選繁體／簡體中文語言包）\n"
    "裝好後執行 `tesseract --list-langs` 確認有 chi_tra / chi_sim / eng。"
)


def run_ocr(image: Path, lang: str = "chi_tra+chi_sim+eng") -> str:
    """跑系統 tesseract；冇引擎或冇語言包就拋 RuntimeError（誠實報錯）。"""
    exe = shutil.which("tesseract")
    if not exe:
        raise RuntimeError(OCR_INSTALL_GUIDE)
    if not image.is_file():
        raise RuntimeError(f"錯誤：圖片不存在 / 图片不存在 / Image not found: {image}")
    try:
        listed = subprocess.run([exe, "--list-langs"], capture_output=True, text=True, timeout=30)
        available = set(listed.stdout.split()) | set(listed.stderr.split())
    except Exception:
        available = set()
    wanted = [x for x in lang.split("+") if x]
    missing = [x for x in wanted if available and x not in available]
    if missing:
        raise RuntimeError(
            f"錯誤：tesseract 缺少語言包 {', '.join(missing)}；已安裝：{', '.join(sorted(available)) or '未知'}。\n"
            "请安装对应语言包后重试 / Please install the missing language data and retry."
        )
    proc = subprocess.run(
        [exe, str(image), "stdout", "-l", lang],
        capture_output=True, text=True, timeout=300,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"錯誤：tesseract 執行失敗 / OCR failed: {proc.stderr.strip()[:500]}")
    return proc.stdout.strip()


PDF_INSTALL_GUIDE = (
    "錯誤：未安裝 PDF 文字抽取程式庫，未能抽取 PDF 文字（不會假裝成功）。\n"
    "错误：未安装 PDF 文字抽取库，未能抽取 PDF 文字（不会假装成功）。\n"
    "Error: no PDF text library installed; nothing was extracted (not faking success).\n"
    "安裝 / 安装 / Install:  pip install pypdf"
)


def extract_pdf_text(path: Path) -> str:
    try:
        from pypdf import PdfReader  # type: ignore
    except ImportError:
        try:
            from PyPDF2 import PdfReader  # type: ignore
        except ImportError:
            raise RuntimeError(PDF_INSTALL_GUIDE)
    if not path.is_file():
        raise RuntimeError(f"錯誤：PDF 不存在 / PDF 不存在 / PDF not found: {path}")
    try:
        reader = PdfReader(str(path))
        pages = [(page.extract_text() or "").strip() for page in reader.pages]
    except Exception as exc:  # 壞檔／加密等如實報告
        raise RuntimeError(f"錯誤：PDF 讀取失敗（可能已加密或損壞）/ PDF read failed: {exc}")
    text = "\n\n".join(p for p in pages if p).strip()
    if not text:
        raise RuntimeError(
            "提示：PDF 內抽不到文字（可能是掃描圖像 PDF）；請先轉成圖片再用 `bookforge ocr` 辨識。\n"
            "No extractable text (likely a scanned PDF); convert pages to images and use `bookforge ocr`."
        )
    return text


# ---------------------------------------------------------------- loading
def _title_and_body(path: Path, raw: str, mode: str):
    """回傳 (章節標題, 正文)。mode: auto | filename | first-line"""
    ext = path.suffix.lower()
    file_title = prettify_stem(path.stem)
    if ext in (".html", ".htm"):
        parser = _TextExtractor()
        parser.feed(raw)
        body = parser.text()
        heading = parser.h1 or parser.title
        if mode == "filename":
            return file_title, body
        if heading:
            # 正文開頭若重覆標題，移除首行
            lines = body.splitlines()
            if lines and lines[0].strip() == heading.strip():
                body = "\n".join(lines[1:]).strip()
            return heading.strip(), body
        return file_title, body
    lines = raw.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    first_idx = next((i for i, ln in enumerate(lines) if ln.strip()), None)
    if first_idx is None:
        return file_title, ""
    first = lines[first_idx].strip()
    md_heading = re.match(r"^#{1,6}\s+(.+?)\s*#*$", first)
    if mode == "filename":
        body = raw.strip()
        if md_heading:  # 檔名作標題時，首行標題仍由正文移除避免重覆
            body = "\n".join(lines[first_idx + 1:]).strip()
        return file_title, body
    if md_heading:
        return md_heading.group(1).strip(), "\n".join(lines[first_idx + 1:]).strip()
    if mode == "first-line" or (mode == "auto" and len(first) <= 80 and not first.endswith(("。", "，", ",", "；", ";"))):
        return first, "\n".join(lines[first_idx + 1:]).strip()
    return file_title, raw.strip()


def load_inputs(inputs, title_from="auto", ocr_images=False, ocr_lang="chi_tra+chi_sim+eng"):
    """inputs: 檔案／目錄清單。回傳 (chapters, warnings)。目錄按檔名排序批量加入。"""
    chapters, warnings = [], []
    paths = []
    for item in inputs:
        p = Path(item)
        if p.is_dir():
            paths += sorted(
                (x for x in p.iterdir() if x.is_file() and x.suffix.lower() in TEXT_EXTS | IMAGE_EXTS | {".pdf"}),
                key=lambda x: x.name.lower(),
            )
        else:
            paths.append(p)
    for p in paths:
        if not p.is_file():
            warnings.append(f"找不到檔案，已略過 / 找不到文件，已略过 / Missing file skipped: {p}")
            continue
        ext = p.suffix.lower()
        if ext in IMAGE_EXTS:
            content = ""
            if ocr_images:
                content = run_ocr(p, ocr_lang)  # 缺引擎會拋錯，誠實中止
            chapters.append(Chapter(prettify_stem(p.stem), content, str(p), "image", str(p)))
        elif ext == ".pdf":
            chapters.append(Chapter(prettify_stem(p.stem), extract_pdf_text(p), str(p), "text"))
        elif ext in TEXT_EXTS:
            raw = p.read_text(encoding="utf-8", errors="replace")
            title, body = _title_and_body(p, raw, title_from)
            chapters.append(Chapter(title, body, str(p), "text"))
        else:
            warnings.append(f"不支援的格式，已略過 / 不支持的格式，已略过 / Unsupported format skipped: {p}")
    return chapters, warnings


def load_image_list(list_file, ocr_images=False, ocr_lang="chi_tra+chi_sim+eng"):
    """圖片清單：一行一個圖片路徑（# 開頭為註解），相對路徑以清單所在目錄為準。"""
    lf = Path(list_file)
    if not lf.is_file():
        raise RuntimeError(f"錯誤：圖片清單不存在 / 图片清单不存在 / Image list not found: {lf}")
    chapters, warnings = [], []
    for line in lf.read_text(encoding="utf-8", errors="replace").splitlines():
        entry = line.strip()
        if not entry or entry.startswith("#"):
            continue
        p = Path(entry)
        if not p.is_absolute():
            p = lf.parent / p
        if not p.is_file():
            warnings.append(f"清單圖片不存在，已略過 / 清单图片不存在，已略过 / Listed image missing, skipped: {entry}")
            continue
        content = run_ocr(p, ocr_lang) if ocr_images else ""
        chapters.append(Chapter(prettify_stem(p.stem), content, str(p), "image", str(p)))
    return chapters, warnings


# ---------------------------------------------------------------- preflight
def preflight(chapters, page_size="A5", output=None):
    """回傳 dict(errors, warnings, stats)。"""
    errors, warnings = [], []
    if not chapters:
        errors.append("沒有任何章節 / 没有任何章节 / No chapters")
    seen = {}
    for i, ch in enumerate(chapters, 1):
        if not ch.title.strip():
            errors.append(f"第 {i} 章沒有標題 / 第 {i} 章没有标题 / Chapter {i} has no title")
        if ch.kind == "text" and not ch.content.strip():
            warnings.append(f"「{ch.title}」正文為空 / 正文为空 / Empty chapter body")
        if ch.kind == "image" and not Path(ch.image_path).is_file():
            errors.append(f"「{ch.title}」圖片不存在：{ch.image_path} / Image missing")
        key = ch.title.strip().lower()
        if key in seen:
            warnings.append(f"章節標題重覆：「{ch.title}」/ 章节标题重复 / Duplicate chapter title")
        seen[key] = i
    if output:
        parent = Path(output).expanduser().parent
        if str(parent) and not parent.exists():
            errors.append(f"輸出目錄不存在：{parent} / 输出目录不存在 / Output directory does not exist")
    stats = {
        "chapters": len(chapters),
        "words": sum(c.words for c in chapters),
        "estimatedPages": estimate_pages(chapters, page_size),
        "pageSize": page_size,
        "images": sum(1 for c in chapters if c.kind == "image"),
    }
    return {"ok": not errors, "errors": errors, "warnings": warnings, "stats": stats}


def print_preflight(report):
    s = report["stats"]
    print(f"Preflight 檢查 / 检查 / check: 章節 chapters={s['chapters']} 字數 words={s['words']} "
          f"估算頁數 est.pages={s['estimatedPages']} ({s['pageSize']}) 圖片 images={s['images']}")
    for e in report["errors"]:
        print(f"  [錯誤 ERROR] {e}")
    for w in report["warnings"]:
        print(f"  [警告 WARN] {w}")
    print("  結果 / 结果 / Result: " + ("通過 OK" if report["ok"] else "未通過 FAILED"))


# ---------------------------------------------------------------- renderers
def _paragraphs(text):
    return [p.strip() for p in re.split(r"\n\s*\n", text or "") if p.strip()]


def render_html(book, chapters, toc=True, page_size="A5"):
    esc = html_lib.escape
    toc_html = ""
    if toc:
        items = "".join(f'<li><a href="#ch{i}">{esc(c.title)}</a></li>' for i, c in enumerate(chapters, 1))
        toc_html = f'<nav class="toc"><h2>目錄 / 目录 / Contents</h2><ol>{items}</ol></nav>'
    sections = []
    for i, c in enumerate(chapters, 1):
        body = "".join(f"<p>{esc(p).replace(chr(10), '<br>')}</p>" for p in _paragraphs(c.content))
        img = ""
        if c.kind == "image" and c.image_path:
            img = f'<p><img src="{esc(Path(c.image_path).name, quote=True)}" alt="{esc(c.title, quote=True)}"></p>'
        sections.append(f'<section id="ch{i}"><h2>{esc(c.title)}</h2>{img}{body}</section>')
    author = f'<p class="author">{esc(book["author"])}</p>' if book.get("author") else ""
    return (
        "<!DOCTYPE html>\n"
        f'<html lang="{esc(book["lang"], quote=True)}"><head><meta charset="utf-8">'
        f"<title>{esc(book['title'])}</title>"
        f"<style>@page{{size:{page_size};margin:2cm}}body{{font-family:serif;line-height:1.8;"
        "max-width:42em;margin:auto;padding:1em}section{page-break-before:always}"
        "img{max-width:100%}.toc li{margin:.3em 0}</style></head><body>"
        f"<header><h1>{esc(book['title'])}</h1>{author}</header>{toc_html}"
        + "".join(sections)
        + "</body></html>\n"
    )


def render_markdown(book, chapters, toc=True):
    out = [f"# {book['title']}", ""]
    if book.get("author"):
        out += [f"作者 / 作者 / Author: {book['author']}", ""]
    if toc:
        out += ["## 目錄 / 目录 / Contents", ""]
        out += [f"{i}. {c.title}" for i, c in enumerate(chapters, 1)]
        out.append("")
    for c in chapters:
        out += [f"## {c.title}", ""]
        if c.kind == "image" and c.image_path:
            out += [f"![{c.title}]({Path(c.image_path).name})", ""]
        if c.content.strip():
            out += [c.content.strip(), ""]
    return "\n".join(out).rstrip() + "\n"


def render_project_json(book, chapters, page_size="A5"):
    data = {
        "app": APP_NAME,
        "version": VERSION,
        "title": book["title"],
        "author": book.get("author", ""),
        "lang": book["lang"],
        "pageSize": page_size,
        "estimatedPages": estimate_pages(chapters, page_size),
        "chapters": [
            {
                "id": f"ch{i:03d}",
                "title": c.title,
                "kind": c.kind,
                "source": c.source,
                "image": Path(c.image_path).name if c.image_path else "",
                "content": c.content,
                "wordCount": c.words,
            }
            for i, c in enumerate(chapters, 1)
        ],
    }
    return json.dumps(data, ensure_ascii=False, indent=2) + "\n"


def write_epub(path, book, chapters):
    """真 EPUB 打包：mimetype 必須第一個且不壓縮。"""
    esc = html_lib.escape
    uid = "urn:bookforge:" + re.sub(r"[^A-Za-z0-9]+", "-", book["title"]).strip("-").lower()
    manifest_items, spine_items, nav_items = [], [], []
    image_entries = []  # (arcname, source Path, media-type, id)
    chapter_docs = []
    for i, c in enumerate(chapters, 1):
        cid = f"ch{i:03d}"
        img_html = ""
        if c.kind == "image" and c.image_path and Path(c.image_path).is_file():
            src = Path(c.image_path)
            arc = f"OEBPS/images/{i:03d}-{sanitize_filename(src.name)}"
            media = mimetypes.guess_type(src.name)[0] or "application/octet-stream"
            image_entries.append((arc, src, media, f"img{i:03d}"))
            img_html = f'<p><img src="images/{esc(Path(arc).name, quote=True)}" alt="{esc(c.title, quote=True)}"/></p>'
        body = "".join(f"<p>{esc(p).replace(chr(10), '<br/>')}</p>" for p in _paragraphs(c.content))
        doc = (
            '<?xml version="1.0" encoding="utf-8"?>\n'
            f'<html xmlns="http://www.w3.org/1999/xhtml" lang="{esc(book["lang"], quote=True)}">'
            f"<head><title>{esc(c.title)}</title></head><body><h2>{esc(c.title)}</h2>{img_html}{body}</body></html>\n"
        )
        chapter_docs.append((f"OEBPS/{cid}.xhtml", doc))
        manifest_items.append(f'<item id="{cid}" href="{cid}.xhtml" media-type="application/xhtml+xml"/>')
        spine_items.append(f'<itemref idref="{cid}"/>')
        nav_items.append(f'<li><a href="{cid}.xhtml">{esc(c.title)}</a></li>')
    for arc, _src, media, iid in image_entries:
        manifest_items.append(f'<item id="{iid}" href="images/{esc(Path(arc).name, quote=True)}" media-type="{media}"/>')
    nav = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" '
        f'lang="{esc(book["lang"], quote=True)}"><head><title>Contents</title></head>'
        f'<body><nav epub:type="toc"><h1>目錄 / 目录 / Contents</h1><ol>{"".join(nav_items)}</ol></nav></body></html>\n'
    )
    opf = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid">'
        '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">'
        f'<dc:identifier id="bookid">{esc(uid)}</dc:identifier>'
        f"<dc:title>{esc(book['title'])}</dc:title>"
        f"<dc:language>{esc(book['lang'])}</dc:language>"
        + (f"<dc:creator>{esc(book['author'])}</dc:creator>" if book.get("author") else "")
        + '<meta property="dcterms:modified">2026-01-01T00:00:00Z</meta></metadata>'
        '<manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'
        + "".join(manifest_items)
        + "</manifest><spine>" + "".join(spine_items) + "</spine></package>\n"
    )
    container = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">'
        '<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>'
        "</rootfiles></container>\n"
    )
    with zipfile.ZipFile(path, "w") as zf:
        zf.writestr(zipfile.ZipInfo("mimetype"), "application/epub+zip", compress_type=zipfile.ZIP_STORED)
        zf.writestr("META-INF/container.xml", container, compress_type=zipfile.ZIP_DEFLATED)
        zf.writestr("OEBPS/content.opf", opf, compress_type=zipfile.ZIP_DEFLATED)
        zf.writestr("OEBPS/nav.xhtml", nav, compress_type=zipfile.ZIP_DEFLATED)
        for arc, doc in chapter_docs:
            zf.writestr(arc, doc, compress_type=zipfile.ZIP_DEFLATED)
        for arc, src, _media, _iid in image_entries:
            zf.write(src, arc, compress_type=zipfile.ZIP_DEFLATED)


# ---------------------------------------------------------------- CLI
def _collect(args):
    chapters, warnings = [], []
    if getattr(args, "inputs", None):
        c, w = load_inputs(args.inputs, args.title_from, getattr(args, "ocr_images", False), args.ocr_lang)
        chapters += c
        warnings += w
    if getattr(args, "image_list", None):
        c, w = load_image_list(args.image_list, getattr(args, "ocr_images", False), args.ocr_lang)
        chapters += c
        warnings += w
    return chapters, warnings


def cmd_merge(args) -> int:
    try:
        chapters, warnings = _collect(args)
    except RuntimeError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    for w in warnings:
        print(f"[警告 WARN] {w}", file=sys.stderr)
    fmt = args.format
    output = args.output
    if not fmt and output:
        fmt = {".html": "html", ".htm": "html", ".md": "md", ".epub": "epub", ".json": "json"}.get(
            Path(output).suffix.lower(), "html")
    fmt = fmt or "html"
    if not output:
        ext = {"html": ".html", "md": ".md", "epub": ".epub", "json": ".json"}[fmt]
        output = sanitize_filename(args.title) + ext
    report = preflight(chapters, args.page_size, output)
    if args.preflight or not report["ok"]:
        print_preflight(report)
    if not report["ok"]:
        print("錯誤：preflight 未通過，未輸出檔案 / 未输出文件 / Preflight failed; nothing written.", file=sys.stderr)
        return 2
    book = {"title": args.title, "author": args.author, "lang": args.lang}
    out_path = Path(output)
    if fmt == "epub":
        write_epub(out_path, book, chapters)
    elif fmt == "md":
        out_path.write_text(render_markdown(book, chapters, not args.no_toc), encoding="utf-8")
    elif fmt == "json":
        out_path.write_text(render_project_json(book, chapters, args.page_size), encoding="utf-8")
    else:
        out_path.write_text(render_html(book, chapters, not args.no_toc, args.page_size), encoding="utf-8")
    print(f"完成 / 完成 / Done: {out_path}（{len(chapters)} 章 chapters，"
          f"{report['stats']['words']} 字 words，約 {report['stats']['estimatedPages']} 頁 pages）")
    return 0


def cmd_preflight(args) -> int:
    try:
        chapters, warnings = _collect(args)
    except RuntimeError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    for w in warnings:
        print(f"[警告 WARN] {w}")
    report = preflight(chapters, args.page_size, args.output)
    print_preflight(report)
    return 0 if report["ok"] else 2


def cmd_ocr(args) -> int:
    try:
        text = run_ocr(Path(args.image), args.lang)
    except RuntimeError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    if args.output:
        Path(args.output).write_text(text + "\n", encoding="utf-8")
        print(f"完成 / 完成 / Done: {args.output}")
    else:
        print(text)
    return 0


def cmd_extract_pdf(args) -> int:
    try:
        text = extract_pdf_text(Path(args.pdf))
    except RuntimeError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    if args.output:
        Path(args.output).write_text(text + "\n", encoding="utf-8")
        print(f"完成 / 完成 / Done: {args.output}")
    else:
        print(text)
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="bookforge",
        description=(
            "合書工坊 BookForge Studio by LightSalt — 批量合併文件、圖片清單，排版成書，輸出 HTML／Markdown／EPUB／項目 JSON。\n"
            "合书工坊 BookForge Studio by LightSalt — 批量合并文件、图片清单，排版成书，输出 HTML／Markdown／EPUB／项目 JSON。\n"
            "BookForge Studio by LightSalt （合書工坊） — batch-merge documents and image lists into a book: HTML, Markdown, EPUB or project JSON."
        ),
        epilog=(
            "例子 / 例子 / Examples:\n"
            "  bookforge merge ch1.txt ch2.md --title 我的書 -o mybook.epub\n"
            "  bookforge merge ./chapters --image-list images.txt --format html -o book.html\n"
            "  bookforge preflight ./chapters\n"
            "  bookforge ocr scan.png --lang chi_tra+eng -o scan.txt\n"
            "  bookforge extract-pdf notes.pdf -o notes.txt"
        ),
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument("--version", action="version", version=f"{APP_NAME} {VERSION}")
    sub = parser.add_subparsers(dest="command")

    def add_common(p):
        p.add_argument("inputs", nargs="*", help="TXT/MD/HTML/PDF/圖片檔或目錄 / 文件或目录 / files or a folder")
        p.add_argument("--image-list", help="圖片清單檔（一行一張）/ 图片清单文件 / image list file, one path per line")
        p.add_argument("--title-from", choices=["auto", "filename", "first-line"], default="auto",
                       help="章節標題來源：自動（首行標題優先）／檔名／首行 (default: auto)")
        p.add_argument("--page-size", choices=sorted(PAGE_CHARS), default="A5",
                       help="版面尺寸，用於頁數估算 / 版面尺寸 / page size for page estimate (default: A5)")
        p.add_argument("--ocr-images", action="store_true",
                       help="圖片章節同時用 tesseract OCR 辨識文字 / 同时 OCR / also OCR image chapters")
        p.add_argument("--ocr-lang", default="chi_tra+chi_sim+eng",
                       help="OCR 語言 (default: chi_tra+chi_sim+eng)")

    p_merge = sub.add_parser("merge", help="合併成書並輸出 / 合并成书并输出 / merge into a book")
    add_common(p_merge)
    p_merge.add_argument("--title", default="未命名書籍", help="書名 / 书名 / book title")
    p_merge.add_argument("--author", default="", help="作者 / 作者 / author")
    p_merge.add_argument("--lang", default="zh-Hant", help="語言標籤，如 zh-Hant / zh-CN / en (default: zh-Hant)")
    p_merge.add_argument("--format", choices=["html", "md", "epub", "json"],
                         help="輸出格式；省略則由 -o 副檔名推斷 / 输出格式 / output format")
    p_merge.add_argument("-o", "--output", help="輸出檔案 / 输出文件 / output file")
    p_merge.add_argument("--no-toc", action="store_true", help="不加目錄 / 不加目录 / omit table of contents")
    p_merge.add_argument("--preflight", action="store_true", help="輸出前先做 preflight 檢查並顯示報告")
    p_merge.set_defaults(func=cmd_merge)

    p_pre = sub.add_parser("preflight", help="只檢查不輸出 / 只检查不输出 / check only, write nothing")
    add_common(p_pre)
    p_pre.add_argument("-o", "--output", help="預定輸出路徑（檢查目錄是否存在）/ planned output path")
    p_pre.set_defaults(func=cmd_preflight)

    p_ocr = sub.add_parser("ocr", help="用系統 tesseract 辨識圖片文字 / 识别图片文字 / OCR an image")
    p_ocr.add_argument("image", help="圖片檔 / 图片文件 / image file")
    p_ocr.add_argument("--lang", default="chi_tra+chi_sim+eng",
                       help="OCR 語言 (default: chi_tra+chi_sim+eng)")
    p_ocr.add_argument("-o", "--output", help="輸出文字檔；省略則印出 / output text file")
    p_ocr.set_defaults(func=cmd_ocr)

    p_pdf = sub.add_parser("extract-pdf", help="抽取 PDF 文字（需 pypdf）/ 抽取 PDF 文字 / extract PDF text")
    p_pdf.add_argument("pdf", help="PDF 檔 / PDF 文件 / PDF file")
    p_pdf.add_argument("-o", "--output", help="輸出文字檔；省略則印出 / output text file")
    p_pdf.set_defaults(func=cmd_extract_pdf)
    return parser


def main(argv=None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    if not getattr(args, "func", None):
        parser.print_help()
        return 0
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
