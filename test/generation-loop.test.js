import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { setImmediate } from "node:timers/promises";

const source = fs.readFileSync(new URL("../generation-loop.js", import.meta.url), "utf8")
  .replace("export async function", "async function");

// Run the actual inline worker script with a separate clock. Page timers never
// fire unless a test explicitly advances them.
function harness({ blocked = false } = {}) {
  const pageTimers = new Set();
  const workerTimers = [];
  const calls = [];
  const controller = new AbortController();
  const state = { locked: false, terminated: false };
  class Worker {
    constructor(code) {
      if (blocked) throw new Error("Worker disabled");
      this.scope = vm.createContext({
        setTimeout: (callback, ms) => workerTimers.push({ callback, ms }),
        postMessage: data => this.onmessage?.({ data })
      });
      vm.runInContext(code, this.scope);
    }
    postMessage(data) { this.scope.onmessage({ data }); }
    terminate() { state.terminated = true; }
  }
  const scope = vm.createContext({
    Worker,
    Blob: class { constructor(parts) { this.code = parts.join(""); } },
    URL: { createObjectURL: blob => blob.code, revokeObjectURL() {} },
    setTimeout(callback) { pageTimers.add(callback); return callback; },
    clearTimeout(callback) { pageTimers.delete(callback); },
    navigator: { locks: { async request(name, options, hold) {
      if (blocked) throw new Error("Locks disabled");
      state.locked = true;
      await hold();
      state.locked = false;
    } } }
  });
  vm.runInContext(source, scope);
  const run = (count, generate = () => ({ ok: true })) => scope.runGenerationLoop({
    count, signal: controller.signal, nextDelay: () => 2300,
    generate(index) { calls.push(index); return generate(index); }
  });
  return { run, state, calls, pageTimers, workerTimers, stop: () => controller.abort() };
}

test("the worker drives a finite batch when the page clock is suspended", async () => {
  const h = harness();
  const done = h.run(3);
  for (const index of [1, 2]) {
    await setImmediate();
    assert.equal(h.state.locked, true);
    assert.equal(h.calls.length, index);
    assert.equal(h.workerTimers.length, 1);
    const timer = h.workerTimers.shift();
    assert.equal(timer.ms, 2300);
    timer.callback();
  }
  assert.equal((await done).completed, 3);
  assert.deepEqual(h.calls, [1, 2, 3]);
  assert.equal(h.pageTimers.size, 0);
  assert.equal(h.state.terminated, true);
  assert.equal(h.state.locked, false);
});

test("late worker messages cannot shorten the next wait and stop cancels it immediately", async () => {
  const h = harness();
  const done = h.run(0);
  await setImmediate();
  const [wakePage] = h.pageTimers;
  wakePage();
  await setImmediate();
  h.workerTimers.shift().callback();
  await setImmediate();
  assert.deepEqual(h.calls, [1, 2]);
  h.stop();
  assert.equal((await done).completed, 2);
  assert.equal(h.pageTimers.size, 0);
  assert.equal(h.state.terminated, true);
  assert.equal(h.state.locked, false);
});

test("stop during generation waits for the current image and starts no more work", async () => {
  const h = harness();
  let finish;
  const done = h.run(0, () => new Promise(resolve => { finish = resolve; }));
  h.stop();
  await setImmediate();
  assert.equal(h.state.locked, true);
  finish({ ok: true });
  assert.equal((await done).completed, 1);
  assert.deepEqual(h.calls, [1]);
  assert.equal(h.workerTimers.length, 0);
  assert.equal(h.state.locked, false);
});

test("restricted contexts use page timers and a failed request ends the batch", async () => {
  const h = harness({ blocked: true });
  const done = h.run(3, index => ({ ok: index === 1 }));
  await setImmediate();
  const [wakePage] = h.pageTimers;
  wakePage();
  const result = await done;
  assert.equal(result.failed, true);
  assert.equal(result.completed, 1);
  assert.deepEqual(h.calls, [1, 2]);
  assert.equal(h.pageTimers.size, 0);
});
