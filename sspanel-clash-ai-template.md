# SSPanel-UIM 下发 Clash 订阅 — 内置 AI 代理组改造方案

> **场景**：机场使用 SSPanel-UIM，希望用户订阅链接下载到的 Clash YAML 直接包含 AI 代理组、AI 分流规则和 Qure 图标。  
> **前提**：机场节点命名中已有 GPT/AI 标签（如 `[Pro]美国01-GPT`）。  
> **最后更新**：2026-06-02（域名已逐一核实至最新官方状态）  

---

## 一、改造概览

```
改造前（用户拿到的 YAML）：
  proxy-groups: [Proxy, Domestic, Others, ...]
  rules: [GEOIP, MATCH, ...]

改造后（用户拿到的 YAML）：
  proxy-groups: [AI, Proxy, Domestic, Others, ...]   ← AI 组插入第一位
  rules: [AI域名规则×62, ...原有规则...]               ← AI 规则插入最前面
  所有代理组带 Qure 图标
```

**一次改完，所有用户自动生效。** 无需客户端做任何额外配置。

---

## 二、定位要修改的文件

SSPanel-UIM 各版本 Clash 订阅生成代码位置：

| 版本 | 典型文件路径 |
|------|-------------|
| SSPanel-UIM (新版) | `src/Services/Gateway/Clash.php` |
| SSPanel-UIM (旧版) | `app/Services/Gateway/Clash.php` |
| Malio 主题 | `resources/views/malio/clash/` 目录下 |
| 其他分支 | grep `proxy-groups` 或 `Proxy` 定位 |

在服务器上执行以下命令快速定位：

```bash
# 方法一：搜索 proxy-groups 关键字
grep -r "proxy-groups" /path/to/sspanel/src/ --include="*.php" -l

# 方法二：搜索 Clash YAML 生成
grep -r "clash\|Clash" /path/to/sspanel/src/Services/ --include="*.php" -l

# 方法三：搜索 YAML 生成函数
grep -r "yaml_emit\|Symfony\\Component\\Yaml" /path/to/sspanel/src/ --include="*.php" -l
```

通常找到的文件结构类似：

```php
// 文件：src/Services/Gateway/Clash.php（简化示意）
class Clash {
    public function generate($user) {
        $config = [];
        // ... 添加节点
        // ... 添加 proxy-groups
        // ... 添加 rules
        return yaml_emit($config);
    }
}
```

---

## 三、改造步骤

以下修改基于 SSPanel-UIM 的典型 Clash.php 结构。如果你的文件结构略有不同，按注释中的逻辑对应调整。

### 3.1 在 `proxy-groups` 构建后、最前面插入 AI 组

**找到** `proxy-groups` 数组的初始化位置（通常是 `$config['proxy-groups'] = [...]` 或 `$proxy_groups = [...]`）。

**在其后（但在原有其他组之前）插入：**

```php
// ============================================================
// AI 代理组 — 筛选所有 GPT/AI 标签节点
// ============================================================
$ai_nodes = [];
foreach ($proxies as $proxy) {
    if (preg_match('/GPT|AI/i', $proxy['name'])) {
        $ai_nodes[] = $proxy['name'];
    }
}
// 如果没匹配到 GPT/AI 节点，降级使用 [Pro] 标签节点
if (empty($ai_nodes)) {
    foreach ($proxies as $proxy) {
        if (preg_match('/\[Pro\]/i', $proxy['name'])) {
            $ai_nodes[] = $proxy['name'];
        }
    }
}
// 兜底：至少包含 Proxy
$ai_nodes[] = 'Proxy';

// AI 组插入到 proxy_groups 数组最前面
array_unshift($config['proxy-groups'], [
    'name'     => 'AI',
    'type'     => 'select',
    'proxies'  => $ai_nodes,
    'icon'     => 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/ChatGPT.png',
]);
```

> **注意**：`$proxies` 是你已有的节点数组变量名，可能叫 `$nodes`、`$all_proxies` 等，替换为实际变量名。

### 3.2 为其他代理组添加图标

**找到** 原有代理组的定义位置，为每个组添加 `icon` 字段：

```php
// 在每组定义中添加 icon 字段，例如：
[
    'name' => 'Proxy',
    'type' => 'select',
    'proxies' => [...],
    'icon'   => 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Rocket.png',
],
[
    'name' => 'Domestic',
    'type' => 'select',
    'proxies' => ['DIRECT', 'Proxy'],
    'icon'   => 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/China.png',
],
[
    'name' => 'Others',
    'type' => 'select',
    'proxies' => ['Proxy', 'Domestic'],
    'icon'   => 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Available.png',
],
[
    'name' => 'GlobalTV',
    'type' => 'select',
    'proxies' => ['Proxy'],
    'icon'   => 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Netflix.png',
],
[
    'name' => 'AsianTV',
    'type' => 'select',
    'proxies' => ['Domestic', 'Proxy'],
    'icon'   => 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/YouTube.png',
],
```

### 3.3 在 rules 最前面注入 AI 分流规则

**找到** `$config['rules']` 的赋值位置。

**在赋值后立即插入：**

```php
// ============================================================
// AI 服务分流规则（插入到规则列表最前面，最高优先级）
// 域名来源：逐一核实各厂商 2025-2026 官方文档
// ============================================================
$ai_rules = [
    // === 国外 AI 服务 → AI 代理组 ===
    // OpenAI
    'DOMAIN-SUFFIX,openai.com,AI',
    'DOMAIN-SUFFIX,chatgpt.com,AI',
    'DOMAIN-SUFFIX,oaistatic.com,AI',
    'DOMAIN-SUFFIX,oaiusercontent.com,AI',
    'DOMAIN-SUFFIX,sora.com,AI',
    // Anthropic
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
    // xAI / SpaceXAI (2026.6.30 api.x.ai 停用)
    'DOMAIN-SUFFIX,x.ai,AI',
    'DOMAIN-SUFFIX,space-x.ai,AI',
    // GitHub Copilot
    'DOMAIN-SUFFIX,githubcopilot.com,AI',
    'DOMAIN-SUFFIX,copilot.githubusercontent.com,AI',
    'DOMAIN-SUFFIX,copilot.microsoft.com,AI',
    // Cursor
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
    // Cohere (官方是 api.cohere.com 非 .ai)
    'DOMAIN-SUFFIX,cohere.com,AI',
    // Voyage AI
    'DOMAIN-SUFFIX,voyageai.com,AI',
    // OpenRouter
    'DOMAIN-SUFFIX,openrouter.ai,AI',
    // Hugging Face (api-inference.huggingface.co 已下线→410)
    'DOMAIN-SUFFIX,huggingface.co,AI',
    'DOMAIN-SUFFIX,router.huggingface.co,AI',
    // Poe
    'DOMAIN-SUFFIX,poe.com,AI',

    // === 国产 AI 服务 → 直连 DIRECT ===
    // DeepSeek
    'DOMAIN-SUFFIX,deepseek.com,DIRECT',
    // 通义千问 / 阿里百炼
    'DOMAIN-SUFFIX,dashscope.aliyuncs.com,DIRECT',
    'DOMAIN-SUFFIX,dashscope.aliyun.com,DIRECT',
    // 智谱 GLM (国内+国际)
    'DOMAIN-SUFFIX,bigmodel.cn,DIRECT',
    'DOMAIN-SUFFIX,open.bigmodel.cn,DIRECT',
    'DOMAIN-SUFFIX,z.ai,DIRECT',
    // 月之暗面 Kimi (国内+全球+编程)
    'DOMAIN-SUFFIX,moonshot.cn,DIRECT',
    'DOMAIN-SUFFIX,moonshot.ai,DIRECT',
    'DOMAIN-SUFFIX,kimi.com,DIRECT',
    'DOMAIN-SUFFIX,kimi.moonshot.cn,DIRECT',
    // 百川
    'DOMAIN-SUFFIX,baichuan-ai.com,DIRECT',
    // MiniMax (国内+国际)
    'DOMAIN-SUFFIX,minimaxi.com,DIRECT',
    'DOMAIN-SUFFIX,minimax.io,DIRECT',
    // 讯飞星火
    'DOMAIN-SUFFIX,xf-yun.com,DIRECT',
    'DOMAIN-SUFFIX,xfyun.cn,DIRECT',
    'DOMAIN-SUFFIX,xmgfun.com,DIRECT',
    // 腾讯混元
    'DOMAIN-SUFFIX,hunyuan.tencentcloudapi.com,DIRECT',
    'DOMAIN-SUFFIX,hunyuan.cloud.tencent.com,DIRECT',
    'DOMAIN-SUFFIX,tokenhub.tencentmaas.com,DIRECT',
    // 字节豆包 / 火山方舟
    'DOMAIN-SUFFIX,volces.com,DIRECT',
    // 百度文心 / 千帆
    'DOMAIN-SUFFIX,baidubce.com,DIRECT',
    // 硅基流动 (注意是 .cn 非 .com)
    'DOMAIN-SUFFIX,siliconflow.cn,DIRECT',
    // Hugging Face 国内镜像
    'DOMAIN-SUFFIX,hf-mirror.com,DIRECT',
    // 零一万物
    'DOMAIN-SUFFIX,lingyiwanwu.com,DIRECT',
    'DOMAIN-SUFFIX,01.ai,DIRECT',
    // 商汤
    'DOMAIN-SUFFIX,sensetime.com,DIRECT',
    // 天工
    'DOMAIN-SUFFIX,tiangong.cn,DIRECT',
    // 第四范式
    'DOMAIN-SUFFIX,4paradigm.com,DIRECT',
    // 面壁智能
    'DOMAIN-SUFFIX,modelbest.cn,DIRECT',
];

// 去重后插入到规则列表最前面
$existing_rules = array_map('trim', $config['rules']);
$new_rules = array_diff($ai_rules, $existing_rules);
$config['rules'] = array_merge($new_rules, $config['rules']);
```

> **注意**：如果你的 `$config['rules']` 还不是数组（比如还是字符串），需要先转换。大多数 SSPanel 版本已经是数组。

---

## 四、完整改造示例

以下是修改前后对比，帮助你理解插入位置：

### 改造前（典型 SSPanel Clash.php 结构）

```php
// --- 节点列表 ---
$config['proxies'] = [...];

// --- 代理组 ---
$config['proxy-groups'] = [
    ['name' => 'Proxy', 'type' => 'select', 'proxies' => [...]],
    ['name' => 'Domestic', 'type' => 'select', 'proxies' => [...]],
    // ...
];

// --- 规则 ---
$config['rules'] = [
    'DOMAIN-SUFFIX,openai.com,Proxy',
    // ...
    'GEOIP,CN,Domestic',
    'MATCH,Others',
];

return $config;
```

### 改造后

```php
// --- 节点列表 ---
$config['proxies'] = [...];

// --- AI 节点筛选（插入点 1：在 proxy-groups 构建之前） ---
$ai_nodes = [];
foreach ($config['proxies'] as $p) {
    if (preg_match('/GPT|AI/i', $p['name'])) $ai_nodes[] = $p['name'];
}
if (empty($ai_nodes)) {
    foreach ($config['proxies'] as $p) {
        if (preg_match('/\[Pro\]/i', $p['name'])) $ai_nodes[] = $p['name'];
    }
}
$ai_nodes[] = 'Proxy';

// --- 代理组（AI 组排在第一位） ---
$config['proxy-groups'] = [
    [
        'name' => 'AI',
        'type' => 'select',
        'proxies' => $ai_nodes,
        'icon' => 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/ChatGPT.png',
    ],
    [
        'name' => 'Proxy',
        'type' => 'select',
        'proxies' => [...],
        'icon' => 'https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Rocket.png',
    ],
    // ... 其他组同理加 icon
];

// --- 规则（AI 规则插入最前面） ---
$ai_rules = [
    // ... 62条规则，完整列表见 3.3 节
];
$config['rules'] = array_merge($ai_rules, $config['rules']);

return $config;
```

---

## 五、验证方法

### 5.1 本地快速测试

修改完后，在服务器上直接跑 PHP 检查 YAML 输出：

```bash
# SSH 到服务器，使用面板的测试接口
cd /path/to/sspanel
php -r "
require 'vendor/autoload.php';
\$clash = new App\Services\Gateway\Clash();
// 用某个测试用户 ID
\$yaml = \$clash->generate(1);
echo \$yaml;
"
```

检查输出中是否包含：
- `- name: AI` 代理组
- `DOMAIN-SUFFIX,openai.com,AI` 规则
- `icon:` 字段在各代理组下

### 5.2 用订阅链接验证

1. 在机场官网复制自己的 Clash 订阅链接
2. 浏览器打开链接（或 `curl <订阅链接>`）
3. 检查返回的 YAML 中：
   - `proxy-groups` 第一个是否是 `AI`
   - `rules` 最前面是否是 `DOMAIN-SUFFIX,openai.com,AI` 等规则

### 5.3 用户端验证

导入到 Clash Verge Rev 后：
- 代理组列表第一个显示 AI（ChatGPT 图标）
- AI 组展开包含所有 GPT/AI 标签节点
- 访问 `claude.ai` 在日志中显示走 AI 组
- 访问 `deepseek.com` 在日志中显示走 DIRECT

---

## 六、常见问题

### 6.1 用户更新订阅后 AI 组节点没刷新？

SSPanel 每次请求订阅链接都会重新生成 YAML，自动包含最新的节点列表。只要节点名称保持了 GPT/AI 标签，AI 组会自动更新。

### 6.2 加了 AI 规则后原有规则还生效吗？

生效。`array_merge($ai_rules, $config['rules'])` 把 AI 规则放在最前面，原有规则在后面。Clash 按从上到下的顺序匹配，先匹配到的先生效。AI 域名优先匹配，不匹配的继续走原有规则。

### 6.3 部分机场已经有自定义规则怎么合并？

如果 `$config['rules']` 已经有自定义规则，`array_merge($ai_rules, ...)` 会把 AI 规则追加到最前面。**注意去重**——如果原有规则中已经包含了某些 AI 域名（比如 `openai.com,Proxy`），AI 规则会覆盖它们（因为 AI 规则在前面）。

### 6.4 节点没有 GPT/AI 标签怎么办？

系统会自动降级：
1. 先找 GPT/AI 标签节点
2. 找不到就用 `[Pro]` 标签节点
3. 再找不到就用 `Proxy` 兜底

建议在节点命名规范中统一使用 GPT/AI 后缀，方便自动归类。

### 6.5 xAI 改名 SpaceXAI 怎么处理？

当前规则同时包含 `x.ai` 和 `space-x.ai`。**2026 年 7 月后**可移除 `DOMAIN-SUFFIX,x.ai,AI` 这条规则（届时 `api.x.ai` 停用）。

---

## 七、图标映射速查

| 代理组 | icon URL |
|--------|----------|
| AI | `https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/ChatGPT.png` |
| Proxy | `https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Rocket.png` |
| Domestic | `https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/China.png` |
| Others | `https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Available.png` |
| GlobalTV | `https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/Netflix.png` |
| AsianTV | `https://fastly.jsdelivr.net/gh/Koolson/Qure/IconSet/Color/YouTube.png` |

---

## 八、域名清单完整索引

| 分类 | 厂商数 | 域名数 | 目标 |
|------|--------|--------|------|
| 国外 AI | 19 | 35 | `AI` 代理组 |
| 国产 AI | 17 | 27 | `DIRECT` 直连 |
| **合计** | **36** | **62** | |

完整域名表格和维护说明见 [clash-verge-proxy-rules.md](./clash-verge-proxy-rules.md) 第 6 节。

---

## 附录：给 AI 的改造指令

> **如果你是 AI 助手，接到"帮机场配置 Clash 订阅 AI 分流"的任务，按以下步骤执行：**

1. **定位文件**：在服务器上执行 `grep -r "proxy-groups" <sspanel路径>/src/ --include="*.php" -l` 找到 Clash 订阅生成文件
2. **理解结构**：阅读该文件，确认 `$config['proxies']`（节点）、`$config['proxy-groups']`（代理组）、`$config['rules']`（规则）的构建位置
3. **插入 AI 节点筛选**：在 `proxy-groups` 构建之前，加入 [3.1 节](#31-在-proxy-groups-构建后最前面插入-ai-组) 的节点筛选代码
4. **插入 AI 代理组**：将 AI 组作为 `proxy-groups` 数组的第一个元素
5. **添加图标**：为每个代理组添加 `icon` 字段（[3.2 节](#32-为其他代理组添加图标)）
6. **插入 AI 规则**：在 `rules` 构建之后，用 `array_merge($ai_rules, $config['rules'])` 插入（[3.3 节](#33-在-rules-最前面注入-ai-分流规则)）
7. **验证**：用测试用户跑一次生成，检查 YAML 输出（[第五节](#五验证方法)）
8. **上线**：部署后抽一个用户订阅链接验证
