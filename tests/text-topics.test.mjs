import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { topicOf, TEXT_TOPICS, OTHER_TOPIC } from '../src/lib/text-topics.mjs';

const texts = JSON.parse(readFileSync(new URL('../src/data/text-prompts.json', import.meta.url), 'utf8'));

test('obvious prompts get the expected topic', () => {
  assert.equal(topicOf({ title: 'Resume Reviewer', desc: 'Improve your CV for a job application.' }), 'career');
  assert.equal(topicOf({ title: 'Python Debugger', desc: 'Find the bug in this code.' }), 'coding');
  assert.equal(topicOf({ title: 'SEO Content Brief', desc: 'Plan a marketing campaign and keywords.' }), 'marketing');
  assert.equal(topicOf({ title: 'Bedtime Storyteller', desc: 'Tell a short fantasy story.' }), 'creative');
  assert.equal(topicOf({ title: 'Meal Planner', desc: 'A week of healthy recipes for my diet.' }), 'life');
  assert.equal(topicOf({ title: 'Zzz', desc: '' }), OTHER_TOPIC);
});

test('prompts that were in the wrong topic move to the right one', () => {
  assert.equal(topicOf({ title: 'Stand-up Comedian', desc: '', prompt: 'I want you to act as a stand-up comedian and write a routine.' }), 'creative');
  assert.equal(topicOf({ title: 'Pair Typefaces', desc: '', prompt: 'Suggest typefaces for my brand.' }), 'design');
  assert.equal(topicOf({ title: 'Micro-SaaS "Vibecoder" Architect', desc: '', prompt: 'Architect an API for the app.' }), 'coding');
  for (const title of ['Vibe Coding with Modern Designs and SEO', 'Landing Page Vibe Coding']) {
    const prompt = texts.find(p => p.title === title);
    assert.ok(prompt, title);
    assert.equal(topicOf(prompt), 'coding', title);
  }
});

test('type and collection rules win over keywords', () => {
  assert.equal(topicOf({ title: 'Write a story', type: 'rules' }), 'coding');
  assert.equal(topicOf({ title: 'Write a story', type: 'text', forDevs: true }), 'coding');
  assert.equal(topicOf({ title: 'Python code review', source: 'aicmo' }), 'marketing');
  assert.equal(topicOf({ title: 'Budget meeting notes', type: 'image' }), 'design');
});

test('every text prompt gets a known topic, and few are left as other', () => {
  const known = new Set([...TEXT_TOPICS.map(([slug]) => slug), OTHER_TOPIC]);
  let other = 0;
  for (const t of texts) {
    const topic = topicOf(t);
    assert.ok(known.has(topic), `${t.slug}: ${topic}`);
    if (topic === OTHER_TOPIC) other++;
  }
  assert.ok(other / texts.length < 0.05, `${other} of ${texts.length} prompts have no topic`);
});

test('topic slugs are unique and URL-safe', () => {
  const slugs = TEXT_TOPICS.map(([slug]) => slug);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const s of slugs) assert.match(s, /^[a-z-]+$/);
});
