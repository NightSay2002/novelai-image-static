export const V5_FULL = "nai-diffusion-5-full";
export const V5_MEDIUM = "nai-diffusion-5-full-medium";
export const V5_HEAVY = [
  "lowres", "artistic error", "film grain", "scan artifacts", "worst quality", "bad quality",
  "jpeg artifacts", "very displeasing", "chromatic aberration", "dithering", "halftone",
  "screentone", "multiple views", "logo", "too many watermarks", "negative space", "blank page"
].join(", ");

// NovelAI stores a menu index in ucPreset and a different ID in PNG tag hints.
const ucPresets = [
  { id: "heavy", hint: 2, prefix: V5_HEAVY },
  { id: "light", hint: 3, prefix: "lowres, bad hands, bad anatomy, artistic error, sepia, white haze, worst quality, very displeasing, jpeg artifacts, 0::ai-generated::" },
  { id: "furryFocus", hint: 5, prefix: "{worst quality}, distracting watermark, unfinished, bad quality, {widescreen}, upscale, {sequence}, {{grandfathered content}}, blurred foreground, chromatic aberration, sketch, everyone, [sketch background], simple, [flat colors], ych (character), outline, multiple scenes, [[horror (theme)]], comic" },
  { id: "humanFocus", hint: 4, prefix: V5_HEAVY + ", @_@, mismatched pupils, glowing eyes, bad anatomy" },
  { id: "none", hint: 0, prefix: "" }
];
const qualityPresets = [
  { id: "standard", hint: 1, tags: ["very aesthetic", "masterpiece", "no text"] },
  { id: "light", hint: 3, tags: ["very aesthetic", "amazing quality", "no text"] },
  { id: "none", hint: 0, tags: [] }
];

export function v5Quality(source) {
  return qualityPresets.find(p => p.id === source.qualityPresetId)
    ?? qualityPresets.find(p => p.hint === source.tag_hint_qt)
    ?? qualityPresets[source.qualityToggle === false ? 2 : 0];
}

export function v5UC(source, medium = false) {
  const preset = medium ? ucPresets[0] : ucPresets.find(p => p.id === source.ucPresetId)
    ?? ucPresets.find(p => p.hint === source.tag_hint_uc_preset)
    ?? ucPresets.find(p => p.id === "none");
  return { ...preset, index: ucPresets.indexOf(preset) };
}

export function v5Negative(prompt, preset) {
  if (!preset.prefix || prompt === preset.prefix || prompt.startsWith(preset.prefix + ",")) return prompt;
  return [preset.prefix, prompt].filter(Boolean).join(", ");
}

export function v5Prompt(prompt, characters, source) {
  const { transparentBackground, characterPositionMode } = source;
  const active = characters.filter(c => c.enabled && c.prompt);
  const hasText = /(?:^|[\s,，.。:、\[\]{}])text:(?!:)/iu;
  const manual = [prompt, ...active.map(c => c.prompt)].some(s => hasText.test(s));
  const tags = [];
  if (transparentBackground && !/\btransparent background\b/iu.test(prompt)) tags.push("transparent background");
  for (const tag of v5Quality(source).tags) {
    if (!prompt.toLowerCase().includes(tag)) tags.push(tag);
  }
  if (tags.length) {
    const index = prompt.search(hasText);
    const head = index < 0 ? prompt : prompt.slice(0, index);
    prompt = [head.trim(), ...tags, index < 0 ? "" : prompt.slice(index).replace(/^[,\s]+/u, "")]
      .filter(Boolean).join(", ");
  }
  if (manual) return prompt;
  if (characterPositionMode === "manual") {
    active.sort((a,b) => a.y - b.y);
    const rows = [];
    for (const character of active) {
      const row = rows.at(-1);
      if (!row || character.y - row[0].y > 0.15 || character.y - row.at(-1).y > 0.1) rows.push([character]);
      else row.push(character);
    }
    active.splice(0, active.length, ...rows.flatMap(row => row.sort((a,b) => a.x - b.x)));
  }
  const quoted = [prompt, ...active.map(c => c.prompt)].map(s => {
    const matches = s.matchAll(/"([^"]+)"|“([^”]+)”|「([^」]+)」|‘([^’]+)’|(?:^|[\s,.])'(.+?)'(?![\p{L}\p{N}])/gu);
    return Array.from(matches, match => match.slice(1).find(Boolean).trim()).filter(Boolean);
  });
  const text = quoted.flat().join("");
  if (!text) return prompt;
  const cjk = text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu);
  if (cjk?.length > text.length * 0.3) quoted.forEach(group => group.reverse());
  return prompt + ", teXt: " + quoted.flat().join("\n\n");
}

export function referenceDescription(item) {
  switch (item.referenceType) {
    case "character": return item.sameOutfit ? "character_mainoutfit" : "character";
    case "style": return "style";
    case "outfit": return "costume";
    default: return item.sameOutfit === false ? "character&style_anyoutfit" : "character&style";
  }
}

export function v5References(images) {
  return {
    director_reference_images: images.map(item => item.image),
    director_reference_descriptions: images.map(item => ({
      caption: { base_caption: referenceDescription(item), char_captions: [] }, legacy_uc: false
    })),
    director_reference_information_extracted: images.map(() => 1),
    director_reference_strength_values: images.map(item => Math.max(0, Math.min(5, item.strength))),
    director_reference_secondary_strength_values: images.map(() => 0)
  };
}

// The V5 reference encoder uses 64-pixel buckets with a 1024² pixel budget.
export function referenceSize(w, h) {
  let best = Infinity, width, height;
  for (let long = 16; long <= 64; long++) {
    const short = Math.floor(256 / long);
    const error = Math.abs(Math.log((long / short) / (Math.max(w,h) / Math.min(w,h))));
    if (error < best) {
      best = error;
      width = 64 * (w >= h ? long : short);
      height = 64 * (w >= h ? short : long);
    }
  }
  return { width, height };
}

export async function prepareV5Reference(dataUrl) {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  const { naturalWidth: w, naturalHeight: h } = image;
  const { width, height } = referenceSize(w, h);
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const ctx = canvas.getContext("2d");
  const scale = Math.max(width / w, height / h);
  const dw = Math.round(w * scale), dh = Math.round(h * scale);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, Math.ceil((width - dw) / 2), Math.ceil((height - dh) / 2), dw, dh);
  return canvas.toDataURL("image/png").split(",")[1];
}
