import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const script = readFileSync('src/components/QuickFilter.astro', 'utf8')
  .match(/<script is:inline>([\s\S]*?)<\/script>/)[1];

const node = (hidden = false) => {
  const classes = new Set(hidden ? ['hidden'] : []);
  return {
    textContent: '',
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
    },
    replaceChildren() {},
  };
};

const setup = () => {
  const staticList = node();
  const results = node(true);
  const count = node();
  let onInput;
  let timer;
  const input = {
    value: '',
    addEventListener: (_event, callback) => { onInput = callback; },
  };
  const box = {
    dataset: { cfg: JSON.stringify({ kind: 't', alias: {}, sourceNames: {} }) },
    querySelector: (selector) => (selector === 'input' ? input : count),
  };
  const pending = Promise.withResolvers();
  vm.runInNewContext(script, {
    document: {
      querySelector: () => box,
      getElementById: (id) => (id === 'filter-static' ? staticList : results),
      createElement: () => node(),
    },
    fetch: () => pending.promise,
    setTimeout: (callback) => { timer = callback; },
    clearTimeout: () => { timer = undefined; },
  });
  return {
    change(value) { input.value = value; onInput(); },
    run: () => timer(),
    pending,
    staticList,
    results,
    count,
  };
};

for (const outcome of ['success', 'failure']) {
  test(`clearing a QuickFilter ignores a stale ${outcome}`, async () => {
    const { change, run, pending, staticList, results, count } = setup();
    change('old search');
    const running = run();
    change('');
    await run();
    if (outcome === 'success') pending.resolve({ json: async () => [] });
    else pending.reject(new Error('search index unavailable'));
    await running;
    assert.equal(staticList.classList.contains('hidden'), false);
    assert.equal(results.classList.contains('hidden'), true);
    assert.equal(count.textContent, '');
  });
}
