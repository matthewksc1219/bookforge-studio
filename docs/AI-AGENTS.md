# AI Agent 引導資料：《合書工坊 BookForge Studio by LightSalt》

查核日期：2026-12-19。原則：**免費優先（唔綁卡優先）、本地 Agent 私隱優先、付費只列可選並明示收費**；免費額度經常變，申請前查官網，本文件不編造額度。AI Agent Key 不多於 5 個，只存用戶裝置（預設 session，勾選先存 localStorage），絕不上傳後端、匯出項目自動剔除、費用自付。無 Key 時本機基本功能照常可用（合併、排版、OCR、匯出），AI 角色誠實標示不可用，額度用完降級本機、唔彈付費升級。

## 5 個 AI 角色

| 角色 | 做甚麼 | 建議配備 |
|---|---|---|
| OCR 校正 | 修正 OCR 錯字、標點、段落還原（保留原文對照、逐項接受） | 本地模型或免費雲端 |
| 校對潤飾 | 語法、用字、一致性建議（不覆蓋原意、顯示修訂） | 免費雲端或付費（長文） |
| 摘要／目錄 | 章節摘要、目錄標題建議、簡介 | 本地或免費雲端 |
| 翻譯 | 繁／簡／英互譯、術語表一致 | 免費雲端或本地 |
| 排版建議 | 版心、字級、章節節奏、封面文案建議 | 本地或免費雲端 |

一個 Agent 可覆蓋多個角色；建議組合：免費 1 個（Groq 或 OpenRouter :free）／私隱 1 個本地（Ollama 或 LM Studio）／均衡 3 個（本地＋免費雲端＋備援）。

## 本地 Agent（完全本機、唔上傳，私隱敏感內容優先）

模型下載大小概覽（Q4 量化約 0.6–0.7GB／十億參數）：3B 約 2GB、7–8B 約 4–6GB、13B 約 8–10GB、32B+ 約 20GB+。RAM 概覽：7B 約 8GB、13B 約 16GB、70B 約 64GB。中文書稿建議 7B 以上並實測繁體質素。

| 工具 | 特點 | 系統／硬件概覽 | 授權／費用 |
|---|---|---|---|
| Ollama | 一句指令跑模型＋本地 API（port 11434），開發者友善 | Windows 10 22H2+／macOS Sonoma+（Apple Silicon GPU；Intel Mac 只 CPU）／Linux；NVIDIA／AMD GPU 可選 | 免費開源（MIT）；雲端版付費可選 |
| LM Studio | 圖形介面揀模型、下載、聊天、本地伺服器（port 1234），新手最易 | macOS 14+ 只限 Apple Silicon；Windows x64 AVX2／ARM；建議 16GB RAM、Windows 4GB VRAM | 免費（家用／工作）；閉源 |
| Jan | 開源 ChatGPT 式桌面＋本地 API（port 1337） | Windows／macOS 13.6+／Linux；8GB RAM 最低、16GB 建議 | 免費開源 Apache-2.0 |
| GPT4All | 簡單離線聊天＋本機文件問答，舊機可跑 | Windows／macOS 12.6+／Linux x86-64 | 免費（可商用）；更新節奏較慢（未核實最新版） |
| LocalAI | 自架 OpenAI 相容 API（文字／圖像／語音） | Linux／Docker／Apple Silicon Mac；中階以上 | 免費開源 MIT |
| llama.cpp | 最輕量引擎、CPU-only 都得、控制最細（llama-server port 8080） | Windows／macOS／Linux；CPU／Metal／CUDA／Vulkan | 免費開源 MIT；進階用戶 |

安全提醒：本地 API 只綁 localhost，唔好公開到網絡；模型檔來源只用官方／可信倉庫並核對大小。

## 免費雲端（唔綁卡優先；香港可用性要核實）

| 供應商 | 免費情況（查核時） | 香港 | 備註 |
|---|---|---|---|
| Groq | Free Plan、唔使綁卡；公開限額約 30 RPM／1,000 RPD／8,000 TPM（個別模型） | 未見香港排除（申請前查官網地區條款） | 速度快、上下文較短；首選免費 |
| OpenRouter（:free 模型） | 唔使綁卡；約 20 RPM／50 RPD，買滿 US$10 credits 後約 1,000 RPD | 未見香港排除（查官網） | 一 Key 多模型；免費模型由上游供應商服務，私隱條款逐模型不同 |
| Cloudflare Workers AI | Workers Free 約 10,000 Neurons/日、唔使綁卡（據來源） | 未見香港排除（查官網） | 適合輕量任務 |
| Hugging Face Inference | 免費帳號月額已取消／近乎零（2026 來源不一致：US$0.10 或 None） | — | 不作免費首選；PRO 付費可選 |
| Google Gemini API | 免費層唔綁卡，但**香港不提供**（連同中國內地、俄羅斯） | **不可用，不推薦** | 免費層內容或用於改進產品；勿用 VPN 繞地區限制 |
| Mistral／Cerebras 等 | 免費實驗／唔綁卡額度已取消或改綁卡（據 2026-11 來源） | 查官網 | 不列免費首選 |

## 付費可選（明示收費，費用自付）

OpenAI、Anthropic Claude、Google Gemini（付費層，香港可用性查官網）、OpenRouter 付費模型、Groq 付費層等：按用量收費，申請前查官網定價與地區支援；OpenAI／Anthropic 無常規免費 API 層（據來源），且地區名單或不包括香港，**申請前必須查官網**，不推薦繞區。程式內只提供申請清單與官方連結，不收集密碼、不代申請。

## 申請／輸入引導（程式內流程）

1. 按用途（5 角色）／預算（免費優先）／私隱（本地優先）／地區付款推薦 1–3 個。
2. 逐步申請清單＋官方連結＋安全提醒（Key 只貼入本程式、唔好分享、定期輪換）。
3. 貼 Key 自動估計供應商、填 Base URL／模型；測試連線先儲存。
4. 免費額度用完：降級本機功能＋提示，唔彈付費升級。

## 來源（查核 2026-12-19）

- 免費層與香港：https://blog.laozhang.ai/en/posts/free-ai-api-tiers-compared ；https://tracert.site/routes/llm-api-free-tiers ；https://capitalandcompute.net/blog/how-to-test-llm-apps-without-paying-for-tokens/
- 本地工具：https://checkthat.ai/answers/what-are-the-best-on-device-llm-solutions ；https://www.datallmlab.com/blog/ollama-alternatives.html ；https://www.agenticwire.news/article/ollama-alternatives
- 未核實：Groq／OpenRouter／Cloudflare 香港地區條款原文、Hugging Face 現行免費額、GPT4All 最新版本、各付費供應商香港可用性——申請前查官網。
