# 合书工坊 BookForge Studio by LightSalt

多来源文件／图片合并 → 章节编排 → 书籍排版 → PDF／EPUB／HTML／Markdown／DOCX 输出。OCR 必备、本机优先、一般／进阶双模式、繁体／简体／英文三语。适合教师、教会同工、长者回忆录、家庭文集、自出版新手至专业编辑。

[繁體中文](README.md) · [English](README.en.md) · [用户指南](docs/USER-GUIDE.md)

## 功能

- **合并**：PDF、DOCX、TXT、Markdown、HTML、图片加入同一书稿；拖放排序。
- **章节编排**：新增／改名／排序／合并章节，封面、目录、页码自动生成。
- **排版**：版面尺寸、边距、字体、字号、行距、章节样式；印刷预览。
- **范本起步**：5 个三语书籍范本（长者回忆录大字、家庭相册、教会小册子、学校练习册、小说），套用只加章节骨架、不删现有内容；EPUB 写入简介／出版者／ISBN（校验后）／主题与诚实无障碍元数据。
- **OCR**：Tesseract.js 本机识别繁体／简体／英文，结果逐段编辑校对。
- **导出**：PDF、EPUB、HTML、Markdown、DOCX。
- **AI Agent（可选，≤5 个 Key）**：OCR 校正、校对润饰、摘要／目录、翻译、排版建议。免费优先（不绑卡）、本地 Agent（Ollama／LM Studio／Jan／GPT4All／LocalAI／llama.cpp）隐私优先；无 Key 本机功能照常。见 [docs/AI-AGENTS.md](docs/AI-AGENTS.md)。

## 快速开始

1. 用浏览器打开 `index.html`（或以本机服务器／已部署网址打开，PWA 可安装）。
2. 一般模式三步：①加入素材 → ②编排章节 → ③导出书本。
3. 需要专业控制时切换进阶模式；语言、字体、模式选择会记住。

> **首次打开需要网络加载函数库／OCR 语言包，不标示 100% 离线。** 加载后缓存可离线使用核心功能。

## 模式与不同人士

- 一般模式：大字大按钮、少步骤，新手长者都能用。进阶模式：专业功能齐全。
- 小朋友家长／教师陪同（图多字少、隐藏 Key／广告／外部链接）、长者特大字＋朗读、SEN 低刺激／专注、高对比、字体三档、减少动画、键盘与屏幕阅读器支持。

## 隐私、广告与教会模式

- 文件与 AI Key 只存用户设备，绝不上传后端；导出项目自动剔除 Key。见 [docs/PRIVACY.md](docs/PRIVACY.md)。
- 免费版预留广告示范位（清楚标示、可关闭、长者／SEN／专注模式自动隐藏）；付费版无广告＋进阶功能（预留开关，未收款）。**教会模式永不卖广告**，免费版也没有。

## CLI

指令版位于 `cli/`，用法以 `cli --help` 输出为准（合并／转换／OCR 批次处理）。CLI 与 WebApp 共用格式规格；实际参数见程式内说明，未验平台如实标示。

## 限制（诚实标示）

- 首次打开需要网络加载函数库／OCR 语言包，不标示 100% 离线；浏览器存储有容量上限，大书稿请分段备份。
- OCR 与 AI 结果可能有错，重要内容人工校对；AI 费用自付，免费额度申请前查官网。
- 英文名「BookForge Studio by LightSalt」中的「BookForge Studio」已有同名同类产品，商标／域名正式查核未完成，公开前须处理（[docs/NAME-AND-DESIGN.md](docs/NAME-AND-DESIGN.md)）。
- 未验事项：真机版面与朗读质量、真 AI Key 连线、印刷厂 PDF 验收。

## 文件

[产品比较](docs/PRODUCT-COMPARISON.md) · [平台建议](docs/PLATFORM-RECOMMENDATION.md) · [第三方授权](docs/LICENSES.md) · [AI 引导](docs/AI-AGENTS.md) · [隐私](docs/PRIVACY.md) · [名称设计](docs/NAME-AND-DESIGN.md) · [更新记录](CHANGELOG.md)

## 授权

MIT（见 [LICENSE](LICENSE)）。第三方函数库授权见 [docs/LICENSES.md](docs/LICENSES.md)。
