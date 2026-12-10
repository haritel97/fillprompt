// Sanity checks on the imported data in src/data and the redirects in vercel.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => JSON.parse(readFileSync(f, 'utf8'));
const images = read('src/data/image-prompts.json');
const videos = read('src/data/video-prompts.json');
const texts = read('src/data/text-prompts.json');
const meta = read('src/data/meta.json');
// A few live slugs contain "--"; they are allowed so their URLs keep working.
const SLUG = /^[a-z0-9]+(-+[a-z0-9]+)*$/;

for (const [name, list] of [['image', images], ['video', videos], ['text', texts]]) {
  test(`${name} prompts: slugs are unique and well formed`, () => {
    assert.ok(list.length > 0);
    const seen = new Set();
    for (const x of list) {
      assert.match(x.slug, SLUG, x.slug);
      assert.ok(!seen.has(x.slug), `duplicate slug ${x.slug}`);
      seen.add(x.slug);
    }
  });

  test(`${name} prompts: every prompt has a title, text and known source`, () => {
    for (const x of list) {
      assert.ok(x.title?.trim(), `${x.slug} has a title`);
      assert.ok(x.prompt?.trim(), `${x.slug} has prompt text`);
      assert.ok(!/\{argument name=/.test(x.title), `${x.slug} title has no raw template slot`);
      assert.ok(meta.sources[x.source], `${x.slug} source "${x.source}" is in meta.json`);
    }
  });
}

test('image prompts have at least one image and known categories', () => {
  const cats = new Set(meta.categories);
  for (const p of images) {
    assert.ok(p.images.length > 0, `${p.slug} has an image`);
    for (const c of p.cats) assert.ok(cats.has(c), `${p.slug} category ${c}`);
  }
});

test('prompt redirects point at prompts that exist', () => {
  const slugs = new Set(images.map((p) => p.slug));
  const { redirects } = read('vercel.json');
  for (const r of redirects.filter((r) => r.source.startsWith('/prompt/'))) {
    assert.ok(slugs.has(r.destination.replace('/prompt/', '')), `${r.source} -> ${r.destination}`);
    assert.ok(!slugs.has(r.source.replace('/prompt/', '')), `${r.source} still exists, so the redirect would hide it`);
  }
});

test('GitHub Copilot instructions and agents come from github/awesome-copilot', () => {
  const copilot = texts.filter((t) => t.source === 'copilot');
  const rules = copilot.filter((t) => t.type === 'rules');
  const agents = copilot.filter((t) => t.type === 'agent');
  assert.ok(rules.length >= 100 && agents.length >= 100, `rules ${rules.length}, agents ${agents.length}`);
  assert.equal(rules.length + agents.length, copilot.length);
  for (const t of copilot) {
    assert.match(t.sourceUrl, /^https:\/\/github\.com\/github\/awesome-copilot\/blob\/main\/(instructions\/.+\.instructions|agents\/.+\.agent)\.md$/, t.slug);
    assert.match(t.title, / (Copilot instructions|agent \(GitHub Copilot\))$/, t.slug);
    assert.ok(t.forDevs && t.prompt.length >= 400, t.slug);
  }
  assert.ok(meta.sources.copilot?.url === 'https://github.com/github/awesome-copilot');
});

test('PicoTrex Nano Banana prompts have a result picture from the repository and credit their author', () => {
  const pico = images.filter((p) => p.source === 'picotrex');
  assert.ok(pico.length >= 100, `only ${pico.length}`);
  for (const p of pico) {
    assert.match(p.model, /^Nano Banana( Pro)?$/, p.slug);
    assert.match(p.images[0], /^https:\/\/raw\.githubusercontent\.com\/PicoTrex\/Awesome-Nano-Banana-images\/main\/images\/[^/]+\/(output[^/]*|case\.\w+)$/, p.slug);
    assert.match(p.author, /^@\S/, p.slug);
    assert.match(p.authorUrl, /^https:\/\//, p.slug);
  }
  assert.ok(meta.sources.picotrex?.license);
});

test('ZeroLu GPT Image and Seedance prompts have a picture or clip and their source', () => {
  const gpt = images.filter((p) => p.source === 'zerolugptimage');
  const clips = videos.filter((v) => v.source === 'zeroluseedance' || v.source === 'zeroluseedance25');
  assert.ok(gpt.length >= 30 && clips.length >= 20, `gpt ${gpt.length}, clips ${clips.length}`);
  for (const p of gpt) {
    assert.equal(p.model, 'GPT Image 2', p.slug);
    assert.match(p.images[0], /^https:\/\//, p.slug);
  }
  for (const v of clips) {
    assert.match(v.model, /^Seedance 2\.[05]$/, v.slug);
    assert.match(v.video, /^https:\/\/github\.com\/user-attachments\/assets\/[\w-]+$/, v.slug);
    assert.ok(v.author && v.sourceUrl, `${v.slug}: credit`);
  }
});

test('PatrickJS Cursor rules are rules for developers with a clean title and their source file', () => {
  const rules = texts.filter((p) => p.source === 'patrickjs');
  assert.ok(rules.length >= 200, `only ${rules.length}`);
  for (const p of rules) {
    assert.equal(p.type, 'rules', p.slug);
    assert.ok(p.forDevs, p.slug);
    assert.match(p.title, / Cursor rules( \(stack\))?( #\d+)?$/, p.slug);
    assert.doesNotMatch(p.title, /cursorrules|prompt file|\bPromp?\b/i, p.slug);
    assert.match(p.sourceUrl, /^https:\/\/github\.com\/PatrickJS\/awesome-cursorrules\/blob\/main\/rules\/[^/]+\.mdc$/, p.slug);
  }
  assert.ok(meta.sources.patrickjs?.license);
});
