// Collect MCP servers and Claude Code plugins into src/data/mcp-servers.json and src/data/plugins.json.
// Every entry links to its own repository; nothing is copied, and each keeps its license.
// - MCP servers: punkpeye/awesome-mcp-servers (MIT), with its categories, enriched with GitHub stars and license.
// - Plugins: anthropics/claude-plugins-official (Apache-2.0), the official Claude Code plugin marketplace,
//   and the other marketplaces listed in MARKETS, each open source (MIT, Apache-2.0 or CC-BY-SA-4.0).
// - A few official MCP servers that awesome-mcp-servers does not list yet (EXTRA_MCP).
// Needs a GitHub token: GITHUB_TOKEN, else the one `gh auth token` prints.
// Usage: node scripts/tools.mjs
import { writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'src', 'data');
const TOKEN = process.env.GITHUB_TOKEN || execFileSync('gh', ['auth', 'token'], { encoding: 'utf8' }).trim();
const RAW = 'https://raw.githubusercontent.com';
const MIN_STARS = 30;

// Licenses that make a repository open source. NOASSERTION (or none) is left out.
const OPEN = new Set([
  'MIT', 'MIT-0', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', 'CC0-1.0', 'Unlicense', '0BSD', 'Zlib',
  'MPL-2.0', 'GPL-2.0', 'GPL-3.0', 'LGPL-2.1', 'LGPL-3.0', 'AGPL-3.0', 'EPL-2.0', 'BSL-1.0', 'WTFPL',
]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function gql(query) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { authorization: `bearer ${TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    const body = await res.json().catch(() => ({}));
    // Missing repositories come back as errors next to the data of the others: keep the data.
    if (res.ok && body.data) return body.data;
    if (attempt >= 3) throw new Error(`GraphQL ${res.status}: ${JSON.stringify(body.errors || body).slice(0, 300)}`);
    await sleep(3000 * (attempt + 1));
  }
}

const FIELDS = 'nameWithOwner description homepageUrl stargazerCount isArchived pushedAt licenseInfo { spdxId } primaryLanguage { name }';
/** GitHub details for many "owner/name", 50 at a time. Renamed repositories resolve to their new name. */
async function repos(list) {
  const out = new Map();
  for (let i = 0; i < list.length; i += 50) {
    const batch = list.slice(i, i + 50);
    const q = batch
      .map((full, j) => {
        const [owner, name] = full.split('/');
        return `r${j}: repository(owner: ${JSON.stringify(owner)}, name: ${JSON.stringify(name)}) { ${FIELDS} }`;
      })
      .join('\n');
    const data = await gql(`{ ${q} }`);
    batch.forEach((full, j) => data[`r${j}`] && out.set(full.toLowerCase(), data[`r${j}`]));
    process.stdout.write(`\r  repositories ${Math.min(i + 50, list.length)}/${list.length}`);
  }
  process.stdout.write('\n');
  return out;
}

const slugify = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '');
const clean = (s) =>
  (s || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
const cut = (s, n = 220) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : s);
const english = (s) => (s.match(/[぀-ヿ㐀-鿿가-힯]/g) || []).length / Math.max(1, s.length) < 0.05;
const uniqueSlugs = (items, key) => {
  const seen = new Set();
  return items.map((x) => {
    const base = slugify(key(x)) || 'item';
    let slug = base;
    for (let n = 2; seen.has(slug); n++) slug = `${base}-${n}`;
    seen.add(slug);
    return { slug, ...x };
  });
};

// ---------- MCP servers ----------
const LANGS = [
  ['🐍', 'Python'],
  ['📇', 'TypeScript'],
  ['🏎️', 'Go'],
  ['🦀', 'Rust'],
  ['#️⃣', 'C#'],
  ['☕', 'Java'],
  ['🌊', 'C/C++'],
  ['💎', 'Ruby'],
];
// Official servers from companies that awesome-mcp-servers does not list yet: [repo, category, description].
// The description is used only when the repository has none.
// They go through the same license, stars and description checks as the rest.
const EXTRA_MCP = [
  ['googleapis/mcp-toolbox', 'Databases', ''],
  ['googleapis/gcloud-mcp', 'Cloud Platforms', ''],
  ['GoogleCloudPlatform/cloud-run-mcp', 'Cloud Platforms', ''],
  ['GoogleCloudPlatform/gke-mcp', 'Cloud Platforms', 'Official Google Kubernetes Engine (GKE) MCP server: manage clusters, workloads and logs.'],
  ['GoogleCloudPlatform/gemini-cloud-assist-mcp', 'Cloud Platforms', ''],
  ['google/mcp-security', 'Security', 'Official MCP servers for Google Security Operations, Threat Intelligence and Security Command Center.'],
];

// Headings in the list that are not a kind of server.
const SKIP_SECTIONS = /^(official prompt|end to end rag)/i;

async function mcpServers() {
  const md = await (await fetch(`${RAW}/punkpeye/awesome-mcp-servers/main/README.md`)).text();
  const body = md.slice(md.indexOf('## Server Implementations'), md.indexOf('\n## Frameworks'));
  const found = new Map(); // url -> entry
  let category = '';
  for (const line of body.split('\n')) {
    const h = line.match(/^### (.+)$/);
    if (h) {
      const label = clean(h[1].replace(/<a [^>]*><\/a>/g, ''));
      category = SKIP_SECTIONS.test(label) ? '' : label;
      continue;
    }
    if (!category) continue;
    const m = line.match(/^- \[([^\]]+)\]\((https:\/\/github\.com\/([^/)\s]+)\/([^/)\s#]+)[^)\s]*)\)(.*)$/);
    if (!m) continue;
    const [, label, url, owner, name, rest] = m;
    const head = rest.split(' - ')[0];
    const desc = rest.slice(head.length + 3);
    const install = (desc.match(/`((?:npx|uvx|pip|pipx|npm|docker|go|cargo|brew)\s[^`]+)`/) || [])[1] || '';
    const key = url.replace(/\/$/, '').toLowerCase();
    const prev = found.get(key);
    if (prev) {
      if (!prev.categories.includes(category)) prev.categories.push(category);
      continue;
    }
    found.set(key, {
      label,
      url: url.replace(/\/$/, ''),
      repo: `${owner}/${name.replace(/\.git$/, '')}`,
      desc: clean(desc.replace(/`[^`]*`/g, '')),
      install,
      official: head.includes('🎖️'),
      lang: (LANGS.find(([e]) => head.includes(e)) || [])[1] || '',
      cloud: head.includes('☁️'),
      local: head.includes('🏠'),
      categories: [category],
    });
  }
  for (const [repo, category, desc] of EXTRA_MCP) {
    const url = `https://github.com/${repo}`;
    const prev = found.get(url.toLowerCase());
    if (prev) {
      prev.official = true;
      continue;
    }
    found.set(url.toLowerCase(), { label: repo.split('/')[1], url, repo, desc, install: '', official: true, lang: '', cloud: false, local: false, categories: [category] });
  }
  const list = [...found.values()];
  console.log(`mcp: ${list.length} servers listed`);
  const details = await repos([...new Set(list.map((x) => x.repo))]);
  const out = [];
  for (const x of list) {
    const r = details.get(x.repo.toLowerCase());
    if (!r || r.isArchived) continue;
    const license = r.licenseInfo?.spdxId;
    if (!OPEN.has(license) || r.stargazerCount < MIN_STARS) continue;
    const desc = cut(x.desc || clean(r.description || ''));
    if (!desc || !english(desc)) continue;
    // A server in a subfolder of a bigger repository is named after its folder.
    const sub = x.url.match(/\/tree\/[^/]+\/(.+)$/);
    const name = sub ? sub[1].split('/').pop() : r.nameWithOwner.split('/')[1];
    out.push({
      name,
      by: r.nameWithOwner.split('/')[0],
      desc,
      url: sub ? x.url : `https://github.com/${r.nameWithOwner}`,
      license,
      stars: r.stargazerCount,
      lang: x.lang || r.primaryLanguage?.name || '',
      scope: x.local && x.cloud ? 'both' : x.cloud ? 'cloud' : x.local ? 'local' : '',
      official: x.official || x.repo.toLowerCase().startsWith('modelcontextprotocol/'),
      install: x.install,
      categories: x.categories.map(slugify),
      updated: (r.pushedAt || '').slice(0, 10),
    });
  }
  const seen = new Set();
  const unique = out.sort((a, b) => b.stars - a.stars).filter((x) => !seen.has(x.url.toLowerCase()) && seen.add(x.url.toLowerCase()));
  const labels = Object.fromEntries(list.flatMap((x) => x.categories.map((c) => [slugify(c), c])));
  return { servers: uniqueSlugs(unique, (x) => `${x.by}-${x.name}`), labels };
}

// ---------- Claude Code plugins ----------
// Marketplaces to list, the official one first. A plugin from another marketplace needs that marketplace added first.
const MARKETS = [
  'anthropics/claude-plugins-official',
  'NVIDIA/skills', // Apache-2.0
  'wshobson/agents', // MIT
  'alirezarezvani/claude-skills', // MIT
  'trailofbits/skills', // CC-BY-SA-4.0
  'karanb192/claude-code-hooks', // MIT
  'obra/superpowers-marketplace', // MIT
];

async function marketplace(repo) {
  const mkt = await (await fetch(`${RAW}/${repo}/main/.claude-plugin/marketplace.json`)).json();
  const MARKET = mkt.name;
  return mkt.plugins.map((p) => {
    const src = typeof p.source === 'string' ? { url: `https://github.com/${repo}`, path: p.source.replace(/^\.\//, '') } : p.source;
    const url = (src.url || src.repo ? src.url || `https://github.com/${src.repo}` : '').replace(/\.git$/, '');
    const code = url && src.path ? `${url}/tree/${src.ref || 'HEAD'}/${src.path}` : url;
    return {
      name: p.name,
      by: p.author?.name || mkt.owner?.name || '',
      desc: cut(clean(p.description || '')),
      category: p.category || 'other',
      url: code,
      homepage: p.homepage || '',
      install: `/plugin install ${p.name}@${MARKET}`,
      marketplace: MARKET,
      /** Only for marketplaces other than the official one: the command that adds it. */
      addMarketplace: repo === MARKETS[0] ? '' : `/plugin marketplace add ${repo}`,
      repo: (url.match(/github\.com\/([^/]+\/[^/]+)/) || [])[1] || '',
    };
  });
}

async function plugins() {
  const lists = [];
  for (const repo of MARKETS) lists.push(await marketplace(repo));
  const MARKET = lists[0][0].marketplace;
  // A plugin listed by more than one marketplace keeps the entry from the first one (the official one first).
  const seen = new Set();
  const list = lists.flat().filter((p) => !p.url || !seen.has(p.url.toLowerCase().replace(/\/tree\/[^/]+/, '')) && seen.add(p.url.toLowerCase().replace(/\/tree\/[^/]+/, '')));
  const details = await repos([...new Set(list.map((p) => p.repo).filter(Boolean))]);
  const out = list
    .filter((p) => p.desc && p.url)
    .map(({ repo, ...p }) => {
      const r = details.get(repo.toLowerCase());
      return { ...p, stars: r?.stargazerCount || 0, license: r?.licenseInfo?.spdxId && r.licenseInfo.spdxId !== 'NOASSERTION' ? r.licenseInfo.spdxId : '' };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  console.log(`plugins: ${out.length} from ${MARKETS.length} marketplaces`);
  return { plugins: uniqueSlugs(out, (p) => p.name), marketplace: MARKET };
}

const { servers, labels } = await mcpServers();
const count = (k) => servers.reduce((o, s) => (s[k].forEach((c) => (o[c] = (o[c] || 0) + 1)), o), {});
const counts = count('categories');
// Category labels, most servers first, for the filter chips.
const categories = Object.entries(counts)
  .sort((a, b) => b[1] - a[1])
  .map(([slug]) => ({ slug, label: labels[slug] }));
await writeFile(path.join(DATA, 'mcp-servers.json'), JSON.stringify({ categories, servers }, null, 1));
console.log(`mcp: ${servers.length} kept in ${categories.length} categories`);

const p = await plugins();
await writeFile(path.join(DATA, 'plugins.json'), JSON.stringify(p, null, 1));
