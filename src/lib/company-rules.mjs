// The companies with a page at /companies, and how their work is found in the catalogs.
// Plain JS so tests and scripts can use it too; src/lib/companies.ts applies it to the data.
//
// Each company lists:
//   owners   GitHub owners (lowercase) of its MCP servers and skill repositories
//   by       the "by" name of its Claude Code plugins
//   markets  the names of its own plugin marketplaces: all their plugins are its own, whoever wrote each one
//   models   the names of its AI models in the prompt library
//   skills   true when the official agent skills (anthropics/skills) are its own
//   logo     a key from src/lib/model-logos.ts, or '' for a lettered tile
// Pages list companies in this order. Only a company's own organisations count: a server someone else wrote for a company's product
// is not listed under that company.
export const COMPANIES = [
  { slug: 'google', name: 'Google', site: 'https://ai.google', logo: 'gemini', owners: ['google', 'googleapis', 'google-gemini', 'googlecloudplatform', 'google-labs-code', 'firebase'], by: /^google/i, models: /^(nano banana|gemini|imagen|veo)/i },
  { slug: 'nvidia', name: 'NVIDIA', site: 'https://developer.nvidia.com', logo: '', owners: ['nvidia', 'nvidia-ai-blueprints', 'nvidia-nemo'], by: /^nvidia$/i },
  { slug: 'anthropic', name: 'Anthropic', site: 'https://www.anthropic.com', logo: 'claude', owners: ['anthropics', 'modelcontextprotocol'], by: /^anthropic\b/i, models: /^claude/i, skills: true },
  { slug: 'openai', name: 'OpenAI', site: 'https://openai.com', logo: 'openai', owners: ['openai'], by: /^openai$/i, models: /^(chatgpt|gpt|sora|dall)/i },
  { slug: 'microsoft', name: 'Microsoft', site: 'https://www.microsoft.com/ai', logo: '', owners: ['microsoft', 'azure', 'azure-samples', 'dotnet'], by: /^microsoft$/i },
  { slug: 'aws', name: 'Amazon Web Services', site: 'https://aws.amazon.com', logo: '', owners: ['awslabs', 'aws', 'aws-samples'], by: /^(amazon web services|amazon)$/i },
  { slug: 'bytedance', name: 'ByteDance', site: 'https://seed.bytedance.com', logo: 'bytedance', owners: ['bytedance'], models: /^(seedream|seedance|doubao)/i },
  { slug: 'alibaba', name: 'Alibaba', site: 'https://www.alibabacloud.com', logo: 'alibaba', owners: ['aliyun', 'alibaba', 'alibabacloud', 'qwenlm'], models: /^(wan|qwen)\b/i },
  { slug: 'xai', name: 'xAI', site: 'https://x.ai', logo: 'grok', owners: ['xai-org'], models: /^grok/i },
  { slug: 'minimax', name: 'MiniMax', site: 'https://www.minimax.io', logo: 'hailuo', owners: ['minimax-ai'], models: /^(minimax|hailuo)/i },
  { slug: 'cloudflare', name: 'Cloudflare', site: 'https://www.cloudflare.com', logo: '', owners: ['cloudflare'], by: /^cloudflare$/i },
  { slug: 'vercel', name: 'Vercel', site: 'https://vercel.com', logo: '', owners: ['vercel', 'vercel-labs'], by: /^vercel$/i },
  { slug: 'supabase', name: 'Supabase', site: 'https://supabase.com', logo: '', owners: ['supabase', 'supabase-community'], by: /^supabase$/i },
  { slug: 'github', name: 'GitHub', site: 'https://github.com', logo: '', owners: ['github'], by: /^github$/i },
  { slug: 'sap', name: 'SAP', site: 'https://www.sap.com', logo: '', owners: ['sap'], by: /^sap\b/i },
  { slug: 'oracle', name: 'Oracle', site: 'https://www.oracle.com', logo: '', owners: ['oracle'], by: /^oracle\b/i },
  { slug: 'grafana', name: 'Grafana Labs', site: 'https://grafana.com', logo: '', owners: ['grafana'], by: /^grafana/i },
  { slug: 'shopify', name: 'Shopify', site: 'https://www.shopify.com', logo: '', owners: ['shopify'], by: /^shopify$/i },
  { slug: 'redis', name: 'Redis', site: 'https://redis.io', logo: '', owners: ['redis'], by: /^redis$/i },
  { slug: 'hashicorp', name: 'HashiCorp', site: 'https://www.hashicorp.com', logo: '', owners: ['hashicorp'], by: /^hashicorp$/i },
  { slug: 'jetbrains', name: 'JetBrains', site: 'https://www.jetbrains.com', logo: '', owners: ['jetbrains'], by: /^jetbrains$/i },
  { slug: 'hugging-face', name: 'Hugging Face', site: 'https://huggingface.co', logo: '', owners: ['huggingface'], by: /^hugging ?face$/i },
  { slug: 'pendo', name: 'Pendo', site: 'https://www.pendo.io', logo: '', owners: ['pendo-io'], by: /^pendo$/i },
  { slug: 'trail-of-bits', name: 'Trail of Bits', site: 'https://www.trailofbits.com', logo: '', owners: ['trailofbits'], markets: ['trailofbits'] },
  { slug: 'atlassian', name: 'Atlassian', site: 'https://www.atlassian.com', logo: '', owners: ['atlassian'], by: /^atlassian$/i },
];

/** A company shows only when it has at least this many MCP servers, plugins and skills together. */
export const MIN_ITEMS = 3;
/** ...or at least this many prompts for its models. */
export const MIN_PROMPTS = 20;

/** Whether a Claude Code plugin is the company's own: by its author's name, or by the marketplace it is in. */
export const ownsPlugin = (c, p) => Boolean(c.by?.test(p.by) || c.markets?.includes(p.marketplace));

/** The lowercase GitHub owner of a github.com URL, or ''. */
export const ownerOf = (url) => ((url || '').match(/github\.com\/([^/]+)/i) || [])[1]?.toLowerCase() || '';
