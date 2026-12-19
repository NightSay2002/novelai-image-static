// Selection weights affect which lines get drawn, never the emphasis syntax sent to NAI.
export function promptKey(name, item) {
  const rule = name.trim().replace(/^画师抽取$/u, "畫師抽取");
  return JSON.stringify([rule, item.trim()]);
}

// Continuous form of Style Evolver's diminishing update (3 / (1 + |score| / 20)).
// Using the net count keeps undo exact, including edits to older images.
export function preferenceScore({ likes = 0, dislikes = 0 } = {}) {
  const net = likes - dislikes;
  return Math.sign(net) * 20 * (Math.sqrt(1 + 0.3 * Math.abs(net)) - 1);
}

export function selectionWeight(stats) {
  return (stats?.base ?? 1) * Math.exp(Math.max(-3, Math.min(3, preferenceScore(stats) / 5)));
}

export function weightedSample(items, count, name, totals, random = Math.random, preferredChance = 0.2) {
  if (!count) return [];
  // An exponential race samples without replacement. Every draw starts fresh.
  // Duplicate lines in ordinary rules contribute extra weight, not extra copies.
  const pool = new Map();
  for (const raw of items) {
    const item = raw.trim();
    if (item) pool.set(item, (pool.get(item) || 0) + 1);
  }
  const scores = [];
  const mode = random();
  const explore = mode < 0.2;
  const prefer = !explore && mode < 0.2 + preferredChance;
  let first = null;
  let best = Infinity;
  for (const [item, copies] of pool) {
    const stats = !explore && totals.size ? totals.get(promptKey(name, item)) : undefined;
    const weight = explore ? 1 : copies * selectionWeight(stats);
    // A separate race for one slot makes a single like useful even in a very large pool.
    if (prefer && stats && stats.likes > stats.dislikes) {
      const priority = -Math.log1p(-random()) / weight;
      if (priority < best) {
        best = priority;
        first = item;
      }
    }
    scores.push({ item, score: -Math.log1p(-random()) / weight });
  }
  const result = first ? [first] : [];
  scores.sort((a, b) => a.score - b.score);
  for (const { item } of scores) {
    if (result.length >= count) break;
    if (item !== first) result.push(item);
  }
  return result;
}

export function imageSelections(expansions = []) {
  const keys = new Set();
  for (const { name, selected } of expansions) {
    if (!name || !Array.isArray(selected)) continue;
    for (const item of selected) {
      if (typeof item === "string" && item.trim()) keys.add(promptKey(name, item));
    }
  }
  return [...keys];
}

export function applyVote(totals, keys, previous, vote) {
  const next = previous === vote ? 0 : vote;
  for (const key of keys) {
    const old = totals.get(key) || { likes: 0, dislikes: 0, base: 1 };
    const likes = old.likes + Number(next === 1) - Number(previous === 1);
    const dislikes = old.dislikes + Number(next === -1) - Number(previous === -1);
    if (!likes && !dislikes && old.base === 1) totals.delete(key);
    else totals.set(key, { ...old, likes, dislikes });
  }
  return next;
}

export function weightsBackup(totals) {
  const entries = Array.from(totals, ([key, stats]) => {
    const [rule, item] = JSON.parse(key);
    return { rule, item, ...stats };
  });
  return { format: "novelai-prompt-weights", version: 1, entries };
}

export function parseWeightsBackup(data) {
  if (data?.format !== "novelai-prompt-weights" || data.version !== 1 || !Array.isArray(data.entries)) {
    throw new Error("請選擇 Random Prompt 權重備份檔。");
  }
  const totals = new Map();
  for (const entry of data.entries) {
    const { rule, item, likes, dislikes, base } = entry || {};
    const validCount = n => Number.isSafeInteger(n) && n >= 0;
    if (typeof rule !== "string" || !rule.trim() || typeof item !== "string" || !item.trim() ||
        !validCount(likes) || !validCount(dislikes) || !Number.isFinite(base) || base < 0.25 || base > 4) {
      throw new Error("權重資料格式有誤，已保留原本的權重。");
    }
    const key = promptKey(rule, item);
    if (totals.has(key)) throw new Error("備份檔內有重複的項目。");
    totals.set(key, { likes, dislikes, base });
  }
  return totals;
}
