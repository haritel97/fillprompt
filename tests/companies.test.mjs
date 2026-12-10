// The companies pages: each rule is well formed, and the companies named on the site have something to show.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { COMPANIES, MIN_ITEMS, MIN_PROMPTS, ownerOf, ownsPlugin } from '../src/lib/company-rules.mjs';

const read = async (f) => JSON.parse(await readFile(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const { servers } = await read('mcp-servers.json');
const { plugins } = await read('plugins.json');
const community = await read('community-skills.json');
const skills = await read('skills.json');
const prompts = [...(await read('image-prompts.json')), ...(await read('video-prompts.json')), ...(await read('text-prompts.json'))];

const count = (c) => ({
  tools:
    servers.filter((s) => c.owners.includes(ownerOf(s.url))).length +
    plugins.filter((p) => ownsPlugin(c, p)).length +
    community.filter((s) => c.owners.includes(s.by.toLowerCase())).length +
    (c.skills ? skills.length : 0),
  prompts: c.models ? prompts.filter((p) => c.models.test(p.model)).length : 0,
});

test('company rules have a unique slug, a name, a website and lowercase owners', () => {
  assert.equal(new Set(COMPANIES.map((c) => c.slug)).size, COMPANIES.length);
  for (const c of COMPANIES) {
    assert.match(c.slug, /^[a-z0-9-]+$/, c.slug);
    assert.ok(c.name, `${c.slug}: name`);
    assert.match(c.site, /^https:\/\//, `${c.slug}: site`);
    assert.ok(c.owners.length && c.owners.every((o) => o === o.toLowerCase()), `${c.slug}: owners`);
  }
});

test('ownerOf reads the GitHub owner of a repository URL', () => {
  assert.equal(ownerOf('https://github.com/GoogleCloudPlatform/gke-mcp'), 'googlecloudplatform');
  assert.equal(ownerOf('https://example.com/x'), '');
});

test('Google, NVIDIA, Anthropic, OpenAI and Trail of Bits have enough to get a page', () => {
  for (const slug of ['google', 'nvidia', 'anthropic', 'openai', 'trail-of-bits']) {
    const n = count(COMPANIES.find((c) => c.slug === slug));
    assert.ok(n.tools >= MIN_ITEMS || n.prompts >= MIN_PROMPTS, `${slug}: ${JSON.stringify(n)}`);
  }
  const tob = count(COMPANIES.find((c) => c.slug === 'trail-of-bits'));
  assert.ok(tob.tools >= 40, `trail-of-bits: plugins from its own marketplace count, ${JSON.stringify(tob)}`);
  const google = count(COMPANIES.find((c) => c.slug === 'google'));
  assert.ok(google.tools >= 10 && google.prompts > 100, `google: ${JSON.stringify(google)}`);
});
