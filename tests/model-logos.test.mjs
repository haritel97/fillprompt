import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { modelLogoKey } from '../src/lib/model-logos.ts';

const DATA = ['image-prompts', 'video-prompts', 'text-prompts'];
const ASSETS = new URL('../src/assets/models/', import.meta.url);

const models = () => {
  const out = new Set();
  for (const name of DATA) {
    const url = new URL(`../src/data/${name}.json`, import.meta.url);
    const rows = JSON.parse(readFileSync(url, 'utf8'));
    for (const row of rows) if (row?.model) out.add(row.model);
  }
  return out;
};

test('every non-"Any" model name maps to a logo key', () => {
  const missing = [...models()].filter((m) => !/^Any\b/i.test(m) && !modelLogoKey(m));
  assert.deepEqual(missing, [], `models with no logo: ${missing.join(', ')}`);
});

test('"Any ..." model names have no logo', () => {
  for (const m of ['Any image model', 'Any video model', 'Any model']) {
    assert.equal(modelLogoKey(m), '', m);
  }
});

test('every returned logo key has an SVG asset', () => {
  const keys = new Set([...models()].map(modelLogoKey).filter(Boolean));
  for (const key of keys) {
    assert.ok(existsSync(new URL(`${key}.svg`, ASSETS)), `missing asset for ${key}`);
  }
});

test('new model versions inherit the maker logo by prefix', () => {
  assert.equal(modelLogoKey('GPT Image 3'), 'openai');
  assert.equal(modelLogoKey('Seedance 3.0'), 'bytedance');
  assert.equal(modelLogoKey('Claude 5'), 'claude');
  assert.equal(modelLogoKey('Nano Banana 2'), 'nanobanana');
});
