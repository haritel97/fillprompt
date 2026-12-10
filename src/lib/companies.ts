// Pages for the companies behind AI models and tools (/companies): their MCP servers, Claude Code
// plugins and agent skills, and the prompts for their models, gathered from the other catalogs.
// Which company owns what is set in company-rules.mjs.
import { COMPANIES, MIN_ITEMS, MIN_PROMPTS, ownerOf, ownsPlugin } from './company-rules.mjs';
import { communitySkills, imageModels, videoModels, textModels, skills, type CommunitySkill } from './data';
import { mcpServers, plugins, type McpServer, type Plugin } from './tools';

export interface ModelLink {
  label: string;
  count: number;
  path: string;
  kind: 'image' | 'video' | 'text';
}
export interface Company {
  slug: string;
  name: string;
  site: string;
  logo: string;
  mcp: McpServer[];
  plugins: Plugin[];
  skills: CommunitySkill[];
  /** How many official agent skills (anthropics/skills) are the company's own. */
  officialSkills: number;
  models: ModelLink[];
  prompts: number;
}

const byStars = <T extends { stars: number }>(a: T, b: T) => b.stars - a.stars;

const build = (c: (typeof COMPANIES)[number]): Company => {
  const owns = (url: string) => c.owners.includes(ownerOf(url));
  const models: ModelLink[] = c.models
    ? [
        ...imageModels.map((m) => ({ ...m, kind: 'image' as const, path: `/image-model/${m.slug}` })),
        ...videoModels.map((m) => ({ ...m, kind: 'video' as const, path: `/video-model/${m.slug}` })),
        ...textModels.map((m) => ({ ...m, kind: 'text' as const, path: `/text-model/${m.slug}` })),
      ]
        .filter((m) => c.models!.test(m.label))
        .map(({ label, count, path, kind }) => ({ label, count, path, kind }))
    : [];
  return {
    slug: c.slug,
    name: c.name,
    site: c.site,
    logo: c.logo,
    mcp: mcpServers.filter((s) => owns(s.url)).sort(byStars),
    plugins: plugins.filter((p) => ownsPlugin(c, p)).sort(byStars),
    skills: communitySkills.filter((s) => c.owners.includes(s.by.toLowerCase())).sort(byStars),
    officialSkills: c.skills ? skills.length : 0,
    models,
    prompts: models.reduce((a, m) => a + m.count, 0),
  };
};

/** Items in the tool catalogs: MCP servers, plugins and skills. */
export const toolCount = (c: Company) => c.mcp.length + c.plugins.length + c.skills.length + c.officialSkills;

/** Companies with enough to show, in the order company-rules.mjs lists them. */
export const companies: Company[] = COMPANIES.map(build).filter((c) => toolCount(c) >= MIN_ITEMS || c.prompts >= MIN_PROMPTS);

export const companyBySlug = (slug: string) => companies.find((c) => c.slug === slug);

const companyOfServer = new Map(companies.flatMap((c) => c.mcp.map((s) => [s.slug, c] as const)));
const companyOfPlugin = new Map(companies.flatMap((c) => c.plugins.map((p) => [p.slug, c] as const)));
/** The company page an MCP server or plugin belongs on, if any. */
export const serverCompany = (s: McpServer) => companyOfServer.get(s.slug);
export const pluginCompany = (p: Plugin) => companyOfPlugin.get(p.slug);
