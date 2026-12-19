import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  weightedSample, selectionWeight, preferenceScore, applyVote, imageSelections,
  promptKey, weightsBackup, parseWeightsBackup
} from "../prompt-feedback.js";

const name = "畫師抽取";
const items = fs.readFileSync(new URL("../defaults/booru-artists-all.txt", import.meta.url), "utf8").trim().split(/\r?\n/);
const keys = items.map(item => promptKey(name, item));
const defaults = JSON.parse(fs.readFileSync(new URL("../defaults/novelai-defaults.json", import.meta.url), "utf8")).settings;
function seeded(seed) {
  return () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
}

test("all 628 artists are present, including names with colons, and the rule is used", () => {
  assert.equal(new Set(items).size, 628);
  assert.ok(items.includes("artist:qp:flapper"));
  assert.deepEqual(defaults.randomPromptSnippets[0].randomItems, items);
  assert.ok(defaults.promptTemplate.includes("||畫師抽取||"));
});

test("credit actual draws, once per rule and image, excluding any unselected candidates", () => {
  const keys = imageSelections([
    { name, selected:["artist:a", "artist:a"], weightedSelected:["0.3::artist:a::"] },
    { name:"画师抽取", selected:["artist:a","artist:b"] },
    { name:"other", selected:["artist:a"] }
  ]);
  assert.deepEqual(keys,[promptKey(name,"artist:a"),promptKey(name,"artist:b"),promptKey("other","artist:a")]);
  const totals = new Map();
  const liked = applyVote(totals, keys, 0, 1);
  assert.equal(liked, 1);
  assert.equal(totals.size, 3);
  assert.ok(selectionWeight(totals.get(keys[0])) > 1);
  const disliked = applyVote(totals, keys, liked, -1);
  assert.deepEqual(totals.get(keys[0]), { likes:0, dislikes:1, base:1 });
  assert.ok(selectionWeight(totals.get(keys[0])) < 1);
  assert.equal(applyVote(totals, keys, disliked, -1), 0);
  assert.equal(totals.size, 0);
});

test("scores have diminishing returns, are reversible and never prevent a draw", () => {
  const first = preferenceScore({likes:1});
  assert.ok(first > 0);
  assert.ok(preferenceScore({likes:2}) - first < first);
  assert.equal(selectionWeight({likes:100, dislikes:100}),1);
  assert.ok(selectionWeight({dislikes:100000, base:0.25}) > 0);
  const stats = new Map([[keys[0],{likes:1,dislikes:0,base:2}]]);
  applyVote(stats, [keys[0]], 0, -1);
  applyVote(stats, [keys[0]], 1, 0);
  assert.deepEqual(stats.get(keys[0]),{likes:0,dislikes:1,base:2});
});

test("one image at a time: preference can repeat, low scores remain eligible, no repeated item in one draw", () => {
  const rng = seeded(81);
  const totals = new Map();
  const [a,b,c] = items;
  applyVote(totals, keys.slice(0,3),0,1);
  applyVote(totals, [keys[3]],0,-1);
  const all = new Set();
  let includesLiked = 0, consecutive = 0, last;
  for (let i=0; i<3000; i++) {
    const n = Math.floor(rng()*4)+2;
    const picked = weightedSample(items,n,name,totals,rng);
    assert.equal(new Set(picked).size,n);
    if (picked.some(item => [a,b,c].includes(item))) includesLiked++;
    if (last?.includes(a) && picked.includes(a)) consecutive++;
    last = picked;
    for (const item of picked) all.add(item);
  }
  assert.equal(all.size,628);
  assert.ok(consecutive > 0);
  assert.ok(includesLiked > 500 && includesLiked < 800);
});

test("preference slot respects slider, full-pool exploration, duplicates, zero and oversized draws", () => {
  const totals = new Map([[keys[2],{likes:1,dislikes:0,base:1}]]);
  const input = items.slice(0,3);
  assert.deepEqual(weightedSample(input,1,name,totals,()=>0.25),[items[2]]);
  assert.deepEqual(weightedSample(input,1,name,totals,()=>0.25,0),[items[2]]); // highest regular weight
  const stream = () => { const seq=[0.35,0.12,0.3,0.9,0.9]; return () => seq.shift(); };
  assert.deepEqual(weightedSample(input,1,name,totals,stream(),0),[items[0]]);
  assert.deepEqual(weightedSample(input,1,name,totals,stream(),0.2),[items[2]]);
  assert.deepEqual(weightedSample(input,1,name,totals,()=>0.1),[items[0]]);
  assert.deepEqual(weightedSample(input,0,name,totals),[]);
  assert.equal(weightedSample([...input,items[0]],99,name,totals).length,3);
});

test("backup round trip contains only weight data and rejects invalid import", () => {
  const totals = new Map([[keys[0],{likes:7,dislikes:2,base:1.75}]]);
  const data = weightsBackup(totals);
  assert.deepEqual(parseWeightsBackup(JSON.parse(JSON.stringify(data))),totals);
  assert.throws(()=>parseWeightsBackup({}));
  assert.throws(()=>parseWeightsBackup({...data,entries:[...data.entries,...data.entries]}));
  for (const bad of [{likes:-1},{base:0},{dislikes:1.2},{item:""}]) {
    assert.throws(()=>parseWeightsBackup({...data,entries:[{...data.entries[0],...bad}]}));
  }
});
