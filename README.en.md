# FolioBinder by LightSalt

Merge multi-source documents and images → organise chapters → typeset a book → export PDF / EPUB / HTML / Markdown / DOCX. Built-in OCR, local-first, Simple / Advanced dual modes, Traditional Chinese / Simplified Chinese / English. For teachers, church workers, elder memoirs, family collections, and self-publishers from beginner to professional editor.

[繁體中文](README.md) · [简体中文](README.zh-CN.md) · [User Guide](docs/USER-GUIDE.md)

## Features

- **Merge**: add PDF, DOCX, TXT, Markdown, HTML and images into one manuscript; drag to reorder.
- **Chapters**: add / rename / reorder / merge chapters; cover, table of contents and page numbers generated automatically.
- **Typesetting**: trim size, margins, fonts, font size, line spacing, chapter styles; print preview.
- **Template start**: 5 trilingual book templates (large-print elder memoir, family album, church booklet, school workbook, novel); applying one only appends a chapter skeleton and never deletes your content. EPUB export writes description / publisher / ISBN (check-digit validated) / subjects plus honest accessibility metadata.
- **OCR**: Tesseract.js recognises Traditional / Simplified Chinese and English on-device; edit and proofread results segment by segment.
- **Export**: PDF, EPUB, HTML, Markdown, DOCX.
- **AI Agents (optional, up to 5 keys)**: OCR correction, proofreading, summaries / contents, translation, layout advice. Free-first (no card preferred), local agents (Ollama / LM Studio / Jan / GPT4All / LocalAI / llama.cpp) for privacy; core local features work without any key. See [docs/AI-AGENTS.md](docs/AI-AGENTS.md).

## Quick start

1. Open `index.html` in a browser (or via a local server / deployed URL; installable as a PWA).
2. Simple mode in three steps: ① Add material → ② Organise chapters → ③ Export the book.
3. Switch to Advanced mode for professional controls; language, font size and mode choices are remembered.

> **First launch needs a network connection to load libraries / OCR language packs; not labelled 100% offline.** After caching, core features work offline.

## Modes and accessibility

- Simple mode: large text, large buttons, few steps for beginners and elders. Advanced mode: full professional controls.
- Child mode with parent/teacher (picture-led, keys / ads / external links hidden), elder extra-large text with read-aloud, SEN low-stimulation / focus mode, high contrast, three font sizes, reduced motion, keyboard and screen-reader support.

## Privacy, ads and church mode

- Files and AI keys stay on your device and are never uploaded to a backend; project exports strip keys automatically. See [docs/PRIVACY.md](docs/PRIVACY.md).
- The free version reserves clearly-labelled, closable ad slots (auto-hidden in elder / SEN / focus modes); the paid version removes ads and adds advanced features (switch reserved, not yet charging). **Church mode never carries ads**, including the free version.

## CLI

The command-line version lives in `cli/`; run `cli --help` for authoritative usage (batch merge / convert / OCR). It shares format specs with the WebApp; unverified platforms are labelled honestly.

## Limitations (stated honestly)

- First launch needs a network connection to load libraries / OCR language packs; not labelled 100% offline. Browser storage is limited; back up large manuscripts in parts.
- OCR and AI results can be wrong; proofread important content. AI usage costs are yours; check official sites for free-tier limits before applying.
- A quick check found no identical same-category product for "FolioBinder by LightSalt", but formal trademark / domain / social checks are not complete; no clearance is claimed, and they must be resolved before public promotion or charging ([docs/NAME-AND-DESIGN.md](docs/NAME-AND-DESIGN.md)).
- Unverified: real-device layout and read-aloud quality, live AI key connections, print-shop PDF acceptance.

## Docs

[Product comparison](docs/PRODUCT-COMPARISON.md) · [Platform recommendation](docs/PLATFORM-RECOMMENDATION.md) · [Third-party licences](docs/LICENSES.md) · [AI agents](docs/AI-AGENTS.md) · [Privacy](docs/PRIVACY.md) · [Name & design](docs/NAME-AND-DESIGN.md) · [Changelog](CHANGELOG.md)

## Licence

MIT (see [LICENSE](LICENSE)). Third-party licences: [docs/LICENSES.md](docs/LICENSES.md).
