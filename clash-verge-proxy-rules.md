# Clash Verge Rev 代理组规则 — AI 分流完整方案

> **适用范围**：Clash Verge Rev（所有平台） + Hackl0us/SS-Rule-Snippet 订阅模板  
> **最后更新**：2026-06-02（域名已全部核实至 2026 年中官方最新状态）  
> **读者对象**：人类 & AI 均可按本文档独立完成配置  
> **机场服务端方案**：如果你是机场主想从订阅源头上配置，请用 [SSPanel 服务端改造方案](./sspanel-clash-ai-template.md)

---

## 目录

1. [架构概述](#1-架构概述)
2. [快速开始](#2-快速开始)
3. [Merge.yaml](#3-mergeyaml)
4. [Script.js](#4-scriptjs)
5. [生效与验证](#5-生效与验证)
6. [AI 分流域名清单](#6-ai-分流域名清单)
7. [节点筛选逻辑](#7-节点筛选逻辑)
8. [图标配置](#8-图标配置)
9. [常见问题](#9-常见问题)
10. [维护与更新](#10-维护与更新)

---

## 1. 架构概述

```
订阅配置 (机场下发, ~1000行, Hackl0us 模板)
    │
    ├── Merge.yaml  (全局扩展覆写)  →  仅保留 store-selected: true
    │
    └── Script.js   (全局扩展脚本)  →  核心：动态规则 + 代理组 + 图标
```

### 为什么规则不放 Merge.yaml？

Clash Verge Rev 的 Merge 对**数组类型字段**（`proxy-groups`、`rules`）是**全量替换**而非追加。如果在 Merge.yaml 里写 `rules:` 或 `proxy-groups:`，会把订阅原有的 1000+ 条规则全部覆盖掉，导致正常流量断网。

Script.js 通过 JavaScript 操作配置对象，使用 `unshift()` 将 AI 规则插入到规则列表最前面（高优先级），原有规则完整保留。

### 最终代理组结构

```
AI       (ChatGPT 图标) → GPT/AI 标签节点 → 国外 AI 服务
Proxy    (Rocket 图标)  → 全部节点 → 国外通用流量
Domestic (China 图标)   → DIRECT + Proxy 兜底
AsianTV  (YouTube 图标)
GlobalTV (Netflix 图标)
Others   (Available 图标)
```

---

## 2. 快速开始

### 2.1 定位 Clash Verge Rev profiles 目录

| 平台 | 路径 |
|------|------|
| **macOS** | `~/Library/Application Support/io.github.clash-verge-rev.clash-verge-rev/profiles/` |
| **Windows** | `%APPDATA%\io.github.clash-verge-rev.clash-verge-rev\profiles\` |
| **Linux** | `~/.local/share/io.github.clash-verge-rev.clash-verge-rev/profiles/` 或 `~/.config/clash-verge-rev/profiles/` |

### 2.2 操作步骤

1. 确保 Clash Verge Rev 中**已添加机场订阅**且至少更新过一次
2. 在 profiles 目录下创建/覆盖以下两个文件：
   - `Merge.yaml` — 内容见 [第 3 节](#3-mergeyaml)
   - `Script.js` — 内容见 [第 4 节](#4-scriptjs)
3. 在 Clash Verge Rev 中**右键订阅 → 更新**（或 `Ctrl+R` / `⌘R`）
4. 检查代理组列表是否出现 **AI** 组

---

## 3. Merge.yaml

**路径**：`<profiles目录>/Merge.yaml`

```yaml
# Profile Enhancement Merge Template for Clash Verge
# AI 分流规则已迁移至 Script.js，避免 Merge 覆盖订阅原有规则

profile:
  store-selected: true
```

> `store-selected: true` 确保订阅更新后，你在 AI 组中手动选择的节点不会丢失。

---

## 4. Script.js

**路径**：`<profiles目录>/Script.js`

```javascript
// Clash Verge 全局扩展脚本 — AI 分流 + 代理组优化
// 架构：Merge.yaml 保留 store-selected，规则/代理组操作全部在 Script.js 完成
// 原因：Merge 对数组字段是覆盖而非追加，直接写 rules/proxy-groups 会清空订阅原有规则
// 最后更新：2026-06-02（域名已核实至 2026 年中官方最新状态）

function main(config, profileName) {
  // ============================================================
  // 1. 筛选 AI 节点（GPT/AI 标签）
  // ============================================================
  const aiNodeNames = [];
  const proNodeNames = [];

  config.proxies.forEach(p => {
    if (/GPT|AI/i.test(p.name)) {
      aiNodeNames.push(p.name);
    } else if (/\[Pro\]/i.test(p.name)) {
      proNodeNames.push(p.name);
    }
  });

  // 多级降级：GPT/AI → [Pro] → Proxy 兜底
  let aiProxies;
  if (aiNodeNames.length > 0) {
    aiProxies = [...aiNodeNames];
  } else if (proNodeNames.length > 0) {
    aiProxies = [...proNodeNames];
  } else {
    aiProxies = ['Proxy'];
  }

  // 确保 Proxy 兜底始终存在
  if (!aiProxies.includes('Proxy')) {
    aiProxies.push('Proxy');
  }

  // ============================================================
  // 2. 创建/更新 AI 代理组（插入到代理组列表第一位）
  // ============================================================
  const existingAiGroup = config['proxy-groups'].find(g => g.name === 'AI');

  if (existingAiGroup) {
    // 更新已有 AI 组的节点列表
    existingAiGroup.proxies = aiProxies;
  } else {
    // 新建 AI 代理组，插入到列表最前面
    const aiGroup = {
      name: 'AI',
      type: 'select',
      proxies: aiProxies,
    };
    config['proxy-groups'].unshift(aiGroup);
  }

  // ============================================================
  // 3. 设置 Qure 图标
  // ============================================================
  const iconMap = {
    'AI': 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/ChatGPT.png',
    'Proxy': 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Rocket.png',
    'Domestic': 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/China.png',
    'Others': 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Available.png',
    'GlobalTV': 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Netflix.png',
    'AsianTV': 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/YouTube.png',
  };

  config['proxy-groups'].forEach(g => {
    if (iconMap[g.name]) {
      g.icon = iconMap[g.name];
    }
  });

  // ============================================================
  // 4. 注入 AI 分流规则（unshift 到规则列表最前面，高优先级）
  // 域名来源：逐一核对各厂商 2025-2026 年官方文档，详见维护文档
  // ============================================================
  const aiRules = [
    // === 国外 AI 服务 → AI 代理组 ===
    // OpenAI (api.openai.com, chatgpt.com 等)
    'DOMAIN-SUFFIX,openai.com,AI',
    'DOMAIN-SUFFIX,chatgpt.com,AI',
    'DOMAIN-SUFFIX,oaistatic.com,AI',
    'DOMAIN-SUFFIX,oaiusercontent.com,AI',
    'DOMAIN-SUFFIX,sora.com,AI',
    // Anthropic (api.anthropic.com, claude.ai)
    'DOMAIN-SUFFIX,anthropic.com,AI',
    'DOMAIN-SUFFIX,claude.ai,AI',
    // Google Gemini
    'DOMAIN-SUFFIX,generativelanguage.googleapis.com,AI',
    'DOMAIN-SUFFIX,ai.google.dev,AI',
    'DOMAIN-SUFFIX,aistudio.google.com,AI',
    'DOMAIN-SUFFIX,aiplatform.googleapis.com,AI',
    'DOMAIN-SUFFIX,gemini.google.com,AI',
    // Mistral
    'DOMAIN-SUFFIX,mistral.ai,AI',
    'DOMAIN-SUFFIX,codestral.mistral.ai,AI',
    // xAI / SpaceXAI (2026.2 收购后更名，api.x.ai 2026.6.30 停用)
    'DOMAIN-SUFFIX,x.ai,AI',
    'DOMAIN-SUFFIX,space-x.ai,AI',
    // GitHub Copilot (2026.2 起按套餐分域名)
    'DOMAIN-SUFFIX,githubcopilot.com,AI',
    'DOMAIN-SUFFIX,copilot.githubusercontent.com,AI',
    'DOMAIN-SUFFIX,copilot.microsoft.com,AI',
    // Cursor (api2.cursor.sh 为主，api.cursor.sh 已废弃)
    'DOMAIN-SUFFIX,cursor.sh,AI',
    'DOMAIN-SUFFIX,cursorapi.com,AI',
    // Perplexity
    'DOMAIN-SUFFIX,perplexity.ai,AI',
    // Groq
    'DOMAIN-SUFFIX,groq.com,AI',
    // Together AI
    'DOMAIN-SUFFIX,together.xyz,AI',
    // Fireworks AI
    'DOMAIN-SUFFIX,fireworks.ai,AI',
    // Cerebras
    'DOMAIN-SUFFIX,cerebras.ai,AI',
    // Replicate
    'DOMAIN-SUFFIX,replicate.com,AI',
    // Cohere (官方域名为 api.cohere.com，非 .ai)
    'DOMAIN-SUFFIX,cohere.com,AI',
    // Voyage AI
    'DOMAIN-SUFFIX,voyageai.com,AI',
    // OpenRouter
    'DOMAIN-SUFFIX,openrouter.ai,AI',
    // Hugging Face (api-inference.huggingface.co 已于 2025 年底下线→410)
    'DOMAIN-SUFFIX,huggingface.co,AI',
    'DOMAIN-SUFFIX,router.huggingface.co,AI',
    // Poe
    'DOMAIN-SUFFIX,poe.com,AI',

    // === 国产 AI 服务 → 直连 DIRECT ===
    // DeepSeek (api.deepseek.com, platform.deepseek.com, chat.deepseek.com)
    'DOMAIN-SUFFIX,deepseek.com,DIRECT',
    // 通义千问 / 阿里百炼
    'DOMAIN-SUFFIX,dashscope.aliyuncs.com,DIRECT',
    'DOMAIN-SUFFIX,dashscope.aliyun.com,DIRECT',
    // 智谱 GLM (国内: open.bigmodel.cn, 国际: api.z.ai)
    'DOMAIN-SUFFIX,bigmodel.cn,DIRECT',
    'DOMAIN-SUFFIX,open.bigmodel.cn,DIRECT',
    'DOMAIN-SUFFIX,z.ai,DIRECT',
    // 月之暗面 Kimi (国内: api.moonshot.cn, 全球: api.moonshot.ai, 编程: api.kimi.com)
    'DOMAIN-SUFFIX,moonshot.cn,DIRECT',
    'DOMAIN-SUFFIX,moonshot.ai,DIRECT',
    'DOMAIN-SUFFIX,kimi.com,DIRECT',
    'DOMAIN-SUFFIX,kimi.moonshot.cn,DIRECT',
    // 百川
    'DOMAIN-SUFFIX,baichuan-ai.com,DIRECT',
    // MiniMax (国内: minimaxi.com, 国际: minimax.io)
    'DOMAIN-SUFFIX,minimaxi.com,DIRECT',
    'DOMAIN-SUFFIX,minimax.io,DIRECT',
    // 讯飞星火 (WebSocket: spark-api.xf-yun.com, HTTP: spark-api-open.xf-yun.com, 星辰: api.xmgfun.com)
    'DOMAIN-SUFFIX,xf-yun.com,DIRECT',
    'DOMAIN-SUFFIX,xfyun.cn,DIRECT',
    'DOMAIN-SUFFIX,xmgfun.com,DIRECT',
    // 腾讯混元 (hunyuan.tencentcloudapi.com 为主)
    'DOMAIN-SUFFIX,hunyuan.tencentcloudapi.com,DIRECT',
    'DOMAIN-SUFFIX,hunyuan.cloud.tencent.com,DIRECT',
    'DOMAIN-SUFFIX,tokenhub.tencentmaas.com,DIRECT',
    // 字节豆包 / 火山方舟
    'DOMAIN-SUFFIX,volces.com,DIRECT',
    // 百度文心 / 千帆 (qianfan.baidubce.com 为 v2 新域名)
    'DOMAIN-SUFFIX,baidubce.com,DIRECT',
    // 硅基流动 (注意: api.siliconflow.cn，非 .com)
    'DOMAIN-SUFFIX,siliconflow.cn,DIRECT',
    // Hugging Face 国内镜像
    'DOMAIN-SUFFIX,hf-mirror.com,DIRECT',
    // 零一万物 (api.lingyiwanwu.com)
    'DOMAIN-SUFFIX,lingyiwanwu.com,DIRECT',
    'DOMAIN-SUFFIX,01.ai,DIRECT',
    // 商汤
    'DOMAIN-SUFFIX,sensetime.com,DIRECT',
    // 天工 (model-platform.tiangong.cn)
    'DOMAIN-SUFFIX,tiangong.cn,DIRECT',
    // 第四范式
    'DOMAIN-SUFFIX,4paradigm.com,DIRECT',
    // 面壁智能 (api.modelbest.cn)
    'DOMAIN-SUFFIX,modelbest.cn,DIRECT',
  ];

  // 去重后注入到规则列表最前面
  const existingRules = new Set(config.rules.map(r => r.trim()));
  const newRules = aiRules.filter(r => !existingRules.has(r));
  config.rules.unshift(...newRules);

  return config;
}
```

---

## 5. 生效与验证

### 5.1 触发更新

Clash Verge Rev 中右键订阅 → **更新**（快捷键：`Ctrl+R` / `⌘R`）。

每次更新订阅时，Script.js 会重新执行，自动：
- 扫描最新的节点列表，刷新 AI 组的节点
- 重新注入 AI 分流规则到规则列表最前面
- 应用图标

### 5.2 验证方法

更新完成后，检查以下项目：

| 检查项 | 预期结果 |
|--------|----------|
| 代理组列表 | 第一个组为 **AI**，图标为 ChatGPT |
| AI 组节点 | 包含所有带 GPT/AI 标签的节点 + Proxy 兜底 |
| 图标 | Proxy=🚀, Domestic=🇨🇳, GlobalTV=Netflix, AsianTV=YouTube, Others=Available |
| 规则数量 | 比原订阅多 ~70 条（AI 分流规则） |

### 5.3 日志排查

如果规则未生效，检查 Clash Verge Rev 日志：
- macOS：`~/Library/Application Support/io.github.clash-verge-rev.clash-verge-rev/logs/`
- 或 Clash Verge 界面内 `设置 → 日志`

---

## 6. AI 分流域名清单

### 6.1 国外 AI 服务 → AI 代理组

| 厂商 | 域名 | 用途 | 核实状态 |
|------|------|------|----------|
| **OpenAI** | `api.openai.com`, `chatgpt.com`, `openai.com`, `oaistatic.com`, `oaiusercontent.com`, `sora.com` | API / Web / CDN / Sora | ✅ 2026 |
| **Anthropic** | `api.anthropic.com`, `claude.ai`, `anthropic.com` | API / Web | ✅ 2026 |
| **Google Gemini** | `generativelanguage.googleapis.com`, `ai.google.dev`, `aistudio.google.com`, `aiplatform.googleapis.com`, `gemini.google.com` | AI Studio / Vertex AI | ✅ 2026 |
| **Mistral** | `api.mistral.ai`, `codestral.mistral.ai`, `mistral.ai` | API | ✅ 2026 |
| **xAI / SpaceXAI** | `api.x.ai`, `x.ai`, `api.space-x.ai`, `space-x.ai` | API (x.ai 2026.6.30 停用) | ✅ 2026 |
| **GitHub Copilot** | `api.githubcopilot.com`, `copilot.githubusercontent.com`, `copilot.microsoft.com`, `*.individual.githubcopilot.com`, `*.business.githubcopilot.com`, `*.enterprise.githubcopilot.com` | IDE 补全 / Chat | ✅ 2026.2 |
| **Cursor** | `api2.cursor.sh`, `api3.cursor.sh`, `agent.api5.cursor.sh`, `authenticator.cursor.sh`, `cursor.sh`, `cursorapi.com` | IDE AI | ✅ 2026 |
| **Perplexity** | `api.perplexity.ai`, `perplexity.ai` | AI 搜索 | ✅ 2026 |
| **Groq** | `api.groq.com`, `groq.com` | 高速推理 | ✅ 2026 |
| **Together AI** | `api.together.xyz`, `together.xyz` | 开源模型推理 | ✅ 2026 |
| **Fireworks AI** | `api.fireworks.ai`, `fireworks.ai` | 开源模型推理 | ✅ 2026 |
| **Cerebras** | `api.cerebras.ai`, `cerebras.ai` | 高速推理 | ✅ 2026 |
| **Replicate** | `api.replicate.com`, `replicate.com` | 模型托管 | ✅ 2026 |
| **Cohere** | `api.cohere.com`, `cohere.com` | API（⚠️ 官方是 .com 非 .ai） | ✅ 2026 |
| **Voyage AI** | `api.voyageai.com`, `voyageai.com` | Embeddings / Rerank | ✅ 2026 |
| **OpenRouter** | `openrouter.ai` | 模型聚合 | ✅ 2026 |
| **Hugging Face** | `huggingface.co`, `router.huggingface.co` | 模型推理（⚠️ `api-inference.huggingface.co` 已下线→410） | ✅ 2026 |
| **Poe** | `api.poe.com`, `poe.com` | AI 聚合 | ✅ 2026 |

### 6.2 国产 AI 服务 → 直连 DIRECT

| 厂商 | 域名 | 用途 | 核实状态 |
|------|------|------|----------|
| **DeepSeek** | `api.deepseek.com`, `platform.deepseek.com`, `chat.deepseek.com`, `deepseek.com` | API / 控制台 / Web | ✅ 2026 |
| **通义千问（阿里）** | `dashscope.aliyuncs.com`, `dashscope.aliyun.com` | API / 百炼平台 | ✅ 2026 |
| **智谱 GLM** | `open.bigmodel.cn`, `bigmodel.cn`, `api.z.ai` | API（国内+国际） | ✅ 2026 |
| **Kimi（月之暗面）** | `api.moonshot.cn`, `platform.moonshot.cn`, `moonshot.cn`, `kimi.com`, `kimi.moonshot.cn`, `api.moonshot.ai`, `moonshot.ai` | API / Web / OAuth | ✅ 2026 |
| **百川** | `api.baichuan-ai.com`, `baichuan-ai.com` | API | ✅ 2026 |
| **MiniMax** | `api.minimaxi.com`, `minimaxi.com`, `api.minimax.io`, `minimax.io` | API（国内+国际） | ✅ 2026 |
| **讯飞星火** | `spark-api.xf-yun.com`, `spark-api-open.xf-yun.com`, `api.xmgfun.com`, `xfyun.cn` | API / 星辰平台 | ✅ 2026 |
| **腾讯混元** | `hunyuan.tencentcloudapi.com`, `hunyuan.cloud.tencent.com`, `tokenhub.tencentmaas.com` | API / TokenHub | ✅ 2026 |
| **字节豆包（火山）** | `ark.cn-beijing.volces.com`, `volces.com` | API | ✅ 2026 |
| **百度文心（千帆）** | `qianfan.baidubce.com`, `aip.baidubce.com`, `baidubce.com` | API（v2 推荐 qianfan） | ✅ 2026 |
| **硅基流动** | `api.siliconflow.cn`, `siliconflow.cn` | 模型聚合（⚠️ 非 .com） | ✅ 2026 |
| **Hugging Face 镜像** | `hf-mirror.com` | 国内镜像 | ✅ 2026 |
| **零一万物** | `api.lingyiwanwu.com`, `lingyiwanwu.com`, `01.ai` | API | ✅ 2026 |
| **商汤** | `sensetime.com` | 日日新大模型 | ✅ 2026 |
| **天工** | `model-platform.tiangong.cn`, `tiangong.cn` | API 平台 | ✅ 2026 |
| **第四范式** | `4paradigm.com` | 先知 AI 平台 | ✅ 2026 |
| **面壁智能** | `api.modelbest.cn`, `modelbest.cn` | MiniCPM API | ✅ 2026 |

---

## 7. 节点筛选逻辑

Script.js 自动从机场订阅的节点中筛选 AI 专用节点，采用**三级降级策略**：

```
① 名称含 GPT 或 AI 的节点
    ↓ 若无匹配
② 名称含 [Pro] 标签的节点
    ↓ 若无匹配
③ Proxy（兜底）
```

### 匹配示例

| 节点名称 | 匹配级别 |
|----------|----------|
| `[Pro]美国01-GPT` | ① GPT |
| `台湾01-GPT` | ① GPT |
| `港澳俄国际AI-内地勿用` | ① AI |
| `[Pro]香港01` | ② [Pro] |
| `a香港01` | 不匹配（仅在 Proxy 中） |

---

## 8. 图标配置

| 代理组 | 图标 | CDN |
|--------|------|-----|
| AI | ![](https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/ChatGPT.png) | `fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/ChatGPT.png` |
| Proxy | ![](https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Rocket.png) | `fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Rocket.png` |
| Domestic | ![](https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/China.png) | `fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/China.png` |
| Others | ![](https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Available.png) | `fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Available.png` |
| GlobalTV | ![](https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Netflix.png) | `fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Netflix.png` |
| AsianTV | ![](https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/YouTube.png) | `fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/YouTube.png` |

> 图标来源：[Qure 图标集](https://github.com/Koolson/Qure)，通过 jsDelivr CDN 加速。

---

## 9. 常见问题

### 9.1 更新订阅后 AI 组消失了？

**原因**：Script.js 未正确加载。检查：
- `Script.js` 文件名拼写（注意大小写）
- 文件路径是否正确（在 profiles 目录下，不是订阅文件旁边）
- 函数签名必须是 `function main(config, profileName)`

### 9.2 AI 组里没有节点？

**原因**：机场节点命名不包含 `GPT` 或 `AI` 标签。解决方案：
- 手动在 Script.js 中修改匹配规则（见 [第 7 节](#7-节点筛选逻辑)）
- 或联系机场服务商在节点名中加 `GPT`/`AI` 标识

### 9.3 某 AI 服务走不了代理？

**原因**：可能是该服务使用了文档未覆盖的新域名。排查步骤：
1. 打开 Clash Verge Rev 日志（`设置 → 日志`）
2. 访问该 AI 服务，观察日志中出现的域名
3. 检查该域名是否在 [第 6 节](#6-ai-分流域名清单) 清单中
4. 如不在，参考 [第 10 节](#10-维护与更新) 添加新规则

### 9.4 Cursor 代理后 TLS 报错？

**原因**：部分节点与 Cursor 的 Connect RPC 协议兼容性不佳。
- 尝试切换到其他节点
- 或在 Cursor 设置中排查网络代理配置

### 9.5 国内 AI 服务走了代理（应该直连）？

检查规则执行顺序。Script.js 中的 AI 规则通过 `unshift` 插入到最前面，优先级应高于订阅自带规则。确认日志中 `DOMAIN-SUFFIX,deepseek.com` 是否匹配到 `DIRECT`。

---

## 10. 维护与更新

### 10.1 如何添加新 AI 服务的域名？

编辑 Script.js，在 `aiRules` 数组对应段落中添加新规则：

```javascript
// 在 "国外 AI" 段落添加：
'DOMAIN-SUFFIX,new-ai-service.com,AI',

// 在 "国产 AI" 段落添加：
'DOMAIN-SUFFIX,new-china-ai.cn,DIRECT',
```

保存后在 Clash Verge 中右键订阅 → 更新。

### 10.2 域名核实周期

建议每 3-6 个月检查一次各 AI 厂商的 API 文档，确认域名是否有变更。重点关注：
- Hugging Face 的推理端点（历史上变更频繁）
- xAI/SpaceXAI 的迁移进度（2026.6.30 是截止日期）
- 国内大模型厂商的域名变更（百炼、千帆等平台频繁升级）

### 10.3 xAI/SpaceXAI 迁移提醒

- **2026.2**：xAI 被 SpaceX 收购，`x.ai` 301 重定向到 `space-x.ai`
- **2026.6.30**：`api.x.ai` 计划停用，仅保留 `api.space-x.ai`
- **行动**：2026.7 前移除 `DOMAIN-SUFFIX,x.ai,AI`，保留 `DOMAIN-SUFFIX,space-x.ai,AI`

### 10.4 版本记录

| 日期 | 变更 |
|------|------|
| 2026-06-02 | 初始版本。35+ 厂商域名核实，修正 Cohere `.ai`→`.com`、HF `api-inference`→`router`、新增 xAI/SpaceXAI/GitHub Copilot/Cursor/Zhipu 国际版/Kimi 全球版/MiniMax 国际版等 18 条遗漏域名 |

---

## 参考资源

- [Clash Verge Rev 官方文档](https://clash-verge-rev.org)
- [Qure 图标集](https://github.com/Koolson/Qure)
- [Hackl0us SS-Rule-Snippet](https://github.com/Hackl0us/SS-Rule-Snippet)
- [Clash Verge Rev 扩展脚本 API](https://clash-verge-rev.org/guide/script.html)
