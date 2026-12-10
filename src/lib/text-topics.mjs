// Topic of a text prompt, guessed from the words in its title, description and the start of the
// prompt. Each topic scores its keyword hits (title counts most), and the highest score wins; ties
// go to the topic listed first. One topic per prompt. Plain JS so the build and the tests share it.

/** [slug, label, keywords] in tie-break order. */
export const TEXT_TOPICS = [
  ['coding', 'Coding & Development', /\b(vibe(?= ?cod)|vibe ?cod\w*|code|coding|coder|program(?:mer|ming)?|developers?|software|python|javascript|typescript|java|golang|rust|c\+\+|php|ruby|swift(?:ui)?|kotlin|react|vue|angular|svelte|next\.?js|node\.?js|django|flask|laravel|rails|api|apis|sql|database|postgres|mysql|mongodb|debug\w*|refactor\w*|devops|kubernetes|docker|terraform|backend|frontend|git|github|regex|bash|linux|unit tests?|microservices?|aws|azure|cyber\w*|vulnerabilit\w*|blockchain|smart contracts?|solidity|machine learning|deep learning|llm|algorithm\w*|compiler|mobile app|ios|android|flutter|html|css|tailwind|graphql|stack trace|engineer(?:ing)?)\b/gi],
  ['marketing', 'Marketing & SEO', /\b(marketing|marketer|seo|ads|advertis\w*|campaigns?|brand(?:s|ing)?|social media|instagram|tiktok|youtube|facebook|influencer|newsletter|copywrit\w*|headlines?|conversion|funnel|growth|content (?:strategy|calendar|plan)|press release|slogan|tagline|go-to-market|gtm|abm|lead gen\w*|demand gen\w*|b2b|saas|pipeline)\b/gi],
  ['business', 'Business & Finance', /\b(business|startup|entrepreneur\w*|strateg\w*|sales|finance|financial|invest\w*|stocks?|crypto\w*|accounting|budget\w*|tax|pitch|investors?|revenue|pricing|negotiat\w*|management|manager|leadership|ceo|executive|consult\w*|operations|supply chain|e-?commerce|customer (?:service|support|success)|okrs?|kpis?|swot|roadmap|legal|lawyer|contract|compliance|real estate|economics?)\b/gi],
  ['career', 'Career & Jobs', /\b(resume|cv|cover letter|job|jobs|interview(?:er|ing|s)?|career|recruit\w*|hiring|salary|promotion|freelanc\w*)\b/gi],
  ['education', 'Learning & Education', /\b(teach\w*|tutor\w*|learn\w*|students?|lessons?|quiz\w*|course|curriculum|study|exam|homework|school|university|academic|translat\w*|grammar|vocabulary|math\w*|physics|chemistry|biology|science|history|philosoph\w*|flashcards?|eli5|socratic|bilingual)\b/gi],
  ['data', 'Data & Research', /\b(data|dataset|analy[sz]\w*|analyst|excel|spreadsheet|statistic\w*|research\w*|reports?|insights?|metrics|survey|charts?|forecast\w*|fact[- ]check\w*)\b/gi],
  ['writing', 'Writing & Editing', /\b(writ(?:e|er|ing|ten)|essays?|blog|articles?|edit(?:or|ing)?|proofread\w*|rewrit\w*|paraphras\w*|summar\w*|tone|outline|draft|books?|journalis\w*|speech|letter|captions?|documentation|readme|humani[sz]e|plagiarism)\b/gi],
  ['design', 'Design & Art', /\b(design(?:er)?|typefaces?|ui|ux|figma|wireframe|mockup|landing page|logo|typography|illustrat\w*|icons?|layout|visual|photo\w*|image|render|art|artist|poster|3d|cinematic)\b/gi],
  ['creative', 'Creative & Fun', /\b(stand-?ups?|comedians?|story|stories|storytell\w*|poem|poet\w*|poetry|songs?|lyric\w*|music\w*|fiction|novel|screenplay|characters?|role-?play|game|games|gaming|rpg|jokes?|comedy|humou?r|riddle|fantasy|movie|film|creative|imagin\w*|tarot|emoji)\b/gi],
  ['life', 'Health & Lifestyle', /\b(health|fitness|workout|exercise|diet|nutrition\w*|meals?|recipes?|cook\w*|food|sleep|meditat\w*|mindful\w*|mental|therap\w*|psycholog\w*|doctor|medical|wellness|yoga|relationship|dating|parent\w*|family|travel\w*|trip|fashion|motivat\w*|life coach|habits?|pets?|dog|cat|garden\w*|car)\b/gi],
  ['productivity', 'Productivity', /\b(productiv\w*|plan|planner|planning|schedul\w*|calendar|meetings?|notes?|emails?|to-?do|tasks?|organi[sz]\w*|time management|workflow|checklist|assistant|automat\w*|brainstorm\w*|decisions?|goals?|prioriti\w*)\b/gi],
];

export const TOPIC_LABELS = Object.fromEntries(TEXT_TOPICS.map(([slug, label]) => [slug, label]));
export const OTHER_TOPIC = 'other';

/** Collections that cover one topic only. */
const SOURCE_TOPIC = { aicmo: 'marketing', cursorrules: 'coding' };

const hits = (re, s) => (s.match(re) || []).length;

/** Topic slug for a text prompt. */
export function topicOf({ title = '', desc = '', prompt = '', type = '', forDevs = false, source = '' }) {
  if (SOURCE_TOPIC[source]) return SOURCE_TOPIC[source];
  if (type === 'rules' || forDevs) return 'coding';
  if (type === 'image') return 'design';
  const start = prompt.slice(0, 600);
  let best = OTHER_TOPIC;
  let top = 0;
  for (const [slug, , re] of TEXT_TOPICS) {
    const score = hits(re, title) * 4 + hits(re, desc) * 2 + hits(re, start);
    if (score > top) [best, top] = [slug, score];
  }
  return best;
}
