import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import * as v5 from "../nai-v5.js";
import { weightedSample } from "../prompt-feedback.js";
import { createFeedback, FEEDBACK_STORE } from "../feedback-ui.js";

// Exercise the actual request builder without booting the page or accessing the network.
const script = fs.readFileSync(new URL("../novelai.js", import.meta.url), "utf8")
  .replace(/^import .*$/gm, "").replace(/\bboot\(\);\s*$/u, "");
const app = vm.createContext({
  ...v5, createFeedback, FEEDBACK_STORE, weightedSample,
  window: {}, document: { getElementById() { return null; } }
});
vm.runInContext(script, app);
const build = (extra={}) => app.normalizeNovelAiGenerationRequest({
  model:v5.V5_FULL, prompt:"a bird", seed:19, steps:30, scale:8, sampler:"k_euler",
  cfgRescale:0.6, negativePrompt:"custom negative", ...extra
});
const ref = (referenceType, sameOutfit=true) => ({
  image:"data:image/png;base64,private-image", strength:4.7, referenceType, sameOutfit
});

test("Medium uses its own model, fixed settings and Heavy UC while High stays configurable", () => {
  const high = build().apiPayload.parameters;
  assert.equal(high.steps,30);
  assert.equal(high.cfg_rescale,0.6);
  assert.equal(high.negative_prompt,"custom negative");
  const { model, parameters:p } = build({
    model:v5.V5_MEDIUM, scale:16,
    characters:[{prompt:"a", negativePrompt:"b"},{prompt:"c"}]
  }).apiPayload;
  assert.equal(model,"nai-diffusion-5-full-medium");
  assert.equal(p.steps,14);
  assert.equal(p.sampler,"k_euler_ancestral");
  assert.equal(p.params_version,4);
  assert.equal(p.scale,10);
  assert.equal(p.noise_schedule,"karras");
  assert.equal(p.cfg_rescale,undefined);
  assert.equal(p.tag_hint_uc_preset,2);
  assert.equal(p.negative_prompt,v5.V5_HEAVY);
  assert.equal(p.v4_negative_prompt.caption.char_captions.length,2);
  assert.ok(p.v4_negative_prompt.caption.char_captions.every(c => c.char_caption === ""));
});

test("both V5 variants and Medium send aligned reference arrays without exposing private images in saved metadata", () => {
  const refs = [ref("character"),ref("character",false),ref("both"),ref("both",false),ref("style"),ref("outfit"),
    {...ref("outfit"),enabled:false}];
  for (const model of [v5.V5_FULL,v5.V5_MEDIUM,"nai-diffusion-5-curated"]) {
    const { apiPayload, settings } = build({ model,preciseReference:{images:refs}, vibeTransfer:{images:[ref("style")]} });
    const p = apiPayload.parameters;
    assert.deepEqual(Array.from(p.director_reference_descriptions, d=>d.caption.base_caption),
      ["character_mainoutfit","character","character&style","character&style_anyoutfit","style","costume"]);
    assert.equal(p.director_reference_images.length,6);
    assert.ok(p.director_reference_images.every(data=>data==="private-image"));
    assert.ok(p.director_reference_strength_values.every(value=>value===4.7));
    assert.ok(p.director_reference_secondary_strength_values.every(value=>value===0));
    assert.ok(p.director_reference_information_extracted.every(value=>value===1));
    assert.equal(p.reference_image_multiple,undefined);
    assert.equal(p.character_references,undefined);
    assert.doesNotMatch(JSON.stringify(app.buildNovelAiImageMetadata(settings,apiPayload)),/private-image/u);
  }
  assert.deepEqual(v5.referenceSize(100,100),{width:1024,height:1024});
  assert.deepEqual(v5.referenceSize(832,1216),{width:832,height:1216});
  assert.deepEqual(v5.referenceSize(1800,1200),{width:1216,height:832});
});

test("V5 text, transparency and character coordinates match the structured prompt", () => {
  const { input, parameters:p } = build({
    prompt:'sign "Hello"', transparentBackground:true, qualityToggle:false, characterPositionMode:"manual",
    characters:[{prompt:"woman 「你好」",x:0.321,y:0.759}]
  }).apiPayload;
  assert.match(input,/transparent background, teXt: Hello\n\n你好$/u);
  assert.equal(p.tag_hint_transparent_background,true);
  assert.equal(p.tag_hint_qt,0);
  assert.equal(p.v4_prompt.caption.base_caption,input);
  assert.equal(p.v4_prompt.use_coords,true);
  assert.equal(p.v4_prompt.caption.char_captions[0].centers[0].x,0.321);
  const manual = build({prompt:'sign "Hi", Text: example',qualityToggle:false}).apiPayload.input;
  assert.equal(manual,'sign "Hi", Text: example');
});

test("Quality Tags set the V5 suffix, tag hints, and legacy toggle independently of transparency", () => {
  for (const [qualityPresetId,hint,suffix] of [
    ["standard",1,", very aesthetic, masterpiece, no text"],
    ["light",3,", very aesthetic, amazing quality, no text"],
    ["none",0,""]
  ]) {
    const { input, parameters } = build({ qualityPresetId, transparentBackground:true }).apiPayload;
    assert.equal(input, "a bird, transparent background" + suffix);
    assert.equal(parameters.tag_hint_qt,hint);
    assert.equal(parameters.qualityToggle,qualityPresetId !== "none");
    assert.equal(app.normalizeSettings({tag_hint_qt:hint}).qualityPresetId,qualityPresetId);
  }
  assert.equal(app.normalizeSettings({qualityToggle:false}).qualityPresetId,"none");
  assert.equal(app.normalizeSettings({qualityToggle:true}).qualityPresetId,"standard");
});

test("imported V5 image metadata keeps automatic tags separate from what the user typed", () => {
  const prompt = "a bird, transparent background, very aesthetic, amazing quality, no text";
  const restored = app.normalizeSettings({model:v5.V5_FULL,prompt,tag_hint_qt:3,tag_hint_transparent_background:true});
  assert.equal(restored.prompt,prompt);
  assert.equal(restored.promptTemplate,"a bird");
  assert.equal(restored.qualityPresetId,"light");
  assert.equal(build({...restored,prompt:restored.promptTemplate}).apiPayload.input,prompt);
  assert.equal(app.normalizeSettings({model:v5.V5_FULL,prompt}).promptTemplate,"");
});

test("each UC preset is sent once, with the correct menu index and tag hint", () => {
  for (const [ucPresetId,index,hint,tag] of [
    ["heavy",0,2,"negative space"], ["light",1,3,"white haze"], ["furryFocus",2,5,"sketch background"],
    ["humanFocus",3,4,"glowing eyes"], ["none",4,0,""]
  ]) {
    const { apiPayload, settings } = build({ucPresetId,qualityPresetId:"light"});
    const p = apiPayload.parameters;
    assert.equal(p.ucPreset,index);
    assert.equal(p.tag_hint_uc_preset,hint);
    assert.ok(p.negative_prompt.includes(tag));
    assert.ok(p.negative_prompt.endsWith("custom negative"));
    if (!hint) assert.equal(p.negative_prompt,"custom negative");
    assert.equal(p.v4_negative_prompt.caption.base_caption,p.negative_prompt);
    const comment = app.buildNovelAiCompatibleComment({settings,request:apiPayload});
    assert.equal(comment.tag_hint_uc_preset,hint);
    assert.equal(comment.tag_hint_qt,3);
    assert.equal(comment.uc,p.negative_prompt);
    for (const source of [settings,comment,{uc:comment.uc,tag_hint_uc_preset:hint}]) {
      const restored = app.normalizeSettings(source);
      assert.equal(restored.ucPresetId,ucPresetId);
      assert.equal(restored.negativePromptTemplate,"custom negative");
      assert.equal(build({ucPresetId,negativePrompt:restored.negativePromptTemplate}).apiPayload.parameters.negative_prompt,p.negative_prompt);
    }
  }
});

test("V5 Medium overrides the UC menu, while old drafts keep their custom negative text", () => {
  const medium = build({model:v5.V5_MEDIUM,ucPresetId:"furryFocus"}).apiPayload.parameters;
  assert.equal(medium.tag_hint_uc_preset,2);
  assert.equal(medium.negative_prompt,v5.V5_HEAVY);
  const old = app.normalizeSettings({model:v5.V5_FULL,ucPreset:0,negativePrompt:"custom"});
  assert.equal(old.ucPresetId,"none");
  assert.equal(old.negativePromptTemplate,"custom");
  const v4 = build({model:"nai-diffusion-4-5-full",ucPresetId:"heavy",qualityPresetId:"light"}).apiPayload;
  assert.equal(v4.input,"a bird");
  assert.equal(v4.parameters.negative_prompt,"custom negative");
  assert.equal(v4.parameters.tag_hint_uc_preset,undefined);
});

test("round trip keeps random rules and per-image selections intact", () => {
  const { settings } = JSON.parse(fs.readFileSync(new URL("../defaults/novelai-defaults.json",import.meta.url)));
  const result = app.expandPromptTemplate(settings.prompt, settings.fixedPromptSnippets, settings.randomPromptSnippets);
  const restored = app.normalizeSettings({randomPrompt:result.randomPrompt});
  assert.equal(restored.randomPromptSnippets[0].randomItems.length,628);
  const drawn = restored.randomPrompt.expansions[0].selected;
  assert.ok(drawn.length>=2 && drawn.length<=5);
  assert.equal(new Set(drawn).size,drawn.length);
  drawn.forEach(artist=>assert.ok(result.finalPrompt.includes(artist)));
});

test("old models keep their own Vibe and reference behavior", () => {
  const { parameters:p } = build({model:"nai-diffusion-4-5-full",preciseReference:{images:[ref("character")]}}).apiPayload;
  assert.equal(p.director_reference_images,undefined);
  assert.equal(p.character_reference_strength_multiple[0],1);
  assert.equal(p.steps,30);
  assert.throws(()=>build({model:"nai-diffusion-4-5-full",preciseReference:{images:[ref("character")]},vibeTransfer:{images:[ref("style")]}}));
});
