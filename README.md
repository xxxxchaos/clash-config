# Clash 代理规则配置

## 文件说明

| 文件 | 用途 |
|------|------|
| `android-mixin-script.js` | Bettbox / FlClash 全局覆写脚本，自动创建 AI 代理组 + 62 条 AI 域名分流规则 |

## 使用方式

### Android (Bettbox / FlClash)

1. 复制脚本原始链接：
   ```
   https://raw.githubusercontent.com/xxxxchaos/clash-config/main/android-mixin-script.js
   ```
2. Bettbox → 设置 → 全局覆写脚本 → 通过 URL 导入 → 粘贴链接
3. 更新订阅

### 桌面端 (Clash Verge Rev)

见 [clash-verge-proxy-rules.md](./clash-verge-proxy-rules.md)

## 规则覆盖范围

- 国外 AI 服务（OpenAI、Claude、Gemini、Mistral、xAI、Copilot、Cursor 等 19 家）→ AI 代理组
- 国产 AI 服务（DeepSeek、通义千问、智谱、Kimi、文心一言、豆包等 17 家）→ DIRECT 直连

最后更新：2026-06-02，域名已逐一核实至 2026 年中官方最新状态。
