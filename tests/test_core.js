/* BookForge Studio core tests — Node assert, no deps. Run: node tests/test_core.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

function loadCore() {
  const candidates = ['../js/core.js', '../core.js', '../assets/core.js', '../src/core.js'];
  for (const rel of candidates) {
    const p = path.join(__dirname, rel);
    if (fs.existsSync(p)) return require(p);
  }
  throw new Error('core.js not found in any known location: ' + candidates.join(', '));
}
const core = loadCore();

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok - ' + name); }
  catch (e) { failed++; console.log('  FAIL - ' + name + '\n       ' + e.message); }
}
function project(chapters, meta, settings) {
  const p = core.defaultProject();
  p.meta = Object.assign(p.meta, { title: '測試之書', author: '作者甲' }, meta || {});
  p.settings = Object.assign(p.settings, settings || {});
  p.chapters = chapters;
  return p;
}
const ch = (title, content) => core.createChapter({ title, content });
const PNG_DATA_URL = 'data:image/png;base64,iVBORw0KGgo='; // fake tiny test image marker

console.log('core.js tests');

/* ---- chapter operations ---- */
test('addChapter appends and inserts at index, pure', () => {
  const a = [ch('一', '甲')];
  const b = core.addChapter(a, { title: '二', content: '乙' });
  assert.strictEqual(b.length, 2); assert.strictEqual(a.length, 1);
  const c = core.addChapter(b, { title: '插入' }, 1);
  assert.deepStrictEqual(c.map(x => x.title), ['一', '插入', '二']);
});
test('moveChapter reorders, invalid index is no-op', () => {
  const list = [ch('一', ''), ch('二', ''), ch('三', '')];
  assert.deepStrictEqual(core.moveChapter(list, 0, 2).map(x => x.title), ['二', '三', '一']);
  assert.deepStrictEqual(core.moveChapter(list, 9, 0).map(x => x.title), ['一', '二', '三']);
  assert.deepStrictEqual(list.map(x => x.title), ['一', '二', '三']);
});
test('mergeChapters merges next chapter with heading, pure', () => {
  const list = [ch('一', '內容一'), ch('二', '內容二'), ch('三', '內容三')];
  const merged = core.mergeChapters(list, 0);
  assert.strictEqual(merged.length, 2);
  assert.ok(merged[0].content.includes('內容一') && merged[0].content.includes('## 二') && merged[0].content.includes('內容二'));
  assert.strictEqual(list.length, 3);
});
test('mergeChapters refuses image chapters / last index', () => {
  const img = core.createChapter({ title: '圖', type: 'image', imageDataUrl: PNG_DATA_URL });
  assert.strictEqual(core.mergeChapters([ch('一', 'x'), img], 0).length, 2);
  assert.strictEqual(core.mergeChapters([ch('一', 'x')], 0).length, 1);
});
test('splitChapter splits at paragraph, titles second part', () => {
  const list = [ch('長章', '段一\n\n段二\n\n段三\n\n段四')];
  const out = core.splitChapter(list, 0);
  assert.strictEqual(out.length, 2);
  assert.strictEqual(out[0].content, '段一\n\n段二');
  assert.strictEqual(out[1].content, '段三\n\n段四');
  assert.ok(out[1].title.includes('(2)'));
  assert.strictEqual(core.splitChapter([ch('短', '只有一段')], 0).length, 1);
});
test('deleteChapter and undo stack', () => {
  assert.strictEqual(core.deleteChapter([ch('一', ''), ch('二', '')], 0)[0].title, '二');
  const undo = core.createUndoStack(5);
  undo.push({ n: 1 }); undo.push({ n: 2 });
  assert.deepStrictEqual(undo.undo({ n: 3 }), { n: 2 });
  assert.deepStrictEqual(undo.redo({ n: 2 }), { n: 3 });
});

/* ---- TOC / pages / preflight ---- */
test('generateTOC lists titles with non-decreasing pages', () => {
  const toc = core.generateTOC(project([ch('一', '字'.repeat(50)), ch('二', '字'.repeat(5000)), ch('三', '短')]));
  assert.deepStrictEqual(toc.map(t => t.title), ['一', '二', '三']);
  assert.ok(toc[1].page >= toc[0].page && toc[2].page > toc[1].page);
});
test('estimatePages grows with content; A4 fits more than A5', () => {
  const small = core.estimatePages(project([ch('一', '短')]));
  const big = core.estimatePages(project([ch('一', '字'.repeat(20000))]));
  assert.ok(big > small && small >= 2); // cover + toc + chapter
  const a4 = core.estimatePages(project([ch('一', '字'.repeat(20000))], {}, { pageSize: 'A4' }));
  assert.ok(a4 < big);
});
test('preflight: empty project errors, good project ok', () => {
  const bad = core.preflight(project([]));
  assert.strictEqual(bad.ok, false);
  assert.ok(bad.issues.some(i => i.code === 'noChapters' && i.level === 'error'));
  const good = core.preflight(project([ch('一', '內容')]));
  assert.strictEqual(good.ok, true);
  assert.strictEqual(good.chapterCount, 1);
  assert.ok(good.totalWords >= 2 && good.estimatedPages >= 1);
});
test('preflight flags missing image and empty chapter', () => {
  const img = core.createChapter({ title: '圖', type: 'image' });
  const r = core.preflight(project([img, ch('空', '')]));
  assert.strictEqual(r.ok, false);
  assert.ok(r.issues.some(i => i.code === 'missingImage'));
  assert.ok(r.issues.some(i => i.code === 'emptyChapter'));
});

test('preflight v1.1: noToc / duplicate titles / noContent / noAuthor', () => {
  const noToc = core.preflight(project([ch('一', '內容'), ch('二', '內容二')], {}, { autoToc: false }));
  assert.ok(noToc.issues.some(i => i.code === 'noToc' && i.level === 'warn'));
  const dup = core.preflight(project([ch('同名', 'a'), ch('同名', 'b')]));
  assert.ok(dup.issues.some(i => i.code === 'duplicateChapterTitle'));
  const empty = core.preflight(project([ch('空一', ''), ch('空二', '  ')]));
  assert.ok(empty.issues.some(i => i.code === 'noContent' && i.level === 'error'));
  assert.strictEqual(empty.ok, false);
  const noAuthor = core.preflight(project([ch('一', '內容')], { author: '' }));
  assert.ok(noAuthor.issues.some(i => i.code === 'noAuthor' && i.level === 'info'));
});
test('exportGate: errors block, warnings confirm, clean passes', () => {
  assert.strictEqual(core.exportGate(project([])).blocked, true);
  const warn = core.exportGate(project([ch('一', '內容'), ch('二', '內容')], {}, { autoToc: false }));
  assert.strictEqual(warn.blocked, false); assert.strictEqual(warn.needsConfirm, true);
  const clean = core.exportGate(project([ch('一', '內容')]));
  assert.strictEqual(clean.blocked, false); assert.strictEqual(clean.needsConfirm, false);
});

/* ---- exports ---- */
test('toMarkdown has title, TOC, chapters, image note', () => {
  const img = core.createChapter({ title: '插圖', type: 'image', caption: '圖說', imageDataUrl: 'data:image/png;base64,' + 'A'.repeat(300000) });
  const md = core.toMarkdown(project([ch('一', '內容一'), img]));
  assert.ok(md.startsWith('# 測試之書'));
  assert.ok(md.includes('## Contents') && md.includes('1. 一'));
  assert.ok(md.includes('## 一') && md.includes('內容一'));
  assert.ok(md.includes('Image: 圖說'));
});
test('toHTML is standalone, has TOC/@page, escapes markup', () => {
  const html = core.toHTML(project([ch('<script>alert(1)</script>', '正文 & 符號')]));
  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(html.includes('@page') && html.includes('class="toc"'));
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;') && html.includes('&amp;'));
});
test('epubFiles structure: mimetype, container, opf, nav, chapters', () => {
  const files = core.epubFiles(project([ch('一', '內容一'), ch('二', '內容二')]));
  assert.strictEqual(files['mimetype'], 'application/epub+zip');
  assert.ok(files['META-INF/container.xml'].includes('OEBPS/content.opf'));
  assert.ok(files['OEBPS/content.opf'].includes('測試之書'));
  assert.ok(files['OEBPS/content.opf'].includes('properties="nav"'));
  assert.ok(files['OEBPS/nav.xhtml'].includes('一') && files['OEBPS/nav.xhtml'].includes('ch1.xhtml'));
  assert.ok(files['OEBPS/ch1.xhtml'].includes('內容一'));
  assert.ok(files['OEBPS/ch2.xhtml'].includes('內容二'));
});
test('epubFiles embeds image as base64 entry + manifest item', () => {
  const img = core.createChapter({ title: '插圖', type: 'image', caption: '圖說', imageDataUrl: PNG_DATA_URL });
  const files = core.epubFiles(project([img]));
  const imgKey = Object.keys(files).find(k => k.startsWith('OEBPS/images/'));
  assert.ok(imgKey && imgKey.endsWith('.png'));
  assert.deepStrictEqual(files[imgKey], { base64: 'iVBORw0KGgo=' });
  assert.ok(files['OEBPS/content.opf'].includes('image/png'));
  assert.ok(files['OEBPS/ch1.xhtml'].includes('<img'));
});
test('epubFiles escapes title in OPF', () => {
  const files = core.epubFiles(project([ch('一', 'x')], { title: 'A & B <C>' }));
  assert.ok(files['OEBPS/content.opf'].includes('A &amp; B &lt;C&gt;'));
});

/* ---- OCR cleanup / keys / ads / providers ---- */
test('cleanOcrText joins broken CJK lines, keeps sentence breaks', () => {
  assert.strictEqual(core.cleanOcrText('這是一句被截\n斷的中文。\n下一句。'), '這是一句被截斷的中文。\n下一句。');
});
test('cleanOcrText de-hyphenates and collapses spaces/blanks', () => {
  assert.strictEqual(core.cleanOcrText('exam-\nple   word\r\n\r\n\r\nnext'), 'example word\n\nnext');
});
test('stripKeys removes nested keys/tokens, keeps content', () => {
  const input = { title: '書', apiKey: 'FAKE-test-key', agents: [{ name: 'a', token: 'FAKE', key: 'FAKE' }],
                  nested: { password: 'FAKE', keep: 1 }, list: [{ secret: 'FAKE', v: 2 }] };
  const out = core.stripKeys(input);
  const s = JSON.stringify(out);
  assert.ok(!/apiKey|token|password|secret|"key"/.test(s));
  assert.strictEqual(out.title, '書'); assert.strictEqual(out.nested.keep, 1); assert.strictEqual(out.list[0].v, 2);
  assert.strictEqual(input.apiKey, 'FAKE-test-key'); // original untouched
});
test('adVisible: free adult sees demo, church/paid/child/elder/SEN/focus never', () => {
  assert.strictEqual(core.adVisible({}), true);
  for (const opts of [{ church: true }, { paid: true }, { mode: 'child' }, { age: 'child' },
                      { elder: true }, { sen: true }, { focus: true }]) {
    assert.strictEqual(core.adVisible(opts), false, JSON.stringify(opts));
  }
});
test('detectProvider recognises fake test key prefixes', () => {
  assert.strictEqual(core.detectProvider('sk-ant-FAKE-test'), 'anthropic');
  assert.strictEqual(core.detectProvider('sk-or-FAKE-test'), 'openrouter');
  assert.strictEqual(core.detectProvider('gsk_FAKEtest'), 'groq');
  assert.strictEqual(core.detectProvider('hf_FAKEtest'), 'huggingface');
  assert.strictEqual(core.detectProvider('xai-FAKEtest'), 'xai');
  assert.strictEqual(core.detectProvider('sk-FAKEtest'), 'openai-or-compatible');
  assert.strictEqual(core.detectProvider('whatever-FAKE'), 'custom');
  assert.strictEqual(core.detectProvider(''), null);
  assert.strictEqual(core.detectProvider(null), null);
});
test('recommendProviders: local first, free budget excludes paid, no Gemini', () => {
  const all = core.recommendProviders({});
  assert.strictEqual(all[0].kind, 'local');
  assert.ok(!all.some(p => p.id === 'gemini' || p.id === 'google'));
  assert.ok(core.recommendProviders({ budget: 'free' }).every(p => p.kind !== 'paid'));
  assert.ok(core.recommendProviders({ privacy: 'local' }).every(p => p.kind === 'local' || p.kind === 'custom'));
});

/* ---- text helpers ---- */
test('wordCount counts CJK per char + latin per word', () => {
  assert.strictEqual(core.wordCount('你好世界 hello world'), 6);
  assert.strictEqual(core.wordCount(''), 0);
  assert.strictEqual(core.wordCount(null), 0);
});
test('escapeHtml escapes all five specials', () => {
  assert.strictEqual(core.escapeHtml('<a href="x">&\'</a>'),
    '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
});
test('sanitizeFilename strips path/illegal chars, fallback works', () => {
  const out = core.sanitizeFilename('a/b:c*d?e"f<g>h|i');
  assert.ok(!/[\\/:*?"<>|]/.test(out));
  assert.strictEqual(core.sanitizeFilename('   '), 'book');
  assert.strictEqual(core.sanitizeFilename('', 'fallback-name'), 'fallback-name');
  assert.ok(core.sanitizeFilename('字'.repeat(300)).length <= 120);
});
test('htmlToText strips script/style and tags', () => {
  const t = core.htmlToText('<p>第一段</p><script>alert(1)</script><p>第二段 &amp; more</p>');
  assert.ok(t.includes('第一段') && t.includes('第二段 & more') && !t.includes('alert'));
});
test('validateFileSize thresholds', () => {
  assert.strictEqual(core.validateFileSize(1024).level, 'ok');
  assert.strictEqual(core.validateFileSize(60 * 1024 * 1024).level, 'warn');
  assert.strictEqual(core.validateFileSize(200 * 1024 * 1024).ok, false);
});
test('defaultProject/defaultSettings shape', () => {
  const p = core.defaultProject();
  assert.strictEqual(p.version, '1.2.0');
  assert.deepStrictEqual(p.chapters, []);
  assert.strictEqual(p.settings.pageSize, 'A5');
  assert.strictEqual(p.meta.language, 'zh-Hant');
  assert.deepStrictEqual([p.meta.description, p.meta.publisher, p.meta.isbn, p.meta.subjects], ['', '', '', '']);
});


/* ---- v1.2 book templates ---- */
test('BOOK_TEMPLATES: five templates, trilingual names, skeleton + settings', () => {
  assert.deepStrictEqual(core.BOOK_TEMPLATES.map(t => t.id),
    ['elder-memoir', 'family-album', 'church-booklet', 'school-workbook', 'novel']);
  for (const tpl of core.BOOK_TEMPLATES) {
    for (const lang of ['zh-Hant', 'zh-Hans', 'en']) {
      assert.ok(tpl.name[lang], tpl.id + ' name ' + lang);
      assert.ok(tpl.chapters.length >= 5);
      for (const c of tpl.chapters) {
        assert.ok(c.title[lang] && c.prompt[lang], tpl.id + ' chapter ' + lang);
      }
    }
    assert.ok(tpl.settings.pageSize && tpl.settings.coverTemplate);
  }
  const elder = core.BOOK_TEMPLATES[0];
  assert.ok(elder.settings.fontSizePt >= 14 && elder.settings.lineHeight >= 1.8); // large print
});
test('applyBookTemplate appends skeleton, keeps meta/chapters, merges settings, pure', () => {
  const before = project([ch('我的章', '原有內容')], { title: '保留書名' }, { fontSizePt: 11, marginMm: 18 });
  const out = core.applyBookTemplate(before, 'elder-memoir', 'zh-Hant');
  assert.strictEqual(before.chapters.length, 1); // original untouched
  assert.strictEqual(out.meta.title, '保留書名');
  assert.strictEqual(out.chapters[0].title, '我的章');
  assert.strictEqual(out.chapters[0].content, '原有內容');
  assert.strictEqual(out.chapters.length, 1 + 6);
  assert.strictEqual(out.chapters[1].title, '我的根');
  assert.ok(out.chapters[1].content.length > 5); // guiding prompt as starting content
  assert.strictEqual(out.settings.fontSizePt, 14);
  assert.strictEqual(out.settings.pageSize, 'B5');
});
test('applyBookTemplate localises skeleton (en / zh-Hans), unknown id returns clone', () => {
  const en = core.applyBookTemplate(project([]), 'novel', 'en');
  assert.strictEqual(en.chapters[0].title, 'Prologue');
  const hans = core.applyBookTemplate(project([]), 'church-booklet', 'zh-Hans');
  assert.strictEqual(hans.chapters[0].title, '欢迎词');
  const orig = project([ch('一', '內容')]);
  const same = core.applyBookTemplate(orig, 'no-such-template', 'en');
  assert.deepStrictEqual(same.chapters.map(c => c.title), ['一']);
  assert.notStrictEqual(same, orig);
});

/* ---- v1.2 ISBN + EPUB metadata / accessibility ---- */
test('isValidIsbn: ISBN-13 and ISBN-10 (incl. X) check digits', () => {
  assert.strictEqual(core.isValidIsbn('978-0-13-468599-1'), true);
  assert.strictEqual(core.isValidIsbn('9780134685991'), true);
  assert.strictEqual(core.isValidIsbn('0-306-40615-2'), true);
  assert.strictEqual(core.isValidIsbn('0-8044-2957-X'), true);
  assert.strictEqual(core.isValidIsbn('978-0-13-468599-2'), false); // bad check digit
  assert.strictEqual(core.isValidIsbn('0-306-40615-3'), false);
  assert.strictEqual(core.isValidIsbn('12345'), false);
  assert.strictEqual(core.isValidIsbn(''), false);
  assert.strictEqual(core.isValidIsbn(null), false);
});
test('epubFiles metadata: description/publisher/subjects/date + ISBN identifier', () => {
  const p = project([ch('一', '內容')], {
    description: '一本回憶錄', publisher: '光鹽出版',
    isbn: '978-0-13-468599-1', subjects: '歷史, 香港、回憶錄', date: '2026'
  });
  const opf = core.epubFiles(p)['OEBPS/content.opf'];
  assert.ok(opf.includes('<dc:identifier id="bookid">urn:isbn:9780134685991</dc:identifier>'));
  assert.ok(opf.includes('<dc:description>一本回憶錄</dc:description>'));
  assert.ok(opf.includes('<dc:publisher>光鹽出版</dc:publisher>'));
  assert.strictEqual((opf.match(/<dc:subject>/g) || []).length, 3);
  assert.ok(opf.includes('<dc:subject>香港</dc:subject>'));
  assert.ok(opf.includes('<dc:date>2026</dc:date>'));
});
test('epubFiles: invalid ISBN falls back to uuid; date defaults to current year', () => {
  const opf = core.epubFiles(project([ch('一', '內容')], { isbn: '978-0-13-468599-2' }))['OEBPS/content.opf'];
  assert.ok(opf.includes('urn:uuid:') && !opf.includes('urn:isbn:'));
  assert.ok(opf.includes('<dc:date>' + new Date().getFullYear() + '</dc:date>'));
  assert.ok(!opf.includes('<dc:description>')); // empty fields omitted, not faked
});
test('epubFiles accessibility metadata is truthful (caption gates sufficient)', () => {
  const img = cap => core.createChapter({ title: '圖', type: 'image', caption: cap, imageDataUrl: PNG_DATA_URL });
  const captioned = core.epubFiles(project([ch('一', '內容'), img('圖說')]))['OEBPS/content.opf'];
  assert.ok(captioned.includes('<meta property="schema:accessMode">textual</meta>'));
  assert.ok(captioned.includes('<meta property="schema:accessMode">visual</meta>'));
  assert.ok(captioned.includes('<meta property="schema:accessModeSufficient">textual</meta>'));
  assert.ok(captioned.includes('>tableOfContents</meta>') && captioned.includes('>readingOrder</meta>'));
  const noCap = core.epubFiles(project([ch('一', '內容'), img('')]))['OEBPS/content.opf'];
  assert.ok(!noCap.includes('accessModeSufficient')); // image without alt: no textual claim
  assert.ok(!captioned.includes('conformsTo') && !noCap.includes('conformsTo')); // no conformance claim
  const textOnly = core.epubFiles(project([ch('一', '內容')]))['OEBPS/content.opf'];
  assert.ok(textOnly.includes('accessModeSufficient') && !textOnly.includes('>visual</meta>'));
});
test('toHTML head carries meta description/author, escaped', () => {
  const html = core.toHTML(project([ch('一', '內容')], { description: '簡介 "引號"', author: '作者甲' }));
  assert.ok(html.includes('<meta name="description" content="簡介 &quot;引號&quot;">'));
  assert.ok(html.includes('<meta name="author" content="作者甲">'));
});
test('preflight v1.2: imageNoAlt and invalidIsbn warnings', () => {
  const img = core.createChapter({ title: '圖', type: 'image', imageDataUrl: PNG_DATA_URL });
  const r = core.preflight(project([ch('一', '內容'), img], { isbn: '978-0-13-468599-2' }));
  assert.ok(r.issues.some(i => i.code === 'imageNoAlt' && i.level === 'warn' && i.index === 1));
  assert.ok(r.issues.some(i => i.code === 'invalidIsbn' && i.level === 'warn'));
  assert.strictEqual(r.ok, true); // warnings, not errors
  const clean = core.preflight(project(
    [ch('一', '內容'), core.createChapter({ title: '圖', type: 'image', caption: '圖說', imageDataUrl: PNG_DATA_URL })],
    { isbn: '978-0-13-468599-1' }));
  assert.ok(!clean.issues.some(i => i.code === 'imageNoAlt' || i.code === 'invalidIsbn'));
});

console.log(`\ncore tests: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
