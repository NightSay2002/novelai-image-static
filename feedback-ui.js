import {
  promptKey, selectionWeight, preferenceScore, imageSelections, applyVote, weightsBackup, parseWeightsBackup
} from "./prompt-feedback.js?v=1";

export const FEEDBACK_STORE = "promptFeedback";
const $ = id => document.getElementById(id);
const PAGE = 40;

export function createFeedback({ openDb, request, done, getRules, toast, download }) {
  let totals = new Map(), current = null, page = 1;
  const changes = new Map();
  const status = text => { $("weightStatus").textContent = text; };

  // Votes use image IDs only. Neither images nor API credentials belong in this store.
  async function transaction(mode, action) {
    const db = await openDb();
    try {
      const tx = db.transaction(FEEDBACK_STORE, mode);
      const completion = done(tx);
      const store = tx.objectStore(FEEDBACK_STORE);
      try {
        const result = await action(store);
        await completion;
        return result;
      } catch (error) {
        try { tx.abort(); } catch { /* already closed */ }
        await completion.catch(() => {});
        throw error;
      }
    } finally { db.close(); }
  }

  async function reload() {
    totals = await transaction("readonly", store => request(store.get("totals"))) || new Map();
  }

  async function update(edit, replace = false) {
    totals = await transaction("readwrite", async store => {
      if (replace) store.clear();
      const latest = replace ? new Map() : await request(store.get("totals")) || new Map();
      const next = await edit(latest, store);
      store.put(next, "totals");
      return next;
    });
  }

  function showVote(target, value, disabled = false) {
    if (target !== current) return;
    for (const [id, vote] of [["likeImage", 1], ["dislikeImage", -1]]) {
      const button = $(id);
      button.disabled = disabled || !target.keys.length;
      button.setAttribute("aria-pressed", String(value === vote));
      button.title = target.keys.length
        ? (value === vote ? "取消評分" : "調整抽選權重") + " · " + target.keys.map(key => JSON.parse(key)[1]).join(", ")
        : "只有含 Random Prompt 抽選紀錄的圖片可評分";
    }
  }

  async function select(id, expansions = []) {
    const target = { id, expansions, keys: id ? imageSelections(expansions) : [] };
    current = target;
    showVote(target, 0, true);
    if (!target.keys.length) return;
    try {
      const previous = await transaction("readonly", store => request(store.get("vote:" + id)));
      showVote(target, previous);
    } catch { toast("無法讀取本機評分。", "error"); }
  }

  async function markHistory(grid = $("novelAiHistoryGrid")) {
    const cards = [...grid.querySelectorAll(".nai-history-item")];
    if (!cards.length) return;
    try {
      const votes = await transaction("readonly", store =>
        Promise.all(cards.map(card => request(store.get("vote:" + card.dataset.historyId)))));
      cards.forEach((card, index) => {
        const vote = votes[index];
        card.dataset.vote = vote || "";
        card.title = vote === 1 ? "喜歡" : vote === -1 ? "不喜歡" : "";
      });
    } catch { /* The full-size viewer reports storage errors. */ }
  }

  async function rate(vote) {
    const target = current;
    if (!target?.keys.length) return;
    showVote(target, 0, true);
    let next;
    try {
      await update(async (latest, store) => {
        const key = "vote:" + target.id;
        next = applyVote(latest, target.keys, await request(store.get(key)) || 0, vote);
        if (next) store.put(next, key);
        else store.delete(key);
        return latest;
      });
      showVote(target, next);
      markHistory();
      toast(next ? "已更新 " + target.keys.length + " 項抽選權重" : "已撤回這張圖的評分");
    } catch {
      if (current === target) select(target.id, target.expansions);
      toast("無法儲存評分，請檢查瀏覽器儲存空間。", "error");
    }
  }

  let entries = [];
  function render() {
    const search = $("weightSearch").value.trim().toLowerCase();
    const rule = $("weightRule").value;
    const sort = $("weightSort").value;
    const rows = entries.filter(row => (!rule || row.rule === rule) &&
      (!search || row.item.toLowerCase().includes(search)));
    if (sort === "votes") rows.sort((a,b) => b.count - a.count);
    else if (sort !== "original") rows.sort((a,b) => (sort === "low" ? 1 : -1) * (a.weight - b.weight));
    const pages = Math.max(1, Math.ceil(rows.length / PAGE));
    page = Math.max(1, Math.min(page, pages));
    $("weightPage").textContent = page + " / " + pages;
    $("weightPrev").disabled = page === 1;
    $("weightNext").disabled = page === pages;
    $("weightInfo").textContent = rows.length.toLocaleString() + " 項 · " + rows.filter(row => row.count).length + " 項已評分";
    const body = $("weightRows");
    body.replaceChildren();
    for (const row of rows.slice((page - 1) * PAGE, page * PAGE)) {
      const tr = body.insertRow();
      const label = tr.insertCell();
      label.textContent = row.item;
      if (!rule) {
        const note = document.createElement("small");
        note.textContent = row.rule;
        label.append(note);
      }
      tr.insertCell().textContent = row.likes;
      tr.insertCell().textContent = row.dislikes;
      tr.insertCell().textContent = preferenceScore(row).toFixed(2);
      const base = document.createElement("input");
      Object.assign(base, { type:"number", min:"0.25", max:"4", step:"0.01", value:row.base, required:true });
      base.setAttribute("aria-label", row.item + " 基礎倍率");
      tr.insertCell().append(base);
      const weight = tr.insertCell();
      const refresh = () => {
        row.weight = selectionWeight(row);
        weight.textContent = row.weight.toFixed(3) + "×";
        weight.className = row.weight > 1 ? "higher" : row.weight < 1 ? "lower" : "";
      };
      refresh();
      base.onchange = () => {
        if (!base.checkValidity()) {
          base.value = row.base;
          status("倍率必須介於 0.25 和 4 之間，最多兩位小數。");
          return;
        }
        row.base = Number(base.value);
        changes.set(row.key, row.base);
        refresh();
        status("有 " + changes.size + " 項調整尚未儲存。");
      };
    }
    body.parentElement.parentElement.scrollTop = 0;
  }

  function buildList() {
    const keys = new Set();
    for (const rule of getRules()) {
      for (const item of rule.randomItems) keys.add(promptKey(rule.name, item));
    }
    for (const key of totals.keys()) keys.add(key);
    const rules = new Set();
    entries = Array.from(keys, key => {
      const [rule, item] = JSON.parse(key);
      rules.add(rule);
      const stats = totals.get(key) || { likes:0, dislikes:0, base:1 };
      return { key, rule, item, ...stats, count:stats.likes + stats.dislikes, weight:selectionWeight(stats) };
    });
    const previous = $("weightRule").value;
    $("weightRule").replaceChildren(new Option("全部規則", ""));
    rules.forEach(rule => $("weightRule").add(new Option(rule, rule)));
    if (rules.has(previous)) $("weightRule").value = previous;
    changes.clear();
    render();
  }

  async function open() {
    await reload();
    page = 1;
    $("weightSearch").value = "";
    buildList();
    status("評分自動儲存在此瀏覽器。刪除圖片、清空歷史都會保留權重。基礎倍率可設 0.25 至 4。");
    $("weightsDialog").showModal();
  }

  async function save() {
    if (changes.size) {
      await update(latest => {
        for (const [key,base] of changes) {
          const stats = latest.get(key) || { likes:0, dislikes:0 };
          if (!stats.likes && !stats.dislikes && base === 1) latest.delete(key);
          else latest.set(key, { ...stats, base });
        }
        return latest;
      });
      buildList();
    }
    status("權重已儲存在此瀏覽器。");
  }

  async function replace(data) {
    if (!window.confirm(data ? "用備份取代全部偏好及倍率？現有圖片的評分標記會清除。" :
      "重置全部抽選權重、評分和倍率？圖片和提示詞清單都會保留。")) return;
    await update(() => data || new Map(), true);
    if (current) select(current.id, current.expansions);
    markHistory();
    buildList();
    status(data ? "已匯入權重。" : "已重置全部權重。");
  }

  function run(action) {
    return () => action().catch(error => {
      if ($("weightsDialog").open) status("操作失敗，" + error.message);
      else toast("無法開啟權重管理，請確認允許本機儲存。", "error");
    });
  }

  function bind() {
    $("likeImage").onclick = () => rate(1);
    $("dislikeImage").onclick = () => rate(-1);
    $("weightNext").onclick = () => { page++; render(); };
    $("weightPrev").onclick = () => { page--; render(); };
    for (const id of ["weightRule", "weightSort", "weightSearch"]) {
      $(id).oninput = () => { page = 1; render(); };
    }
    $("saveWeights").onclick = run(save);
    $("resetWeights").onclick = run(() => replace(null));
    $("exportWeights").onclick = run(async () => {
      await save();
      const blob = new Blob([JSON.stringify(weightsBackup(totals), null, 2)], { type:"application/json" });
      download(blob, "random-prompt-weights.json");
    });
    $("importWeights").onclick = () => $("weightBackup").click();
    $("weightBackup").onchange = run(async () => {
      const file = $("weightBackup").files[0];
      $("weightBackup").value = "";
      if (file) await replace(parseWeightsBackup(JSON.parse(await file.text())));
    });
  }
  return { bind, select, markHistory, reload, open:run(open), get totals() { return totals; } };
}
