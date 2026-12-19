# -*- coding: utf-8 -*-
"""FolioBinder CLI 測試 (unittest)。執行：python3 -m unittest tests.test_cli -v"""
import json
import os
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CLI = ROOT / "cli" / "foliobinder.py"
sys.path.insert(0, str(ROOT / "cli"))
import foliobinder  # noqa: E402

# 1x1 PNG
PNG_1PX = bytes.fromhex(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489"
    "0000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082")


def run_cli(args, env=None, cwd=None):
    full_env = dict(os.environ)
    if env:
        full_env.update(env)
    return subprocess.run([sys.executable, str(CLI)] + args,
                          capture_output=True, text=True, env=full_env, cwd=cwd, timeout=120)


class CliTestBase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self.tmp.name)
        (self.dir / "01-第一章.txt").write_text("第一章 起源\n\n好耐以前，有一本書。\n\n第二段內容。\n", encoding="utf-8")
        (self.dir / "02-second.md").write_text("# Second Chapter\n\nHello **world**, this is chapter two.\n", encoding="utf-8")
        (self.dir / "03-third.html").write_text(
            "<html><head><title>Ignored</title><script>alert(1)</script></head>"
            "<body><h1>第三章</h1><p>HTML 段落一。</p><p>段落二 &amp; 符號。</p></body></html>",
            encoding="utf-8")
        (self.dir / "cover.png").write_bytes(PNG_1PX)
        (self.dir / "images.txt").write_text("# 圖片清單\ncover.png\n", encoding="utf-8")

    def tearDown(self):
        self.tmp.cleanup()

    def merge(self, out_name, extra=()):
        out = self.dir / out_name
        proc = run_cli(["merge", str(self.dir / "01-第一章.txt"), str(self.dir / "02-second.md"),
                        str(self.dir / "03-third.html"),
                        "--image-list", str(self.dir / "images.txt"),
                        "--title", "測試之書", "--author", "作者甲",
                        "-o", str(out)] + list(extra))
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        return out, proc


class TestMergeOutputs(CliTestBase):
    def test_merge_html(self):
        out, _ = self.merge("book.html")
        text = out.read_text(encoding="utf-8")
        self.assertIn("<title>測試之書</title>", text)
        self.assertIn("第一章 起源", text)
        self.assertIn("Second Chapter", text)
        self.assertIn("第三章", text)
        self.assertIn("目錄", text)               # TOC
        self.assertIn('href="#ch1"', text)
        self.assertNotIn("alert(1)", text)        # script 已移除
        self.assertIn("段落二 &amp; 符號", text)   # 已 escape

    def test_merge_markdown(self):
        out, _ = self.merge("book.md")
        text = out.read_text(encoding="utf-8")
        self.assertTrue(text.startswith("# 測試之書"))
        self.assertIn("## 目錄", text)
        self.assertIn("## Second Chapter", text)
        self.assertIn("![cover](cover.png)", text)

    def test_merge_epub_structure(self):
        out, _ = self.merge("book.epub")
        with zipfile.ZipFile(out) as zf:
            names = zf.namelist()
            self.assertEqual(names[0], "mimetype")
            info = zf.getinfo("mimetype")
            self.assertEqual(info.compress_type, zipfile.ZIP_STORED)
            self.assertEqual(zf.read("mimetype"), b"application/epub+zip")
            for required in ("META-INF/container.xml", "OEBPS/content.opf", "OEBPS/nav.xhtml",
                             "OEBPS/ch001.xhtml", "OEBPS/ch002.xhtml"):
                self.assertIn(required, names)
            self.assertTrue(any(n.startswith("OEBPS/images/") and n.endswith(".png") for n in names),
                            "EPUB 應嵌入圖片")
            opf = zf.read("OEBPS/content.opf").decode("utf-8")
            self.assertIn("測試之書", opf)
            self.assertIn('properties="nav"', opf)
            nav = zf.read("OEBPS/nav.xhtml").decode("utf-8")
            self.assertIn("第一章 起源", nav)

    def test_merge_project_json(self):
        out, _ = self.merge("project.json")
        data = json.loads(out.read_text(encoding="utf-8"))
        self.assertEqual(data["title"], "測試之書")
        self.assertEqual(len(data["chapters"]), 4)  # 3 文 + 1 圖
        self.assertEqual(data["chapters"][1]["title"], "Second Chapter")
        self.assertEqual(data["chapters"][3]["kind"], "image")
        self.assertGreater(data["estimatedPages"], 0)

    def test_format_inferred_and_no_toc(self):
        out, _ = self.merge("notoc.html", extra=["--no-toc"])
        self.assertNotIn('class="toc"', out.read_text(encoding="utf-8"))

    def test_directory_batch_and_title_from_filename(self):
        sub = self.dir / "chapters"
        sub.mkdir()
        (sub / "甲篇.txt").write_text("正文內容甲。\n", encoding="utf-8")
        (sub / "乙篇.txt").write_text("正文內容乙。\n", encoding="utf-8")
        out = self.dir / "dir.md"
        proc = run_cli(["merge", str(sub), "--title-from", "filename", "-o", str(out)])
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        text = out.read_text(encoding="utf-8")
        self.assertIn("## 甲篇", text)
        self.assertIn("## 乙篇", text)


class TestPreflight(CliTestBase):
    def test_preflight_ok(self):
        proc = run_cli(["preflight", str(self.dir / "01-第一章.txt"), str(self.dir / "02-second.md")])
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertIn("通過", proc.stdout)
        self.assertIn("chapters=2", proc.stdout)

    def test_preflight_no_chapters_fails(self):
        proc = run_cli(["preflight", str(self.dir / "missing.txt")])
        self.assertEqual(proc.returncode, 2)
        self.assertIn("未通過", proc.stdout)

    def test_merge_preflight_flag_and_empty_chapter_warning(self):
        (self.dir / "empty.txt").write_text("只有標題\n", encoding="utf-8")
        out = self.dir / "x.html"
        proc = run_cli(["merge", str(self.dir / "empty.txt"), "--preflight", "-o", str(out)])
        self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
        self.assertIn("WARN", proc.stdout)
        self.assertTrue(out.is_file())

    def test_preflight_function_duplicate_and_pages(self):
        chapters = [foliobinder.Chapter("同名", "字" * 500), foliobinder.Chapter("同名", "字" * 500)]
        report = foliobinder.preflight(chapters, "A5")
        self.assertTrue(report["ok"])
        self.assertTrue(any("重覆" in w for w in report["warnings"]))
        self.assertEqual(report["stats"]["words"], 1000)
        self.assertGreaterEqual(report["stats"]["estimatedPages"], 2)  # 每章另起一頁


class TestOcrAndPdfHonesty(CliTestBase):
    def test_ocr_missing_engine_honest_error(self):
        # PATH 清空 → 找不到 tesseract，必須誠實報錯畀安裝指引，唔可假裝成功
        proc = run_cli(["ocr", str(self.dir / "cover.png")], env={"PATH": "/nonexistent-foliobinder"})
        self.assertEqual(proc.returncode, 2)
        combined = proc.stdout + proc.stderr
        self.assertIn("tesseract", combined)
        self.assertIn("brew install", combined)  # 安裝指引
        self.assertNotIn("完成", combined)

    def test_ocr_missing_image_with_engine_absent_still_honest(self):
        proc = run_cli(["ocr", str(self.dir / "nope.png")], env={"PATH": "/nonexistent-foliobinder"})
        self.assertEqual(proc.returncode, 2)

    def test_extract_pdf_honest(self):
        fake = self.dir / "fake.pdf"
        fake.write_bytes(b"this is not a pdf")
        proc = run_cli(["extract-pdf", str(fake)])
        self.assertEqual(proc.returncode, 2)
        combined = proc.stdout + proc.stderr
        # 有 pypdf → 讀取失敗；冇 pypdf → 安裝指引。兩者都唔可假裝成功。
        self.assertTrue("pip install pypdf" in combined or "失敗" in combined, combined)


class TestHelpersAndHelp(unittest.TestCase):
    def test_word_count_mixed(self):
        self.assertEqual(foliobinder.word_count("你好世界 hello world"), 6)

    def test_sanitize_filename(self):
        self.assertEqual(foliobinder.sanitize_filename('a/b:c*d?e"f<g>h|i'), "a_b_c_d_e_f_g_h_i")
        self.assertEqual(foliobinder.sanitize_filename("   "), "foliobinder")

    def test_help_trilingual_and_version(self):
        proc = run_cli(["--help"])
        self.assertEqual(proc.returncode, 0)
        self.assertIn("匯冊匠", proc.stdout)
        self.assertIn("汇册匠", proc.stdout)
        self.assertIn("FolioBinder", proc.stdout)
        proc = run_cli(["--version"])
        self.assertIn("1.3.1", proc.stdout)


if __name__ == "__main__":
    unittest.main()
