/* 匯冊匠 FolioBinder by LightSalt app — browser UI. All processing local; CDN engines only. */
(function () {
  'use strict';
  var Core = window.FolioBinderCore, I18N = window.FolioBinderI18N;
  var $ = function (id) { return document.getElementById(id); };
  var esc = Core.escapeHtml;

  var prefs = loadJson('bf_prefs', null) || {
    mode: 'general', lang: 'zh-Hant', age: 'adult', church: false, paid: false,
    focus: false, contrast: false, reduceMotion: false, fontScale: 'normal', adClosed: false
  };
  var project = loadJson('bf_project', null) || Core.defaultProject();
  if (!project.chapters || !project.meta || !project.settings) project = Core.defaultProject();
  project.settings = Object.assign(Core.defaultSettings(), project.settings);
  project.meta = Object.assign(Core.defaultProject().meta, project.meta);
  var selected = project.chapters.length ? 0 : -1;
  var undoStack = Core.createUndoStack(50);
  var lastPdf = null; // {data:Uint8Array, name, numPages} in memory only
  var saveTimer = null, previewTimer = null;

  function loadJson(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
    catch (e) { return fallback; }
  }
  function t(key) { return I18N.t(prefs.lang, key); }
  function status(msg, isError) {
    var el = $('status'); el.textContent = msg || '';
    el.className = 'status' + (isError ? ' error' : '');
  }
  function savePrefs() { try { localStorage.setItem('bf_prefs', JSON.stringify(prefs)); } catch (e) {} }
  function saveProject() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        localStorage.setItem('bf_project', JSON.stringify(Core.stripKeys(project)));
        status(t('msgSaved'));
      } catch (e) { status(t('msgQuota'), true); }
    }, 350);
  }
  function pushUndo() { undoStack.push(Core.clone(project)); refreshUndo(); }
  function refreshUndo() {
    $('undoBtn').disabled = !undoStack.canUndo();
    $('redoBtn').disabled = !undoStack.canRedo();
  }
  function current() { return selected >= 0 ? project.chapters[selected] : null; }

  /* ---------- i18n / prefs UI ---------- */
  function applyI18n() {
    document.documentElement.lang = prefs.lang;
    document.title = t('appTitle');
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    $('langSelect').value = prefs.lang;
    $('ageSelect').value = prefs.age;
    renderTemplateOptions();
  }
  function renderTemplateOptions() {
    var sel = $('bookTemplate'); if (!sel) return;
    var keep = sel.value;
    sel.innerHTML = Core.BOOK_TEMPLATES.map(function (tpl) {
      return '<option value="' + tpl.id + '">' +
        esc(tpl.name[prefs.lang] || tpl.name['zh-Hant']) + '</option>';
    }).join('');
    if (keep) sel.value = keep;
  }
  function applyPrefs() {
    var b = document.body;
    b.className = [
      'mode-' + prefs.mode,
      prefs.age === 'elder' ? 'elder' : '',
      prefs.age === 'sen' ? 'sen focus' : '',
      prefs.age === 'child' ? 'age-child' : '',
      prefs.focus ? 'focus' : '',
      prefs.contrast ? 'contrast' : '',
      prefs.reduceMotion ? 'reduce-motion' : '',
      'font-' + prefs.fontScale
    ].join(' ').trim();
    $('modeGeneral').setAttribute('aria-pressed', prefs.mode === 'general');
    $('modeAdvanced').setAttribute('aria-pressed', prefs.mode === 'advanced');
    $('childNote').hidden = prefs.age !== 'child';
    $('churchMode').checked = !!prefs.church;
    $('paidDemo').checked = !!prefs.paid;
    $('focusMode').checked = !!prefs.focus;
    $('highContrast').checked = !!prefs.contrast;
    $('reduceMotion').checked = !!prefs.reduceMotion;
    $('fontScale').value = prefs.fontScale;
    var showAd = Core.adVisible({
      mode: prefs.age, age: prefs.age, church: prefs.church, paid: prefs.paid,
      focus: prefs.focus || prefs.age === 'sen',
      elder: prefs.age === 'elder', sen: prefs.age === 'sen'
    }) && !prefs.adClosed;
    $('adSlot').style.display = showAd ? '' : 'none';
    savePrefs();
  }
  function cdnStatus() {
    var parts = [
      ['PDF.js', !!window.pdfjsLib], ['Tesseract.js', !!window.Tesseract],
      ['mammoth', !!window.mammoth], ['JSZip', !!window.JSZip]
    ];
    $('cdnStatus').textContent = parts.map(function (p) {
      return p[0] + ' ' + (p[1] ? '✓ ' + t('engineOk') : '✗ ' + t('engineFail'));
    }).join(' · ');
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
    }
  }

  /* ---------- rendering ---------- */
  function renderChapters() {
    var list = $('chapterList'); list.innerHTML = '';
    $('noChapters').style.display = project.chapters.length ? 'none' : '';
    $('chapterCount').textContent = project.chapters.length;
    project.chapters.forEach(function (ch, i) {
      var li = document.createElement('li');
      li.draggable = true; li.tabIndex = 0;
      li.className = i === selected ? 'selected' : '';
      li.setAttribute('aria-label', (i + 1) + '. ' + (ch.title || t('untitledChapter')));
      li.innerHTML = '<span class="num">' + (i + 1) + '</span>' +
        '<span class="ttl">' + esc(ch.title || t('untitledChapter')) + '</span>' +
        '<span class="meta">' + (ch.type === 'image' ? '🖼' : Core.wordCount(ch.content) + ' ' + esc(t('wordCount'))) + '</span>';
      li.addEventListener('click', function () { selected = i; renderChapters(); renderEditor(); });
      li.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selected = i; renderChapters(); renderEditor(); }
      });
      li.addEventListener('dragstart', function (e) {
        e.dataTransfer.setData('text/plain', String(i)); li.classList.add('dragging');
      });
      li.addEventListener('dragend', function () { li.classList.remove('dragging'); });
      li.addEventListener('dragover', function (e) { e.preventDefault(); });
      li.addEventListener('drop', function (e) {
        e.preventDefault();
        var from = parseInt(e.dataTransfer.getData('text/plain'), 10);
        if (isNaN(from) || from === i) return;
        pushUndo();
        project.chapters = Core.moveChapter(project.chapters, from, i);
        selected = i; renderAll(); saveProject();
      });
      list.appendChild(li);
    });
    var pf = Core.preflight(project);
    $('totalWords').textContent = pf.totalWords;
    $('totalPages').textContent = pf.estimatedPages;
  }
  function renderEditor() {
    var ch = current();
    $('edTitle').value = ch ? ch.title : '';
    $('edTitle').disabled = !ch;
    $('edContent').value = ch && ch.type === 'text' ? ch.content : '';
    $('edContent').disabled = !ch || ch.type !== 'text';
    $('edContentWrap').style.display = ch && ch.type === 'image' ? 'none' : '';
    $('edImageWrap').hidden = !(ch && ch.type === 'image');
    if (ch && ch.type === 'image') {
      $('edImage').src = ch.imageDataUrl || '';
      $('edCaption').value = ch.caption || '';
      $('edLayout').value = ch.imageLayout || 'center';
    }
  }
  function syncSettingsInputs() {
    $('metaTitle').value = project.meta.title || '';
    $('metaAuthor').value = project.meta.author || '';
    $('metaSubtitle').value = project.meta.subtitle || '';
    $('metaDescription').value = project.meta.description || '';
    $('metaPublisher').value = project.meta.publisher || '';
    $('metaIsbn').value = project.meta.isbn || '';
    $('metaSubjects').value = project.meta.subjects || '';
    $('coverTemplate').value = project.settings.coverTemplate || 'classic';
    var s = project.settings;
    $('pageSize').value = s.pageSize; $('customW').value = s.customWidthMm;
    $('customH').value = s.customHeightMm; $('marginMm').value = s.marginMm;
    $('fontSizePt').value = s.fontSizePt; $('lineHeight').value = s.lineHeight;
    $('paraSpacing').value = s.paraSpacingEm; $('headingScale').value = s.headingScale;
    $('indent').checked = !!s.firstLineIndent; $('autoToc').checked = !!s.autoToc;
    $('pageNumbers').checked = !!s.pageNumbers; $('chapterNewPage').checked = !!s.chapterNewPage;
    $('headerText').value = s.headerText || ''; $('footerText').value = s.footerText || '';
  }
  function renderPreview() {
    var s = project.settings, tpl = Core.COVER_TEMPLATES[s.coverTemplate] || Core.COVER_TEMPLATES.classic;
    var dims = Core.pageDims(s), cpp = Core.charsPerPage(s), html = [], pageNo = 0;
    var ratio = dims.widthMm + '/' + dims.heightMm;
    function page(inner, cls, style) {
      pageNo += 1;
      return '<div class="book-page ' + (cls || '') + '" style="aspect-ratio:' + ratio + ';' + (style || '') +
        'font-size:' + s.fontSizePt + 'pt;line-height:' + s.lineHeight + '">' + inner +
        (s.pageNumbers && pageNo > 1 ? '<div class="pnum">' + pageNo + '</div>' : '') + '</div>';
    }
    html.push(page(
      (project.meta.coverImageDataUrl ? '<img src="' + esc(project.meta.coverImageDataUrl) + '" alt="">' : '') +
      '<h3>' + esc(project.meta.title || t('untitled')) + '</h3>' +
      '<div class="rule" style="background:' + tpl.accent + '"></div>' +
      (project.meta.subtitle ? '<p>' + esc(project.meta.subtitle) + '</p>' : '') +
      (project.meta.author ? '<p>' + esc(project.meta.author) + '</p>' : ''),
      'cover-page', 'background:' + tpl.bg + ';color:' + tpl.fg + ';'));
    if (s.autoToc && project.chapters.length) {
      html.push(page('<h3>' + esc(t('toc')) + '</h3><ol>' + Core.generateTOC(project).map(function (x) {
        return '<li>' + esc(x.title) + (s.pageNumbers ? ' · ' + x.page : '') + '</li>';
      }).join('') + '</ol>'));
    }
    project.chapters.forEach(function (ch) {
      if (html.length > 80) return;
      var head = (s.headerText ? '<div class="hdr">' + esc(s.headerText) + '</div>' : '') +
        '<h3 style="font-size:' + s.headingScale + 'em;border-bottom:2px solid ' + tpl.accent + '">' +
        esc(ch.title || t('untitledChapter')) + '</h3>';
      var foot = s.footerText ? '<div class="ftr">' + esc(s.footerText) + '</div>' : '';
      if (ch.type === 'image') {
        html.push(page(head + '<figure><img src="' + esc(ch.imageDataUrl || '') + '" alt="' +
          esc(ch.caption || '') + '">' + (ch.caption ? '<figcaption>' + esc(ch.caption) + '</figcaption>' : '') +
          '</figure>' + foot));
        return;
      }
      var paras = Core.paragraphs(ch.content), chunks = [''], used = 0;
      paras.forEach(function (p) {
        if (used + p.length > cpp && chunks[chunks.length - 1]) { chunks.push(''); used = 0; }
        chunks[chunks.length - 1] += '<p style="margin:0 0 ' + s.paraSpacingEm + 'em;' +
          (s.firstLineIndent ? 'text-indent:2em' : '') + '">' + esc(p).replace(/\n/g, '<br>') + '</p>';
        used += p.length;
      });
      chunks.forEach(function (c, i) { html.push(page((i === 0 ? head : '') + c + foot)); });
    });
    $('preview').innerHTML = html.join('');
  }
  function renderPreflight() {
    var pf = Core.preflight(project), ul = $('preflightList'); ul.innerHTML = '';
    var codeKey = {
      noTitle: 'warnNoTitle', noCoverImage: 'warnNoCoverImage', noChapters: 'warnNoChapters',
      noChapterTitle: 'warnNoChapterTitle', emptyChapter: 'warnEmptyChapter',
      largeImage: 'warnLargeImage', missingImage: 'warnMissingImage',
      noAuthor: 'warnNoAuthor', noToc: 'warnNoToc',
      duplicateChapterTitle: 'warnDuplicateChapterTitle', noContent: 'warnNoContent',
      imageNoAlt: 'warnImageNoAlt', invalidIsbn: 'warnInvalidIsbn'
    };
    if (!pf.issues.length) {
      ul.innerHTML = '<li>✓ ' + esc(t('preflightOk')) + '</li>';
    } else {
      pf.issues.forEach(function (issue) {
        var li = document.createElement('li');
        li.className = issue.level;
        li.textContent = (issue.level === 'error' ? '✗ ' : issue.level === 'warn' ? '⚠ ' : 'ℹ ') +
          t(codeKey[issue.code] || issue.code) +
          (typeof issue.index === 'number' ? ' (#' + (issue.index + 1) + ')' : '');
        ul.appendChild(li);
      });
    }
    var li2 = document.createElement('li');
    li2.textContent = t('pagesEst') + ': ' + pf.estimatedPages + ' · ' + t('wordCount') + ': ' + pf.totalWords;
    ul.appendChild(li2);
  }
  function renderAll() { renderChapters(); renderEditor(); renderPreview(); renderPreflight(); refreshUndo(); }
  function schedulePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(function () { renderPreview(); renderPreflight(); renderChapters(); }, 250);
  }

  /* ---------- import ---------- */
  function readAs(file, mode) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = reject;
      if (mode === 'dataUrl') r.readAsDataURL(file);
      else if (mode === 'text') r.readAsText(file);
      else r.readAsArrayBuffer(file);
    });
  }
  function parseRange(spec, total) {
    spec = String(spec || '').trim();
    if (!spec) return Array.from({ length: total }, function (_, i) { return i + 1; });
    var pages = [];
    spec.split(',').forEach(function (part) {
      var m = part.trim().match(/^(\d+)\s*-\s*(\d+)$/);
      if (m) { for (var i = +m[1]; i <= Math.min(+m[2], total); i++) pages.push(i); }
      else if (/^\d+$/.test(part.trim())) { var n = +part.trim(); if (n >= 1 && n <= total) pages.push(n); }
    });
    return Array.from(new Set(pages)).sort(function (a, b) { return a - b; });
  }
  function baseName(name) { return name.replace(/\.[^.]+$/, ''); }

  async function importPdf(file) {
    if (!window.pdfjsLib) throw new Error(t('msgCdnFail'));
    var buf = await readAs(file, 'buffer');
    var data = new Uint8Array(buf);
    var pdf;
    try { pdf = await window.pdfjsLib.getDocument({ data: data.slice() }).promise; }
    catch (e) { throw new Error(t('msgEncrypted')); }
    lastPdf = { data: data, name: file.name, numPages: pdf.numPages };
    var pages = parseRange($('pdfRange').value, pdf.numPages);
    var rotate = parseInt($('pdfRotate').value, 10) || 0;
    for (var k = 0; k < pages.length; k++) {
      var page = await pdf.getPage(pages[k]);
      var tc = await page.getTextContent();
      var lines = [], line = '', lastY = null;
      tc.items.forEach(function (item) {
        var y = item.transform ? Math.round(item.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 2) { lines.push(line.trim()); line = ''; }
        line += item.str + ' '; lastY = y;
        if (item.hasEOL) { lines.push(line.trim()); line = ''; }
      });
      if (line.trim()) lines.push(line.trim());
      var text = lines.filter(Boolean).join('\n');
      project.chapters = Core.addChapter(project.chapters, {
        title: baseName(file.name) + ' · p.' + pages[k],
        content: text || '(no extractable text on this page — try OCR / 呢頁抽唔到文字，可試 OCR)',
        source: file.name, rotate: rotate
      });
      status(t('msgImported') + ': ' + file.name + ' p.' + pages[k] + '/' + pdf.numPages);
    }
  }
  async function importEpub(file) {
    if (!window.JSZip) throw new Error(t('msgCdnFail'));
    var zip = await window.JSZip.loadAsync(await readAs(file, 'buffer'));
    var names = Object.keys(zip.files).filter(function (n) {
      return /\.(xhtml|html|htm)$/i.test(n) && !/nav\.xhtml$/i.test(n) && !zip.files[n].dir;
    }).sort();
    if (!names.length) throw new Error('EPUB: no readable chapters found');
    for (var i = 0; i < names.length; i++) {
      var html = await zip.files[names[i]].async('string');
      var titleMatch = html.match(/<h[12][^>]*>([\s\S]*?)<\/h[12]>/i) || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      var text = Core.htmlToText(html);
      if (!text) continue;
      project.chapters = Core.addChapter(project.chapters, {
        title: titleMatch ? Core.htmlToText(titleMatch[1]).slice(0, 80) : baseName(names[i].split('/').pop()),
        content: text, source: file.name
      });
    }
  }
  async function importOne(file) {
    var check = Core.validateFileSize(file.size);
    if (!check.ok) throw new Error(file.name + ': ' + t('msgTooLarge'));
    if (check.level === 'warn') status(file.name + ': ' + t('msgWarnLarge'));
    var ext = (file.name.split('.').pop() || '').toLowerCase();
    if (ext === 'pdf' || file.type === 'application/pdf') return importPdf(file);
    if (['jpg', 'jpeg', 'png', 'webp', 'gif'].indexOf(ext) >= 0 || /^image\//.test(file.type)) {
      var dataUrl = await readAs(file, 'dataUrl');
      project.chapters = Core.addChapter(project.chapters, {
        title: baseName(file.name), type: 'image', imageDataUrl: dataUrl,
        caption: '', imageLayout: 'center', source: file.name
      });
      return;
    }
    if (ext === 'docx') {
      if (!window.mammoth) throw new Error(t('msgCdnFail'));
      var res = await window.mammoth.extractRawText({ arrayBuffer: await readAs(file, 'buffer') });
      project.chapters = Core.addChapter(project.chapters, {
        title: baseName(file.name), content: res.value || '', source: file.name
      });
      return;
    }
    if (ext === 'epub') return importEpub(file);
    if (['txt', 'md', 'markdown', 'html', 'htm'].indexOf(ext) >= 0 || /^text\//.test(file.type)) {
      var raw = await readAs(file, 'text');
      project.chapters = Core.addChapter(project.chapters, {
        title: baseName(file.name),
        content: (ext === 'html' || ext === 'htm') ? Core.htmlToText(raw) : raw,
        source: file.name
      });
      return;
    }
    throw new Error(file.name + ': unsupported type / 不支援格式');
  }
  async function importFiles(fileList) {
    var files = Array.from(fileList || []);
    if (!files.length) return;
    pushUndo();
    var errors = [];
    for (var i = 0; i < files.length; i++) {
      try { await importOne(files[i]); status(t('msgImported') + ': ' + files[i].name); }
      catch (e) { errors.push(e.message || String(e)); }
      renderAll();
    }
    if (selected < 0 && project.chapters.length) selected = 0;
    renderAll(); saveProject();
    if (errors.length) status(t('msgError') + ': ' + errors.join('；'), true);
    else status(t('msgDone') + ' · ' + t('msgImported') + ' ' + files.length);
  }

  /* ---------- sample book ---------- */
  function sampleImage() {
    var c = document.createElement('canvas'); c.width = 800; c.height = 600;
    var x = c.getContext('2d');
    var g = x.createLinearGradient(0, 0, 0, 600);
    g.addColorStop(0, '#f7d9a0'); g.addColorStop(0.6, '#e08a3c'); g.addColorStop(1, '#0e4d5c');
    x.fillStyle = g; x.fillRect(0, 0, 800, 600);
    x.fillStyle = '#fff3d6'; x.beginPath(); x.arc(620, 140, 62, 0, 7); x.fill();
    x.fillStyle = '#16283d'; x.beginPath();
    x.moveTo(0, 600); x.lineTo(240, 400); x.lineTo(470, 600); x.closePath(); x.fill();
    x.fillStyle = '#f7f0df'; x.fillRect(300, 210, 64, 210);
    x.fillStyle = '#c0392b'; x.fillRect(300, 270, 64, 34); x.fillRect(300, 340, 64, 34);
    x.fillStyle = '#16283d'; x.fillRect(288, 176, 88, 36);
    x.fillStyle = 'rgba(255,240,180,.75)';
    x.beginPath(); x.moveTo(364, 194); x.lineTo(760, 110); x.lineTo(760, 290); x.closePath(); x.fill();
    return c.toDataURL('image/png');
  }
  function loadSample() {
    pushUndo();
    project = Core.defaultProject();
    project.meta = Object.assign(Core.defaultProject().meta, {
      title: t('sampleTitle'), author: t('sampleAuthor'),
      subtitle: '一個關於守候與回家的故事', language: prefs.lang });
    project.chapters = [
      Core.createChapter({ title: '第一章　海邊的燈', content:
        '小島的燈塔已經亮了一百年。\n\n每晚六點，阿婆都會爬上石階，親手點亮那盞大燈。她說，燈不是給自己看的，是給還在海上的人看的。\n\n小文問：「如果沒有船經過呢？」阿婆笑著說：「那就給星星看，星星也會迷路。」' }),
      Core.createChapter({ title: '燈塔與晚霞', type: 'image', imageDataUrl: sampleImage(),
        caption: '晚霞下的小島燈塔（範例插圖）', imageLayout: 'full' }),
      Core.createChapter({ title: '第二章　風暴之夜', content:
        '那一夜，風把海推上了岸。\n\n小文抱著油壺，一步一步跟著阿婆爬上燈塔。燈光在雨裡搖晃，卻始終沒有熄滅。\n\n天亮的時候，漁船一艘一艘回來了。船長揮著手大喊：「看見燈，就知道家在哪裡！」' }),
      Core.createChapter({ title: '第三章　新的守燈人', content:
        '阿婆把鑰匙交給小文的那天，夕陽特別溫柔。\n\n「記住，」她說，「燈要準時亮，心要一直暖。」\n\n從那天起，小島的燈，換了一雙年輕的手來守護。而海上的船，依然每晚都找到回家的路。' })
    ];
    selected = 0;
    syncSettingsInputs(); renderAll(); saveProject();
    status(t('msgDone') + ': ' + t('sampleBook'));
  }

  /* ---------- OCR ---------- */
  function ocrLangs() {
    var langs = Array.from(document.querySelectorAll('.ocrLang:checked')).map(function (x) { return x.value; });
    return langs.length ? langs : ['chi_tra', 'eng'];
  }
  function preprocess(sourceCanvas) {
    var rotate = parseInt($('ocrRotate').value, 10) || 0;
    var c = document.createElement('canvas');
    var swap = rotate === 90 || rotate === 270;
    c.width = swap ? sourceCanvas.height : sourceCanvas.width;
    c.height = swap ? sourceCanvas.width : sourceCanvas.height;
    var x = c.getContext('2d');
    x.translate(c.width / 2, c.height / 2);
    x.rotate(rotate * Math.PI / 180);
    x.drawImage(sourceCanvas, -sourceCanvas.width / 2, -sourceCanvas.height / 2);
    if ($('ocrGray').checked || $('ocrContrast').checked) {
      var img = x.getImageData(0, 0, c.width, c.height), d = img.data;
      for (var i = 0; i < d.length; i += 4) {
        var v = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if ($('ocrContrast').checked) v = Math.max(0, Math.min(255, (v - 128) * 1.45 + 128));
        if ($('ocrGray').checked) { d[i] = d[i + 1] = d[i + 2] = v; }
        else { var f = v / ((d[i] + d[i + 1] + d[i + 2]) / 3 || 1); d[i] *= f; d[i + 1] *= f; d[i + 2] *= f; }
      }
      x.putImageData(img, 0, 0);
    }
    return c;
  }
  function imageToCanvas(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        var scale = Math.min(1, 2200 / Math.max(img.width, img.height));
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c);
      };
      img.onerror = reject; img.src = src;
    });
  }
  async function runOcrOnCanvas(canvas, label, base, span) {
    if (!window.Tesseract) throw new Error(t('msgCdnFail'));
    var result = await window.Tesseract.recognize(preprocess(canvas), ocrLangs().join('+'), {
      logger: function (m) {
        if (m.status === 'recognizing text') {
          $('ocrProgress').value = Math.round(base + (m.progress || 0) * span);
          status(t('ocrProgress') + ': ' + label + ' ' + Math.round((m.progress || 0) * 100) + '%');
        }
      }
    });
    return { text: Core.cleanOcrText(result.data.text || ''), confidence: result.data.confidence };
  }
  async function ocrQueue(items) { // items: [{canvas, label}]
    if (!items.length) return;
    var texts = [], confs = [];
    try {
      for (var i = 0; i < items.length; i++) {
        var r = await runOcrOnCanvas(items[i].canvas, items[i].label, i / items.length * 100, 100 / items.length);
        texts.push(r.text); if (typeof r.confidence === 'number') confs.push(r.confidence);
      }
      $('ocrProgress').value = 100;
      $('ocrResult').value = texts.filter(Boolean).join('\n\n');
      $('ocrConf').textContent = confs.length
        ? Math.round(confs.reduce(function (a, b) { return a + b; }, 0) / confs.length) + '%' : '—';
      status(t('msgDone') + ': OCR');
    } catch (e) { status(t('msgError') + ': ' + (e.message || e), true); }
  }

  /* ---------- AI ---------- */
  var aiSlots = [];
  function loadAiSlots() {
    var session = [], local = [];
    try { session = JSON.parse(sessionStorage.getItem('bf_ai') || '[]'); } catch (e) {}
    try { local = JSON.parse(localStorage.getItem('bf_ai_local') || '[]'); } catch (e) {}
    aiSlots = [];
    for (var i = 0; i < 5; i++) {
      aiSlots.push(Object.assign(
        { provider: i === 0 ? 'ollama' : 'custom', endpoint: '', model: '', key: '', role: 'proof', remember: false },
        local[i] || {}, session[i] || {}));
      var p = Core.PROVIDERS.find(function (x) { return x.id === aiSlots[i].provider; });
      if (p && !aiSlots[i].endpoint) aiSlots[i].endpoint = p.endpoint;
      if (p && !aiSlots[i].model) aiSlots[i].model = p.model;
    }
  }
  function saveAiSlots() {
    var session = aiSlots.map(function (s) { return s.remember ? {} : s; });
    var local = aiSlots.map(function (s) { return s.remember ? s : {}; });
    try { sessionStorage.setItem('bf_ai', JSON.stringify(session)); } catch (e) {}
    try { localStorage.setItem('bf_ai_local', JSON.stringify(local)); } catch (e) {}
  }
  function renderProviders() {
    var list = Core.recommendProviders({ privacy: $('aiPrivacy').value, budget: $('aiBudget').value });
    $('providerList').innerHTML = list.map(function (p) {
      return '<li><strong>' + esc(p.name) + '</strong><span class="kind">' + esc(p.kind) + '</span><br>' +
        esc(p.note) + (p.signup ? ' <a href="' + esc(p.signup) + '" target="_blank" rel="noopener">' + esc(p.signup) + '</a>' : '') + '</li>';
    }).join('');
  }
  function renderAiSlots() {
    var wrap = $('aiSlots'); wrap.innerHTML = '';
    var roleOptions = ['ocr', 'proof', 'summary', 'translate', 'layout'].map(function (r) {
      return '<option value="' + r + '">' + esc(t('role' + r[0].toUpperCase() + r.slice(1))) + '</option>';
    }).join('');
    aiSlots.forEach(function (slot, i) {
      var div = document.createElement('div'); div.className = 'ai-slot';
      div.innerHTML = '<h4>' + esc(t('aiSlot')) + ' ' + (i + 1) + '</h4>' +
        '<label><span>' + esc(t('provider')) + '</span><select data-f="provider">' +
        Core.PROVIDERS.map(function (p) {
          return '<option value="' + p.id + '"' + (p.id === slot.provider ? ' selected' : '') + '>' +
            esc(p.name) + ' (' + p.kind + ')</option>';
        }).join('') + '</select></label>' +
        '<label><span>' + esc(t('endpoint')) + '</span><input data-f="endpoint" type="url" value="' + esc(slot.endpoint) + '"></label>' +
        '<label><span>' + esc(t('model')) + '</span><input data-f="model" type="text" value="' + esc(slot.model) + '"></label>' +
        '<label><span>' + esc(t('apiKey')) + '</span><input data-f="key" type="password" autocomplete="off" value="' + esc(slot.key) + '"></label>' +
        '<label><span>' + esc(t('role')) + '</span><select data-f="role">' + roleOptions + '</select></label>' +
        '<label class="check"><input data-f="remember" type="checkbox"' + (slot.remember ? ' checked' : '') +
        '><span>' + esc(t('rememberKey')) + '</span></label>' +
        '<button type="button" data-act="test">' + esc(t('testConn')) + '</button> <span data-act="note" class="hint"></span>';
      div.querySelector('[data-f="role"]').value = slot.role;
      div.querySelectorAll('[data-f]').forEach(function (input) {
        input.addEventListener('change', function () {
          var f = input.getAttribute('data-f');
          slot[f] = input.type === 'checkbox' ? input.checked : input.value;
          if (f === 'provider') {
            var p = Core.PROVIDERS.find(function (x) { return x.id === slot.provider; });
            if (p) { slot.endpoint = p.endpoint; slot.model = p.model; renderAiSlots(); }
          }
          if (f === 'key' && slot.key) {
            var guess = Core.detectProvider(slot.key);
            div.querySelector('[data-act="note"]').textContent = guess ? '→ ' + guess : '';
            var map = { groq: 'groq', openrouter: 'openrouter', huggingface: 'huggingface', 'openai-or-compatible': 'openai' };
            if (map[guess]) { slot.provider = map[guess]; renderAiSlots(); }
          }
          saveAiSlots();
        });
      });
      div.querySelector('[data-act="test"]').addEventListener('click', function () {
        testConnection(slot, div.querySelector('[data-act="note"]'));
      });
      wrap.appendChild(div);
    });
  }
  async function fetchWithTimeout(url, options, ms) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, ms || 15000);
    try { return await fetch(url, Object.assign({}, options, { signal: ctrl.signal })); }
    finally { clearTimeout(timer); }
  }
  function aiHeaders(slot) {
    var h = { 'Content-Type': 'application/json' };
    if (slot.key) h.Authorization = 'Bearer ' + slot.key;
    return h;
  }
  async function testConnection(slot, noteEl) {
    if (!slot.endpoint) { noteEl.textContent = t('msgConnFail'); return; }
    noteEl.textContent = '…';
    try {
      var res = await fetchWithTimeout(slot.endpoint.replace(/\/$/, '') + '/models',
        { headers: aiHeaders(slot) }, 12000);
      noteEl.textContent = res.ok ? '✓ ' + t('msgConnOk') : '✗ ' + t('msgConnFail') + ' (HTTP ' + res.status + ')';
    } catch (e) { noteEl.textContent = '✗ ' + t('msgConnFail'); }
  }
  var AI_PROMPTS = {
    proof: '你是專業校對。修正以下文字的錯別字、標點與語句，保持原意與語言，只輸出修正後全文，不要解釋：\n\n',
    ocr: '以下是 OCR 辨識結果，可能有錯字。請按上下文修正錯別字與斷行，保持原意，只輸出修正後全文：\n\n',
    summary: '請為以下章節寫一段簡潔摘要，並列出 3-5 個重點，語言與原文相同：\n\n',
    translate: 'Translate the following text. If it is Chinese, translate to English; if English, translate to Traditional Chinese (Hong Kong usage). Output only the translation:\n\n',
    layout: '你是書籍排版顧問。針對以下章節，給出標題層級、分段、插圖位置與版式建議（條列，簡潔）：\n\n'
  };
  async function runAi() {
    var ch = current();
    if (!ch || ch.type !== 'text' || !ch.content.trim()) { status(t('msgNeedChapter'), true); return; }
    var action = $('aiActionType').value;
    var slot = aiSlots.find(function (s) { return s.role === action && s.endpoint; }) ||
               aiSlots.find(function (s) { return s.endpoint && (s.key || /localhost|127\.0\.0\.1/.test(s.endpoint)); });
    if (!slot) { status(t('msgNoAiSlot'), true); return; }
    var excerpt = ch.content.slice(0, 200);
    if (!window.confirm(t('aiConfirmSend') + '\n\n→ ' + slot.endpoint + ' (' + slot.model + ')\n\n' + excerpt + '…')) return;
    status('AI…');
    try {
      var res = await fetchWithTimeout(slot.endpoint.replace(/\/$/, '') + '/chat/completions', {
        method: 'POST', headers: aiHeaders(slot),
        body: JSON.stringify({
          model: slot.model || 'local-model',
          messages: [{ role: 'user', content: AI_PROMPTS[action] + ch.content.slice(0, 12000) }],
          temperature: 0.3
        })
      }, 90000);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var data = await res.json();
      var text = data.choices && data.choices[0] && data.choices[0].message
        ? data.choices[0].message.content : '';
      if (!text) throw new Error('empty response');
      $('aiResult').value = text.trim();
      status(t('msgDone') + ': AI');
    } catch (e) { status(t('msgAiFail') + ': ' + (e.message || e), true); }
  }

  /* ---------- export ---------- */
  function download(blob, filename) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function bookName() { return Core.sanitizeFilename(project.meta.title || 'book'); }
  async function zipFiles(files, firstStored) {
    if (!window.JSZip) throw new Error(t('msgCdnFail'));
    var zip = new window.JSZip();
    Object.keys(files).forEach(function (path) {
      var content = files[path];
      if (content && typeof content === 'object' && content.base64)
        zip.file(path, content.base64, { base64: true, compression: 'DEFLATE' });
      else zip.file(path, content, { compression: path === firstStored ? 'STORE' : 'DEFLATE' });
    });
    return zip.generateAsync({ type: 'blob', mimeType: 'application/octet-stream' });
  }

  /* ---------- speech ---------- */
  function readAloud() {
    var ch = current();
    if (!ch) { status(t('msgNeedChapter'), true); return; }
    if (!window.speechSynthesis) { status(t('msgError') + ': speechSynthesis', true); return; }
    window.speechSynthesis.cancel();
    var text = (ch.title + '。' + (ch.type === 'image' ? (ch.caption || '') : ch.content)).slice(0, 4000);
    var u = new SpeechSynthesisUtterance(text);
    u.lang = prefs.lang === 'zh-Hant' ? 'zh-HK' : prefs.lang === 'zh-Hans' ? 'zh-CN' : 'en-US';
    var voice = window.speechSynthesis.getVoices().find(function (v) {
      return v.lang && v.lang.toLowerCase().indexOf(u.lang.toLowerCase().slice(0, 5)) === 0;
    });
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
  }

  /* ---------- events ---------- */
  function bind() {
    $('modeGeneral').addEventListener('click', function () { prefs.mode = 'general'; applyPrefs(); });
    $('modeAdvanced').addEventListener('click', function () { prefs.mode = 'advanced'; applyPrefs(); });
    $('langSelect').addEventListener('change', function () {
      prefs.lang = this.value; project.meta.language = prefs.lang;
      applyI18n(); applyPrefs(); renderProviders(); renderAiSlots(); renderAll(); cdnStatus(); saveProject();
    });
    $('ageSelect').addEventListener('change', function () { prefs.age = this.value; applyPrefs(); });
    $('adClose').addEventListener('click', function () { prefs.adClosed = true; applyPrefs(); });
    [['churchMode', 'church'], ['paidDemo', 'paid'], ['focusMode', 'focus'], ['highContrast', 'contrast'], ['reduceMotion', 'reduceMotion']]
      .forEach(function (pair) {
        $(pair[0]).addEventListener('change', function () {
          prefs[pair[1]] = this.checked; prefs.adClosed = false; applyPrefs();
        });
      });
    $('fontScale').addEventListener('change', function () { prefs.fontScale = this.value; applyPrefs(); });

    var dz = $('dropZone');
    $('chooseFiles').addEventListener('click', function (e) { e.stopPropagation(); $('fileInput').click(); });
    dz.addEventListener('click', function () { $('fileInput').click(); });
    dz.addEventListener('keydown', function (e) { if (e.key === 'Enter') $('fileInput').click(); });
    ['dragenter', 'dragover'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('over'); });
    });
    dz.addEventListener('drop', function (e) { importFiles(e.dataTransfer.files); });
    $('fileInput').addEventListener('change', function () { importFiles(this.files); this.value = ''; });
    $('sampleBook').addEventListener('click', loadSample);
    $('applyTemplate').addEventListener('click', function () {
      var id = $('bookTemplate').value;
      var tpl = Core.BOOK_TEMPLATES.find(function (x) { return x.id === id; });
      if (!tpl) return;
      if (project.chapters.length && !window.confirm(t('confirmApplyTemplate'))) return;
      pushUndo();
      var firstNew = project.chapters.length;
      project = Core.applyBookTemplate(project, id, prefs.lang);
      selected = Math.min(firstNew, project.chapters.length - 1);
      syncSettingsInputs(); renderAll(); saveProject();
      status(t('msgTemplateApplied') + ': ' + (tpl.name[prefs.lang] || tpl.name['zh-Hant']));
    });
    $('clearProject').addEventListener('click', function () {
      if (!window.confirm(t('confirmClear'))) return;
      pushUndo(); project = Core.defaultProject(); selected = -1;
      syncSettingsInputs(); renderAll(); saveProject();
    });

    $('addChapter').addEventListener('click', function () {
      pushUndo();
      project.chapters = Core.addChapter(project.chapters, { title: t('untitledChapter'), content: '' });
      selected = project.chapters.length - 1; renderAll(); saveProject();
      $('edTitle').focus(); $('edTitle').select();
    });
    $('undoBtn').addEventListener('click', function () {
      var prev = undoStack.undo(project); if (!prev) return;
      project = prev; selected = Math.min(selected, project.chapters.length - 1);
      syncSettingsInputs(); renderAll(); saveProject();
    });
    $('redoBtn').addEventListener('click', function () {
      var next = undoStack.redo(project); if (!next) return;
      project = next; selected = Math.min(selected, project.chapters.length - 1);
      syncSettingsInputs(); renderAll(); saveProject();
    });

    $('edTitle').addEventListener('input', function () {
      var ch = current(); if (!ch) return; ch.title = this.value; schedulePreview(); saveProject();
    });
    $('edContent').addEventListener('input', function () {
      var ch = current(); if (!ch) return; ch.content = this.value; schedulePreview(); saveProject();
    });
    $('edCaption').addEventListener('input', function () {
      var ch = current(); if (!ch) return; ch.caption = this.value; schedulePreview(); saveProject();
    });
    $('edLayout').addEventListener('change', function () {
      var ch = current(); if (!ch) return; ch.imageLayout = this.value; schedulePreview(); saveProject();
    });
    $('moveUp').addEventListener('click', function () { moveSelected(-1); });
    $('moveDown').addEventListener('click', function () { moveSelected(1); });
    function moveSelected(delta) {
      var to = selected + delta;
      if (selected < 0 || to < 0 || to >= project.chapters.length) return;
      pushUndo(); project.chapters = Core.moveChapter(project.chapters, selected, to);
      selected = to; renderAll(); saveProject();
    }
    $('mergeNext').addEventListener('click', function () {
      var ch = current(), next = project.chapters[selected + 1];
      if (!ch || !next) { status(t('msgNeedChapter'), true); return; }
      if (ch.type === 'image' || next.type === 'image') { status(t('msgMergeImage'), true); return; }
      pushUndo(); project.chapters = Core.mergeChapters(project.chapters, selected);
      renderAll(); saveProject(); status(t('msgDone'));
    });
    $('splitChapter').addEventListener('click', function () {
      var ch = current(); if (!ch) { status(t('msgNeedChapter'), true); return; }
      var before = project.chapters.length;
      pushUndo(); project.chapters = Core.splitChapter(project.chapters, selected);
      if (project.chapters.length === before) { undoStack.undo(project); status(t('msgSplitFail'), true); refreshUndo(); return; }
      renderAll(); saveProject(); status(t('msgDone'));
    });
    $('deleteChapter').addEventListener('click', function () {
      if (!current() || !window.confirm(t('confirmDelete'))) return;
      pushUndo(); project.chapters = Core.deleteChapter(project.chapters, selected);
      selected = Math.min(selected, project.chapters.length - 1);
      renderAll(); saveProject();
    });
    $('readAloud').addEventListener('click', readAloud);
    $('stopRead').addEventListener('click', function () {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    });

    [['metaTitle', 'title'], ['metaAuthor', 'author'], ['metaSubtitle', 'subtitle'],
     ['metaDescription', 'description'], ['metaPublisher', 'publisher'],
     ['metaIsbn', 'isbn'], ['metaSubjects', 'subjects']].forEach(function (pair) {
      $(pair[0]).addEventListener('input', function () {
        project.meta[pair[1]] = this.value; schedulePreview(); saveProject();
      });
    });
    $('coverTemplate').addEventListener('change', function () {
      project.settings.coverTemplate = this.value; schedulePreview(); saveProject();
    });
    $('coverImage').addEventListener('change', async function () {
      if (!this.files[0]) return;
      project.meta.coverImageDataUrl = await readAs(this.files[0], 'dataUrl');
      renderAll(); saveProject();
    });
    var numBindings = [
      ['customW', 'customWidthMm'], ['customH', 'customHeightMm'], ['marginMm', 'marginMm'],
      ['fontSizePt', 'fontSizePt'], ['lineHeight', 'lineHeight'], ['paraSpacing', 'paraSpacingEm'],
      ['headingScale', 'headingScale']
    ];
    numBindings.forEach(function (pair) {
      $(pair[0]).addEventListener('input', function () {
        project.settings[pair[1]] = parseFloat(this.value) || project.settings[pair[1]];
        schedulePreview(); saveProject();
      });
    });
    $('pageSize').addEventListener('change', function () {
      project.settings.pageSize = this.value; schedulePreview(); saveProject();
    });
    [['indent', 'firstLineIndent'], ['autoToc', 'autoToc'], ['pageNumbers', 'pageNumbers'],
     ['chapterNewPage', 'chapterNewPage']].forEach(function (pair) {
      $(pair[0]).addEventListener('change', function () {
        project.settings[pair[1]] = this.checked; schedulePreview(); saveProject();
      });
    });
    [['headerText', 'headerText'], ['footerText', 'footerText']].forEach(function (pair) {
      $(pair[0]).addEventListener('input', function () {
        project.settings[pair[1]] = this.value; schedulePreview(); saveProject();
      });
    });

    /* OCR events */
    $('ocrPick').addEventListener('click', function () { $('ocrFiles').click(); });
    $('ocrFiles').addEventListener('change', async function () {
      var items = [];
      for (var i = 0; i < this.files.length; i++) {
        items.push({ canvas: await imageToCanvas(await readAs(this.files[i], 'dataUrl')), label: this.files[i].name });
      }
      this.value = ''; ocrQueue(items);
    });
    $('ocrCurrent').addEventListener('click', async function () {
      var ch = current();
      if (!ch || ch.type !== 'image' || !ch.imageDataUrl) { status(t('msgNeedChapter'), true); return; }
      ocrQueue([{ canvas: await imageToCanvas(ch.imageDataUrl), label: ch.title }]);
    });
    $('ocrPdf').addEventListener('click', async function () {
      if (!lastPdf) { status(t('msgError') + ': ' + t('ocrPdf'), true); return; }
      if (!window.pdfjsLib) { status(t('msgCdnFail'), true); return; }
      try {
        var pdf = await window.pdfjsLib.getDocument({ data: lastPdf.data.slice() }).promise;
        var pages = parseRange($('pdfRange').value, pdf.numPages), items = [];
        for (var i = 0; i < pages.length; i++) {
          var page = await pdf.getPage(pages[i]);
          var viewport = page.getViewport({ scale: 2, rotation: parseInt($('pdfRotate').value, 10) || 0 });
          var canvas = document.createElement('canvas');
          canvas.width = viewport.width; canvas.height = viewport.height;
          await page.render({ canvasContext: canvas.getContext('2d'), viewport: viewport }).promise;
          items.push({ canvas: canvas, label: lastPdf.name + ' p.' + pages[i] });
        }
        ocrQueue(items);
      } catch (e) { status(t('msgEncrypted'), true); }
    });
    $('ocrInsert').addEventListener('click', function () {
      var text = $('ocrResult').value.trim(); if (!text) return;
      pushUndo();
      project.chapters = Core.addChapter(project.chapters, { title: 'OCR', content: text });
      selected = project.chapters.length - 1; renderAll(); saveProject(); status(t('msgDone'));
    });
    $('ocrAppend').addEventListener('click', function () {
      var ch = current(), text = $('ocrResult').value.trim();
      if (!ch || ch.type !== 'text' || !text) { status(t('msgNeedChapter'), true); return; }
      pushUndo(); ch.content = (ch.content ? ch.content + '\n\n' : '') + text;
      renderAll(); saveProject(); status(t('msgDone'));
    });

    /* AI events */
    $('aiPrivacy').addEventListener('change', renderProviders);
    $('aiBudget').addEventListener('change', renderProviders);
    $('aiRun').addEventListener('click', runAi);
    $('aiApply').addEventListener('click', function () {
      var ch = current(), text = $('aiResult').value.trim();
      if (!ch || ch.type !== 'text' || !text) { status(t('msgNeedChapter'), true); return; }
      pushUndo();
      var action = $('aiActionType').value;
      if (action === 'summary' || action === 'layout') ch.content += '\n\n## AI\n\n' + text;
      else ch.content = text;
      renderAll(); saveProject(); status(t('msgDone'));
    });

    /* Export events */
    function exportAllowed() {
      var gate = Core.exportGate(project);
      renderPreflight();
      if (gate.blocked) { status(t('exportBlocked'), true); return false; }
      if (gate.needsConfirm && !window.confirm(t('exportConfirm') + '\n' +
        gate.warnings.map(function (w) { return '⚠ ' + t({noTitle:'warnNoTitle',noChapterTitle:'warnNoChapterTitle',emptyChapter:'warnEmptyChapter',largeImage:'warnLargeImage',noToc:'warnNoToc',duplicateChapterTitle:'warnDuplicateChapterTitle',imageNoAlt:'warnImageNoAlt',invalidIsbn:'warnInvalidIsbn'}[w.code] || w.code); }).join('\n'))) return false;
      return true;
    }
    $('expPdf').addEventListener('click', function () {
      if (!exportAllowed()) return;
      var w = window.open('', '_blank');
      if (!w) { status(t('msgError') + ': popup blocked', true); return; }
      w.document.open(); w.document.write(Core.toHTML(project)); w.document.close();
      setTimeout(function () { w.focus(); w.print(); }, 600);
    });
    $('expEpub').addEventListener('click', async function () {
      if (!exportAllowed()) return;
      try { download(await zipFiles(Core.epubFiles(project), 'mimetype'), bookName() + '.epub'); status(t('msgDone')); }
      catch (e) { status(t('msgError') + ': ' + e.message, true); }
    });
    $('expDocx').addEventListener('click', async function () {
      if (!exportAllowed()) return;
      try { download(await zipFiles(Core.docxFiles(project)), bookName() + '.docx'); status(t('msgDone')); }
      catch (e) { status(t('msgError') + ': ' + e.message, true); }
    });
    $('expHtml').addEventListener('click', function () {
      if (!exportAllowed()) return;
      download(new Blob([Core.toHTML(project)], { type: 'text/html;charset=utf-8' }), bookName() + '.html');
    });
    $('expMd').addEventListener('click', function () {
      if (!exportAllowed()) return;
      download(new Blob([Core.toMarkdown(project)], { type: 'text/markdown;charset=utf-8' }), bookName() + '.md');
    });
    $('expJson').addEventListener('click', function () {
      download(new Blob([JSON.stringify(Core.stripKeys(project), null, 2)], { type: 'application/json' }),
        bookName() + '.foliobinder.json');
    });
    $('impJsonBtn').addEventListener('click', function () { $('impJson').click(); });
    $('impJson').addEventListener('change', async function () {
      if (!this.files[0]) return;
      try {
        var data = JSON.parse(await readAs(this.files[0], 'text'));
        if (!data || !Array.isArray(data.chapters) || !data.meta) throw new Error('invalid project JSON');
        pushUndo();
        project = Core.stripKeys(data);
        project.settings = Object.assign(Core.defaultSettings(), project.settings || {});
        project.meta = Object.assign(Core.defaultProject().meta, project.meta || {});
        project.chapters = project.chapters.map(function (c) { return Core.createChapter(c); });
        selected = project.chapters.length ? 0 : -1;
        syncSettingsInputs(); renderAll(); saveProject(); status(t('msgDone'));
      } catch (e) { status(t('msgError') + ': ' + e.message, true); }
      this.value = '';
    });

    /* Keyboard shortcuts (see 設定同無障礙 → 鍵盤快捷鍵) */
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
      var mod = e.ctrlKey || e.metaKey;
      if (mod && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        $(e.shiftKey ? 'redoBtn' : 'undoBtn').click();
      } else if (mod && (e.key === 's' || e.key === 'S')) {
        e.preventDefault(); saveProject(); status(t('msgSaved'));
      } else if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault(); moveSelected(e.key === 'ArrowUp' ? -1 : 1);
      } else if (!typing && e.key === '?') {
        var d = $('shortcutsHelp'); if (d) { d.open = !d.open; if (d.open) d.scrollIntoView({ block: 'nearest' }); }
      }
    });
  }

  /* ---------- init ---------- */
  loadAiSlots();
  applyI18n();
  bind();
  applyPrefs();
  syncSettingsInputs();
  renderProviders();
  renderAiSlots();
  renderAll();
  cdnStatus();
  status(t('statusReady'));
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
