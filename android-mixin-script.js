// ============================================================
// Bettbox / FlClash / Clash Meta Android 全局覆写脚本
// 适用：所有支持 Mihomo 内核 + 覆写脚本的 Android 客户端
// 效果：自动创建 AI 代理组 + 注入 62 条 AI 域名分流规则 + Qure 图标
// 使用：复制全部内容 → Bettbox → 全局覆写脚本 → 通过代码导入 → 粘贴 → 更新订阅
// 最后更新：2026-06-02（域名已逐一核实至最新官方状态）
// ============================================================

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
  // 2. 创建/更新 AI 代理组
  // ============================================================
  const existingAiGroup = config['proxy-groups'].find(g => g.name === 'AI');

  if (existingAiGroup) {
    existingAiGroup.proxies = aiProxies;
  } else {
    config['proxy-groups'].unshift({
      name: 'AI',
      type: 'select',
      proxies: aiProxies,
    });
  }

  // ============================================================
  // 3. 设置图标（Bettbox/FlClash 支持 icon 字段）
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
  // 4. 注入 AI 分流规则（插入到规则列表最前面）
  // ============================================================
  const aiRules = [
    // === 国外 AI 服务 → AI 代理组 ===
    'DOMAIN-SUFFIX,openai.com,AI',
    'DOMAIN-SUFFIX,chatgpt.com,AI',
    'DOMAIN-SUFFIX,oaistatic.com,AI',
    'DOMAIN-SUFFIX,oaiusercontent.com,AI',
    'DOMAIN-SUFFIX,sora.com,AI',
    'DOMAIN-SUFFIX,anthropic.com,AI',
    'DOMAIN-SUFFIX,claude.ai,AI',
    'DOMAIN-SUFFIX,generativelanguage.googleapis.com,AI',
    'DOMAIN-SUFFIX,ai.google.dev,AI',
    'DOMAIN-SUFFIX,aistudio.google.com,AI',
    'DOMAIN-SUFFIX,aiplatform.googleapis.com,AI',
    'DOMAIN-SUFFIX,gemini.google.com,AI',
    'DOMAIN-SUFFIX,mistral.ai,AI',
    'DOMAIN-SUFFIX,codestral.mistral.ai,AI',
    'DOMAIN-SUFFIX,x.ai,AI',
    'DOMAIN-SUFFIX,space-x.ai,AI',
    'DOMAIN-SUFFIX,githubcopilot.com,AI',
    'DOMAIN-SUFFIX,copilot.githubusercontent.com,AI',
    'DOMAIN-SUFFIX,copilot.microsoft.com,AI',
    'DOMAIN-SUFFIX,cursor.sh,AI',
    'DOMAIN-SUFFIX,cursorapi.com,AI',
    'DOMAIN-SUFFIX,perplexity.ai,AI',
    'DOMAIN-SUFFIX,groq.com,AI',
    'DOMAIN-SUFFIX,together.xyz,AI',
    'DOMAIN-SUFFIX,fireworks.ai,AI',
    'DOMAIN-SUFFIX,cerebras.ai,AI',
    'DOMAIN-SUFFIX,replicate.com,AI',
    'DOMAIN-SUFFIX,cohere.com,AI',
    'DOMAIN-SUFFIX,voyageai.com,AI',
    'DOMAIN-SUFFIX,openrouter.ai,AI',
    'DOMAIN-SUFFIX,huggingface.co,AI',
    'DOMAIN-SUFFIX,router.huggingface.co,AI',
    'DOMAIN-SUFFIX,poe.com,AI',

    // === 国产 AI 服务 → 直连 DIRECT ===
    'DOMAIN-SUFFIX,deepseek.com,DIRECT',
    'DOMAIN-SUFFIX,dashscope.aliyuncs.com,DIRECT',
    'DOMAIN-SUFFIX,dashscope.aliyun.com,DIRECT',
    'DOMAIN-SUFFIX,bigmodel.cn,DIRECT',
    'DOMAIN-SUFFIX,open.bigmodel.cn,DIRECT',
    'DOMAIN-SUFFIX,z.ai,DIRECT',
    'DOMAIN-SUFFIX,moonshot.cn,DIRECT',
    'DOMAIN-SUFFIX,moonshot.ai,DIRECT',
    'DOMAIN-SUFFIX,kimi.com,DIRECT',
    'DOMAIN-SUFFIX,kimi.moonshot.cn,DIRECT',
    'DOMAIN-SUFFIX,baichuan-ai.com,DIRECT',
    'DOMAIN-SUFFIX,minimaxi.com,DIRECT',
    'DOMAIN-SUFFIX,minimax.io,DIRECT',
    'DOMAIN-SUFFIX,xf-yun.com,DIRECT',
    'DOMAIN-SUFFIX,xfyun.cn,DIRECT',
    'DOMAIN-SUFFIX,xmgfun.com,DIRECT',
    'DOMAIN-SUFFIX,hunyuan.tencentcloudapi.com,DIRECT',
    'DOMAIN-SUFFIX,hunyuan.cloud.tencent.com,DIRECT',
    'DOMAIN-SUFFIX,tokenhub.tencentmaas.com,DIRECT',
    'DOMAIN-SUFFIX,volces.com,DIRECT',
    'DOMAIN-SUFFIX,baidubce.com,DIRECT',
    'DOMAIN-SUFFIX,siliconflow.cn,DIRECT',
    'DOMAIN-SUFFIX,hf-mirror.com,DIRECT',
    'DOMAIN-SUFFIX,lingyiwanwu.com,DIRECT',
    'DOMAIN-SUFFIX,01.ai,DIRECT',
    'DOMAIN-SUFFIX,sensetime.com,DIRECT',
    'DOMAIN-SUFFIX,tiangong.cn,DIRECT',
    'DOMAIN-SUFFIX,4paradigm.com,DIRECT',
    'DOMAIN-SUFFIX,modelbest.cn,DIRECT',
  ];

  // 去重后注入
  const existingRules = new Set(config.rules.map(r => r.trim()));
  const newRules = aiRules.filter(r => !existingRules.has(r));
  config.rules.unshift(...newRules);

  return config;
}
