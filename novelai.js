import { weightedSample } from "./prompt-feedback.js?v=1";
import { createFeedback, FEEDBACK_STORE } from "./feedback-ui.js?v=1";
import { V5_FULL, V5_MEDIUM, v5Negative, v5UC, v5Quality, v5Prompt, v5References, prepareV5Reference } from "./nai-v5.js?v=3";
import { runGenerationLoop } from "./generation-loop.js?v=1";
import { gunzipSync, unzipSync } from "./vendor/fflate.module.js";

const byId = id => document.getElementById(id);
const el = {
  effort: byId("novelAiEffort"),
  preferLiked: byId("preferLiked"),
  transparent: byId("novelAiTransparent"),
  quality: byId("novelAiQuality"),
  uc: byId("novelAiUC"),
  novelAiForm: document.getElementById("novelAiForm"),
  novelAiStatus: document.getElementById("novelAiStatus"),
  novelAiRefreshStatusBtn: document.getElementById("novelAiRefreshStatusBtn"),
  novelAiApiToken: document.getElementById("novelAiApiToken"),
  novelAiRememberToken: document.getElementById("novelAiRememberToken"),
  novelAiClearTokenBtn: document.getElementById("novelAiClearTokenBtn"),
  novelAiModel: document.getElementById("novelAiModel"),
  novelAiModelDescription: document.getElementById("novelAiModelDescription"),
  novelAiVibeCard: document.getElementById("novelAiVibeCard"),
  novelAiVibeHint: document.getElementById("novelAiVibeHint"),
  novelAiPreciseCard: document.getElementById("novelAiPreciseCard"),
  novelAiPreciseHint: document.getElementById("novelAiPreciseHint"),
  novelAiPrompt: document.getElementById("novelAiPrompt"),
  novelAiFixedPromptList: document.getElementById("novelAiFixedPromptList"),
  novelAiAddFixedPromptBtn: document.getElementById("novelAiAddFixedPromptBtn"),
  novelAiRandomPromptList: document.getElementById("novelAiRandomPromptList"),
  novelAiAddRandomPromptBtn: document.getElementById("novelAiAddRandomPromptBtn"),
  novelAiNegativePrompt: document.getElementById("novelAiNegativePrompt"),
  novelAiWidth: document.getElementById("novelAiWidth"),
  novelAiHeight: document.getElementById("novelAiHeight"),
  novelAiSteps: document.getElementById("novelAiSteps"),
  novelAiScale: document.getElementById("novelAiScale"),
  novelAiVarietyPlus: document.getElementById("novelAiVarietyPlus"),
  novelAiVarietyField: document.getElementById("novelAiVarietyField"),
  novelAiCfgRescale: document.getElementById("novelAiCfgRescale"),
  novelAiSeed: document.getElementById("novelAiSeed"),
  novelAiSampler: document.getElementById("novelAiSampler"),
  novelAiNoiseSchedule: document.getElementById("novelAiNoiseSchedule"),
  novelAiNoiseScheduleField: document.getElementById("novelAiNoiseScheduleField"),
  novelAiBaseImageFile: document.getElementById("novelAiBaseImageFile"),
  novelAiBaseImage: document.getElementById("novelAiBaseImage"),
  novelAiBaseImagePreview: document.getElementById("novelAiBaseImagePreview"),
  novelAiClearBaseImageBtn: document.getElementById("novelAiClearBaseImageBtn"),
  novelAiStrength: document.getElementById("novelAiStrength"),
  novelAiNoise: document.getElementById("novelAiNoise"),
  novelAiAutoCharacterPosition: document.getElementById("novelAiAutoCharacterPosition"),
  novelAiCharacterList: document.getElementById("novelAiCharacterList"),
  novelAiAddCharacterBtn: document.getElementById("novelAiAddCharacterBtn"),
  novelAiVibeList: document.getElementById("novelAiVibeList"),
  novelAiPreciseList: document.getElementById("novelAiPreciseList"),
  novelAiSizePreset: document.getElementById("novelAiSizePreset"),
  novelAiMetadataFile: document.getElementById("novelAiMetadataFile"),
  novelAiDefaultsFile: document.getElementById("novelAiDefaultsFile"),
  novelAiImportMetadataBtn: document.getElementById("novelAiImportMetadataBtn"),
  novelAiCleanExternalImageBtn: document.getElementById("novelAiCleanExternalImageBtn"),
  novelAiCleanExternalImageFile: document.getElementById("novelAiCleanExternalImageFile"),
  novelAiSaveDefaultsBtn: document.getElementById("novelAiSaveDefaultsBtn"),
  novelAiApplyDefaultsBtn: document.getElementById("novelAiApplyDefaultsBtn"),
  novelAiDownloadDefaultsBtn: document.getElementById("novelAiDownloadDefaultsBtn"),
  novelAiInjectDefaultsBtn: document.getElementById("novelAiInjectDefaultsBtn"),
  novelAiMetadataStatus: document.getElementById("novelAiMetadataStatus"),
  novelAiCostPreview: document.getElementById("novelAiCostPreview"),
  novelAiLoopCount: document.getElementById("novelAiLoopCount"),
  novelAiLoopGenerateBtn: document.getElementById("novelAiLoopGenerateBtn"),
  novelAiLoopGenerateLabel: document.getElementById("novelAiLoopGenerateLabel"),
  novelAiGenerateBtn: document.getElementById("novelAiGenerateBtn"),
  novelAiGenerateLabel: document.getElementById("novelAiGenerateLabel"),
  novelAiOutputGrid: document.getElementById("novelAiOutputGrid"),
  novelAiHistoryGrid: document.getElementById("novelAiHistoryGrid"),
  novelAiHistoryTabBtn: document.getElementById("novelAiHistoryTabBtn"),
  novelAiFavoritesTabBtn: document.getElementById("novelAiFavoritesTabBtn"),
  novelAiClearHistoryBtn: document.getElementById("novelAiClearHistoryBtn"),
  novelAiRefreshAlbumBtn: document.getElementById("novelAiRefreshAlbumBtn"),
  novelAiHistoryPrevBtn: document.getElementById("novelAiHistoryPrevBtn"),
  novelAiHistoryPageInfo: document.getElementById("novelAiHistoryPageInfo"),
  novelAiHistoryNextBtn: document.getElementById("novelAiHistoryNextBtn"),
  novelAiStageSize: document.getElementById("novelAiStageSize"),
  novelAiDropOverlay: document.getElementById("novelAiDropOverlay"),
  novelAiDropChoiceDialog: document.getElementById("novelAiDropChoiceDialog"),
  novelAiDropChoicePreview: document.getElementById("novelAiDropChoicePreview"),
  novelAiDropChoiceText: document.getElementById("novelAiDropChoiceText"),
  novelAiContentDialog: document.getElementById("novelAiContentDialog"),
  novelAiContentText: document.getElementById("novelAiContentText"),
  novelAiDownloadDialog: document.getElementById("novelAiDownloadDialog"),
  novelAiImageViewerDialog: document.getElementById("novelAiImageViewerDialog"),
  novelAiImageViewerTitle: document.getElementById("novelAiImageViewerTitle"),
  novelAiImageViewerStage: document.getElementById("novelAiImageViewerStage"),
  novelAiImageViewerImage: document.getElementById("novelAiImageViewerImage"),
  toast: document.getElementById("toast")
};

let novelAiStatusPayload = null;
let novelAiCharactersDraft = [];
let novelAiVibeImages = [];
let novelAiPreciseImages = [];
let novelAiCurrentImages = [];
let novelAiHistoryItems = [];
let novelAiSelectedHistoryId = "";
let novelAiHistoryPage = 1;
let novelAiHistoryTotal = 0;
let novelAiHistoryRenderToken = 0;
let novelAiHistoryNavigationPending = false;
let novelAiHistoryObjectUrls = [];
let novelAiMainImageObjectUrl = "";
let novelAiImageViewerObjectUrl = "";
let novelAiLibraryView = "history";
let novelAiPendingDropFiles = [];
let novelAiPendingDownloadItem = null;
let novelAiDragDepth = 0;
let novelAiFixedPromptSnippets = [];
let novelAiRandomPromptSnippets = [];
let novelAiVibeEncodeCache = new Map();
let activeGenerationLoop = null;
let historyRefreshPending = false;
let novelAiImageViewerState = {
  scale: 1,
  x: 0,
  y: 0,
  dragging: false,
  pointerId: null,
  startX: 0,
  startY: 0,
  startPanX: 0,
  startPanY: 0
};

const NOVELAI_SETTINGS_STORAGE_KEY = "novelai_image_static_settings";
const NOVELAI_FIXED_PROMPT_STORAGE_KEY = "novelai_image_static_fixed_prompt_snippets";
const NOVELAI_RANDOM_PROMPT_STORAGE_KEY = "novelai_image_static_random_prompt_snippets";
const NOVELAI_LOCAL_DEFAULTS_STORAGE_KEY = "novelai_image_static_defaults";
const NOVELAI_TOKEN_SESSION_STORAGE_KEY = "novelai_image_static_api_token_session";
const NOVELAI_TOKEN_LOCAL_STORAGE_KEY = "novelai_image_static_api_token";
const NOVELAI_REMEMBER_TOKEN_STORAGE_KEY = "novelai_image_static_remember_token";
const NOVELAI_HISTORY_DB_NAME = "novelai_image_static";
const NOVELAI_DB_VERSION = 4;
const feedback = createFeedback({
  openDb: openNovelAiDb, request: idbRequest, done: idbTransactionDone,
  getRules: collectRandomPromptSnippets, toast: showToast, download: triggerBlobDownload
});
const NOVELAI_HISTORY_STORE = "history";
const NOVELAI_FAVORITES_STORE = "favorites";
const NOVELAI_REFERENCE_DRAFT_STORE = "referenceDraft";
const NOVELAI_REFERENCE_DRAFT_ID = "current";
const NOVELAI_HISTORY_PAGE_SIZE = 20;
const NOVELAI_HISTORY_THUMBNAIL_SIZE = 192;
const NOVELAI_IMAGE_API_BASE_URL = "https://image.novelai.net";
const NOVELAI_REQUEST_TIMEOUT_MS = 600000;
const NOVELAI_STANDARD_PNG_TEXT_KEYS = new Set([
  "Title",
  "Description",
  "Software",
  "Source",
  "Generation time",
  "Generation_time",
  "Comment"
]);
const NOVELAI_MODEL_OPTIONS = [
  ["nai-diffusion-5-full", "NAI Diffusion V5 Full"],
  ["nai-diffusion-5-curated", "NAI Diffusion V5 Curated"],
  ["nai-diffusion-4-5-full", "NAI Diffusion V4.5 Full"],
  ["nai-diffusion-4-5-curated", "NAI Diffusion V4.5 Curated"],
  ["nai-diffusion-4-full", "NAI Diffusion V4 Full"],
  ["nai-diffusion-4-curated-preview", "NAI Diffusion V4 Curated"],
  ["nai-diffusion-3", "NAI Diffusion Anime V3"],
  ["nai-diffusion-furry-3", "NAI Diffusion Furry V3"]
];
const NOVELAI_MODEL_DESCRIPTIONS = {
  "nai-diffusion-5-full": "支援 Medium、High 和精準參考。",
  "nai-diffusion-5-curated": "精選版，支援角色、風格和服裝參考。",
  "nai-diffusion-4-5-full": "最新、最完整的 V4.5 模型。",
  "nai-diffusion-4-5-curated": "較乾淨聚焦的 V4.5 模型。",
  "nai-diffusion-4-full": "完整 V4 動漫模型。",
  "nai-diffusion-4-curated-preview": "Curated V4 動漫模型。",
  "nai-diffusion-3": "Anime V3 模型。",
  "nai-diffusion-furry-3": "Furry V3 模型。"
};
const NOVELAI_SAMPLER_OPTIONS = [
  ["k_euler_ancestral", "Euler Ancestral"],
  ["k_euler", "Euler"],
  ["k_dpmpp_2s_ancestral", "DPM++ 2S Ancestral"],
  ["k_dpmpp_2m", "DPM++ 2M"],
  ["k_dpmpp_2m_sde", "DPM++ 2M SDE"],
  ["k_dpmpp_sde", "DPM++ SDE"]
];
const NOVELAI_NOISE_SCHEDULE_OPTIONS = [
  ["karras", "Karras"],
  ["exponential", "Exponential"],
  ["native", "Native"],
  ["polyexponential", "Polyexponential"]
];
const SIZE_PRESETS = {
  portrait: { width: 832, height: 1216 },
  landscape: { width: 1216, height: 832 },
  square: { width: 1024, height: 1024 }
};

function isDialogBackdropPointer(dialog, event) {
  if (!dialog || !event || !dialog.open) {
    return false;
  }
  if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) {
    return false;
  }
  const rect = dialog.getBoundingClientRect();
  return event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom;
}

function closeDialogFromBackdrop(dialog, options = {}) {
  if (!dialog?.open) {
    return;
  }
  if (typeof options.close === "function") {
    options.close(dialog);
  } else if (typeof dialog.close === "function") {
    dialog.close();
  } else {
    dialog.removeAttribute("open");
  }
}

function bindDialogBackdropClose(dialog, options = {}) {
  if (!dialog) {
    return;
  }
  let pointerStartedOnBackdrop = false;
  dialog.addEventListener("pointerdown", (event) => {
    if (event.button && event.button !== 0) {
      pointerStartedOnBackdrop = false;
      return;
    }
    pointerStartedOnBackdrop = isDialogBackdropPointer(dialog, event);
  });
  dialog.addEventListener("click", (event) => {
    if (!pointerStartedOnBackdrop) {
      return;
    }
    pointerStartedOnBackdrop = false;
    if (!isDialogBackdropPointer(dialog, event)) {
      return;
    }
    closeDialogFromBackdrop(dialog, options);
  });
  dialog.addEventListener("close", () => {
    pointerStartedOnBackdrop = false;
  });
}

function closeImageContentDialog() {
  if (el.novelAiContentDialog?.open && typeof el.novelAiContentDialog.close === "function") {
    el.novelAiContentDialog.close();
  } else {
    el.novelAiContentDialog?.removeAttribute("open");
  }
}

function closeImageViewerDialog() {
  if (el.novelAiImageViewerDialog?.open && typeof el.novelAiImageViewerDialog.close === "function") {
    el.novelAiImageViewerDialog.close();
  } else {
    el.novelAiImageViewerDialog?.removeAttribute("open");
  }
  releaseImageViewerResource();
}

function revokeObjectUrl(url = "") {
  if (url) {
    URL.revokeObjectURL(url);
  }
}

function releaseHistoryImageResources() {
  novelAiHistoryObjectUrls.forEach(revokeObjectUrl);
  novelAiHistoryObjectUrls = [];
}

function releaseMainImageResource() {
  revokeObjectUrl(novelAiMainImageObjectUrl);
  novelAiMainImageObjectUrl = "";
}

function releaseImageViewerResource() {
  stopImageViewerDrag();
  if (el.novelAiImageViewerImage) {
    el.novelAiImageViewerImage.removeAttribute("src");
  }
  revokeObjectUrl(novelAiImageViewerObjectUrl);
  novelAiImageViewerObjectUrl = "";
}

function createItemImageSource(item = {}, options = {}) {
  const blob = options.thumbnail && item.thumbnailBlob instanceof Blob
    ? item.thumbnailBlob
    : item.imageBlob instanceof Blob
      ? item.imageBlob
      : null;
  if (!blob) {
    return {
      src: item.dataUrl || item.imageUrl || "",
      objectUrl: ""
    };
  }
  const objectUrl = URL.createObjectURL(blob);
  return { src: objectUrl, objectUrl };
}

function applyImageViewerTransform() {
  if (!el.novelAiImageViewerImage) {
    return;
  }
  const { scale, x, y } = novelAiImageViewerState;
  el.novelAiImageViewerImage.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
}

function resetImageViewerTransform() {
  novelAiImageViewerState = {
    scale: 1,
    x: 0,
    y: 0,
    dragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0
  };
  el.novelAiImageViewerStage?.classList.remove("is-dragging");
  applyImageViewerTransform();
}

function zoomImageViewerAt(clientX, clientY, nextScale) {
  if (!el.novelAiImageViewerStage) {
    return;
  }
  const minScale = 0.5;
  const maxScale = 8;
  const currentScale = novelAiImageViewerState.scale || 1;
  const scale = Math.min(maxScale, Math.max(minScale, nextScale));
  if (Math.abs(scale - currentScale) < 0.001) {
    return;
  }
  const rect = el.novelAiImageViewerStage.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const imagePointX = (clientX - centerX - novelAiImageViewerState.x) / currentScale;
  const imagePointY = (clientY - centerY - novelAiImageViewerState.y) / currentScale;
  novelAiImageViewerState.x = clientX - centerX - imagePointX * scale;
  novelAiImageViewerState.y = clientY - centerY - imagePointY * scale;
  novelAiImageViewerState.scale = scale;
  applyImageViewerTransform();
}

function onImageViewerWheel(event) {
  if (!el.novelAiImageViewerDialog?.open) {
    return;
  }
  event.preventDefault();
  const direction = event.deltaY < 0 ? 1 : -1;
  const factor = direction > 0 ? 1.12 : 1 / 1.12;
  zoomImageViewerAt(event.clientX, event.clientY, novelAiImageViewerState.scale * factor);
}

function onImageViewerPointerDown(event) {
  if (!el.novelAiImageViewerDialog?.open || event.button && event.button !== 0) {
    return;
  }
  event.preventDefault();
  novelAiImageViewerState.dragging = true;
  novelAiImageViewerState.pointerId = event.pointerId;
  novelAiImageViewerState.startX = event.clientX;
  novelAiImageViewerState.startY = event.clientY;
  novelAiImageViewerState.startPanX = novelAiImageViewerState.x;
  novelAiImageViewerState.startPanY = novelAiImageViewerState.y;
  el.novelAiImageViewerStage?.classList.add("is-dragging");
  el.novelAiImageViewerStage?.setPointerCapture?.(event.pointerId);
}

function onImageViewerPointerMove(event) {
  if (!novelAiImageViewerState.dragging || novelAiImageViewerState.pointerId !== event.pointerId) {
    return;
  }
  event.preventDefault();
  novelAiImageViewerState.x = novelAiImageViewerState.startPanX + event.clientX - novelAiImageViewerState.startX;
  novelAiImageViewerState.y = novelAiImageViewerState.startPanY + event.clientY - novelAiImageViewerState.startY;
  applyImageViewerTransform();
}

function stopImageViewerDrag(event = {}) {
  if (!novelAiImageViewerState.dragging) {
    return;
  }
  if (event.pointerId !== undefined && novelAiImageViewerState.pointerId !== event.pointerId) {
    return;
  }
  if (el.novelAiImageViewerStage?.hasPointerCapture?.(novelAiImageViewerState.pointerId)) {
    el.novelAiImageViewerStage.releasePointerCapture(novelAiImageViewerState.pointerId);
  }
  novelAiImageViewerState.dragging = false;
  novelAiImageViewerState.pointerId = null;
  el.novelAiImageViewerStage?.classList.remove("is-dragging");
}

function safeParseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

function loadTokenPreference() {
  return window.localStorage?.getItem(NOVELAI_REMEMBER_TOKEN_STORAGE_KEY) === "true";
}

function getStoredNovelAiToken() {
  const remembered = window.localStorage?.getItem(NOVELAI_TOKEN_LOCAL_STORAGE_KEY) || "";
  const session = window.sessionStorage?.getItem(NOVELAI_TOKEN_SESSION_STORAGE_KEY) || "";
  return String(remembered || session || "").trim();
}

function saveNovelAiToken(token = "", remember = false) {
  const normalized = String(token || "").trim().replace(/^Bearer\s+/iu, "");
  try {
    window.sessionStorage?.setItem(NOVELAI_TOKEN_SESSION_STORAGE_KEY, normalized);
    if (remember) {
      window.localStorage?.setItem(NOVELAI_TOKEN_LOCAL_STORAGE_KEY, normalized);
      window.localStorage?.setItem(NOVELAI_REMEMBER_TOKEN_STORAGE_KEY, "true");
    } else {
      window.localStorage?.removeItem(NOVELAI_TOKEN_LOCAL_STORAGE_KEY);
      window.localStorage?.setItem(NOVELAI_REMEMBER_TOKEN_STORAGE_KEY, "false");
    }
  } catch {
    // Token persistence is best-effort.
  }
}

function clearNovelAiToken() {
  try {
    window.sessionStorage?.removeItem(NOVELAI_TOKEN_SESSION_STORAGE_KEY);
    window.localStorage?.removeItem(NOVELAI_TOKEN_LOCAL_STORAGE_KEY);
    window.localStorage?.setItem(NOVELAI_REMEMBER_TOKEN_STORAGE_KEY, "false");
  } catch {
    // Token persistence is best-effort.
  }
  if (el.novelAiApiToken) {
    el.novelAiApiToken.value = "";
  }
  if (el.novelAiRememberToken) {
    el.novelAiRememberToken.checked = false;
  }
  refreshStatus();
}

function saveTokenFromForm() {
  saveNovelAiToken(el.novelAiApiToken?.value || "", Boolean(el.novelAiRememberToken?.checked));
  refreshStatus();
}

function initializeTokenForm() {
  if (el.novelAiRememberToken) {
    el.novelAiRememberToken.checked = loadTokenPreference();
  }
  if (el.novelAiApiToken) {
    el.novelAiApiToken.value = getStoredNovelAiToken();
  }
  refreshStatus();
}

function showToast(message, type = "ok") {
  if (!el.toast) {
    return;
  }
  const host = document.querySelector("dialog[open]") || document.body;
  if (host !== el.toast.parentElement) host.appendChild(el.toast);
  el.toast.textContent = message;
  el.toast.className = `toast show${type === "error" ? " error" : ""}`;
  clearTimeout(showToast.timer);
  // Keep the latest completion or error readable when the user comes back.
  if (document.hidden) {
    document.addEventListener("visibilitychange", scheduleToastDismissal, { once: true });
  } else {
    scheduleToastDismissal();
  }
}

function scheduleToastDismissal() {
  showToast.timer = setTimeout(() => {
    el.toast.className = "toast";
  }, 2600);
}

function truncateText(text = "", maxLength = 140) {
  const compact = String(text || "").replace(/\s+/g, " ").trim();
  return compact.length <= maxLength ? compact : `${compact.slice(0, Math.max(1, maxLength - 3))}...`;
}

function escapeHtml(value = "") {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeDownloadFileName(value = "novelai-image") {
  return String(value || "novelai-image")
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "_")
    .replace(/\s+/g, "_")
    .slice(0, 80) || "novelai-image";
}

function stripDataUrlPrefix(value = "") {
  return String(value || "").trim().replace(/^data:[^,]*,/iu, "").replace(/\s+/gu, "");
}

function ensureImageDataUrl(value = "", fallbackMime = "image/png") {
  const text = String(value || "").trim();
  if (!text || /^data:/iu.test(text)) {
    return text;
  }
  return `data:${fallbackMime};base64,${stripDataUrlPrefix(text)}`;
}

function isImageFile(file) {
  const type = String(file?.type || "").toLowerCase();
  const name = String(file?.name || "").toLowerCase();
  return type.startsWith("image/") || /\.(png|jpe?g|webp|gif|bmp|avif|heic|heif)$/iu.test(name);
}

function getUploadImageMimeType(file) {
  const type = String(file?.type || "").toLowerCase();
  const name = String(file?.name || "").toLowerCase();
  if (type.startsWith("image/")) {
    return type;
  }
  if (name.endsWith(".webp")) {
    return "image/webp";
  }
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) {
    return "image/jpeg";
  }
  if (name.endsWith(".gif")) {
    return "image/gif";
  }
  if (name.endsWith(".bmp")) {
    return "image/bmp";
  }
  if (name.endsWith(".avif")) {
    return "image/avif";
  }
  if (name.endsWith(".heic")) {
    return "image/heic";
  }
  if (name.endsWith(".heif")) {
    return "image/heif";
  }
  return "image/png";
}

function ensureUploadImageDataUrl(dataUrl = "", file) {
  const text = String(dataUrl || "").trim();
  if (!text || /^data:image\//iu.test(text)) {
    return text;
  }
  return `data:${getUploadImageMimeType(file)};base64,${stripDataUrlPrefix(text)}`;
}

function triggerBlobDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function fillSelect(select, options = [], fallback = "") {
  if (!select) {
    return;
  }
  const currentValue = select.value || fallback;
  select.innerHTML = "";
  options.forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  });
  if (currentValue && !options.some(([value]) => value === currentValue)) {
    const option = document.createElement("option");
    option.value = currentValue;
    option.textContent = currentValue;
    select.appendChild(option);
  }
  select.value = currentValue || fallback || options[0]?.[0] || "";
}

function bytesToBase64(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.slice(offset, offset + chunkSize));
  }
  return btoa(binary);
}

function getImageExtensionFromMime(mimeType = "") {
  if (mimeType === "image/webp") {
    return "webp";
  }
  if (mimeType === "image/jpeg") {
    return "jpg";
  }
  return "png";
}

function getMimeTypeFromFileName(fileName = "") {
  const lower = String(fileName || "").toLowerCase();
  if (lower.endsWith(".webp")) {
    return "image/webp";
  }
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
    return "image/jpeg";
  }
  return "image/png";
}

function makeNovelAiCorrelationId() {
  const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let value = "";
  for (let index = 0; index < 6; index += 1) {
    value += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return value;
}

function requireNovelAiToken() {
  const token = getStoredNovelAiToken();
  if (!token) {
    throw new Error("請先輸入 NovelAI API Token。");
  }
  return token;
}

async function readNovelAiErrorResponse(response) {
  const text = await response.text().catch(() => "");
  if (!text) {
    return `NovelAI 請求失敗 (${response.status})。`;
  }
  const data = safeParseJson(text);
  return data?.message || data?.error || data?.detail || text;
}

async function fetchNovelAi(pathname, options = {}) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), NOVELAI_REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${NOVELAI_IMAGE_API_BASE_URL}${pathname}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${requireNovelAiToken()}`,
        "Content-Type": "application/json",
        "x-correlation-id": options.correlationId || makeNovelAiCorrelationId(),
        ...(options.headers || {})
      }
    });
    if (!response.ok) {
      throw new Error(await readNovelAiErrorResponse(response));
    }
    return response;
  } finally {
    window.clearTimeout(timer);
  }
}

function isNovelAiV4Model(model = "") {
  return /nai-diffusion-4/u.test(String(model || ""));
}

function usesNovelAiStructuredPrompt(model = "") {
  return isNovelAiV4Model(model) || isNovelAiV5Model(model);
}

function buildNovelAiV4Condition(baseCaption = "", characters = [], options = {}) {
  const charCaptions = characters
    .filter((character) => character?.enabled !== false)
    .map((character) => {
      const caption = String(options.negative ? character.negativePrompt : character.prompt || "").trim();
      if (!caption && !options.keepEmpty) {
        return null;
      }
      return {
        char_caption: caption,
        centers: [
          {
            x: Number.isFinite(character.x) ? character.x : 0.5,
            y: Number.isFinite(character.y) ? character.y : 0.5
          }
        ]
      };
    })
    .filter(Boolean);
  return {
    caption: {
      base_caption: String(baseCaption || "").trim(),
      char_captions: charCaptions
    },
    use_coords: options.negative !== true && options.useCoords === true && charCaptions.length > 0,
    use_order: charCaptions.length > 0,
    legacy_uc: false
  };
}

function normalizeApiCharacters(value = []) {
  return normalizeCharacters(value)
    .filter((item) => item.prompt || item.negativePrompt);
}

function normalizeApiReferenceImages(value = [], defaults = {}) {
  return normalizeImageItems(value, "nai_reference", defaults)
    .map((item) => ({
      ...item,
      image: stripDataUrlPrefix(item.image)
    }))
    .filter((item) => item.image);
}

function normalizeNovelAiGenerationRequest(input = {}) {
  const source = input?.settings && typeof input.settings === "object" ? input.settings : input || {};
  const model = String(source.model || "nai-diffusion-4-5-full").trim();
  const isV5 = isNovelAiV5Model(model);
  const medium = model === V5_MEDIUM;
  const rawPrompt = String(source.prompt || source.input || "").trim();
  const characters = normalizeApiCharacters(source.characters || source.characterPrompts)
    .filter(c => !isV5 || c.prompt)
    .map(c => medium ? { ...c, negativePrompt: "" } : c);
  const prompt = isV5 && rawPrompt ? v5Prompt(rawPrompt, characters, source) : rawPrompt;
  const promptTemplate = String(source.promptTemplate || source.prompt_template || "").trim();
  const fixedPrompt = source.fixedPrompt || source.fixed_prompt || null;
  const fixedPromptSnippets = normalizeFixedPromptSnippets(source.fixedPromptSnippets || source.fixed_prompt_snippets);
  const randomPrompt = source.randomPrompt || source.random_prompt || null;
  const quality = v5Quality(source);
  const uc = v5UC(source, medium);
  const negativePromptTemplate = String(source.negativePromptTemplate ?? source.negativePrompt ?? source.negative_prompt ?? "").trim();
  const negativePrompt = isV5 ? v5Negative(medium ? "" : negativePromptTemplate, uc) : negativePromptTemplate;
  const width = clampIntegerValue(source.width, 1024, 64, 2048);
  const height = clampIntegerValue(source.height, 1024, 64, 2048);
  const steps = medium ? 14 : clampIntegerValue(source.steps, isV5 ? 23 : 28, 1, 50);
  const samples = clampIntegerValue(source.samples ?? source.n_samples, 1, 1, 6);
  const scale = clampNumberValue(source.scale, isV5 ? 7 : 5, 0, isV5 ? 10 : 20);
  const varietyPlus = !isV5 && normalizeVarietyPlus(source);
  const cfgRescale = medium ? 0 : clampNumberValue(source.cfgRescale ?? source.cfg_rescale, 0, 0, 1);
  const ucPreset = isV5 ? uc.index : clampIntegerValue(source.ucPreset, 0, 0, 99);
  const sampler = medium ? "k_euler_ancestral" : String(source.sampler || "k_euler_ancestral").trim();
  const noiseSchedule = isV5 ? "karras" : String(source.noiseSchedule || source.noise_schedule || "karras").trim();
  const imageFormat = String(source.imageFormat || source.image_format || "png").trim() === "webp" ? "webp" : "png";
  const rawSeed = Number(source.seed);
  const seed = Number.isFinite(rawSeed) && rawSeed >= 0
    ? Math.floor(rawSeed) >>> 0
    : Math.floor(Math.random() * 0xffffffff) >>> 0;
  const baseImage = stripDataUrlPrefix(source.baseImage || source.image);
  const strength = clampNumberValue(source.strength, 0.7, 0, 1);
  const noise = clampNumberValue(source.noise, 0, 0, 1);
  const characterPositionMode = source.characterPositionMode === "manual" || source.character_position_mode === "manual"
    ? "manual"
    : "auto";
  const vibeSource = source.vibeTransfer || source.vibe_transfer || {};
  const preciseSource = source.preciseReference || source.precise_reference || {};
  const vibeTransfer = {
    enabled: vibeSource.enabled !== false,
    strength: clampNumberValue(vibeSource.strength ?? source.referenceStrength, 0.6, -1, 1),
    informationExtracted: clampNumberValue(
      vibeSource.informationExtracted ?? vibeSource.information_extracted ?? source.referenceInformationExtracted,
      1,
      0,
      1
    ),
    images: normalizeApiReferenceImages(vibeSource.images || source.vibeImages, {
      strength: vibeSource.strength ?? source.referenceStrength ?? 0.6,
      informationExtracted: vibeSource.informationExtracted ?? vibeSource.information_extracted ?? source.referenceInformationExtracted ?? 1,
      strengthMin: -1,
      strengthMax: 1
    })
  };
  const preciseReference = {
    enabled: preciseSource.enabled !== false,
    strength: clampNumberValue(preciseSource.strength, 1, isV5 ? 0 : -1, isV5 ? 5 : 1),
    fidelity: clampNumberValue(preciseSource.fidelity, 1, -1, 1),
    images: normalizeApiReferenceImages(preciseSource.images || source.preciseImages || source.character_references, {
      strength: preciseSource.strength ?? 1,
      fidelity: preciseSource.fidelity ?? 1,
      strengthMin: isV5 ? 0 : -1,
      strengthMax: isV5 ? 5 : 1,
      fidelityMin: -1,
      fidelityMax: 1
    })
  };
  const activeVibeImages = !isV5 && vibeTransfer.enabled ? vibeTransfer.images.filter((item) => item.enabled) : [];
  const activePreciseImages = preciseReference.enabled
    ? preciseReference.images.filter(item => item.enabled && (isV5 || item.referenceType !== "outfit")) : [];
  if (activeVibeImages.length > 0 && activePreciseImages.length > 0) {
    throw new Error("Vibe Transfer 與 Precise Reference 目前不能同時使用。");
  }

  const parameters = {
    width,
    height,
    scale,
    sampler,
    steps,
    n_samples: samples,
    seed,
    ucPreset,
    qualityToggle: isV5 ? quality.id !== "none" : source.qualityToggle !== false,
    dynamic_thresholding: Boolean(source.dynamicThresholding || source.dynamic_thresholding),
    sm: Boolean(source.sm),
    sm_dyn: Boolean(source.smDyn || source.sm_dyn),
    cfg_rescale: cfgRescale,
    noise_schedule: noiseSchedule,
    params_version: isV5
      ? 4
      : clampIntegerValue(source.paramsVersion || source.params_version, isNovelAiV4Model(model) ? 3 : 1, 1, 10),
    image_format: imageFormat,
    prompt,
    negative_prompt: negativePrompt
  };

  if (isV5) {
    if (medium) delete parameters.cfg_rescale;
    if (source.transparentBackground) parameters.tag_hint_transparent_background = true;
    parameters.tag_hint_qt = quality.hint;
    parameters.tag_hint_uc_preset = uc.hint;
  } else {
    parameters.skip_cfg_above_sigma = varietyPlus ? varietySigmaForModel(model) : null;
  }

  if (baseImage) {
    parameters.image = baseImage;
    parameters.strength = strength;
    parameters.noise = noise;
  }

  if (activeVibeImages.length > 0) {
    parameters.reference_image_multiple = activeVibeImages.map((item) => item.image);
    parameters.reference_strength_multiple = activeVibeImages.map((item) => item.strength);
    parameters.reference_information_extracted_multiple = activeVibeImages.map((item) => item.informationExtracted);
    parameters.uncond_per_vibe = true;
    parameters.wonky_vibe_correlation = true;
  }

  if (isV5 && activePreciseImages.length) {
    Object.assign(parameters, v5References(activePreciseImages));
  } else if (activePreciseImages.length > 0) {
    parameters.character_references = activePreciseImages.map((item) => ({
      image: item.image,
      strength: item.strength,
      fidelity: item.fidelity
    }));
    parameters.character_reference_image_multiple = activePreciseImages.map((item) => item.image);
    parameters.character_reference_strength_multiple = activePreciseImages.map((item) => item.strength);
    parameters.character_reference_fidelity_multiple = activePreciseImages.map((item) => item.fidelity);
  }

  if (usesNovelAiStructuredPrompt(model)) {
    parameters.v4_prompt = buildNovelAiV4Condition(prompt, characters, { useCoords: characterPositionMode === "manual" });
    parameters.v4_negative_prompt = buildNovelAiV4Condition(negativePrompt, characters, { negative: true, keepEmpty: isV5 });
  }

  const action = String(source.action || "").trim() || (baseImage ? "img2img" : "generate");
  const apiPayload = {
    action,
    input: prompt,
    model,
    parameters
  };
  const settings = {
    model,
    prompt,
    promptTemplate,
    fixedPrompt,
    fixedPromptSnippets,
    randomPrompt,
    negativePrompt,
    ...(isV5 ? { negativePromptTemplate, qualityPresetId: quality.id, ucPresetId: uc.id } : {}),
    width,
    height,
    steps,
    samples,
    scale,
    varietyPlus,
    cfgRescale,
    ucPreset,
    sampler,
    noiseSchedule,
    imageFormat,
    seed,
    preferLiked: clampIntegerValue(source.preferLiked, 20, 0, 60),
    qualityToggle: parameters.qualityToggle,
    transparentBackground: isV5 && Boolean(source.transparentBackground),
    dynamicThresholding: parameters.dynamic_thresholding,
    sm: parameters.sm,
    smDyn: parameters.sm_dyn,
    strength: baseImage ? strength : "",
    noise: baseImage ? noise : "",
    hasBaseImage: Boolean(baseImage),
    characterPositionMode,
    characters,
    vibeTransfer: {
      enabled: !isV5 && vibeTransfer.enabled,
      strength: vibeTransfer.strength,
      informationExtracted: vibeTransfer.informationExtracted,
      imageCount: activeVibeImages.length,
      imageSettings: activeVibeImages.map((item) => ({
        id: item.id,
        name: item.name,
        strength: item.strength,
        informationExtracted: item.informationExtracted
      }))
    },
    preciseReference: {
      enabled: preciseReference.enabled,
      strength: preciseReference.strength,
      fidelity: preciseReference.fidelity,
      imageCount: activePreciseImages.length,
      imageSettings: activePreciseImages.map((item) => ({
        id: item.id,
        name: item.name,
        strength: item.strength,
        referenceType: item.referenceType,
        sameOutfit: item.sameOutfit,
        fidelity: isV5 ? 1 : item.fidelity
      }))
    }
  };
  return { settings, apiPayload };
}

function getNovelAiVibeCacheKey(model = "", image = "", informationExtracted = 1) {
  return `${String(model || "").trim()}\0${Number(informationExtracted).toFixed(4)}\0${String(image || "").trim()}`;
}

async function encodeNovelAiVibeImage({ model = "", image = "", informationExtracted = 1 }) {
  const normalizedImage = String(image || "").trim();
  if (!normalizedImage) {
    return "";
  }
  const normalizedInformationExtracted = clampNumberValue(informationExtracted, 1, 0, 1);
  const cacheKey = getNovelAiVibeCacheKey(model, normalizedImage, normalizedInformationExtracted);
  const cached = novelAiVibeEncodeCache.get(cacheKey);
  if (cached) {
    return cached;
  }
  const correlationId = makeNovelAiCorrelationId();
  const response = await fetchNovelAi("/ai/encode-vibe", {
    method: "POST",
    correlationId,
    body: JSON.stringify({
      image: normalizedImage,
      information_extracted: normalizedInformationExtracted,
      model: String(model || "").trim() || "nai-diffusion-4-5-full"
    })
  });
  const vibeToken = bytesToBase64(new Uint8Array(await response.arrayBuffer()));
  if (!vibeToken) {
    throw new Error(`Vibe Transfer 編碼失敗 (${correlationId})：NovelAI 沒有回傳可用資料。`);
  }
  novelAiVibeEncodeCache.set(cacheKey, vibeToken);
  return vibeToken;
}

async function encodeNovelAiV4Vibes(apiPayload = {}) {
  const model = String(apiPayload.model || "").trim();
  const parameters = apiPayload.parameters && typeof apiPayload.parameters === "object"
    ? apiPayload.parameters
    : {};
  const referenceImages = Array.isArray(parameters.reference_image_multiple)
    ? parameters.reference_image_multiple
    : [];
  if (!isNovelAiV4Model(model) || referenceImages.length === 0) {
    return apiPayload;
  }
  const informationExtracted = Array.isArray(parameters.reference_information_extracted_multiple)
    ? parameters.reference_information_extracted_multiple
    : [];
  parameters.reference_image_multiple = await Promise.all(referenceImages.map((image, index) =>
    encodeNovelAiVibeImage({
      model,
      image,
      informationExtracted: informationExtracted[index] ?? 1
    })
  ));
  delete parameters.reference_information_extracted_multiple;
  delete parameters.uncond_per_vibe;
  delete parameters.wonky_vibe_correlation;
  parameters.normalize_reference_strength_multiple = parameters.normalize_reference_strength_multiple !== false;
  apiPayload.parameters = parameters;
  return apiPayload;
}

function sanitizeNovelAiRequestForMetadata(apiPayload = {}) {
  const cloned = safeParseJson(JSON.stringify(apiPayload || {}));
  const parameters = cloned.parameters && typeof cloned.parameters === "object" ? cloned.parameters : {};
  if (parameters.image) {
    parameters.image = "[image omitted]";
  }
  [
    "reference_image_multiple",
    "director_reference_images",
    "character_reference_image_multiple"
  ].forEach((key) => {
    if (Array.isArray(parameters[key])) {
      parameters[key] = `[${parameters[key].length} image(s) omitted]`;
    }
  });
  if (Array.isArray(parameters.character_references)) {
    parameters.character_references = parameters.character_references.map((item) => ({
      ...item,
      image: "[image omitted]"
    }));
  }
  cloned.parameters = parameters;
  return cloned;
}

function buildNovelAiImageMetadata(settings = {}, apiPayload = {}) {
  const safeRequest = sanitizeNovelAiRequestForMetadata(apiPayload);
  return {
    source: "novelai_image_static",
    version: 1,
    createdAt: new Date().toISOString(),
    settings,
    request: safeRequest
  };
}

function extractGeneratedImageEntries(zipBytes) {
  const unzipped = unzipSync(zipBytes);
  return Object.entries(unzipped)
    .filter(([fileName]) => /\.(png|webp|jpe?g)$/iu.test(fileName))
    .map(([fileName, data]) => ({
      fileName,
      data
    }));
}

async function generateNovelAiImages(body = {}) {
  const { settings, apiPayload } = normalizeNovelAiGenerationRequest(body);
  if (!settings.prompt) {
    throw new Error("Prompt 不可空白。");
  }
  if (apiPayload.parameters.director_reference_images) {
    const sources = body.settings.preciseReference.images.filter(image => image.enabled);
    const prepared = [];
    for (const source of sources) {
      // Draw on load without waiting for a visible frame to decode the reference.
      const image = await loadImageFromDataUrl(ensureImageDataUrl(source.image));
      prepared.push(prepareV5Reference(image));
    }
    apiPayload.parameters.director_reference_images = prepared;
  }
  await encodeNovelAiV4Vibes(apiPayload);
  const correlationId = makeNovelAiCorrelationId();
  const response = await fetchNovelAi("/ai/generate-image", {
    method: "POST",
    correlationId,
    body: JSON.stringify(apiPayload)
  });
  const entries = extractGeneratedImageEntries(new Uint8Array(await response.arrayBuffer()));
  const metadata = buildNovelAiImageMetadata(settings, apiPayload);
  const images = entries.map((entry, index) => {
    const mimeType = getMimeTypeFromFileName(entry.fileName);
    return {
      id: makeClientId("nai_img"),
      fileName: entry.fileName || `novelai-${index + 1}.${getImageExtensionFromMime(mimeType)}`,
      mimeType,
      dataUrl: `data:${mimeType};base64,${bytesToBase64(entry.data)}`,
      metadata
    };
  });
  if (images.length === 0) {
    throw new Error("NovelAI 沒有回傳可讀取的圖片。");
  }
  return {
    images,
    settings,
    request: sanitizeNovelAiRequestForMetadata(apiPayload),
    correlationId
  };
}


function setSelectValue(select, value = "") {
  if (!select) {
    return;
  }
  const normalized = String(value || "").trim();
  if (normalized && !Array.from(select.options).some((option) => option.value === normalized)) {
    const option = document.createElement("option");
    option.value = normalized;
    option.textContent = normalized;
    select.appendChild(option);
  }
  if (normalized) {
    select.value = normalized;
  }
}

function numberValue(field, fallback, options = {}) {
  if (!field) {
    return fallback;
  }
  const number = Number(String(field?.value ?? "").trim());
  let value = Number.isFinite(number) ? number : fallback;
  if (options.integer) {
    value = Math.floor(value);
  }
  if (Number.isFinite(options.min)) {
    value = Math.max(options.min, value);
  }
  if (Number.isFinite(options.max)) {
    value = Math.min(options.max, value);
  }
  return value;
}

function finiteNumber(value, fallback) {
  if (value === "" || value === null || value === undefined) {
    return fallback;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function clampFiniteNumber(value, fallback, min, max) {
  const number = finiteNumber(value, fallback);
  return Math.min(max, Math.max(min, number));
}

function boolSetting(value, fallback = false) {
  if (value === true || value === false) {
    return value;
  }
  if (value === "true" || value === "1" || value === 1) {
    return true;
  }
  if (value === "false" || value === "0" || value === 0) {
    return false;
  }
  return fallback;
}

function varietySigmaForModel(model = "") {
  return /nai-diffusion-4-5/u.test(String(model || "")) ? 58 : 19;
}

function isNovelAiV5Model(model = "") {
  return /nai-diffusion-5/u.test(String(model || ""));
}

function syncNovelAiModelCapabilities(options = {}) {
  const isV5 = isNovelAiV5Model(el.novelAiModel?.value);
  const restorePrevious = options.restorePrevious !== false;
  if (el.novelAiVarietyPlus) {
    if (isV5) {
      if (!el.novelAiVarietyPlus.disabled) {
        el.novelAiVarietyPlus.dataset.previousChecked = String(el.novelAiVarietyPlus.checked);
      }
      el.novelAiVarietyPlus.checked = false;
    } else if (!isV5 && el.novelAiVarietyPlus.disabled) {
      if (restorePrevious) {
        el.novelAiVarietyPlus.checked = el.novelAiVarietyPlus.dataset.previousChecked !== "false";
      }
      delete el.novelAiVarietyPlus.dataset.previousChecked;
    }
    el.novelAiVarietyPlus.disabled = isV5;
  }
  if (el.novelAiNoiseSchedule) {
    if (isV5) {
      if (!el.novelAiNoiseSchedule.disabled) {
        el.novelAiNoiseSchedule.dataset.previousValue = el.novelAiNoiseSchedule.value;
      }
      el.novelAiNoiseSchedule.value = "karras";
    } else if (!isV5 && el.novelAiNoiseSchedule.disabled) {
      if (restorePrevious) {
        setSelectValue(el.novelAiNoiseSchedule, el.novelAiNoiseSchedule.dataset.previousValue || "karras");
      }
      delete el.novelAiNoiseSchedule.dataset.previousValue;
    }
    el.novelAiNoiseSchedule.disabled = isV5;
  }
  [el.novelAiVibeCard, el.novelAiVarietyField, el.novelAiNoiseScheduleField]
    .filter(Boolean)
    .forEach((node) => {
      node.classList.toggle("is-model-unsupported", isV5);
      node.setAttribute("aria-disabled", isV5 ? "true" : "false");
    });
  el.novelAiVibeCard.hidden = isV5;
  el.novelAiVarietyField.hidden = isV5;
  el.novelAiNoiseScheduleField.hidden = isV5;
  el.novelAiDropChoiceDialog.querySelector('[data-drop-action="vibe"]').hidden = isV5;
  el.novelAiPreciseHint.textContent = isV5 ? "角色、風格或服裝，每張參考圖另計 5 Anlas。" : "拖入圖片可加入精準參考。";
  el.novelAiScale.max = isV5 ? 10 : 20;
  if (Number(el.novelAiScale.value) > Number(el.novelAiScale.max)) el.novelAiScale.value = el.novelAiScale.max;
  byId("effortControl").hidden = el.novelAiModel.value !== V5_FULL;
  byId("v5Options").hidden = !isV5;
  byId("ucOptions").hidden = !isV5;
  const medium = activeModel() === V5_MEDIUM;
  document.body.classList.toggle("medium-effort", medium);
  document.body.classList.toggle("v5", isV5);
  byId("mediumHint").hidden = !medium;
  for (const field of [el.novelAiSteps, el.novelAiSampler, el.novelAiCfgRescale]) {
    const fixed = field === el.novelAiSteps ? "14" : field === el.novelAiSampler ? "k_euler_ancestral" : "0";
    if (medium) {
      if (!field.disabled || !restorePrevious) field.dataset.highValue = field.value;
      field.value = fixed;
    } else if (restorePrevious && field.disabled) {
      field.value = field.dataset.highValue || fixed;
    }
    field.disabled = medium;
  }
  el.novelAiNegativePrompt.disabled = medium;
  el.uc.disabled = medium;
  byId("negativeTab").disabled = medium;
  if (medium) showPromptTab(false);
  for (const button of document.querySelectorAll("[data-effort]")) {
    button.setAttribute("aria-pressed", String(button.dataset.effort === el.effort.value));
  }
}

function activeModel() {
  return el.novelAiModel.value === V5_FULL && el.effort.value === "medium" ? V5_MEDIUM : el.novelAiModel.value;
}

function normalizeVarietyPlus(source = {}, comment = {}) {
  const explicit = source.varietyPlus ?? source.variety_plus ?? source.variety;
  const skipCfg = source.skipCfgAboveSigma ?? source.skip_cfg_above_sigma ?? comment.skip_cfg_above_sigma;
  if (explicit !== undefined) {
    return boolSetting(explicit, true);
  }
  if (skipCfg !== undefined) {
    return skipCfg !== null && skipCfg !== "" && Number(skipCfg) > 0;
  }
  return true;
}

function makeClientId(prefix = "nai_local") {
  if (window.crypto?.randomUUID) {
    return `${prefix}_${window.crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeImageItems(value = [], prefix = "nai_img", defaults = {}) {
  return (Array.isArray(value) ? value : [])
    .map((item, index) => {
      const image = String(item?.image || item?.dataUrl || item?.baseImage || "").trim();
      return {
        id: String(item?.id || makeClientId(prefix)).trim(),
        name: String(item?.name || item?.fileName || `Image ${index + 1}`).trim(),
        image,
        enabled: item?.enabled !== false,
        referenceType: ["character", "style", "outfit"].includes(item?.referenceType) ? item.referenceType : "both",
        sameOutfit: item?.sameOutfit !== false,
        strength: clampFiniteNumber(
          item?.strength ?? item?.referenceStrength,
          defaults.strength ?? 0.6,
          defaults.strengthMin ?? 0,
          defaults.strengthMax ?? 1
        ),
        informationExtracted: clampFiniteNumber(
          item?.informationExtracted ?? item?.information_extracted,
          defaults.informationExtracted ?? 1,
          0,
          1
        ),
        fidelity: clampFiniteNumber(
          item?.fidelity,
          defaults.fidelity ?? 1,
          defaults.fidelityMin ?? -1,
          defaults.fidelityMax ?? 1
        )
      };
    })
    .filter((item) => item.image);
}

function metadataCharacters(comment = {}, source = {}) {
  const promptCharacters = comment?.v4_prompt?.caption?.char_captions || source?.v4_prompt?.caption?.char_captions;
  const negativeCharacters = comment?.v4_negative_prompt?.caption?.char_captions || source?.v4_negative_prompt?.caption?.char_captions || [];
  if (!Array.isArray(promptCharacters)) {
    return [];
  }
  return promptCharacters.map((item, index) => ({
    name: `Character ${index + 1}`,
    prompt: item?.char_caption || "",
    negativePrompt: negativeCharacters[index]?.char_caption || "",
    centers: item?.centers || [{ x: 0.5, y: 0.5 }]
  }));
}

function normalizeCharacters(value = []) {
  return (Array.isArray(value) ? value : [])
    .map((item, index) => {
      const center = Array.isArray(item?.centers) ? item.centers[0] : item?.center;
      const x = Number(item?.x ?? center?.x);
      const y = Number(item?.y ?? center?.y);
      return {
        id: String(item?.id || `character_${index + 1}`).trim(),
        name: String(item?.name || `Character ${index + 1}`).trim(),
        prompt: String(item?.prompt || item?.char_caption || item?.caption || "").trim(),
        negativePrompt: String(item?.negativePrompt || item?.negative_prompt || item?.uc || "").trim(),
        enabled: item?.enabled !== false,
        x: Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0.5,
        y: Number.isFinite(y) ? Math.min(1, Math.max(0, y)) : 0.5
      };
    })
    .filter((item) => item.prompt || item.negativePrompt || item.name);
}

function clampIntegerValue(value, fallback = 0, min = 0, max = 99) {
  const number = Number(value);
  const resolved = Number.isFinite(number) ? Math.floor(number) : fallback;
  return Math.min(max, Math.max(min, resolved));
}

function clampNumberValue(value, fallback = 0, min = 0, max = 99) {
  const number = Number(value);
  const resolved = Number.isFinite(number) ? number : fallback;
  return Math.min(max, Math.max(min, resolved));
}

function trimPromptItemStart(value = "") {
  return String(value || "").replace(/^\s+/u, "");
}

function splitPromptLines(value = "", options = {}) {
  const preserveTrailingSpace = options.preserveTrailingSpace === true;
  return String(value || "")
    .split(/\r?\n/u)
    .map((line) => preserveTrailingSpace ? trimPromptItemStart(line) : line.trim())
    .filter((line) => line.trim());
}

function normalizePromptItemList(value = "", options = {}) {
  if (Array.isArray(value)) {
    return value
      .flatMap((item) => splitPromptLines(item, options))
      .filter(Boolean);
  }
  return splitPromptLines(value, options);
}

function normalizeFixedPromptSnippet(snippet = {}, index = 0) {
  const source = snippet && typeof snippet === "object" ? snippet : {};
  const promptItems = normalizePromptItemList(source.prompt ?? source.text ?? source.content ?? source.fixedText ?? source.fixedItems ?? "");
  return {
    id: String(source.id || makeClientId("nai_fixed")).trim(),
    name: String(source.name || source.title || source.key || `固定片段 ${index + 1}`).trim(),
    prompt: cleanExpandedPrompt(promptItems.join(","))
  };
}

function normalizeFixedPromptSnippets(value = []) {
  return (Array.isArray(value) ? value : [])
    .map((item, index) => normalizeFixedPromptSnippet(item, index))
    .filter((item) => item.name || item.prompt);
}

function legacyFixedPromptSnippetsFromRandomSnippets(snippets = []) {
  return normalizeRandomPromptSnippets(snippets)
    .flatMap((snippet) => normalizePromptItemList(snippet.legacyFixedItems).map((prompt, index, list) => ({
      id: `${snippet.id || makeClientId("nai_fixed")}_fixed_${index + 1}`,
      name: list.length > 1 ? `${snippet.name || "固定片段"} ${index + 1}` : `${snippet.name || "固定片段"} 固定`,
      prompt
    })));
}

function isArtistExtractionSnippet(name = "") {
  return /^(?:畫師抽取|画师抽取)$/u.test(String(name).trim());
}

function normalizeArtistExtractionName(value = "", editing = false) {
  const text = editing ? String(value).trimStart() : String(value).trim();
  return text.replace(/^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)\s*::\s*|(?:artist)?\s*:\s*|artist\s+)+/iu, "")
    .replace(/(?:::\s*)+$/u, "")
    .replace(/\\_/gu, "_").replace(/\s+/gu, "_").toLowerCase();
}

function normalizeArtistExtractionItems(items = []) {
  const artists = items
    .flatMap((item) => String(item).replace(/[\[\]{}]/gu, "\n").split(/[,，\r\n]+/u))
    .map((item) => normalizeArtistExtractionName(item))
    .filter((item) => item && item !== "artist");
  return [...new Set(artists)].map((artist) => `artist:${artist}`);
}

function normalizeArtistExtractionEditor(card, { editing = false } = {}) {
  const name = card?.querySelector('[data-random-prompt-field="name"]')?.value || "";
  const field = card?.querySelector('[data-random-prompt-field="randomText"]');
  if (field && isArtistExtractionSnippet(name)) {
    if (editing) {
      const start = field.selectionStart;
      const end = field.selectionEnd;
      const lineStart = field.value.slice(0, start).lastIndexOf("\n") + 1;
      const nextNewline = field.value.indexOf("\n", end);
      const lineEnd = nextNewline < 0 ? field.value.length : nextNewline;
      const line = field.value.slice(lineStart, lineEnd);
      // Keep blank lines and duplicates while typing so new entries remain editable.
      if (line.includes("\n") || /[,，\[\]{}]/u.test(line)) {
        return;
      }
      const artist = normalizeArtistExtractionName(line, true);
      if (!artist) {
        return;
      }
      const normalizedLine = `artist:${artist}`;
      if (line !== normalizedLine) {
        const nextStart = lineStart + Math.min(normalizedLine.length, 7 + normalizeArtistExtractionName(line.slice(0, start - lineStart), true).length);
        const nextEnd = lineStart + Math.min(normalizedLine.length, 7 + normalizeArtistExtractionName(line.slice(0, end - lineStart), true).length);
        const direction = field.selectionDirection;
        const scrollTop = field.scrollTop;
        field.setRangeText(normalizedLine, lineStart, lineEnd, "preserve");
        field.setSelectionRange(nextStart, nextEnd, direction);
        field.scrollTop = scrollTop;
        updateNovelAiDuplicateWarnings(field);
      }
      return;
    }
    const normalized = normalizeArtistExtractionItems([field.value]).join("\n");
    if (field.value !== normalized) {
      field.value = normalized;
      updateNovelAiDuplicateWarnings(field);
    }
  }
}

function normalizeRandomPromptSnippet(snippet = {}, index = 0) {
  const source = snippet && typeof snippet === "object" ? snippet : {};
  const name = String(source.name || source.title || source.key || `片段 ${index + 1}`).trim();
  const min = clampIntegerValue(source.min ?? source.minPick ?? source.pickMin, 1, 0, Number.MAX_SAFE_INTEGER);
  const max = clampIntegerValue(source.max ?? source.maxPick ?? source.pickMax, Math.max(1, min), 0, Number.MAX_SAFE_INTEGER);
  const items = normalizePromptItemList(source.randomItems ?? source.random_items ?? source.randomText ?? source.random ?? source.choices ?? "", { preserveTrailingSpace: true });
  const randomItems = isArtistExtractionSnippet(name) ? normalizeArtistExtractionItems(items) : items;
  const legacyFixedItems = normalizePromptItemList(source.fixedItems ?? source.fixed_items ?? source.fixedText ?? source.fixed ?? source.staticText ?? "");
  const weightMin = clampNumberValue(source.weightMin ?? source.numericWeightMin ?? source.promptWeightMin, 0, 0, 5);
  const weightMax = clampNumberValue(source.weightMax ?? source.numericWeightMax ?? source.promptWeightMax, weightMin, 0, 5);
  const squareMax = clampIntegerValue(source.squareMax ?? source.bracketMax ?? source.weakMax, 0, 0, 12);
  const curlyMax = clampIntegerValue(source.curlyMax ?? source.braceMax ?? source.strongMax, 0, 0, 12);
  const normalizedWeightMin = Math.min(weightMin, weightMax);
  const normalizedWeightMax = Math.max(weightMin, weightMax);
  const weightBias = clampNumberValue(
    source.weightBias ?? source.weight_bias ?? source.numericWeightBias ?? source.promptWeightBias,
    (normalizedWeightMin + normalizedWeightMax) / 2,
    normalizedWeightMin,
    normalizedWeightMax
  );
  return {
    id: String(source.id || makeClientId("nai_random")).trim(),
    name,
    legacyFixedItems,
    randomItems,
    randomText: randomItems.join("\n"),
    min: Math.min(min, max),
    max: Math.max(min, max),
    squareEnabled: boolSetting(source.squareEnabled ?? source.square_enabled ?? source.bracketEnabled ?? source.weakEnabled, squareMax > 0),
    squareMax,
    curlyEnabled: boolSetting(source.curlyEnabled ?? source.curly_enabled ?? source.braceEnabled ?? source.strongEnabled, curlyMax > 0),
    curlyMax,
    weightEnabled: boolSetting(source.weightEnabled ?? source.weight_enabled ?? source.numericWeightEnabled ?? source.promptWeightEnabled, normalizedWeightMax > 0),
    weightMin: normalizedWeightMin,
    weightMax: normalizedWeightMax,
    weightBias
  };
}

function normalizeRandomPromptSnippets(value = []) {
  return (Array.isArray(value) ? value : [])
    .map((item, index) => normalizeRandomPromptSnippet(item, index))
    .filter((item) => item.name || item.randomItems.length);
}

function normalizeRandomPromptMetadata(value = {}, fallbackSnippets = []) {
  const source = value && typeof value === "object" ? value : {};
  const snippets = normalizeRandomPromptSnippets(source.snippets || source.randomPromptSnippets || fallbackSnippets);
  const expansions = Array.isArray(source.expansions)
    ? source.expansions.map((item) => ({
      name: String(item?.name || "").trim(),
      placeholder: String(item?.placeholder || "").trim(),
      selected: normalizePromptItemList(item?.selected || "", { preserveTrailingSpace: true }),
      weightedSelected: normalizePromptItemList(item?.weightedSelected || "", { preserveTrailingSpace: true }),
      result: String(item?.result || "").trim()
    })).filter((item) => item.name || item.placeholder || item.result)
    : [];
  return {
    promptTemplate: String(source.promptTemplate || "").trim(),
    finalPrompt: String(source.finalPrompt || "").trim(),
    snippets,
    expansions
  };
}

function normalizeFixedPromptMetadata(value = {}, fallbackSnippets = []) {
  const source = value && typeof value === "object" ? value : {};
  const snippets = normalizeFixedPromptSnippets(source.snippets || source.fixedPromptSnippets || fallbackSnippets);
  const expansions = Array.isArray(source.expansions)
    ? source.expansions.map((item) => ({
      name: String(item?.name || "").trim(),
      placeholder: String(item?.placeholder || "").trim(),
      result: String(item?.result || "").trim()
    })).filter((item) => item.name || item.placeholder || item.result)
    : [];
  return {
    promptTemplate: String(source.promptTemplate || "").trim(),
    finalPrompt: String(source.finalPrompt || "").trim(),
    snippets,
    expansions
  };
}

function loadRandomPromptSnippets() {
  return normalizeRandomPromptSnippets(
    safeParseJson(window.localStorage?.getItem(NOVELAI_RANDOM_PROMPT_STORAGE_KEY) || "[]")
  );
}

function loadFixedPromptSnippets(legacyRandomSnippets = []) {
  const raw = window.localStorage?.getItem(NOVELAI_FIXED_PROMPT_STORAGE_KEY);
  if (raw !== null && raw !== undefined) {
    return normalizeFixedPromptSnippets(safeParseJson(raw || "[]"));
  }
  return normalizeFixedPromptSnippets(legacyFixedPromptSnippetsFromRandomSnippets(legacyRandomSnippets));
}

function saveFixedPromptSnippets(snippets = novelAiFixedPromptSnippets) {
  try {
    window.localStorage?.setItem(NOVELAI_FIXED_PROMPT_STORAGE_KEY, JSON.stringify(normalizeFixedPromptSnippets(snippets)));
  } catch {
    // Fixed prompt snippets are optional draft data.
  }
}

// Store one copy of each list as text. Parsed arrays only live in the editor.
function compactRandomRules(rules) {
  return rules.map(({ randomItems, ...fields }) => fields);
}

let savedRules = null;
function saveRandomPromptSnippets(rules) {
  if (savedRules?.length === rules.length && rules.every((rule, index) => rule === savedRules[index])) return;
  window.localStorage.setItem(NOVELAI_RANDOM_PROMPT_STORAGE_KEY, JSON.stringify(compactRandomRules(rules)));
  savedRules = rules;
}

function createRandomPromptSnippet(index = 0) {
  return normalizeRandomPromptSnippet({
    name: `隨機片段 ${index + 1}`,
    randomText: "",
    min: 1,
    max: 1,
    squareEnabled: false,
    squareMax: 0,
    curlyEnabled: false,
    curlyMax: 0,
    weightEnabled: false,
    weightMin: 0,
    weightMax: 0,
    weightBias: 0
  }, index);
}

function createFixedPromptSnippet(index = 0) {
  return normalizeFixedPromptSnippet({
    name: `固定片段 ${index + 1}`,
    prompt: ""
  }, index);
}

function normalizeSettings(value = {}) {
  const source = value?.settings && typeof value.settings === "object" ? value.settings : value || {};
  const comment = source?.Comment && typeof source.Comment === "object" ? source.Comment : {};
  const sourceVibe = source.vibeTransfer || source.vibe_transfer || {};
  const sourcePrecise = source.preciseReference || source.precise_reference || {};
  const sourceV4Prompt = source.v4_prompt || comment.v4_prompt || {};
  const promptCharacters = source.characters || source.characterPrompts || source.character_prompts ||
    comment.character_prompts || metadataCharacters(comment, source);
  const randomPrompt = normalizeRandomPromptMetadata(
    source.randomPrompt || source.random_prompt || comment.random_prompt,
    source.randomPromptSnippets || source.random_prompt_snippets
  );
  const fixedPrompt = normalizeFixedPromptMetadata(
    source.fixedPrompt || source.fixed_prompt || comment.fixed_prompt,
    source.fixedPromptSnippets || source.fixed_prompt_snippets
  );
  const fixedPromptSnippets = normalizeFixedPromptSnippets(
    source.fixedPromptSnippets || source.fixed_prompt_snippets || comment.fixed_prompt_snippets || fixedPrompt.snippets || []
  );
  const promptTemplate = String(source.promptTemplate || source.prompt_template || fixedPrompt.promptTemplate || randomPrompt.promptTemplate || "").trim();
  const model = String(source.model || source.Software || comment.model || "nai-diffusion-4-5-full").trim();
  const hints = {
    qualityPresetId: source.qualityPresetId ?? comment.qualityPresetId,
    ucPresetId: source.ucPresetId ?? comment.ucPresetId,
    qualityToggle: source.qualityToggle,
    tag_hint_qt: source.tag_hint_qt ?? comment.tag_hint_qt,
    tag_hint_uc_preset: source.tag_hint_uc_preset ?? comment.tag_hint_uc_preset
  };
  const quality = v5Quality(hints);
  const uc = v5UC(hints);
  const prompt = String(
    source.prompt ?? source.input ?? source.Description ?? comment.prompt ??
    comment?.v4_prompt?.caption?.base_caption ?? ""
  ).trim();
  const transparentBackground = Boolean(source.transparentBackground ?? source.tag_hint_transparent_background ?? comment.tag_hint_transparent_background);
  let importedPrompt = prompt;
  if (!promptTemplate && isNovelAiV5Model(model)) {
    if (hints.tag_hint_qt && quality.tags.length) {
      const suffix = ", " + quality.tags.join(", ");
      if (importedPrompt.endsWith(suffix)) importedPrompt = importedPrompt.slice(0, -suffix.length);
    }
    const transparentSuffix = ", transparent background";
    if (transparentBackground && importedPrompt.endsWith(transparentSuffix)) {
      importedPrompt = importedPrompt.slice(0, -transparentSuffix.length);
    }
  }
  const negativePrompt = String(
    source.negativePrompt ?? source.negative_prompt ?? source.uc ?? comment.negative_prompt ?? comment.uc ??
    comment?.v4_negative_prompt?.caption?.base_caption ?? ""
  ).trim();
  // Official PNGs store the expanded text. Remove only a known preset prefix for editing.
  const hasPrefix = hints.tag_hint_uc_preset != null && uc.prefix &&
    (negativePrompt === uc.prefix || negativePrompt.startsWith(uc.prefix + ","));
  const negativePromptTemplate = source.negativePromptTemplate ?? source.negative_prompt_template ??
    (hasPrefix ? negativePrompt.slice(uc.prefix.length).replace(/^[,\s]+/u, "") : negativePrompt);
  return {
    model,
    prompt,
    promptTemplate: promptTemplate || (importedPrompt !== prompt ? importedPrompt : ""),
    fixedPrompt,
    fixedPromptSnippets,
    randomPrompt,
    randomPromptSnippets: randomPrompt.snippets,
    negativePrompt,
    negativePromptTemplate,
    width: finiteNumber(source.width ?? comment.width, 832),
    height: finiteNumber(source.height ?? comment.height, 1216),
    preferLiked: clampIntegerValue(source.preferLiked, 20, 0, 60),
    qualityToggle: quality.id !== "none",
    qualityPresetId: quality.id,
    ucPresetId: uc.id,
    transparentBackground,
    steps: finiteNumber(source.steps ?? comment.steps, 28),
    samples: finiteNumber(source.samples ?? source.n_samples ?? comment.samples ?? comment.n_samples, 1),
    scale: finiteNumber(source.scale ?? comment.scale, 6),
    varietyPlus: normalizeVarietyPlus(source, comment),
    cfgRescale: finiteNumber(source.cfgRescale ?? source.cfg_rescale ?? comment.cfg_rescale, 0),
    seed: finiteNumber(source.seed ?? source.Source ?? comment.seed, -1),
    sampler: String(source.sampler || comment.sampler || "k_euler_ancestral").trim(),
    noiseSchedule: String(source.noiseSchedule || source.noise_schedule || comment.noise_schedule || "karras").trim(),
    loopCount: clampIntegerValue(source.loopCount ?? source.loop_count, 1, 0, 9999),
    characterPositionMode: source.characterPositionMode === "manual" || source.character_position_mode === "manual" || comment.character_position_mode === "manual" || sourceV4Prompt.use_coords === true
      ? "manual"
      : "auto",
    baseImage: String(source.baseImage || source.image || "").trim(),
    strength: source.strength === "" || source.strength === undefined ? 0.7 : finiteNumber(source.strength, 0.7),
    noise: source.noise === "" || source.noise === undefined ? 0 : finiteNumber(source.noise, 0),
    characters: normalizeCharacters(promptCharacters),
    vibeTransfer: {
      enabled: sourceVibe.enabled !== false,
      strength: clampFiniteNumber(sourceVibe.strength ?? source.referenceStrength, 0.6, -1, 1),
      informationExtracted: finiteNumber(sourceVibe.informationExtracted ?? sourceVibe.information_extracted ?? source.referenceInformationExtracted, 1),
      images: normalizeImageItems(sourceVibe.images || source.vibeImages || [], "nai_vibe", {
        strength: sourceVibe.strength ?? source.referenceStrength ?? 0.6,
        informationExtracted: sourceVibe.informationExtracted ?? sourceVibe.information_extracted ?? source.referenceInformationExtracted ?? 1,
        strengthMin: -1,
        strengthMax: 1
      })
    },
    preciseReference: {
      enabled: sourcePrecise.enabled !== false,
      strength: clampFiniteNumber(sourcePrecise.strength, 1, -1, 1),
      fidelity: clampFiniteNumber(sourcePrecise.fidelity, 1, -1, 1),
      images: normalizeImageItems(sourcePrecise.images || source.preciseImages || source.character_references || [], "nai_precise", {
        strength: sourcePrecise.strength ?? 1,
        fidelity: sourcePrecise.fidelity ?? 1,
        strengthMin: -1,
        strengthMax: 5,
        fidelityMin: -1,
        fidelityMax: 1
      })
    }
  };
}

function positionCellFromXY(x = 0.5, y = 0.5) {
  const col = Math.min(5, Math.max(1, Math.round(Number(x) * 4) + 1));
  const row = Math.min(5, Math.max(1, Math.round(Number(y) * 4) + 1));
  return { row, col };
}

function xyFromPositionCell(row = 3, col = 3) {
  return {
    x: (Math.min(5, Math.max(1, col)) - 1) / 4,
    y: (Math.min(5, Math.max(1, row)) - 1) / 4
  };
}

function positionLabel(x = 0.5, y = 0.5) {
  const { row, col } = positionCellFromXY(x, y);
  const rows = ["最上", "偏上", "中央", "偏下", "最下"];
  const columns = ["最左", "偏左", "中央", "偏右", "最右"];
  return `${rows[row - 1]}・${columns[col - 1]}`;
}

function syncCharacterPositionMode() {
  const automatic = el.novelAiAutoCharacterPosition?.checked !== false;
  el.novelAiCharacterList?.classList.toggle("is-auto-position", automatic);
  el.novelAiCharacterList?.querySelectorAll(".nai-position-button").forEach((button) => { button.hidden = automatic; });
  if (automatic) {
    el.novelAiCharacterList?.querySelectorAll(".nai-position-grid").forEach((grid) => { grid.hidden = true; });
  }
}

function bindCharacterPosition(card, character) {
  const pad = card.querySelector(".position-pad");
  const x = card.querySelector('[data-novelai-character-field="x"]');
  const y = card.querySelector('[data-novelai-character-field="y"]');
  const mark = () => {
    pad.style.setProperty("--x", (100 * x.value) + "%");
    pad.style.setProperty("--y", (100 * y.value) + "%");
  };
  x.value = character.x;
  y.value = character.y;
  x.oninput = y.oninput = mark;
  mark();
  const move = event => {
    const box = pad.getBoundingClientRect();
    x.value = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)).toFixed(3);
    y.value = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height)).toFixed(3);
    mark();
  };
  pad.onpointerdown = event => {
    pad.setPointerCapture(event.pointerId);
    move(event);
  };
  pad.onpointermove = event => {
    if (pad.hasPointerCapture(event.pointerId)) move(event);
  };
  pad.onlostpointercapture = () => x.dispatchEvent(new Event("change", { bubbles:true }));
}

function collectCharacters() {
  return Array.from(el.novelAiCharacterList?.querySelectorAll(".nai-character-card") || [])
    .map((card, index) => {
      const getValue = (name) => card.querySelector(`[data-novelai-character-field="${name}"]`)?.value || "";
      const x = Number(getValue("x"));
      const y = Number(getValue("y"));
      return {
        id: card.dataset.characterId || `character_${index + 1}`,
        name: getValue("name").trim() || `Character ${index + 1}`,
        prompt: getValue("prompt").trim(),
        negativePrompt: getValue("negativePrompt").trim(),
        enabled: card.querySelector('[data-novelai-character-field="enabled"]')?.checked !== false,
        x: Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0.5,
        y: Number.isFinite(y) ? Math.min(1, Math.max(0, y)) : 0.5
      };
    });
}

function renderCharacters(characters = novelAiCharactersDraft) {
  const items = normalizeCharacters(characters);
  novelAiCharactersDraft = items;
  el.novelAiCharacterList.innerHTML = "";
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "nai-empty-inline";
    empty.textContent = "還沒有角色 Prompt。";
    el.novelAiCharacterList.appendChild(empty);
    updateNovelAiDuplicateWarnings();
    return;
  }
  items.forEach((character, index) => {
    const card = document.createElement("section");
    card.className = "nai-character-card";
    card.dataset.characterId = character.id || `character_${index + 1}`;
    const { row, col } = positionCellFromXY(character.x, character.y);
    card.innerHTML = `
      <div class="nai-character-header">
        <label class="nai-switch"><input data-novelai-character-field="enabled" type="checkbox" /> 啟用</label>
        <input data-novelai-character-field="name" type="text" />
        <div>
          <button type="button" class="muted" data-novelai-character-action="up">↑</button>
          <button type="button" class="muted" data-novelai-character-action="down">↓</button>
          <button type="button" class="nai-danger-button" data-novelai-character-action="remove">刪除角色</button>
        </div>
      </div>
      <button type="button" class="nai-position-button" data-novelai-character-action="toggle-position">位置：${positionLabel(character.x, character.y)}</button>
      <div class="nai-position-grid" hidden></div>
      <div class="position-controls">
        <div class="position-pad" title="點選或拖曳設定角色位置"></div>
        <label>水平 X<input data-novelai-character-field="x" type="number" min="0" max="1" step="any" /></label>
        <label>垂直 Y<input data-novelai-character-field="y" type="number" min="0" max="1" step="any" /></label>
      </div>
      <label>Prompt<textarea rows="3" data-novelai-character-field="prompt"></textarea></label>
      <label>Undesired<textarea rows="2" data-novelai-character-field="negativePrompt"></textarea></label>
    `;
    const grid = card.querySelector(".nai-position-grid");
    for (let r = 1; r <= 5; r += 1) {
      for (let c = 1; c <= 5; c += 1) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = r === row && c === col ? "●" : "";
        button.title = positionLabel((c - 1) / 4, (r - 1) / 4);
        button.setAttribute("aria-label", button.title);
        button.dataset.novelaiCharacterAction = "select-position";
        button.dataset.row = String(r);
        button.dataset.col = String(c);
        button.classList.toggle("active", r === row && c === col);
        grid.appendChild(button);
      }
    }
    card.querySelector('[data-novelai-character-field="enabled"]').checked = character.enabled !== false;
    card.querySelector('[data-novelai-character-field="name"]').value = character.name || `Character ${index + 1}`;
    bindCharacterPosition(card, character);
    card.querySelector('[data-novelai-character-field="prompt"]').value = character.prompt || "";
    card.querySelector('[data-novelai-character-field="negativePrompt"]').value = character.negativePrompt || "";
    el.novelAiCharacterList.appendChild(card);
  });
  syncCharacterPositionMode();
  updateNovelAiDuplicateWarnings();
}

function collectFixedPromptSnippets() {
  return Array.from(el.novelAiFixedPromptList?.querySelectorAll(".nai-fixed-prompt-card") || [])
    .map((card, index) => normalizeFixedPromptSnippet({
      id: card.dataset.fixedPromptId || "",
      name: card.querySelector('[data-fixed-prompt-field="name"]')?.value || "",
      prompt: card.querySelector('[data-fixed-prompt-field="prompt"]')?.value || ""
    }, index));
}

function renderFixedPromptSnippets(snippets = novelAiFixedPromptSnippets) {
  const items = normalizeFixedPromptSnippets(snippets);
  novelAiFixedPromptSnippets = items;
  if (!el.novelAiFixedPromptList) {
    return;
  }
  el.novelAiFixedPromptList.innerHTML = "";
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "nai-empty-inline";
    empty.textContent = "還沒有 Fixed Prompt 片段。";
    el.novelAiFixedPromptList.appendChild(empty);
    updateNovelAiDuplicateWarnings();
    return;
  }
  items.forEach((snippet, index) => {
    const card = document.createElement("section");
    card.className = "nai-fixed-prompt-card";
    card.dataset.fixedPromptId = snippet.id || `fixed_${index + 1}`;
    card.innerHTML = `
      <div class="nai-random-prompt-header">
        <button type="button" class="secondary" data-fixed-prompt-action="insert"></button>
        <button type="button" class="nai-danger-button" data-fixed-prompt-action="remove">刪除</button>
      </div>
      <label>名字<input type="text" data-fixed-prompt-field="name" /></label>
      <label>Prompt<textarea rows="3" data-fixed-prompt-field="prompt" placeholder="black dress, white ribbon"></textarea></label>
    `;
    card.querySelector('[data-fixed-prompt-action="insert"]').textContent = snippet.name || `固定片段 ${index + 1}`;
    card.querySelector('[data-fixed-prompt-field="name"]').value = snippet.name || "";
    card.querySelector('[data-fixed-prompt-field="prompt"]').value = snippet.prompt || "";
    el.novelAiFixedPromptList.appendChild(card);
  });
  updateNovelAiDuplicateWarnings();
}

// Reuse a parsed pool while editing unrelated controls.
const parsedCards = new WeakMap();
function collectRandomPromptSnippets() {
  return Array.from(el.novelAiRandomPromptList?.querySelectorAll(".nai-random-prompt-card") || [])
    .map((card, index) => {
      if (parsedCards.has(card)) return parsedCards.get(card);
      const rule = normalizeRandomPromptSnippet({
        id: card.dataset.randomPromptId || "",
        name: card.querySelector('[data-random-prompt-field="name"]')?.value || "",
        randomText: card.querySelector('[data-random-prompt-field="randomText"]')?.value || "",
        min: card.querySelector('[data-random-prompt-field="min"]')?.value || 0,
        max: card.querySelector('[data-random-prompt-field="max"]')?.value || 0,
        squareEnabled: card.querySelector('[data-random-prompt-field="squareEnabled"]')?.checked === true,
        squareMax: card.querySelector('[data-random-prompt-field="squareMax"]')?.value || 0,
        curlyEnabled: card.querySelector('[data-random-prompt-field="curlyEnabled"]')?.checked === true,
        curlyMax: card.querySelector('[data-random-prompt-field="curlyMax"]')?.value || 0,
        weightEnabled: card.querySelector('[data-random-prompt-field="weightEnabled"]')?.checked === true,
        weightMin: card.querySelector('[data-random-prompt-field="weightMin"]')?.value || 0,
        weightMax: card.querySelector('[data-random-prompt-field="weightMax"]')?.value || 0,
        weightBias: card.querySelector('[data-random-prompt-field="weightBias"]')?.value || 0
      }, index);
      parsedCards.set(card, rule);
      return rule;
    });
}

function syncRandomPromptWeightBiasControl(card) {
  const minInput = card?.querySelector?.('[data-random-prompt-field="weightMin"]');
  const maxInput = card?.querySelector?.('[data-random-prompt-field="weightMax"]');
  const biasInput = card?.querySelector?.('[data-random-prompt-field="weightBias"]');
  const biasValue = card?.querySelector?.("[data-random-prompt-bias-value]");
  if (!biasInput) {
    return;
  }
  const min = clampNumberValue(minInput?.value, 0, 0, 5);
  const max = clampNumberValue(maxInput?.value, min, 0, 5);
  const low = Math.min(min, max);
  const high = Math.max(min, max);
  const fallback = Number.isFinite(Number(biasInput.value)) ? Number(biasInput.value) : (low + high) / 2;
  const value = clampNumberValue(fallback, (low + high) / 2, low, high);
  biasInput.min = String(low);
  biasInput.max = String(high);
  biasInput.step = "0.1";
  biasInput.value = formatPromptWeight(value);
  if (biasValue) {
    biasValue.textContent = formatPromptWeight(value);
  }
}

function syncRandomPromptWeightControls(card) {
  if (!card) {
    return;
  }
  [
    ["squareEnabled", "squareMax"],
    ["curlyEnabled", "curlyMax"],
    ["weightEnabled", "weightMin"],
    ["weightEnabled", "weightMax"],
    ["weightEnabled", "weightBias"]
  ].forEach(([toggleField, inputField]) => {
    const toggle = card.querySelector(`[data-random-prompt-field="${toggleField}"]`);
    const input = card.querySelector(`[data-random-prompt-field="${inputField}"]`);
    if (input) {
      input.disabled = toggle?.checked !== true;
    }
  });
  syncRandomPromptWeightBiasControl(card);
}

function renderRandomPromptSnippets(snippets = novelAiRandomPromptSnippets) {
  const items = normalizeRandomPromptSnippets(snippets);
  novelAiRandomPromptSnippets = items;
  if (!el.novelAiRandomPromptList) {
    return;
  }
  el.novelAiRandomPromptList.innerHTML = "";
  if (!items.length) {
    syncPoolCounts([]);
    const empty = document.createElement("p");
    empty.className = "nai-empty-inline";
    empty.textContent = "還沒有 Random Prompt 片段。";
    el.novelAiRandomPromptList.appendChild(empty);
    updateNovelAiDuplicateWarnings();
    return;
  }
  items.forEach((snippet, index) => {
    const card = document.createElement("section");
    card.className = "nai-random-prompt-card";
    card.dataset.randomPromptId = snippet.id || `random_${index + 1}`;
    card.innerHTML = `
      <div class="nai-random-prompt-header">
        <button type="button" class="rule-name" data-random-prompt-action="insert"></button>
        <span class="badge" data-pool-count></span>
        <span data-pool-state></span>
        <button type="button" class="icon-btn" data-random-prompt-action="import" title="從 TXT 追加項目" aria-label="從 TXT 追加項目">${icon("upload")}</button>
        <input type="file" accept=".txt,text/plain" hidden data-pool-file />
        <button type="button" class="icon-btn" data-random-prompt-action="edit" title="片段名稱與提示詞強度" aria-label="編輯片段">${icon("tune")}</button>
      </div>
      <div class="nai-random-prompt-entry">
        <textarea rows="4" spellcheck="false" data-random-prompt-field="randomText" aria-label="抽選項目" placeholder="每行一項，可直接貼上清單"></textarea>
      </div>
      <div class="draw-row">
        <span>每次抽選</span>
        <input type="number" min="0" step="1" data-random-prompt-field="min" aria-label="抽選最少" />
        <span>至</span>
        <input type="number" min="0" step="1" data-random-prompt-field="max" aria-label="抽選最多" />
        <button type="button" data-random-prompt-action="try">${icon("dice")}試抽</button>
      </div>
      <output hidden class="trial"></output>
      <div class="rule-options" hidden>
        <label>片段名稱<input type="text" data-random-prompt-field="name" /></label>
        <p class="hint">下列設定只調整送到 NovelAI 的提示詞強度。抽中機率請在「權重管理」調整。</p>
        <div class="nai-random-prompt-grid">
        <label class="nai-switch nai-random-weight-toggle"><input type="checkbox" data-random-prompt-field="squareEnabled" /> 啟用 []</label>
        <label>[] max<input type="number" min="0" max="12" step="1" data-random-prompt-field="squareMax" /></label>
        <label class="nai-switch nai-random-weight-toggle"><input type="checkbox" data-random-prompt-field="curlyEnabled" /> 啟用 {}</label>
        <label>{} max<input type="number" min="0" max="12" step="1" data-random-prompt-field="curlyMax" /></label>
        <label class="nai-switch nai-random-weight-toggle"><input type="checkbox" data-random-prompt-field="weightEnabled" /> 啟用數值權重</label>
        <label>數值權重最少<input type="number" min="0" max="5" step="0.1" data-random-prompt-field="weightMin" /></label>
        <label>數值權重最多<input type="number" min="0" max="5" step="0.1" data-random-prompt-field="weightMax" /></label>
        <label class="nai-random-bias-row">數值權重偏向 <b data-random-prompt-bias-value>0.0</b><input type="range" min="0" max="5" step="0.1" data-random-prompt-field="weightBias" /></label>
        </div>
        <button type="button" class="nai-danger-button" data-random-prompt-action="remove">刪除片段</button>
      </div>
    `;
    card.querySelector('[data-random-prompt-action="insert"]').textContent = snippet.name || `片段 ${index + 1}`;
    card.querySelector('[data-random-prompt-field="name"]').value = snippet.name || "";
    card.querySelector('[data-random-prompt-field="randomText"]').value = snippet.randomText || "";
    card.querySelector('[data-random-prompt-field="min"]').value = snippet.min;
    card.querySelector('[data-random-prompt-field="max"]').value = snippet.max;
    card.querySelector('[data-random-prompt-field="squareEnabled"]').checked = snippet.squareEnabled === true;
    card.querySelector('[data-random-prompt-field="squareMax"]').value = snippet.squareMax;
    card.querySelector('[data-random-prompt-field="curlyEnabled"]').checked = snippet.curlyEnabled === true;
    card.querySelector('[data-random-prompt-field="curlyMax"]').value = snippet.curlyMax;
    card.querySelector('[data-random-prompt-field="weightEnabled"]').checked = snippet.weightEnabled === true;
    card.querySelector('[data-random-prompt-field="weightMin"]').value = snippet.weightMin;
    card.querySelector('[data-random-prompt-field="weightMax"]').value = snippet.weightMax;
    card.querySelector('[data-random-prompt-field="weightBias"]').value = snippet.weightBias;
    syncRandomPromptWeightControls(card);
    el.novelAiRandomPromptList.appendChild(card);
  });
  syncPoolCounts(items);
  updateNovelAiDuplicateWarnings();
}

function insertTextAtCursor(textarea, text = "") {
  if (!textarea) return;
  if (textarea === el.novelAiPrompt) showPromptTab(false);
  const start = Number.isFinite(textarea.selectionStart) ? textarea.selectionStart : textarea.value.length;
  const end = Number.isFinite(textarea.selectionEnd) ? textarea.selectionEnd : textarea.value.length;
  textarea.value = `${textarea.value.slice(0, start)}${text}${textarea.value.slice(end)}`;
  const nextCursor = start + text.length;
  textarea.focus();
  textarea.setSelectionRange(nextCursor, nextCursor);
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}

function renderBaseImagePreview(dataUrl = "") {
  const value = ensureImageDataUrl(dataUrl);
  el.novelAiBaseImage.value = value;
  if (value) byId("img2img").open = true;
  el.novelAiBaseImagePreview.innerHTML = "";
  el.novelAiBaseImagePreview.classList.toggle("has-image", Boolean(value));
  if (!value) {
    el.novelAiBaseImagePreview.textContent = "點擊選擇圖片，或直接拖到頁面任何位置";
    return;
  }
  const img = document.createElement("img");
  img.src = value;
  img.alt = "Image2Image";
  el.novelAiBaseImagePreview.appendChild(img);
  const removeButton = document.createElement("button");
  removeButton.type = "button";
  removeButton.className = "nai-base-image-remove";
  removeButton.dataset.baseImageRemove = "true";
  removeButton.setAttribute("aria-label", "移除 Image2Image 圖片");
  removeButton.textContent = "移除";
  el.novelAiBaseImagePreview.appendChild(removeButton);
}

function clearBaseImagePreview() {
  renderBaseImagePreview("");
  renderCostPreview();
  saveSettingsDraft({ includeReferenceImages: true });
}

function referenceRangeHtml(field, label, value, options = {}) {
  const min = options.min ?? 0;
  const max = options.max ?? 1;
  const normalizedValue = clampFiniteNumber(value, options.defaultValue ?? 0, min, max);
  return `
    <label class="nai-reference-range">
      <span>${label}</span>
      <input data-reference-field="${field}" type="range" min="${min}" max="${max}" step="0.01" value="${normalizedValue.toFixed(2)}" />
      <input class="nai-reference-number" data-reference-field="${field}" type="number" min="${min}" max="${max}" step="0.01" value="${normalizedValue.toFixed(2)}" />
    </label>
  `;
}

function syncRangeInputVisual(input) {
  if (!input || input.type !== "range") {
    return;
  }
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const value = clampFiniteNumber(input.value, min, min, max);
  const progress = max > min ? ((value - min) / (max - min)) * 100 : 0;
  input.style.setProperty("--range-progress", `${Math.max(0, Math.min(100, progress))}%`);
}

function syncReferenceFieldControls(sourceInput, value) {
  const field = sourceInput?.dataset?.referenceField || "";
  const row = sourceInput?.closest?.(".nai-reference-range");
  if (!field || !row) {
    return;
  }
  row.querySelectorAll(`[data-reference-field="${field}"]`).forEach((input) => {
    input.value = Number(value).toFixed(2);
    syncRangeInputVisual(input);
  });
}

function renderReferenceList(container, images = [], emptyText = "拖入圖片加入。", type = "vibe") {
  container.innerHTML = "";
  if (!images.length) {
    const empty = document.createElement("p");
    empty.className = "nai-empty-inline";
    empty.textContent = emptyText;
    container.appendChild(empty);
    return;
  }
  images.forEach((item) => {
    const card = document.createElement("article");
    card.className = "nai-reference-item";
    card.dataset.imageId = item.id;
    const v5 = type === "precise" && isNovelAiV5Model(activeModel());
    const controls = type === "vibe"
      ? [
        referenceRangeHtml("strength", "Reference Strength", item.strength, { min: -1, max: 1, defaultValue: 0.6 }),
        referenceRangeHtml("informationExtracted", "Information Extracted", item.informationExtracted, { min: 0, max: 1, defaultValue: 1 })
      ].join("")
      : v5 ? `
        <select data-reference-kind aria-label="參考類型">
          <option value="both">角色與風格</option><option value="character">角色</option>
          <option value="style">風格</option><option value="outfit">服裝</option>
        </select>
        <label class="nai-switch"><input type="checkbox" data-same-outfit />偏好相同服裝</label>
        ${referenceRangeHtml("strength", "強度", item.strength, { min: 0, max: 5, defaultValue: 1 })}
      ` : [
        referenceRangeHtml("strength", "Strength", item.strength, { min: -1, max: 1, defaultValue: 1 }),
        referenceRangeHtml("fidelity", "Fidelity", item.fidelity, { min: -1, max: 1, defaultValue: 1 })
      ].join("");
    card.innerHTML = `
      <img alt="" />
      <label class="nai-switch"><input type="checkbox" data-reference-action="toggle" /> 啟用</label>
      <span></span>
      <button type="button" class="nai-danger-button" data-reference-action="remove">刪除圖片</button>
      <div class="nai-reference-controls">${controls}</div>
    `;
    card.querySelector("img").src = item.image;
    card.querySelector("span").textContent = item.name || "Reference";
    if (v5) {
      card.querySelector("[data-reference-kind]").value = item.referenceType || "both";
      const outfit = card.querySelector("[data-same-outfit]");
      outfit.checked = item.sameOutfit !== false;
      outfit.parentElement.hidden = ["style", "outfit"].includes(item.referenceType);
    } else if (type === "precise" && item.referenceType === "outfit") {
      card.querySelector("span").textContent = "服裝參考僅限 V5，暫停使用";
    }
    card.querySelector("input").checked = item.enabled !== false;
    container.appendChild(card);
  });
}

function renderAllReferences() {
  renderReferenceList(el.novelAiVibeList, novelAiVibeImages, "拖入圖片後選擇 Vibe Transfer。", "vibe");
  if (novelAiPreciseImages.length) {
    renderReferenceList(el.novelAiPreciseList, novelAiPreciseImages, "", "precise");
  } else {
    el.novelAiPreciseList.innerHTML = '<button type="button" class="drop-button">' + icon("upload") + '點選或拖入參考圖</button>';
    el.novelAiPreciseList.firstChild.onclick = () => byId("preciseFiles").click();
  }
  updateRangeValues();
}

function getSelectedSizePreset() {
  return el.novelAiSizePreset?.value || "custom";
}

function setSelectedSizePreset(value = "custom") {
  if (el.novelAiSizePreset) {
    el.novelAiSizePreset.value = value;
  }
}

function updateSizePresetFromDimensions() {
  const width = numberValue(el.novelAiWidth, 832, { integer: true });
  const height = numberValue(el.novelAiHeight, 1216, { integer: true });
  const match = Object.entries(SIZE_PRESETS).find(([, size]) => size.width === width && size.height === height);
  setSelectedSizePreset(match?.[0] || "custom");
}

function applySizePreset(value = getSelectedSizePreset()) {
  const preset = SIZE_PRESETS[value];
  if (!preset) {
    return;
  }
  el.novelAiWidth.value = preset.width;
  el.novelAiHeight.value = preset.height;
}

function activeImageCount(images = []) {
  return images.filter((item) => item.enabled !== false && item.image).length;
}

function randomIntInclusive(min, max) {
  const low = Math.ceil(Math.min(min, max));
  const high = Math.floor(Math.max(min, max));
  return low + Math.floor(Math.random() * (high - low + 1));
}

function randomNumberInRange(min, max) {
  const low = Math.min(min, max);
  const high = Math.max(min, max);
  return low + Math.random() * (high - low);
}

function randomBiasedNumberInRange(min, max, bias) {
  const low = Math.min(min, max);
  const high = Math.max(min, max);
  if (high <= low) {
    return low;
  }
  const center = clampNumberValue(bias, (low + high) / 2, low, high);
  const focusedLow = Math.max(low, center - 1);
  const focusedHigh = Math.min(high, center + 1);
  const useFullRange = Math.random() < 0.18 || focusedHigh <= focusedLow;
  return useFullRange ? randomNumberInRange(low, high) : randomNumberInRange(focusedLow, focusedHigh);
}

function formatPromptWeight(value) {
  return (Math.round(Number(value || 0) * 10) / 10).toFixed(1);
}

function protectNumericWeightPromptToken(value = "") {
  const text = String(value || "");
  return /\d$/u.test(text) ? `${text} ` : text;
}

function splitPromptChain(text = "", options = {}) {
  const preserveTrailingSpace = options.preserveTrailingSpace === true;
  return String(text || "")
    .split(/[，,]/u)
    .map((item) => preserveTrailingSpace ? trimPromptItemStart(item) : item.trim())
    .filter((item) => item.trim());
}

function applyRandomPromptWeightToToken(text = "", snippet = {}) {
  // Some NovelAI tags intentionally keep a trailing space, e.g. "year2025 ",
  // to avoid becoming part of the closing "::" in numeric weights.
  let output = trimPromptItemStart(text);
  if (!output.trim()) {
    return "";
  }
  const squareMax = clampIntegerValue(snippet.squareMax, 0, 0, 12);
  const curlyMax = clampIntegerValue(snippet.curlyMax, 0, 0, 12);
  const weightMin = clampNumberValue(snippet.weightMin, 0, 0, 5);
  const weightMax = clampNumberValue(snippet.weightMax, weightMin, 0, 5);
  const weightBias = clampNumberValue(snippet.weightBias, (weightMin + weightMax) / 2, Math.min(weightMin, weightMax), Math.max(weightMin, weightMax));
  const weightTypes = [
    ...(snippet.squareEnabled === true && squareMax > 0 ? ["square"] : []),
    ...(snippet.curlyEnabled === true && curlyMax > 0 ? ["curly"] : []),
    ...(snippet.weightEnabled === true && Math.max(weightMin, weightMax) > 0 ? ["numeric"] : [])
  ];
  if (!weightTypes.length) {
    return output;
  }
  const weightType = weightTypes[randomIntInclusive(0, weightTypes.length - 1)];
  if (weightType === "square") {
    const squareCount = randomIntInclusive(1, squareMax);
    output = `${"[".repeat(squareCount)}${output}${"]".repeat(squareCount)}`;
  }
  if (weightType === "curly") {
    const curlyCount = randomIntInclusive(1, curlyMax);
    output = `${"{".repeat(curlyCount)}${output}${"}".repeat(curlyCount)}`;
  }
  if (weightType === "numeric") {
    output = `${formatPromptWeight(randomBiasedNumberInRange(weightMin, weightMax, weightBias))}::${protectNumericWeightPromptToken(output)}::`;
  }
  return output;
}

function applyRandomPromptWeight(text = "", snippet = {}) {
  return splitPromptChain(text, { preserveTrailingSpace: true })
    .map((item) => applyRandomPromptWeightToToken(item, snippet))
    .join(",");
}

function cleanExpandedPrompt(prompt = "") {
  return String(prompt || "")
    .replace(/\r?\n+/gu, ",")
    .replace(/[，,]\s*[，,]+/gu, ",")
    .replace(/\s*[,，]\s*/gu, ",")
    .replace(/^,+|,+$/gu, "")
    .trim();
}

function normalizePromptDuplicateKey(value = "") {
  return String(value || "")
    .replace(/\s+/gu, " ")
    .toLowerCase()
    .trim();
}

function promptDuplicateFieldSelector() {
  return "#novelAiPrompt, #novelAiNegativePrompt, " +
    "[data-fixed-prompt-field=\"prompt\"], [data-random-prompt-field=\"randomText\"], " +
    "[data-novelai-character-field=\"prompt\"], [data-novelai-character-field=\"negativePrompt\"]";
}

function promptDuplicateSeparator(field) {
  return field?.matches?.("[data-random-prompt-field=\"randomText\"]") ? "line" : "comma";
}

function getPromptSegments(value = "", separator = "comma") {
  const text = String(value || "");
  const regex = separator === "line" ? /\r\n|\r|\n/gu : /[，,]/gu;
  const segments = [];
  let start = 0;
  let match;
  const pushSegment = (from, to) => {
    const raw = text.slice(from, to);
    const leadingLength = raw.match(/^\s*/u)?.[0]?.length || 0;
    const trailingLength = raw.match(/\s*$/u)?.[0]?.length || 0;
    const segmentStart = from + leadingLength;
    const segmentEnd = Math.max(segmentStart, to - trailingLength);
    const term = text.slice(segmentStart, segmentEnd);
    if (term) {
      segments.push({ term, start: segmentStart, end: segmentEnd });
    }
  };
  while ((match = regex.exec(text))) {
    pushSegment(start, match.index);
    start = match.index + match[0].length;
  }
  pushSegment(start, text.length);
  return segments;
}

function findDuplicatePromptSegments(field) {
  const entries = new Map();
  const segments = getPromptSegments(field?.value || "", promptDuplicateSeparator(field));
  segments.forEach((segment) => {
    const term = segment.term;
    const key = normalizePromptDuplicateKey(term);
    if (!key) {
      return;
    }
    const entry = entries.get(key) || [];
    entry.push(segment);
    entries.set(key, entry);
  });
  return Array.from(entries.values())
    .filter((items) => items.length > 1)
    .flat()
    .sort((left, right) => left.start - right.start);
}

function isPromptDuplicateField(target) {
  return Boolean(target?.matches?.(promptDuplicateFieldSelector()));
}

function getPromptDuplicateFields() {
  const dynamicFields = document.querySelectorAll(
    "[data-fixed-prompt-field=\"prompt\"], [data-random-prompt-field=\"randomText\"], " +
    "[data-novelai-character-field=\"prompt\"], [data-novelai-character-field=\"negativePrompt\"]"
  );
  return [el.novelAiPrompt, el.novelAiNegativePrompt, ...dynamicFields].filter(Boolean);
}

function ensurePromptHighlightLayer(field) {
  if (!field) {
    return null;
  }
  if (field.nextElementSibling?.classList?.contains("nai-duplicate-warning")) {
    field.nextElementSibling.remove();
  }
  let wrap = field.parentElement?.classList?.contains("nai-prompt-highlight-wrap") ? field.parentElement : null;
  if (!wrap) {
    wrap = document.createElement("span");
    wrap.className = "nai-prompt-highlight-wrap";
    field.insertAdjacentElement("beforebegin", wrap);
    wrap.appendChild(field);
  }
  let layer = wrap.querySelector(":scope > .nai-prompt-highlight");
  if (!layer) {
    layer = document.createElement("span");
    layer.className = "nai-prompt-highlight";
    layer.setAttribute("aria-hidden", "true");
    wrap.insertBefore(layer, field);
    field.addEventListener("scroll", () => syncPromptHighlightScroll(field));
  }
  return layer;
}

function syncPromptHighlightLayout(field, layer) {
  const style = window.getComputedStyle(field);
  [
    "borderTopWidth",
    "borderRightWidth",
    "borderBottomWidth",
    "borderLeftWidth",
    "fontFamily",
    "fontSize",
    "fontStyle",
    "fontWeight",
    "letterSpacing",
    "lineHeight",
    "paddingTop",
    "paddingRight",
    "paddingBottom",
    "paddingLeft",
    "textAlign",
    "textIndent",
    "textTransform",
    "wordSpacing"
  ].forEach((name) => {
    layer.style[name] = style[name];
  });
}

function syncPromptHighlightScroll(field) {
  const layer = field?.parentElement?.querySelector?.(":scope > .nai-prompt-highlight");
  if (!layer) {
    return;
  }
  layer.scrollTop = field.scrollTop;
  layer.scrollLeft = field.scrollLeft;
}

function promptHighlightHtml(value = "", duplicateSegments = []) {
  const text = String(value || "");
  let cursor = 0;
  let html = "";
  duplicateSegments.forEach((segment) => {
    html += escapeHtml(text.slice(cursor, segment.start));
    html += `<mark class="nai-duplicate-token">${escapeHtml(text.slice(segment.start, segment.end))}</mark>`;
    cursor = segment.end;
  });
  html += escapeHtml(text.slice(cursor));
  return html || " ";
}

function updatePromptDuplicateHighlight(field) {
  if (!field) {
    return;
  }
  if (field.dataset.randomPromptField === "randomText" && field.value.length > 100000) {
    const layer = field.parentElement.querySelector(".nai-prompt-highlight");
    if (layer) layer.textContent = "";
    field.classList.remove("has-duplicate-prompts");
    return;
  }
  const duplicates = findDuplicatePromptSegments(field);
  const layer = ensurePromptHighlightLayer(field);
  syncPromptHighlightLayout(field, layer);
  layer.innerHTML = promptHighlightHtml(field.value || "", duplicates);
  syncPromptHighlightScroll(field);
  field.classList.toggle("has-duplicate-prompts", duplicates.length > 0);
}

function updateNovelAiDuplicateWarnings(target = null) {
  if (target && !isPromptDuplicateField(target)) return;
  if (isPromptDuplicateField(target)) {
    updatePromptDuplicateHighlight(target);
    return;
  }
  getPromptDuplicateFields().forEach(updatePromptDuplicateHighlight);
}

function promptSnippetPlaceholder(name = "") {
  return `||${String(name || "").trim()}||`;
}

function makePromptSnippetMap(snippets = []) {
  return new Map(snippets.filter((snippet) => snippet.name).map((snippet) => [snippet.name, snippet]));
}

function expandRandomPromptSnippet(snippet = {}, placeholder = "", preferredChance = 0.2) {
  const randomItems = normalizePromptItemList(snippet.randomItems);
  const min = Math.min(randomItems.length, clampIntegerValue(snippet.min, 0, 0, randomItems.length));
  const max = Math.min(randomItems.length, clampIntegerValue(snippet.max, min, 0, randomItems.length));
  const count = randomItems.length > 0 ? randomIntInclusive(Math.min(min, max), Math.max(min, max)) : 0;
  const selected = weightedSample(randomItems, count, snippet.name, feedback.totals, Math.random, preferredChance);
  const weightedSelected = selected.map((item) => applyRandomPromptWeight(item, snippet));
  const result = cleanExpandedPrompt(weightedSelected.filter(Boolean).join(","));
  return {
    name: snippet.name,
    placeholder,
    selected,
    weightedSelected,
    result
  };
}

function expandPromptTemplate(promptTemplate = "", fixedSnippets = [], randomSnippets = [], preferredChance = 0.2) {
  const template = String(promptTemplate || "").trim();
  const normalizedFixedSnippets = normalizeFixedPromptSnippets(fixedSnippets);
  const normalizedRandomSnippets = normalizeRandomPromptSnippets(randomSnippets);
  const fixedMap = makePromptSnippetMap(normalizedFixedSnippets);
  const randomMap = makePromptSnippetMap(normalizedRandomSnippets);
  const fixedExpansions = [];
  const randomExpansions = [];
  const expandModernPlaceholder = (placeholder, rawName) => {
    const name = String(rawName || "").trim();
    const fixedSnippet = fixedMap.get(name);
    const randomSnippet = randomMap.get(name);
    if (fixedSnippet && randomSnippet) {
      throw new Error(`Prompt 片段名字重複：${name}，Fixed Prompt 和 Random Prompt 請不要同名。`);
    }
    if (fixedSnippet) {
      const result = cleanExpandedPrompt(fixedSnippet.prompt || "");
      fixedExpansions.push({ name, placeholder, result });
      return result;
    }
    if (randomSnippet) {
      const expansion = expandRandomPromptSnippet(randomSnippet, placeholder, preferredChance);
      randomExpansions.push(expansion);
      return expansion.result;
    }
    throw new Error(`Prompt 找不到片段：${name}`);
  };
  let expanded = template.replace(/\|\|\s*([^|]+?)\s*\|\|/gu, expandModernPlaceholder);

  // Legacy support: old Random Prompt placeholders used {{name}}. Only expand
  // them when the name matches a Random Prompt snippet, otherwise leave NovelAI
  // weight syntax untouched.
  expanded = expanded.replace(/\{\{\s*([^}]+?)\s*\}\}/gu, (placeholder, rawName) => {
    const name = String(rawName || "").trim();
    const snippet = randomMap.get(name);
    if (!snippet) {
      return placeholder;
    }
    const expansion = expandRandomPromptSnippet(snippet, placeholder, preferredChance);
    randomExpansions.push(expansion);
    return expansion.result;
  });
  const finalPrompt = cleanExpandedPrompt(expanded);
  return {
    promptTemplate: template,
    finalPrompt,
    fixedPrompt: {
      promptTemplate: template,
      finalPrompt,
      snippets: normalizedFixedSnippets,
      expansions: fixedExpansions
    },
    randomPrompt: {
      promptTemplate: template,
      finalPrompt,
      snippets: compactRandomRules(normalizedRandomSnippets),
      expansions: randomExpansions
    }
  };
}

function getFormSettings() {
  const seedValue = String(el.novelAiSeed?.value || "").trim();
  const fixedPromptSnippets = collectFixedPromptSnippets();
  const randomPromptSnippets = collectRandomPromptSnippets();
  return {
    model: activeModel(),
    preferLiked: Number(el.preferLiked.value),
    prompt: String(el.novelAiPrompt?.value || "").trim(),
    promptTemplate: String(el.novelAiPrompt?.value || "").trim(),
    fixedPromptSnippets,
    randomPromptSnippets,
    negativePrompt: String(el.novelAiNegativePrompt?.value || "").trim(),
    width: numberValue(el.novelAiWidth, 832, { integer: true, min: 64, max: 2048 }),
    height: numberValue(el.novelAiHeight, 1216, { integer: true, min: 64, max: 2048 }),
    steps: numberValue(el.novelAiSteps, 28, { integer: true, min: 1, max: 50 }),
    // A loop makes a separate request and a fresh draw for every image.
    samples: 1,
    scale: numberValue(el.novelAiScale, 6, { min: 0, max: 20 }),
    varietyPlus: el.novelAiVarietyPlus?.checked !== false,
    cfgRescale: numberValue(el.novelAiCfgRescale, 0, { min: 0, max: 1 }),
    seed: seedValue ? numberValue(el.novelAiSeed, -1, { integer: true, min: -1 }) : -1,
    sampler: el.novelAiSampler?.value || "k_euler_ancestral",
    noiseSchedule: el.novelAiNoiseSchedule?.value || "karras",
    loopCount: numberValue(el.novelAiLoopCount, 1, { integer: true, min: 0, max: 9999 }),
    characterPositionMode: el.novelAiAutoCharacterPosition?.checked === false ? "manual" : "auto",
    sizePreset: getSelectedSizePreset(),
    qualityToggle: el.quality.value !== "none",
    qualityPresetId: el.quality.value,
    ucPresetId: el.uc.value,
    transparentBackground: el.transparent.checked,
    baseImage: String(el.novelAiBaseImage?.value || "").trim(),
    strength: numberValue(el.novelAiStrength, 0.7, { min: 0, max: 1 }),
    noise: numberValue(el.novelAiNoise, 0, { min: 0, max: 1 }),
    characters: collectCharacters(),
    vibeTransfer: {
      enabled: true,
      images: normalizeImageItems(novelAiVibeImages, "nai_vibe", {
        strength: 0.6,
        informationExtracted: 1,
        strengthMin: -1,
        strengthMax: 1
      })
    },
    preciseReference: {
      enabled: true,
      images: normalizeImageItems(novelAiPreciseImages, "nai_precise", {
        strength: 1,
        fidelity: 1,
        strengthMin: -1,
        strengthMax: 5,
        fidelityMin: -1,
        fidelityMax: 1
      })
    }
  };
}

function getGenerationSettings() {
  const settings = getFormSettings();
  const expansion = expandPromptTemplate(settings.promptTemplate || settings.prompt, settings.fixedPromptSnippets, settings.randomPromptSnippets, settings.preferLiked / 100);
  return {
    ...settings,
    prompt: expansion.finalPrompt,
    promptTemplate: expansion.promptTemplate,
    fixedPrompt: expansion.fixedPrompt,
    randomPrompt: expansion.randomPrompt
  };
}

function setFormSettings(settings = {}, options = {}) {
  const normalized = normalizeSettings(settings);
  const medium = normalized.model === V5_MEDIUM;
  setSelectValue(el.novelAiModel, medium ? V5_FULL : normalized.model);
  el.effort.value = medium ? "medium" : "high";
  el.preferLiked.value = normalized.preferLiked;
  el.quality.value = normalized.qualityPresetId;
  el.uc.value = normalized.ucPresetId;
  el.transparent.checked = normalized.transparentBackground;
  el.novelAiPrompt.value = normalized.promptTemplate || normalized.prompt;
  el.novelAiNegativePrompt.value = normalized.negativePromptTemplate;
  el.novelAiWidth.value = Math.round(normalized.width || 832);
  el.novelAiHeight.value = Math.round(normalized.height || 1216);
  updateSizePresetFromDimensions();
  el.novelAiSteps.value = Math.round(normalized.steps || 28);
  el.novelAiScale.value = normalized.scale ?? 6;
  if (el.novelAiVarietyPlus) {
    el.novelAiVarietyPlus.checked = normalized.varietyPlus !== false;
  }
  el.novelAiCfgRescale.value = normalized.cfgRescale ?? 0;
  el.novelAiSeed.value = normalized.seed >= 0 ? Math.floor(normalized.seed) : "";
  setSelectValue(el.novelAiSampler, normalized.sampler);
  setSelectValue(el.novelAiNoiseSchedule, normalized.noiseSchedule);
  syncNovelAiModelCapabilities({ restorePrevious: false });
  if (el.novelAiLoopCount) {
    el.novelAiLoopCount.value = String(normalized.loopCount ?? 1);
  }
  if (el.novelAiAutoCharacterPosition) {
    el.novelAiAutoCharacterPosition.checked = normalized.characterPositionMode !== "manual";
  }
  el.novelAiStrength.value = normalized.strength ?? 0.7;
  el.novelAiNoise.value = normalized.noise ?? 0;
  if (options.includeReferenceImages) {
    novelAiVibeImages = normalizeImageItems(normalized.vibeTransfer.images, "nai_vibe", {
      strength: 0.6,
      informationExtracted: 1,
      strengthMin: -1,
      strengthMax: 1
    });
    novelAiPreciseImages = normalizeImageItems(normalized.preciseReference.images, "nai_precise", {
      strength: 1,
      fidelity: 1,
      strengthMin: -1,
      strengthMax: 5,
      fidelityMin: -1,
      fidelityMax: 1
    });
  }
  if (options.includeBaseImage && normalized.baseImage) {
    renderBaseImagePreview(normalized.baseImage);
  } else if (options.clearBaseImage) {
    renderBaseImagePreview("");
  }
  const incomingFixedSnippets = normalizeFixedPromptSnippets(normalized.fixedPromptSnippets);
  if (incomingFixedSnippets.length > 0 || options.replaceFixedPromptSnippets) {
    novelAiFixedPromptSnippets = incomingFixedSnippets;
  }
  renderFixedPromptSnippets(novelAiFixedPromptSnippets);
  const incomingRandomSnippets = normalized.randomPromptSnippets;
  if (incomingRandomSnippets.length > 0 || options.replaceRandomPromptSnippets) {
    novelAiRandomPromptSnippets = incomingRandomSnippets;
  }
  renderRandomPromptSnippets(novelAiRandomPromptSnippets);
  renderCharacters(normalized.characters);
  renderAllReferences();
  updateRangeValues();
  renderCostPreview();
  updateNovelAiDuplicateWarnings();
  if (options.save !== false) {
    saveSettingsDraft({
      includeReferenceImages: options.includeReferenceImages === true || options.includeBaseImage === true
    });
  }
}

function loadSettingsDraft() {
  return safeParseJson(window.localStorage?.getItem(NOVELAI_SETTINGS_STORAGE_KEY) || "{}");
}

function hasSettingsDraft(settings = {}) {
  return Boolean(settings && typeof settings === "object" && !Array.isArray(settings) && Object.keys(settings).length > 0);
}

function saveSettingsDraft(options = {}) {
  const settings = getFormSettings();
  novelAiRandomPromptSnippets = settings.randomPromptSnippets;
  if (settings.model === V5_MEDIUM) {
    settings.steps = Number(el.novelAiSteps.dataset.highValue || 23);
    settings.sampler = el.novelAiSampler.dataset.highValue || "k_euler_ancestral";
    settings.cfgRescale = Number(el.novelAiCfgRescale.dataset.highValue || 0);
  }
  byId("fixedCount").textContent = settings.fixedPromptSnippets.length;
  byId("characterCount").textContent = settings.characters.length;
  if (options.includeReferenceImages === true) {
    void saveReferenceImageDraft(settings).catch((error) => {
      console.warn("NovelAI 參考圖片草稿保存失敗。", error);
    });
  }
  try {
    settings.baseImage = "";
    settings.vibeTransfer.images = [];
    settings.preciseReference.images = [];
    settings.fixedPromptSnippets = normalizeFixedPromptSnippets(settings.fixedPromptSnippets);
    const rules = settings.randomPromptSnippets;
    delete settings.randomPromptSnippets;
    window.localStorage.setItem(NOVELAI_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    saveFixedPromptSnippets(settings.fixedPromptSnippets);
    saveRandomPromptSnippets(rules);
  } catch {
    showToast("本機空間不足，草稿未完整儲存。請匯出預設備份。", "error");
  }
}

async function loadNovelAiDefaults() {
  const localDefaults = safeParseJson(window.localStorage?.getItem(NOVELAI_LOCAL_DEFAULTS_STORAGE_KEY) || "{}");
  if (localDefaults?.settings && typeof localDefaults.settings === "object") {
    return localDefaults;
  }
  try {
    const response = await fetch("./defaults/novelai-defaults.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`預設讀取失敗(${response.status})`);
    }
    const payload = await response.json();
    return payload && typeof payload === "object"
      ? payload
      : { enabled: false, settings: {} };
  } catch {
    return { enabled: false, settings: {} };
  }
}

function sanitizeNovelAiDefaultSettings(settings = getFormSettings()) {
  const cleaned = safeParseJson(JSON.stringify(settings || {}));
  cleaned.baseImage = "";
  if (cleaned.vibeTransfer && typeof cleaned.vibeTransfer === "object") {
    cleaned.vibeTransfer.images = [];
  }
  if (cleaned.preciseReference && typeof cleaned.preciseReference === "object") {
    cleaned.preciseReference.images = [];
  }
  cleaned.fixedPromptSnippets = normalizeFixedPromptSnippets(cleaned.fixedPromptSnippets);
  cleaned.randomPromptSnippets = compactRandomRules(normalizeRandomPromptSnippets(cleaned.randomPromptSnippets));
  return cleaned;
}

function buildNovelAiDefaultsPayload(settings = getFormSettings()) {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    settings: sanitizeNovelAiDefaultSettings(settings)
  };
}

function persistNovelAiDefaultsPayload(payload = {}) {
  if (!payload?.settings || typeof payload.settings !== "object") {
    throw new Error("預設 JSON 缺少 settings。");
  }
  const normalized = buildNovelAiDefaultsPayload(payload.settings);
  window.localStorage?.setItem(NOVELAI_LOCAL_DEFAULTS_STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

async function saveNovelAiDefaults() {
  if (!el.novelAiSaveDefaultsBtn) {
    return;
  }
  const originalText = el.novelAiSaveDefaultsBtn.textContent;
  el.novelAiSaveDefaultsBtn.disabled = true;
  el.novelAiSaveDefaultsBtn.textContent = "保存中...";
  try {
    persistNovelAiDefaultsPayload(buildNovelAiDefaultsPayload(getFormSettings()));
    showToast("已將目前 NovelAI 內容保存成本機預設。");
  } catch (error) {
    showToast(error.message || "NovelAI 預設保存失敗。", "error");
  } finally {
    el.novelAiSaveDefaultsBtn.disabled = false;
    el.novelAiSaveDefaultsBtn.textContent = originalText;
  }
}

async function applyNovelAiDefaults() {
  try {
    const defaults = await loadNovelAiDefaults();
    const settings = defaults?.settings && typeof defaults.settings === "object" ? defaults.settings : {};
    if (!hasSettingsDraft(settings)) {
      showToast("目前沒有可套用的 NovelAI 預設。", "error");
      return;
    }
    setFormSettings(settings, {
      save: true,
      clearBaseImage: true,
      replaceFixedPromptSnippets: true,
      replaceRandomPromptSnippets: true
    });
    showToast("已套用 NovelAI 預設。");
  } catch (error) {
    showToast(error.message || "NovelAI 預設套用失敗。", "error");
  }
}

async function downloadNovelAiDefaults() {
  try {
    const localDefaults = safeParseJson(window.localStorage?.getItem(NOVELAI_LOCAL_DEFAULTS_STORAGE_KEY) || "{}");
    const payload = localDefaults?.settings
      ? buildNovelAiDefaultsPayload(localDefaults.settings)
      : buildNovelAiDefaultsPayload(getFormSettings());
    const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: "application/json" });
    triggerBlobDownload(blob, "novelai-defaults.json");
    showToast("已下載預設 JSON。");
  } catch (error) {
    showToast(error.message || "預設下載失敗。", "error");
  }
}

async function injectNovelAiDefaultsFromFile(file) {
  if (!file) {
    return;
  }
  try {
    const parsed = JSON.parse(await file.text());
    const payload = parsed?.settings ? parsed : { version: 1, settings: parsed };
    const saved = persistNovelAiDefaultsPayload(payload);
    setFormSettings(saved.settings, {
      save: true,
      clearBaseImage: true,
      replaceFixedPromptSnippets: true,
      replaceRandomPromptSnippets: true
    });
    showToast("已注入並啟用本機預設。");
  } catch (error) {
    showToast(error.message || "預設 JSON 注入失敗。", "error");
  } finally {
    if (el.novelAiDefaultsFile) {
      el.novelAiDefaultsFile.value = "";
    }
  }
}

function estimateAnlas(settings = getFormSettings()) {
  const normalMegapixels = (832 * 1216) / (1024 * 1024);
  const megapixels = Math.max(0.05, (Number(settings.width || 832) * Number(settings.height || 1216)) / (1024 * 1024));
  const stepFactor = Math.max(0.15, Number(settings.steps || 28) / 28);
  const modelFactor = 1;
  const baseImageFactor = settings.baseImage ? 1.15 : 1;
  const sampleCount = Math.max(1, Number(settings.samples || 1));
  const vibeCount = !isNovelAiV5Model(settings.model) && settings.vibeTransfer.enabled ? activeImageCount(settings.vibeTransfer.images) : 0;
  const preciseCount = settings.preciseReference.enabled ? activeImageCount(settings.preciseReference.images) : 0;
  const extraVibe = vibeCount > 4 ? (vibeCount - 4) * 2 : 0;
  const extraPrecise = preciseCount * 5;
  return Math.max(1, Math.ceil((20 * (megapixels / normalMegapixels) * stepFactor * modelFactor * baseImageFactor + extraVibe + extraPrecise) * sampleCount));
}

function renderCostPreview() {
  const settings = getFormSettings();
  const estimate = estimateAnlas(settings);
  const remaining = Number(novelAiStatusPayload?.remainingAnlas);
  const remainingText = Number.isFinite(remaining) ? `｜目前剩餘 ${remaining} Anlas` : "";
  el.novelAiCostPreview.textContent = `約 ${estimate} Anlas`;
  el.novelAiCostPreview.title = `預估消耗：約 ${estimate} Anlas${remainingText}。實際以 NovelAI 扣除為準。`;
  updateStudioSummary(settings);
}

function renderGenerationControls(state = "idle") {
  if (!el.novelAiGenerateBtn || !el.novelAiLoopGenerateBtn) {
    return;
  }
  if (state === "idle") {
    el.novelAiGenerateBtn.title = "";
    byId("progressLabel").hidden = true;
  }
  const singleRunning = state === "single";
  const loopRunning = state === "loop";
  el.novelAiGenerateBtn.disabled = singleRunning || loopRunning;
  el.novelAiLoopGenerateBtn.disabled = singleRunning;
  el.novelAiGenerateLabel.textContent = singleRunning ? "生成中…" : "生成圖片";
  el.novelAiLoopGenerateLabel.textContent = loopRunning ? "停止" : "開始";
  byId("quickGenerate").disabled = singleRunning;
  byId("quickGenerate").querySelector("span").textContent = loopRunning ? "停止" : el.novelAiGenerateLabel.textContent;
}

function updateStudioSummary(settings = getFormSettings()) {
  byId("summarySteps").textContent = settings.steps;
  byId("summaryScale").textContent = settings.scale;
  byId("seedRandomIcon").hidden = settings.seed >= 0;
  byId("seedNumber").textContent = settings.seed < 0 ? "" : settings.seed;
  byId("summarySampler").textContent = el.novelAiSampler.selectedOptions[0]?.textContent || settings.sampler;
  byId("summaryRescale").textContent = settings.model === V5_MEDIUM ? "—" : settings.cfgRescale;
  el.novelAiCharacterList.style.setProperty("--ratio", settings.width / settings.height);
  el.novelAiModelDescription.textContent = NOVELAI_MODEL_DESCRIPTIONS[el.novelAiModel.value] || "自訂 NovelAI 圖像模型。";
  const references = settings.preciseReference.images.filter(image =>
    image.enabled && (isNovelAiV5Model(settings.model) || image.referenceType !== "outfit"));
  byId("referenceCount").textContent = references.length ? "精準參考 · " + references.length : "精準參考";
  for (const button of document.querySelectorAll("[data-size]")) {
    button.setAttribute("aria-pressed", String(settings.sizePreset === button.dataset.size));
  }
  for (const slider of document.querySelectorAll("[data-linked]")) {
    const field = byId(slider.dataset.linked);
    slider.max = field.max;
    slider.value = field.value;
    slider.disabled = field.disabled;
    syncRangeInputVisual(slider);
  }
  byId("fixedCount").textContent = settings.fixedPromptSnippets.length;
  byId("characterCount").textContent = settings.characters.length;
  byId("likedPercent").textContent = settings.preferLiked + "%";
  syncPoolCounts(settings.randomPromptSnippets);
  el.novelAiStageSize.textContent = `${settings.width} × ${settings.height}`;
  if (!el.novelAiGenerateBtn.disabled && !activeGenerationLoop) {
    renderGenerationControls("idle");
  }
}

function updateRangeValues() {
  document.querySelectorAll("[data-range-value-for]").forEach((node) => {
    const input = document.getElementById(node.dataset.rangeValueFor);
    node.textContent = Number(input?.value || 0).toFixed(2);
  });
  document.querySelectorAll('input[type="range"]').forEach((input) => syncRangeInputVisual(input));
}

function formatStatus(payload = novelAiStatusPayload) {
  return payload?.configured ? "Token 已設定" : "Token 未設定";
}

async function refreshStatus() {
  novelAiStatusPayload = {
    configured: Boolean(getStoredNovelAiToken()),
    ok: Boolean(getStoredNovelAiToken())
  };
  el.novelAiStatus.textContent = formatStatus(novelAiStatusPayload);
  el.novelAiStatus.classList.toggle("is-token-ready", novelAiStatusPayload.configured);
  el.novelAiStatus.classList.toggle("is-token-missing", !novelAiStatusPayload.configured);
  el.novelAiStatus.title = novelAiStatusPayload.configured
    ? "Token 已保存於目前瀏覽器。純靜態版不讀取 Anlas 餘額。"
    : "請先輸入 NovelAI Persistent API Token。";
  renderCostPreview();
}

function dataUrlToBlob(dataUrl = "") {
  const match = String(dataUrl || "").match(/^data:([^;]+);base64,(.+)$/u);
  if (!match) {
    throw new Error("圖片資料格式不正確。");
  }
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: match[1] || "application/octet-stream" });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("圖片讀取失敗。"));
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(blob);
  });
}

function loadImageFromDataUrl(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("此圖片格式無法在瀏覽器轉換，請改用 PNG、JPG 或 WebP。"));
    img.src = dataUrl;
  });
}

async function convertImageDataUrlToPng(dataUrl) {
  const image = await loadImageFromDataUrl(dataUrl);
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  if (!width || !height) {
    throw new Error("圖片尺寸讀取失敗。");
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("瀏覽器無法轉換圖片。");
  }
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL("image/png");
}

async function normalizeImageForNovelAi(file) {
  const dataUrl = ensureUploadImageDataUrl(await blobToDataUrl(file), file);
  if (/^data:image\/(?:png|jpe?g);base64,/iu.test(dataUrl)) {
    return dataUrl;
  }
  return convertImageDataUrlToPng(dataUrl);
}

async function readImageFileAsDataUrl(file, options = {}) {
  if (!isImageFile(file)) {
    throw new Error("請選擇圖片檔案。");
  }
  if (options.normalizeForNovelAi) {
    return normalizeImageForNovelAi(file);
  }
  return blobToDataUrl(file);
}

async function getItemDataUrl(item = {}) {
  if (item.dataUrl) {
    return item.dataUrl;
  }
  if (item.imageBlob instanceof Blob) {
    return blobToDataUrl(item.imageBlob);
  }
  if (!item.imageUrl) {
    throw new Error("找不到圖片資料。");
  }
  const response = await fetch(item.imageUrl);
  if (!response.ok) {
    throw new Error(`圖片讀取失敗(${response.status})。`);
  }
  return blobToDataUrl(await response.blob());
}

async function getItemBlob(item = {}) {
  if (item.imageBlob instanceof Blob) {
    return item.imageBlob;
  }
  if (item.dataUrl) {
    return dataUrlToBlob(item.dataUrl);
  }
  if (!item.imageUrl) {
    throw new Error("找不到圖片資料。");
  }
  const response = await fetch(item.imageUrl);
  if (!response.ok) {
    throw new Error(`圖片讀取失敗(${response.status})。`);
  }
  return response.blob();
}

function idbRequest(requestObject) {
  return new Promise((resolve, reject) => {
    requestObject.onsuccess = () => resolve(requestObject.result);
    requestObject.onerror = () => reject(requestObject.error || new Error("IndexedDB 操作失敗。"));
  });
}

function idbTransactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("IndexedDB 寫入失敗。"));
    transaction.onabort = () => reject(transaction.error || new Error("IndexedDB 操作已取消。"));
  });
}

function openNovelAiDb() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("瀏覽器不支援 NovelAI 本地資料庫。"));
      return;
    }
    const requestObject = window.indexedDB.open(NOVELAI_HISTORY_DB_NAME, NOVELAI_DB_VERSION);
    requestObject.onupgradeneeded = () => {
      const db = requestObject.result;
      [NOVELAI_HISTORY_STORE, NOVELAI_FAVORITES_STORE].forEach((storeName) => {
        const store = db.objectStoreNames.contains(storeName)
          ? requestObject.transaction.objectStore(storeName)
          : db.createObjectStore(storeName, { keyPath: "id" });
        if (!store.indexNames.contains("createdAt")) {
          store.createIndex("createdAt", "createdAt", { unique: false });
        }
      });
      if (!db.objectStoreNames.contains(FEEDBACK_STORE)) db.createObjectStore(FEEDBACK_STORE);
      if (!db.objectStoreNames.contains(NOVELAI_REFERENCE_DRAFT_STORE)) {
        db.createObjectStore(NOVELAI_REFERENCE_DRAFT_STORE, { keyPath: "id" });
      }
    };
    requestObject.onsuccess = () => resolve(requestObject.result);
    requestObject.onerror = () => reject(requestObject.error || new Error("NovelAI 本地資料庫開啟失敗。"));
  });
}

function createReferenceImageDraft(settings = {}) {
  return {
    id: NOVELAI_REFERENCE_DRAFT_ID,
    baseImage: String(settings.baseImage || "").trim(),
    vibeTransfer: {
      images: normalizeImageItems(settings.vibeTransfer?.images, "nai_vibe", {
        strength: 0.6,
        informationExtracted: 1,
        strengthMin: -1,
        strengthMax: 1
      })
    },
    preciseReference: {
      images: normalizeImageItems(settings.preciseReference?.images, "nai_precise", {
        strength: 1,
        fidelity: 1,
        strengthMin: -1,
        strengthMax: 5,
        fidelityMin: -1,
        fidelityMax: 1
      })
    },
    updatedAt: new Date().toISOString()
  };
}

async function saveReferenceImageDraft(settings = {}) {
  const draft = createReferenceImageDraft(settings);
  const db = await openNovelAiDb();
  try {
    const transaction = db.transaction(NOVELAI_REFERENCE_DRAFT_STORE, "readwrite");
    transaction.objectStore(NOVELAI_REFERENCE_DRAFT_STORE).put(draft);
    await idbTransactionDone(transaction);
  } finally {
    db.close();
  }
}

async function loadReferenceImageDraft() {
  const db = await openNovelAiDb();
  try {
    const store = db.transaction(NOVELAI_REFERENCE_DRAFT_STORE, "readonly")
      .objectStore(NOVELAI_REFERENCE_DRAFT_STORE);
    return await idbRequest(store.get(NOVELAI_REFERENCE_DRAFT_ID));
  } finally {
    db.close();
  }
}

async function listHistoryPage(page = 1, pageSize = NOVELAI_HISTORY_PAGE_SIZE, storeName = NOVELAI_HISTORY_STORE) {
  const db = await openNovelAiDb();
  try {
    const countStore = db.transaction(storeName, "readonly").objectStore(storeName);
    const total = await idbRequest(countStore.count());
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(totalPages, Math.max(1, Math.floor(Number(page) || 1)));
    const offset = (currentPage - 1) * pageSize;
    const transaction = db.transaction(storeName, "readonly");
    const store = transaction.objectStore(storeName);
    const source = store.index("createdAt");
    const items = await new Promise((resolve, reject) => {
      const results = [];
      let advanced = offset === 0;
      const requestObject = source.openCursor(null, "prev");
      requestObject.onsuccess = () => {
        const cursor = requestObject.result;
        if (!cursor || results.length >= pageSize) {
          resolve(results);
          return;
        }
        if (!advanced) {
          advanced = true;
          cursor.advance(offset);
          return;
        }
        results.push(cursor.value);
        cursor.continue();
      };
      requestObject.onerror = () => reject(requestObject.error || new Error("本地歷史讀取失敗。"));
    });
    return { items, total, totalPages, page: currentPage };
  } finally {
    db.close();
  }
}

function normalizeAlbumItem(item = {}) {
  return {
    ...item,
    metadata: item.metadata && typeof item.metadata === "object" ? item.metadata : {},
    imageUrl: String(item.imageUrl || "").trim(),
    isFavorite: true
  };
}

async function listAlbumPage(page = 1, pageSize = NOVELAI_HISTORY_PAGE_SIZE) {
  const result = await listHistoryPage(page, pageSize, NOVELAI_FAVORITES_STORE);
  return {
    ...result,
    items: result.items.map(normalizeAlbumItem)
  };
}

function canvasToBlob(canvas, type = "image/webp", quality = 0.82) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function createHistoryThumbnailBlob(imageBlob) {
  if (!(imageBlob instanceof Blob) || typeof createImageBitmap !== "function") {
    return null;
  }
  let bitmap = null;
  try {
    bitmap = await createImageBitmap(imageBlob);
    const scale = Math.min(1, NOVELAI_HISTORY_THUMBNAIL_SIZE / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) {
      return null;
    }
    context.drawImage(bitmap, 0, 0, width, height);
    // This canvas is at most 192 px. Don't gate the history write on an idle toBlob callback.
    return dataUrlToBlob(canvas.toDataURL("image/webp", 0.82));
  } catch {
    return null;
  } finally {
    bitmap?.close?.();
  }
}

async function prepareHistoryItemForStorage(item = {}) {
  const stored = { ...item };
  if (!(stored.imageBlob instanceof Blob) && stored.dataUrl) {
    const imageBlob = dataUrlToBlob(stored.dataUrl);
    if (imageBlob) {
      stored.imageBlob = imageBlob;
      delete stored.dataUrl;
    }
  }
  if (stored.imageBlob instanceof Blob && !(stored.thumbnailBlob instanceof Blob)) {
    stored.thumbnailBlob = await createHistoryThumbnailBlob(stored.imageBlob);
  }
  return stored;
}

async function saveHistoryItems(items = [], storeName = NOVELAI_HISTORY_STORE) {
  if (!items.length) {
    return;
  }
  const storedItems = [];
  for (const item of items) {
    storedItems.push(await prepareHistoryItemForStorage(item));
  }
  const db = await openNovelAiDb();
  try {
    const transaction = db.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    storedItems.forEach((item) => store.put(item));
    await idbTransactionDone(transaction);
  } finally {
    db.close();
  }
}

async function deleteHistoryItem(id = "", storeName = NOVELAI_HISTORY_STORE) {
  const db = await openNovelAiDb();
  try {
    const transaction = db.transaction([storeName, FEEDBACK_STORE], "readwrite");
    transaction.objectStore(storeName).delete(id);
    transaction.objectStore(FEEDBACK_STORE).delete("vote:" + id);
    await idbTransactionDone(transaction);
  } finally {
    db.close();
  }
}

async function moveLocalImage(item = {}, fromStore, toStore, isFavorite) {
  const stored = await prepareHistoryItemForStorage({
    ...item,
    imageUrl: "",
    isFavorite
  });
  const db = await openNovelAiDb();
  try {
    const transaction = db.transaction([fromStore, toStore], "readwrite");
    transaction.objectStore(toStore).put(stored);
    transaction.objectStore(fromStore).delete(stored.id);
    await idbTransactionDone(transaction);
    return stored;
  } finally {
    db.close();
  }
}

async function clearHistoryItems() {
  const db = await openNovelAiDb();
  try {
    const transaction = db.transaction([NOVELAI_HISTORY_STORE, FEEDBACK_STORE], "readwrite");
    const history = transaction.objectStore(NOVELAI_HISTORY_STORE);
    const votes = transaction.objectStore(FEEDBACK_STORE);
    const ids = await idbRequest(history.getAllKeys());
    for (const id of ids) votes.delete("vote:" + id);
    history.clear();
    await idbTransactionDone(transaction);
  } finally {
    db.close();
  }
}

function renderEmpty(container, text = "尚未有圖片。") {
  container.innerHTML = "";
  const empty = document.createElement("div");
  empty.className = "novelai-empty-card";
  empty.textContent = text;
  container.appendChild(empty);
}

function itemSettings(item = {}) {
  return item.metadata?.settings || item.settings || item.metadata || {};
}

function itemRequest(item = {}) {
  return item.metadata?.request || item.request || {};
}

function itemPrompt(item = {}) {
  return String(itemSettings(item).prompt || item.prompt || "").trim();
}

function formatPromptExpansionLines(expansions = []) {
  return (Array.isArray(expansions) ? expansions : [])
    .map((item) => {
      const name = String(item?.name || item?.placeholder || "").trim();
      const result = String(item?.result || "").trim();
      const picked = normalizePromptItemList(item?.weightedSelected || item?.selected || "", { preserveTrailingSpace: true }).join(", ");
      const details = picked || result;
      return [name ? `- ${name}` : "-", details ? `  ${details}` : ""].filter(Boolean).join("\n");
    })
    .filter(Boolean);
}

function formatImageContent(item = {}) {
  const settings = itemSettings(item);
  const request = itemRequest(item);
  const prompt = settings.prompt || itemPrompt(item) || "";
  const promptTemplate = settings.promptTemplate || "";
  const negativePrompt = settings.negativePrompt || settings.uc || "";
  const lines = [
    "【Prompt】",
    prompt || "（空白）"
  ];
  if (promptTemplate && promptTemplate !== prompt) {
    lines.push("", "【Prompt Template】", promptTemplate);
  }
  if (negativePrompt) {
    lines.push("", "【Undesired Content】", negativePrompt);
  }
  const settingSummary = [
    `模型: ${settings.model || request.model || "N/A"}`,
    `尺寸: ${settings.width || "?"} x ${settings.height || "?"}`,
    `Seed: ${settings.seed ?? "N/A"}`,
    `Steps: ${settings.steps ?? "N/A"}`,
    `Guidance: ${settings.scale ?? "N/A"}`,
    `Sampler: ${settings.sampler || "N/A"}`,
    `Noise Schedule: ${settings.noiseSchedule || "N/A"}`
  ];
  lines.push("", "【設定】", ...settingSummary);
  const characters = (settings.characters || []).filter((character) => character?.enabled !== false && (character.prompt || character.negativePrompt));
  if (characters.length) {
    lines.push("", "【Character Prompts】");
    characters.forEach((character, index) => {
      lines.push(
        `#${index + 1} ${character.name || "Character"}`,
        character.prompt ? `Prompt: ${character.prompt}` : "",
        character.negativePrompt ? `Undesired: ${character.negativePrompt}` : ""
      );
    });
  }
  const fixedLines = formatPromptExpansionLines(settings.fixedPrompt?.expansions);
  if (fixedLines.length) {
    lines.push("", "【Fixed Prompt 展開】", ...fixedLines);
  }
  const randomLines = formatPromptExpansionLines(settings.randomPrompt?.expansions);
  if (randomLines.length) {
    lines.push("", "【Random Prompt 抽選】", ...randomLines);
  }
  return lines.join("\n").replace(/\n{3,}/gu, "\n\n").trim();
}

function openImageContentDialog(item = {}) {
  if (!el.novelAiContentDialog || !el.novelAiContentText) {
    showToast(formatImageContent(item));
    return;
  }
  byId("contentTitle").textContent = "圖片內容";
  el.novelAiContentText.value = formatImageContent(item);
  if (typeof el.novelAiContentDialog.showModal === "function") {
    el.novelAiContentDialog.showModal();
  } else {
    el.novelAiContentDialog.setAttribute("open", "open");
  }
}

function openImageViewerDialog(item = {}) {
  releaseImageViewerResource();
  const imageSource = createItemImageSource(item);
  const imageSrc = imageSource.src;
  if (!imageSrc) {
    showToast("沒有可檢視的圖片。", "error");
    return;
  }
  if (!el.novelAiImageViewerDialog || !el.novelAiImageViewerImage) {
    window.open(imageSrc, "_blank", "noopener,noreferrer");
    return;
  }
  novelAiImageViewerObjectUrl = imageSource.objectUrl;
  const title = itemPrompt(item) || item.fileName || "NovelAI Image";
  el.novelAiImageViewerImage.src = imageSrc;
  el.novelAiImageViewerImage.alt = title;
  resetImageViewerTransform();
  if (el.novelAiImageViewerTitle) {
    el.novelAiImageViewerTitle.textContent = truncateText(title, 80);
  }
  if (typeof el.novelAiImageViewerDialog.showModal === "function") {
    el.novelAiImageViewerDialog.showModal();
  } else {
    el.novelAiImageViewerDialog.setAttribute("open", "open");
  }
}

function makeActionButton(text, className, handler) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  button.addEventListener("click", handler);
  return button;
}

function renderMainImage(item = null) {
  releaseMainImageResource();
  selectedImage = item;
  novelAiSelectedHistoryId = item?.id || "";
  updateActiveHistoryItem();
  byId("previewControls").hidden = !item;
  byId("imageTools").hidden = !item;
  feedback.select(item?.id, item ? itemSettings(item).randomPrompt?.expansions : []);
  const actions = byId("imageActions");
  actions.replaceChildren();
  if (!item) {
    renderEmpty(el.novelAiOutputGrid, "生成圖片，或從歷史與收藏中選取圖片");
    return;
  }
  const preview = document.createElement("div");
  preview.className = "novelai-image-preview";
  const img = document.createElement("img");
  const source = createItemImageSource(item);
  novelAiMainImageObjectUrl = source.objectUrl;
  img.src = source.src;
  img.alt = itemPrompt(item) || "NovelAI 圖片";
  img.title = "點擊放大檢視";
  img.onclick = () => openImageViewerDialog(item);
  preview.appendChild(img);
  el.novelAiOutputGrid.replaceChildren(preview);
  zoomStage(1);
  const favoriteAction = makeActionButton(
    item.isFavorite ? "取消收藏" : "收藏",
    "secondary nai-favorite-action",
    async () => {
      favoriteAction.disabled = true;
      const changed = item.isFavorite
        ? await unfavoriteImage(item)
        : await favoriteImage(item);
      if (!changed && favoriteAction.isConnected) {
        favoriteAction.disabled = false;
      }
    }
  );
  actions.append(
    makeActionButton("內容", "secondary nai-content-action", () => openImageContentDialog(item)),
    favoriteAction,
    makeActionButton("還原設定", "nai-restore-action", () => {
      applyMetadataToForm(item.metadata || item.settings || {});
      showToast("已把圖片設定還原到表單");
    }),
    makeActionButton("下載", "secondary", () => openDownloadDialog(item))
  );

}

function updateActiveHistoryItem(options = {}) {
  const { scroll = false } = options;
  let activeCard = null;
  el.novelAiHistoryGrid?.querySelectorAll?.(".nai-history-item").forEach((card) => {
    const active = Boolean(novelAiSelectedHistoryId) && card.dataset.historyId === novelAiSelectedHistoryId;
    card.classList.toggle("active", active);
    card.querySelector('[data-history-action="select"]')?.setAttribute("aria-current", active ? "true" : "false");
    if (active) {
      activeCard = card;
    }
  });
  if (scroll && activeCard) {
    activeCard.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }
}

function selectHistoryItem(item = null, options = {}) {
  if (!item) {
    return;
  }
  renderMainImage(item);
  updateActiveHistoryItem(options);
}

async function moveHistorySelection(direction = 1) {
  if (!novelAiHistoryItems.length || novelAiHistoryNavigationPending) {
    return;
  }
  const step = direction < 0 ? -1 : 1;
  const currentIndex = novelAiHistoryItems.findIndex((item) => item.id === novelAiSelectedHistoryId);
  if (currentIndex < 0) {
    selectHistoryItem(
      step > 0 ? novelAiHistoryItems[0] : novelAiHistoryItems[novelAiHistoryItems.length - 1],
      { scroll: true }
    );
    return;
  }

  const nextIndex = currentIndex + step;
  if (nextIndex >= 0 && nextIndex < novelAiHistoryItems.length) {
    selectHistoryItem(novelAiHistoryItems[nextIndex], { scroll: true });
    return;
  }

  const totalPages = Math.max(1, Math.ceil(novelAiHistoryTotal / NOVELAI_HISTORY_PAGE_SIZE));
  const nextPage = novelAiHistoryPage + step;
  if (nextPage < 1 || nextPage > totalPages) {
    return;
  }

  const navigationView = novelAiLibraryView;
  novelAiHistoryNavigationPending = true;
  try {
    novelAiHistoryPage = nextPage;
    await renderHistory();
    if (novelAiLibraryView !== navigationView || !novelAiHistoryItems.length) {
      return;
    }
    const nextItem = step > 0
      ? novelAiHistoryItems[0]
      : novelAiHistoryItems[novelAiHistoryItems.length - 1];
    selectHistoryItem(nextItem, { scroll: true });
  } finally {
    novelAiHistoryNavigationPending = false;
  }
}

function canUseHistoryKeyboard(event = {}) {
  if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key) || event.altKey || event.metaKey || event.ctrlKey) {
    return false;
  }
  if (document.querySelector("dialog[open]")) {
    return false;
  }
  const target = event.target;
  if (target?.closest?.("textarea, input, select, [contenteditable=\"true\"]")) {
    return false;
  }
  return novelAiHistoryItems.length > 0;
}

function onHistoryKeyboardNavigation(event) {
  if (!canUseHistoryKeyboard(event)) {
    return;
  }
  event.preventDefault();
  void moveHistorySelection(["ArrowUp", "ArrowLeft"].includes(event.key) ? -1 : 1);
}

function renderHistoryList(items = []) {
  novelAiHistoryItems = Array.isArray(items) ? items : [];
  releaseHistoryImageResources();
  el.novelAiHistoryGrid.innerHTML = "";
  if (!novelAiHistoryItems.length) {
    const empty = document.createElement("p");
    empty.className = "nai-empty-inline";
    empty.innerHTML = icon(novelAiLibraryView === "favorites" ? "heart" : "image") + (novelAiLibraryView === "favorites" ? "還沒有收藏圖片" : "生成的圖片會顯示在這裡");
    el.novelAiHistoryGrid.appendChild(empty);
    return;
  }
  novelAiHistoryItems.forEach((item) => {
    const card = document.createElement("article");
    card.className = "nai-history-item";
    card.dataset.historyId = item.id || "";
    card.innerHTML = `
      <button type="button" data-history-action="select"><img alt="" /></button>
      <div>
        <strong></strong>
        <span></span>
      </div>
      <button type="button" class="muted nai-history-item-action" data-history-action="remove"></button>
    `;
    const image = card.querySelector("img");
    const imageSource = createItemImageSource(item, { thumbnail: true });
    if (imageSource.objectUrl) {
      novelAiHistoryObjectUrls.push(imageSource.objectUrl);
    }
    image.src = imageSource.src;
    image.alt = item.fileName || "歷史圖片";
    image.loading = "lazy";
    image.decoding = "async";
    image.fetchPriority = "low";
    card.querySelector("strong").textContent = truncateText(itemPrompt(item) || item.fileName || "NovelAI Image", 36);
    card.querySelector("span").textContent = item.createdAt ? new Date(item.createdAt).toLocaleString("zh-Hant") : "";
    card.querySelector('[data-history-action="select"]').addEventListener("click", () => selectHistoryItem(item, { scroll: true }));
    const removeButton = card.querySelector('[data-history-action="remove"]');
    const isFavorite = novelAiLibraryView === "favorites";
    removeButton.textContent = isFavorite ? "取消" : "×";
    removeButton.setAttribute("aria-label", isFavorite ? "取消收藏" : "刪除歷史圖片");
    removeButton.title = isFavorite ? "取消收藏並移回歷史" : "刪除歷史圖片";
    removeButton.addEventListener("click", async () => {
      removeButton.disabled = true;
      if (isFavorite) {
        const changed = await unfavoriteImage(item);
        if (!changed && removeButton.isConnected) {
          removeButton.disabled = false;
        }
        return;
      }
      await deleteHistoryItem(item.id);
      if (novelAiSelectedHistoryId === item.id) {
        renderMainImage(null);
      }
      await renderHistory();
      showToast("已刪除本地歷史圖片");
    });
    el.novelAiHistoryGrid.appendChild(card);
  });
  updateActiveHistoryItem();
  feedback.markHistory(el.novelAiHistoryGrid);
}

function renderHistoryPagination() {
  const totalPages = Math.max(1, Math.ceil(novelAiHistoryTotal / NOVELAI_HISTORY_PAGE_SIZE));
  const showingFavorites = novelAiLibraryView === "favorites";
  el.novelAiHistoryTabBtn?.classList.toggle("active", !showingFavorites);
  el.novelAiHistoryTabBtn?.setAttribute("aria-selected", showingFavorites ? "false" : "true");
  el.novelAiFavoritesTabBtn?.classList.toggle("active", showingFavorites);
  el.novelAiFavoritesTabBtn?.setAttribute("aria-selected", showingFavorites ? "true" : "false");
  el.novelAiHistoryGrid?.setAttribute(
    "aria-labelledby",
    showingFavorites ? "novelAiFavoritesTabBtn" : "novelAiHistoryTabBtn"
  );
  if (el.novelAiHistoryPageInfo) {
    el.novelAiHistoryPageInfo.textContent = novelAiHistoryTotal
      ? `${novelAiHistoryPage} / ${totalPages} · ${novelAiHistoryTotal} 張`
      : "0 張";
  }
  if (el.novelAiHistoryPrevBtn) {
    el.novelAiHistoryPrevBtn.disabled = novelAiHistoryPage <= 1;
  }
  if (el.novelAiHistoryNextBtn) {
    el.novelAiHistoryNextBtn.disabled = novelAiHistoryPage >= totalPages;
  }
  if (el.novelAiClearHistoryBtn) {
    el.novelAiClearHistoryBtn.hidden = showingFavorites;
    el.novelAiClearHistoryBtn.disabled = showingFavorites || novelAiHistoryTotal === 0;
  }
}

async function renderHistory(options = {}) {
  const renderToken = ++novelAiHistoryRenderToken;
  renderHistoryPagination();
  try {
    const result = novelAiLibraryView === "favorites"
      ? await listAlbumPage(novelAiHistoryPage, NOVELAI_HISTORY_PAGE_SIZE, {
        reload: options.reloadAlbum === true
      })
      : await listHistoryPage(novelAiHistoryPage);
    if (renderToken !== novelAiHistoryRenderToken) {
      return;
    }
    novelAiHistoryPage = result.page;
    novelAiHistoryTotal = result.total;
    renderHistoryList(result.items);
    renderHistoryPagination();
  } catch (error) {
    if (renderToken !== novelAiHistoryRenderToken) {
      return;
    }
    novelAiHistoryTotal = 0;
    renderEmpty(
      el.novelAiHistoryGrid,
      error.message || (novelAiLibraryView === "favorites" ? "收藏讀取失敗。" : "本地歷史讀取失敗。")
    );
    renderHistoryPagination();
  }
}

async function setNovelAiLibraryView(view = "history") {
  if (!["history", "favorites"].includes(view)) {
    return;
  }
  novelAiLibraryView = view;
  novelAiHistoryPage = 1;
  renderHistoryPagination();
  await renderHistory();
  el.novelAiHistoryGrid?.scrollTo?.({ top: 0, left: 0 });
}

async function clearHistoryFromUi() {
  if (novelAiLibraryView !== "history" || !novelAiHistoryTotal) {
    return;
  }
  const confirmed = window.confirm("清空所有歷史圖片？收藏和抽選權重會保留，圖片刪除後無法復原。");
  if (!confirmed) {
    return;
  }
  el.novelAiClearHistoryBtn.disabled = true;
  try {
    await clearHistoryItems();
    if (!selectedImage?.isFavorite) { novelAiCurrentImages = []; renderMainImage(null); }
    novelAiHistoryPage = 1;
    novelAiHistoryTotal = 0;
    novelAiSelectedHistoryId = "";
    await renderHistory();
    showToast("已清空本地歷史圖片");
  } catch (error) {
    showToast(error.message || "本地歷史清空失敗。", "error");
  } finally {
    el.novelAiClearHistoryBtn.disabled = novelAiHistoryTotal === 0;
  }
}

let pngCrcTable = null;

function getPngCrcTable() {
  if (pngCrcTable) {
    return pngCrcTable;
  }
  pngCrcTable = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let crc = index;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
    pngCrcTable[index] = crc >>> 0;
  }
  return pngCrcTable;
}

function pngCrc32(bytes) {
  const table = getPngCrcTable();
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = table[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function concatBytes(parts = []) {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(length);
  let offset = 0;
  parts.forEach((part) => {
    output.set(part, offset);
    offset += part.length;
  });
  return output;
}

function asciiJsonText(value = "") {
  return String(value).replace(/[^\x20-\x7e]/g, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

function stringifyPngMetadataValue(value, ascii = false) {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return ascii ? asciiJsonText(text || "") : String(text || "");
}

function createPngChunk(type, data) {
  const typeBytes = new TextEncoder().encode(type);
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length, false);
  chunk.set(typeBytes, 4);
  chunk.set(data, 8);
  view.setUint32(8 + data.length, pngCrc32(concatBytes([typeBytes, data])), false);
  return chunk;
}

function normalizedPngKeyword(key = "") {
  return String(key || "").replace(/\0/g, "").slice(0, 79);
}

function createPngTextChunk(key, value) {
  const keyword = new TextEncoder().encode(normalizedPngKeyword(key));
  const text = new TextEncoder().encode(stringifyPngMetadataValue(value, true).replace(/\0/g, ""));
  return createPngChunk("tEXt", concatBytes([keyword, new Uint8Array([0]), text]));
}

function createPngInternationalTextChunk(key, value) {
  const keyword = new TextEncoder().encode(normalizedPngKeyword(key));
  const text = new TextEncoder().encode(stringifyPngMetadataValue(value));
  return createPngChunk("iTXt", concatBytes([keyword, new Uint8Array([0, 0, 0, 0, 0]), text]));
}

function findPngIendOffset(bytes) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!signature.every((value, index) => bytes[index] === value)) {
    return -1;
  }
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0;
    const type = readPngChunkType(bytes, offset + 4);
    if (type === "IEND") {
      return offset;
    }
    offset += 12 + length;
  }
  return -1;
}

function readPngTextEntry(type, data) {
  if (type === "tEXt") {
    return readPngTextChunk(data);
  }
  if (type === "iTXt") {
    return readPngInternationalTextChunk(data);
  }
  return null;
}

function parsePngChunks(bytes) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!signature.every((value, index) => bytes[index] === value)) {
    return [];
  }
  const chunks = [];
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0;
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > bytes.length) {
      break;
    }
    const type = readPngChunkType(bytes, offset + 4);
    const data = bytes.slice(dataStart, dataEnd);
    chunks.push({
      type,
      start: offset,
      end: dataEnd + 4,
      entry: readPngTextEntry(type, data)
    });
    offset = dataEnd + 4;
    if (type === "IEND") {
      break;
    }
  }
  return chunks;
}

function looksLikeNovelAiNativeComment(value = "") {
  const parsed = parseMetadataText(value);
  return Boolean(
    parsed && typeof parsed === "object" &&
    (parsed.signed_hash || parsed.request_type || parsed.v4_prompt || parsed.v4_negative_prompt)
  );
}

function cleanNativeNovelAiPngMetadata(bytes) {
  const chunks = parsePngChunks(bytes);
  const nativeCommentIndex = chunks.findIndex((chunk) => (
    chunk.entry?.key === "Comment" && looksLikeNovelAiNativeComment(chunk.entry.value)
  ));
  if (nativeCommentIndex < 0) {
    return null;
  }
  const seenStandardKeys = new Set();
  const output = [bytes.slice(0, 8)];
  chunks.forEach((chunk, index) => {
    const key = chunk.entry?.key || "";
    if (key === "NovelAIMetadata" || key === "TimeTavernNovelAIMetadata") {
      return;
    }
    if (NOVELAI_STANDARD_PNG_TEXT_KEYS.has(key)) {
      if (key === "Comment") {
        if (index !== nativeCommentIndex || seenStandardKeys.has(key)) {
          return;
        }
        seenStandardKeys.add(key);
      } else {
        if (seenStandardKeys.has(key)) {
          return;
        }
        seenStandardKeys.add(key);
      }
    }
    output.push(bytes.slice(chunk.start, chunk.end));
  });
  return concatBytes(output);
}

function stripPngTextMetadata(bytes) {
  const chunks = parsePngChunks(bytes);
  if (!chunks.length) {
    return bytes;
  }
  const output = [bytes.slice(0, 8)];
  chunks.forEach((chunk) => {
    if (chunk.type === "tEXt" || chunk.type === "iTXt" || chunk.type === "zTXt") {
      return;
    }
    output.push(bytes.slice(chunk.start, chunk.end));
  });
  return concatBytes(output);
}

const NOVELAI_STEALTH_SIGNATURES = new Set([
  "stealth_pnginfo",
  "stealth_pngcomp",
  "stealth_rgbinfo",
  "stealth_rgbcomp"
]);

const MAX_NOVELAI_STEALTH_BYTES = 16 * 1024 * 1024;

function createPngStealthBitReader(imageData, channels = []) {
  const width = Number(imageData?.width) || 0;
  const height = Number(imageData?.height) || 0;
  const pixels = imageData?.data;
  const availableBits = width * height * channels.length;
  let bitOffset = 0;

  function readBit() {
    if (!pixels || bitOffset >= availableBits) {
      return null;
    }
    const pixelIndex = Math.floor(bitOffset / channels.length);
    const channel = channels[bitOffset % channels.length];
    const x = Math.floor(pixelIndex / height);
    const y = pixelIndex % height;
    bitOffset += 1;
    return pixels[(y * width + x) * 4 + channel] & 1;
  }

  function readBytes(byteCount) {
    const output = new Uint8Array(byteCount);
    for (let byteIndex = 0; byteIndex < byteCount; byteIndex += 1) {
      for (let bitIndex = 0; bitIndex < 8; bitIndex += 1) {
        const bit = readBit();
        if (bit === null) {
          return null;
        }
        output[byteIndex] = (output[byteIndex] << 1) | bit;
      }
    }
    return output;
  }

  function readPayload(bitLength) {
    const output = new Uint8Array(Math.ceil(bitLength / 8));
    for (let bitIndex = 0; bitIndex < bitLength; bitIndex += 1) {
      const bit = readBit();
      if (bit === null) {
        return null;
      }
      output[Math.floor(bitIndex / 8)] |= bit << (7 - (bitIndex % 8));
    }
    return output;
  }

  return {
    availableBits,
    get bitOffset() {
      return bitOffset;
    },
    readBytes,
    readPayload
  };
}

function readPngStealthSignature(imageData, channels = []) {
  const signatureBytes = createPngStealthBitReader(imageData, channels).readBytes(15);
  return signatureBytes ? String.fromCharCode(...signatureBytes) : "";
}

function readPngStealthData(imageData, channels = []) {
  const reader = createPngStealthBitReader(imageData, channels);
  const signatureBytes = reader.readBytes(15);
  const signature = signatureBytes ? String.fromCharCode(...signatureBytes) : "";
  if (!NOVELAI_STEALTH_SIGNATURES.has(signature)) {
    return null;
  }
  const lengthBytes = reader.readBytes(4);
  if (!lengthBytes) {
    return null;
  }
  const bitLength = (
    (lengthBytes[0] << 24) |
    (lengthBytes[1] << 16) |
    (lengthBytes[2] << 8) |
    lengthBytes[3]
  ) >>> 0;
  if (
    bitLength <= 0 ||
    bitLength > MAX_NOVELAI_STEALTH_BYTES * 8 ||
    bitLength > reader.availableBits - reader.bitOffset
  ) {
    return null;
  }
  const payload = reader.readPayload(bitLength);
  return payload ? { signature, payload } : null;
}

function stripPngStealthImageData(imageData) {
  const alphaSignature = readPngStealthSignature(imageData, [3]);
  const rgbSignature = readPngStealthSignature(imageData, [0, 1, 2]);
  const channels = new Set();
  if (NOVELAI_STEALTH_SIGNATURES.has(alphaSignature) && alphaSignature.startsWith("stealth_png")) {
    channels.add(3);
  }
  if (NOVELAI_STEALTH_SIGNATURES.has(rgbSignature) && rgbSignature.startsWith("stealth_rgb")) {
    channels.add(0);
    channels.add(1);
    channels.add(2);
  }
  if (!channels.size) {
    return false;
  }
  for (let pixelOffset = 0; pixelOffset < imageData.data.length; pixelOffset += 4) {
    channels.forEach((channel) => {
      imageData.data[pixelOffset + channel] |= 1;
    });
  }
  return true;
}

async function decodePngBlobImageData(blob, maxPixels = Infinity) {
  if (typeof createImageBitmap !== "function") {
    return null;
  }
  let bitmap;
  try {
    bitmap = await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  } catch {
    bitmap = await createImageBitmap(blob);
  }
  try {
    if (bitmap.width * bitmap.height > maxPixels) {
      throw new Error("圖片超過 4000 萬像素，請先縮小圖片。");
    }
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) {
      throw new Error("瀏覽器無法讀取圖片像素資料。");
    }
    context.drawImage(bitmap, 0, 0);
    return { canvas, context, imageData: context.getImageData(0, 0, canvas.width, canvas.height) };
  } finally {
    bitmap?.close?.();
  }
}

async function stripPngStealthMetadata(blob) {
  const decoded = await decodePngBlobImageData(blob);
  if (!decoded || !stripPngStealthImageData(decoded.imageData)) {
    return blob;
  }
  decoded.context.putImageData(decoded.imageData, 0, 0);
  const cleanedBlob = await canvasToBlob(decoded.canvas, "image/png");
  if (!cleanedBlob) {
    throw new Error("瀏覽器無法輸出已清除資料的圖片。");
  }
  return cleanedBlob;
}

async function readPngStealthMetadataText(blob) {
  const decoded = await decodePngBlobImageData(blob);
  if (!decoded) {
    return "";
  }
  const encoded = readPngStealthData(decoded.imageData, [3]) || readPngStealthData(decoded.imageData, [0, 1, 2]);
  if (!encoded) {
    return "";
  }
  const payload = encoded.signature.endsWith("comp") ? gunzipSync(encoded.payload) : encoded.payload;
  return new TextDecoder().decode(payload);
}

function buildNovelAiCompatibleComment(item = {}) {
  const existingMetadata = item.metadata && typeof item.metadata === "object" ? item.metadata : {};
  const settings = normalizeSettings(existingMetadata.settings || item.settings || existingMetadata);
  const request = existingMetadata.request || item.request || {};
  const parameters = request.parameters && typeof request.parameters === "object" ? request.parameters : {};
  return {
    prompt: settings.prompt || "",
    model: settings.model,
    tag_hint_qt: parameters.tag_hint_qt,
    tag_hint_uc_preset: parameters.tag_hint_uc_preset,
    negative_prompt_template: settings.negativePromptTemplate,
    tag_hint_transparent_background: parameters.tag_hint_transparent_background,
    prompt_template: settings.promptTemplate || "",
    steps: settings.steps,
    height: settings.height,
    width: settings.width,
    scale: settings.scale,
    uncond_scale: parameters.uncond_scale ?? 0,
    cfg_rescale: settings.cfgRescale,
    seed: settings.seed,
    n_samples: settings.samples,
    noise_schedule: settings.noiseSchedule,
    legacy_v3_extend: parameters.legacy_v3_extend ?? false,
    reference_information_extracted_multiple: parameters.reference_information_extracted_multiple || [],
    reference_strength_multiple: parameters.reference_strength_multiple || [],
    extra_passthrough_testing: parameters.extra_passthrough_testing || {
      prompt: null,
      uc: null,
      hide_debug_overlay: false,
      r: 0,
      eta: 1,
      negative_momentum: 0
    },
    v4_prompt: parameters.v4_prompt || {
      caption: {
        base_caption: settings.prompt || "",
        char_captions: (settings.characters || []).filter((character) => character.enabled !== false).map((character) => ({
          char_caption: character.prompt || "",
          centers: [{ x: character.x ?? 0.5, y: character.y ?? 0.5 }]
        }))
      },
      use_coords: settings.characterPositionMode === "manual" && (settings.characters || []).some((character) => character.enabled !== false),
      use_order: (settings.characters || []).some((character) => character.enabled !== false),
      legacy_uc: false
    },
    v4_negative_prompt: parameters.v4_negative_prompt || {
      caption: {
        base_caption: settings.negativePrompt || "",
        char_captions: (settings.characters || []).filter((character) => character.enabled !== false).map((character) => ({
          char_caption: character.negativePrompt || "",
          centers: [{ x: character.x ?? 0.5, y: character.y ?? 0.5 }]
        }))
      },
      use_coords: false,
      use_order: false,
      legacy_uc: false
    },
    sampler: settings.sampler,
    controlnet_strength: parameters.controlnet_strength ?? null,
    controlnet_model: parameters.controlnet_model ?? null,
    dynamic_thresholding: parameters.dynamic_thresholding ?? false,
    dynamic_thresholding_percentile: parameters.dynamic_thresholding_percentile ?? 0.999,
    dynamic_thresholding_mimic_scale: parameters.dynamic_thresholding_mimic_scale ?? 10,
    sm: parameters.sm ?? false,
    sm_dyn: parameters.sm_dyn ?? false,
    skip_cfg_above_sigma: parameters.skip_cfg_above_sigma ?? (settings.varietyPlus ? varietySigmaForModel(settings.model) : null),
    skip_cfg_below_sigma: parameters.skip_cfg_below_sigma ?? 0,
    lora_unet_weights: parameters.lora_unet_weights ?? null,
    lora_clip_weights: parameters.lora_clip_weights ?? null,
    deliberate_euler_ancestral_bug: parameters.deliberate_euler_ancestral_bug ?? false,
    prefer_brownian: parameters.prefer_brownian ?? true,
    cfg_sched_eligibility: parameters.cfg_sched_eligibility ?? "enable_for_post_summer_samplers",
    explike_fine_detail: parameters.explike_fine_detail ?? false,
    minimize_sigma_inf: parameters.minimize_sigma_inf ?? false,
    uncond_per_vibe: parameters.uncond_per_vibe ?? true,
    wonky_vibe_correlation: parameters.wonky_vibe_correlation ?? true,
    stream: parameters.stream ?? "msgpack",
    version: 1,
    uc: settings.negativePrompt || "",
    fixed_prompt: settings.fixedPrompt || null,
    fixed_prompt_snippets: settings.fixedPromptSnippets || [],
    random_prompt: settings.randomPrompt || null,
    request_type: parameters.request_type || "PromptGenerateRequest"
  };
}

function buildDownloadMetadata(item = {}) {
  const existingMetadata = item.metadata && typeof item.metadata === "object" ? item.metadata : {};
  const settings = normalizeSettings(existingMetadata.settings || item.settings || existingMetadata);
  const request = existingMetadata.request || item.request || {};
  const fullMetadata = {
    ...existingMetadata,
    source: existingMetadata.source || "novelai_image_static",
    version: existingMetadata.version || 1,
    createdAt: existingMetadata.createdAt || item.createdAt || new Date().toISOString(),
    settings,
    request
  };
  return {
    Title: "NovelAI generated image",
    Description: settings.prompt || itemPrompt(item) || "",
    Software: "NovelAI",
    Source: String(request?.model || settings.model || "NovelAI"),
    Comment: buildNovelAiCompatibleComment(item),
    TimeTavernNovelAIMetadata: fullMetadata
  };
}

function injectPngMetadataForDownload(blob, item = {}) {
  return blob.arrayBuffer().then((buffer) => {
    const bytes = new Uint8Array(buffer);
    const iendOffset = findPngIendOffset(bytes);
    if (iendOffset < 0) {
      return blob;
    }
    const cleanedNativePng = cleanNativeNovelAiPngMetadata(bytes);
    if (cleanedNativePng) {
      return new Blob([cleanedNativePng], { type: "image/png" });
    }
    const metadata = buildDownloadMetadata(item);
    const chunks = Object.entries(metadata)
      .filter(([key, value]) => key && value !== undefined && value !== null && value !== "")
      .flatMap(([key, value]) => [
        createPngTextChunk(key, value),
        createPngInternationalTextChunk(key, value)
      ]);
    const output = concatBytes([
      bytes.slice(0, iendOffset),
      ...chunks,
      bytes.slice(iendOffset)
    ]);
    return new Blob([output], { type: "image/png" });
  });
}

async function stripPngMetadataForDownload(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (findPngIendOffset(bytes) < 0) {
    return blob;
  }
  const chunkCleanedBlob = new Blob([stripPngTextMetadata(bytes)], { type: "image/png" });
  return stripPngStealthMetadata(chunkCleanedBlob);
}

async function prepareExternalImageDownload(file) {
  if (!file || !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
    throw new Error("請選擇 PNG、JPEG、WebP 或 GIF 圖片。");
  }
  if (file.size > 50 * 1024 * 1024) {
    throw new Error("圖片超過 50 MB，請先縮小檔案。");
  }
  const decoded = await decodePngBlobImageData(file, 40000000);
  if (!decoded) throw new Error("此瀏覽器不支援安全清除圖片資料。");
  try {
    if (stripPngStealthImageData(decoded.imageData)) {
      decoded.context.putImageData(decoded.imageData, 0, 0);
    }
    // Always re-encode: copying the source could preserve EXIF, XMP or other chunks.
    const blob = await canvasToBlob(decoded.canvas, "image/png");
    if (!blob) throw new Error("瀏覽器無法輸出已清除資料的圖片。");
    return blob;
  } finally {
    decoded.canvas.width = 0;
    decoded.canvas.height = 0;
  }
}

async function downloadCleanExternalImage(file) {
  if (!file || el.novelAiCleanExternalImageBtn.disabled) return;
  el.novelAiCleanExternalImageBtn.disabled = true;
  el.novelAiMetadataStatus.textContent = "正在清除圖片 metadata...";
  try {
    const blob = await prepareExternalImageDownload(file);
    const name = sanitizeDownloadFileName(file.name || "image").replace(/\.[^.]+$/u, "");
    triggerBlobDownload(blob, `${name || "image"}-clean.png`);
    el.novelAiMetadataStatus.textContent = "已清除 metadata 並下載靜態 PNG，原檔未修改。";
    showToast("已下載清除 metadata 的圖片");
  } catch (error) {
    el.novelAiMetadataStatus.textContent = error.message || "圖片資料清除失敗。";
    showToast(error.message || "圖片資料清除失敗", "error");
  } finally {
    el.novelAiCleanExternalImageBtn.disabled = false;
    el.novelAiCleanExternalImageFile.value = "";
  }
}

function openDownloadDialog(item = {}) {
  novelAiPendingDownloadItem = item;
  if (typeof el.novelAiDownloadDialog?.showModal === "function") {
    el.novelAiDownloadDialog.showModal();
  } else {
    el.novelAiDownloadDialog?.setAttribute("open", "open");
  }
}

function closeDownloadDialog() {
  if (el.novelAiDownloadDialog?.open && typeof el.novelAiDownloadDialog.close === "function") {
    el.novelAiDownloadDialog.close();
  } else {
    el.novelAiDownloadDialog?.removeAttribute("open");
  }
  novelAiPendingDownloadItem = null;
}

async function handleDownloadChoice(mode = "cancel") {
  const item = novelAiPendingDownloadItem;
  closeDownloadDialog();
  if (!item || mode === "cancel") {
    return;
  }
  await downloadImage(item, { includeMetadata: mode === "metadata" });
}

async function downloadImage(item = {}, options = {}) {
  const includeMetadata = options.includeMetadata !== false;
  try {
    let blob = item.dataUrl
      ? dataUrlToBlob(item.dataUrl)
      : item.imageBlob instanceof Blob
        ? item.imageBlob
      : await fetch(item.imageUrl).then((response) => {
        if (!response.ok) {
          throw new Error(`圖片下載失敗(${response.status})。`);
        }
        return response.blob();
      });
    const fileName = sanitizeDownloadFileName(item.fileName || `novelai-${item.id || Date.now()}.png`);
    if (blob.type === "image/png" || /\.png$/iu.test(fileName)) {
      blob = includeMetadata
        ? await injectPngMetadataForDownload(blob, item)
        : await stripPngMetadataForDownload(blob);
    }
    triggerBlobDownload(blob, fileName);
    showToast(includeMetadata ? "已下載圖片，包含設定 metadata" : "已下載純圖片");
  } catch (error) {
    showToast(error.message || "圖片下載失敗", "error");
  }
}

async function favoriteImage(item = {}) {
  try {
    const favoriteItem = await moveLocalImage(
      item,
      NOVELAI_HISTORY_STORE,
      NOVELAI_FAVORITES_STORE,
      true
    );
    await renderHistory();
    renderMainImage(favoriteItem);
    showToast(`已收藏：${favoriteItem.fileName || "NovelAI 圖片"}`);
    return true;
  } catch (error) {
    showToast(error.message || "收藏失敗", "error");
    return false;
  }
}

async function unfavoriteImage(item = {}) {
  try {
    const historyItem = await moveLocalImage(
      item,
      NOVELAI_FAVORITES_STORE,
      NOVELAI_HISTORY_STORE,
      false
    );
    await renderHistory();
    renderMainImage(historyItem);
    showToast("已取消收藏並移回歷史");
    return true;
  } catch (error) {
    showToast(error.message || "取消收藏失敗", "error");
    return false;
  }
}
function readPngChunkType(bytes, offset) {
  return String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
}

function readPngTextChunk(data) {
  const separatorIndex = data.indexOf(0);
  if (separatorIndex <= 0) {
    return null;
  }
  return {
    key: new TextDecoder("latin1").decode(data.slice(0, separatorIndex)),
    value: new TextDecoder("latin1").decode(data.slice(separatorIndex + 1))
  };
}

function readPngInternationalTextChunk(data) {
  const keywordEnd = data.indexOf(0);
  if (keywordEnd <= 0 || keywordEnd + 3 >= data.length || data[keywordEnd + 1] === 1) {
    return null;
  }
  let cursor = keywordEnd + 3;
  while (cursor < data.length && data[cursor] !== 0) {
    cursor += 1;
  }
  cursor += 1;
  while (cursor < data.length && data[cursor] !== 0) {
    cursor += 1;
  }
  cursor += 1;
  if (cursor >= data.length) {
    return null;
  }
  return {
    key: new TextDecoder().decode(data.slice(0, keywordEnd)),
    value: new TextDecoder().decode(data.slice(cursor))
  };
}

function readPngMetadataEntries(bytes) {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!signature.every((value, index) => bytes[index] === value)) {
    return {};
  }
  const entries = {};
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0;
    const type = readPngChunkType(bytes, offset + 4);
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd > bytes.length) {
      break;
    }
    const data = bytes.slice(dataStart, dataEnd);
    const entry = type === "tEXt" ? readPngTextChunk(data) : type === "iTXt" ? readPngInternationalTextChunk(data) : null;
    if (entry?.key) {
      entries[entry.key] = entry.value;
    }
    offset = dataEnd + 4;
  }
  return entries;
}

function parseMetadataText(value = "") {
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function extractMetadataFromEntries(entries = {}) {
  const embedded = parseMetadataText(entries.NovelAIMetadata);
  if (embedded && typeof embedded === "object") {
    return embedded;
  }
  const comment = parseMetadataText(entries.Comment) || {};
  const commentLooksNovelAi = Boolean(
    comment.prompt || comment.uc || comment.negative_prompt || comment.seed !== undefined ||
    comment.steps !== undefined || comment.sampler || comment.v4_prompt || comment.v4_negative_prompt
  );
  const softwareLooksNovelAi = /novelai|nai-diffusion|nai diffusion/iu.test(String(entries.Software || comment.model || ""));
  if (!commentLooksNovelAi && !softwareLooksNovelAi) {
    return null;
  }
  return {
    source: "novelai_png_metadata",
    version: 1,
    settings: normalizeSettings({
      ...comment,
      Comment: comment,
      prompt: comment.prompt || entries.Description || comment?.v4_prompt?.caption?.base_caption || "",
      negativePrompt: comment.uc || comment.negative_prompt || comment?.v4_negative_prompt?.caption?.base_caption || "",
      model: comment.model || entries.Software || "",
      seed: comment.seed ?? entries.Source ?? ""
    }),
    raw: entries
  };
}

function extractMetadataFromPng(bytes) {
  return extractMetadataFromEntries(readPngMetadataEntries(bytes));
}

function extractMetadataFromStealthText(value = "") {
  const parsed = parseMetadataText(value);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return null;
  }
  const hasPngEntryShape = ["NovelAIMetadata", "Comment", "Description", "Software", "Source"]
    .some((key) => Object.hasOwn(parsed, key));
  if (hasPngEntryShape) {
    return extractMetadataFromEntries(parsed);
  }
  return extractMetadataFromEntries({
    Comment: JSON.stringify(parsed),
    Description: parsed.prompt || parsed?.v4_prompt?.caption?.base_caption || "",
    Software: parsed.Software || parsed.software || parsed.model || "NovelAI",
    Source: parsed.seed ?? ""
  });
}

async function extractMetadataFromPngFile(file) {
  const chunkMetadata = extractMetadataFromPng(new Uint8Array(await file.arrayBuffer()));
  if (chunkMetadata) {
    return chunkMetadata;
  }
  return extractMetadataFromStealthText(await readPngStealthMetadataText(file));
}

function applyMetadataToForm(metadata = {}) {
  setFormSettings(metadata?.settings ? metadata.settings : metadata, { save: true, includeBaseImage: false });
  el.novelAiMetadataStatus.textContent = "已讀取 metadata 並還原設定。";
}

async function importMetadataFromFile(file) {
  if (!file) {
    return;
  }
  try {
    const metadata = await extractMetadataFromPngFile(file);
    if (!metadata) {
      throw new Error("這張圖片沒有可讀取的 NovelAI PNG metadata。");
    }
    applyMetadataToForm(metadata);
    showToast("已還原 NovelAI 圖片設定");
  } catch (error) {
    el.novelAiMetadataStatus.textContent = error.message || "Metadata 讀取失敗。";
    showToast(error.message || "Metadata 讀取失敗", "error");
  } finally {
    el.novelAiMetadataFile.value = "";
  }
}

async function hasImportableNovelAiMetadata(file) {
  if (!file) {
    return false;
  }
  try {
    return Boolean(await extractMetadataFromPngFile(file));
  } catch {
    return false;
  }
}

function getImageFilesFromTransfer(dataTransfer) {
  const itemFiles = Array.from(dataTransfer?.items || [])
    .filter((item) => item.kind === "file")
    .map((item) => item.getAsFile())
    .filter((file) => isImageFile(file));
  if (itemFiles.length) {
    return itemFiles;
  }
  return Array.from(dataTransfer?.files || []).filter((file) => isImageFile(file));
}

function transferHasImage(dataTransfer) {
  const types = Array.from(dataTransfer?.types || []);
  const items = Array.from(dataTransfer?.items || []);
  return getImageFilesFromTransfer(dataTransfer).length > 0 ||
    types.includes("Files") ||
    items.some((item) => item.kind === "file" && (!item.type || item.type.startsWith("image/")));
}

function setDropActive(active) {
  document.body.classList.toggle("is-novelai-drop-active", Boolean(active));
  el.novelAiDropOverlay?.setAttribute("aria-hidden", active ? "false" : "true");
}

function renderDropChoiceText(files = []) {
  const firstFile = files[0];
  el.novelAiDropChoiceText.replaceChildren();
  const summary = document.createElement("span");
  summary.textContent = files.length > 1 ? `已接收到 ${files.length} 張圖片` : "已接收到";
  el.novelAiDropChoiceText.appendChild(summary);
  const name = document.createElement("span");
  name.className = "nai-drop-choice-name";
  name.title = files.length > 1 ? files.map((file) => file?.name || "圖片").join("\n") : firstFile?.name || "圖片";
  name.textContent = files.length > 1 ? `${firstFile?.name || "圖片"} 等 ${files.length} 張` : firstFile?.name || "圖片";
  el.novelAiDropChoiceText.appendChild(name);
}

async function addFilesToCollection(files = [], target = "vibe") {
  const images = await Promise.all(files.map(async (file, index) => ({
    id: makeClientId(target === "vibe" ? "nai_vibe" : "nai_precise"),
    name: file.name || `Image ${index + 1}`,
    image: await readImageFileAsDataUrl(file),
    enabled: true,
    strength: target === "vibe" ? 0.6 : 1,
    informationExtracted: 1,
    referenceType: "both",
    sameOutfit: true,
    fidelity: 1
  })));
  if (target === "vibe") {
    novelAiVibeImages = [...novelAiVibeImages, ...images];
  } else {
    novelAiPreciseImages = [...novelAiPreciseImages, ...images];
  }
  renderAllReferences();
  renderCostPreview();
  saveSettingsDraft({ includeReferenceImages: true });
}

async function showDropChoiceDialog(files = []) {
  novelAiPendingDropFiles = files;
  el.novelAiDropChoicePreview.innerHTML = "";
  const firstFile = files[0];
  const metadataButton = el.novelAiDropChoiceDialog.querySelector('[data-drop-action="metadata"]');
  if (metadataButton) {
    metadataButton.hidden = true;
  }
  if (firstFile) {
    const [previewDataUrl, hasMetadata] = await Promise.all([
      readImageFileAsDataUrl(firstFile),
      hasImportableNovelAiMetadata(firstFile)
    ]);
    const img = document.createElement("img");
    img.src = previewDataUrl;
    img.alt = firstFile.name || "Dropped image";
    el.novelAiDropChoicePreview.appendChild(img);
    if (metadataButton) {
      metadataButton.hidden = !hasMetadata;
    }
  }
  renderDropChoiceText(files);
  const cleanButton = el.novelAiDropChoiceDialog.querySelector('[data-drop-action="clean"]');
  if (cleanButton) cleanButton.textContent = files.length > 1 ? "清除首張 metadata 並下載" : "清除 metadata 並下載";
  if (typeof el.novelAiDropChoiceDialog.showModal === "function") {
    el.novelAiDropChoiceDialog.showModal();
  } else {
    el.novelAiDropChoiceDialog.setAttribute("open", "");
  }
}

function closeDropChoiceDialog() {
  if (el.novelAiDropChoiceDialog.open && typeof el.novelAiDropChoiceDialog.close === "function") {
    el.novelAiDropChoiceDialog.close();
  } else {
    el.novelAiDropChoiceDialog.removeAttribute("open");
  }
  novelAiPendingDropFiles = [];
}

async function handleDropChoice(action = "cancel") {
  const files = novelAiPendingDropFiles;
  if (!files.length || action === "cancel") {
    closeDropChoiceDialog();
    return;
  }
  if (isNovelAiV5Model(el.novelAiModel?.value) && action === "vibe") {
    showToast("NovelAI V5 目前尚未支援這種參考圖。", "error");
    closeDropChoiceDialog();
    return;
  }
  try {
    if (action === "vibe") {
      await addFilesToCollection(files, "vibe");
      showToast(`已加入 ${files.length} 張 Vibe Transfer 圖片`);
    } else if (action === "img2img") {
      setSidebarOpen(true);
      byId("img2img").open = true;
      byId("img2img").scrollIntoView({ block:"start" });
      renderBaseImagePreview(await readImageFileAsDataUrl(files[0], { normalizeForNovelAi: true }));
      renderCostPreview();
      saveSettingsDraft({ includeReferenceImages: true });
      showToast("已設定 Image2Image 圖片");
    } else if (action === "precise") {
      setSidebarOpen(true);
      await addFilesToCollection(files, "precise");
      el.novelAiPreciseCard.scrollIntoView({ block:"start" });
      showToast(`已加入 ${files.length} 張 Precise Reference 圖片`);
    } else if (action === "metadata") {
      await importMetadataFromFile(files[0]);
    } else if (action === "clean") {
      await downloadCleanExternalImage(files[0]);
    }
  } catch (error) {
    showToast(error.message || "圖片處理失敗", "error");
  } finally {
    closeDropChoiceDialog();
  }
}

function handleReferenceListAction(type, event) {
  if (event.target.matches("[data-reference-kind], [data-same-outfit]")) {
    if (event.type !== "change") return;
    const card = event.target.closest(".nai-reference-item");
    const item = novelAiPreciseImages.find(ref => ref.id === card.dataset.imageId);
    if (!item) return;
    item.referenceType = card.querySelector("[data-reference-kind]").value;
    const outfit = card.querySelector("[data-same-outfit]");
    outfit.parentElement.hidden = ["style", "outfit"].includes(item.referenceType);
    item.sameOutfit = outfit.checked;
    saveSettingsDraft({ includeReferenceImages: true });
    return;
  }
  const fieldInput = event.target?.closest?.("[data-reference-field]");
  if (fieldInput) {
    const card = fieldInput.closest(".nai-reference-item");
    const id = card?.dataset.imageId || "";
    const list = type === "vibe" ? novelAiVibeImages : novelAiPreciseImages;
    const index = list.findIndex((item) => item.id === id);
    if (index < 0) {
      return;
    }
    const field = fieldInput.dataset.referenceField;
    const fallback = Number(list[index][field] ?? 0);
    const parsedValue = Number(fieldInput.value);
    if (!Number.isFinite(parsedValue)) {
      if (event.type === "change") {
        syncReferenceFieldControls(fieldInput, fallback);
      }
      return;
    }
    const min = Number(fieldInput.min || -Infinity);
    const max = Number(fieldInput.max || Infinity);
    const value = clampFiniteNumber(parsedValue, fallback, min, max);
    list[index][field] = value;
    if (fieldInput.type === "range" || event.type === "change") {
      syncReferenceFieldControls(fieldInput, value);
    } else {
      const range = fieldInput.closest(".nai-reference-range")?.querySelector('input[type="range"]');
      if (range) {
        range.value = value.toFixed(2);
        syncRangeInputVisual(range);
      }
    }
    if (type === "vibe") {
      novelAiVibeImages = [...list];
    } else {
      novelAiPreciseImages = [...list];
    }
    renderCostPreview();
    saveSettingsDraft({ includeReferenceImages: event.type === "change" });
    return;
  }
  const target = event.target?.closest?.("[data-reference-action]");
  if (!target) {
    return;
  }
  if (event.type !== "click") {
    return;
  }
  const card = target.closest(".nai-reference-item");
  const id = card?.dataset.imageId || "";
  const list = type === "vibe" ? novelAiVibeImages : novelAiPreciseImages;
  const index = list.findIndex((item) => item.id === id);
  if (index < 0) {
    return;
  }
  if (target.dataset.referenceAction === "remove") {
    list.splice(index, 1);
  } else if (target.dataset.referenceAction === "toggle") {
    list[index].enabled = target.checked;
  }
  if (type === "vibe") {
    novelAiVibeImages = [...list];
  } else {
    novelAiPreciseImages = [...list];
  }
  renderAllReferences();
  renderCostPreview();
  saveSettingsDraft({ includeReferenceImages: true });
}

function getValidatedGenerationSettings() {
  let settings;
  try {
    settings = getGenerationSettings();
  } catch (error) {
    showToast(error.message || "Random Prompt 展開失敗", "error");
    return null;
  }
  if (!settings.prompt) {
    setSidebarOpen(true);
    showPromptTab(false);
    showToast("請先填入 Base Prompt。", "error");
    el.novelAiPrompt?.focus();
    return null;
  }
  if (
    !isNovelAiV5Model(settings.model) &&
    settings.vibeTransfer.enabled && activeImageCount(settings.vibeTransfer.images) &&
    settings.preciseReference.enabled && activeImageCount(settings.preciseReference.images)
  ) {
    showToast("Vibe Transfer 與 Precise Reference 目前不能同時使用。", "error");
    return null;
  }
  return settings;
}

async function runNovelAiGenerationOnce(options = {}) {
  const {
    busyMessage = "NovelAI 正在生成圖片...",
    showSuccessToast = true
  } = options;
  if (!getStoredNovelAiToken()) {
    byId("tokenDialog").showModal();
    return { ok:false, skipped:true, count:0 };
  }
  const settings = getValidatedGenerationSettings();
  if (!settings) {
    return { ok: false, skipped: true, count: 0 };
  }
  try {
    byId("progressLabel").hidden = false;
    byId("progressLabel").textContent = options.progress || "生成中…";
    byId("novelAiGenerateBtn").title = busyMessage;
    saveSettingsDraft();
    const payload = await generateNovelAiImages({ settings });
    const createdAt = new Date().toISOString();
    const generatedImages = (payload.images || []).map((image, index) => ({
      ...image,
      id: image.id || makeClientId("nai_img"),
      createdAt,
      fileName: image.fileName || `novelai-${index + 1}.png`,
      settings: payload.settings || settings,
      request: payload.request || {},
      metadata: image.metadata || {
        source: "novelai_image_static",
        settings: payload.settings || settings,
        request: payload.request || {}
      }
    }));
    const follow = !activeGenerationLoop || !selectedImage || !novelAiCurrentImages.length || selectedImage.id === novelAiCurrentImages[0]?.id;
    novelAiCurrentImages = generatedImages;
    if (follow) renderMainImage(generatedImages[0] || null);
    if (!activeGenerationLoop && compactView.matches) setSidebarOpen(false);
    await saveHistoryItems(generatedImages);
    historyRefreshPending = document.hidden;
    if (!historyRefreshPending) await renderHistory();
    refreshStatus();
    if (showSuccessToast) {
      showToast(`已生成 ${generatedImages.length} 張圖片`);
    }
    return { ok: true, skipped: false, count: generatedImages.length };
  } catch (error) {
    showToast(error.message || "NovelAI 生成失敗", "error");
    return { ok: false, skipped: false, count: 0, error };
  }
}

async function generateImages() {
  if (activeGenerationLoop) {
    return;
  }
  renderGenerationControls("single");
  try {
    await runNovelAiGenerationOnce();
  } finally {
    renderGenerationControls("idle");
    renderCostPreview();
  }
}

async function loopGenerateImages() {
  if (activeGenerationLoop) {
    activeGenerationLoop.abort();
    showToast("Loop Generate 會在目前這張完成後停止。");
    return;
  }
  const requestedCount = numberValue(el.novelAiLoopCount, 1, { integer: true, min: 0, max: 9999 });
  const infinite = requestedCount === 0;
  const totalText = infinite ? "∞" : String(requestedCount);
  activeGenerationLoop = new AbortController();
  const { signal } = activeGenerationLoop;
  renderGenerationControls("loop");
  showToast(infinite ? "Loop Generate 已開始：會一直生成到停止。" : `Loop Generate 已開始：共 ${requestedCount} 張。`);
  try {
    const { completed, failed } = await runGenerationLoop({
      count: requestedCount,
      signal,
      nextDelay: () => randomIntInclusive(1000, 5000),
      generate: nextIndex => runNovelAiGenerationOnce({
        busyMessage: `Loop Generate 第 ${nextIndex}/${totalText} 張，NovelAI 正在生成圖片...`,
        progress: nextIndex + " / " + totalText,
        showSuccessToast: false
      })
    });
    if (!failed && completed > 0) {
      showToast(signal.aborted ? `Loop Generate 已停止，已完成 ${completed} 張。` : `Loop Generate 已完成 ${completed} 張。`);
    }
  } finally {
    activeGenerationLoop = null;
    renderGenerationControls("idle");
    renderCostPreview();
  }
}

function bindEvents() {
  const onFormChange = (event) => {
    if (event?.target === el.novelAiCleanExternalImageFile) return;
    if (event.target.dataset.linked) byId(event.target.dataset.linked).value = event.target.value;
    if (event.target.matches('input[type="file"]')) return;
    if (event?.target === el.novelAiModel || event?.target === el.effort) {
      syncNovelAiModelCapabilities();
      renderAllReferences();
    } else if (event?.target === el.novelAiSizePreset) {
      applySizePreset(event.target.value);
    } else if (event?.target === el.novelAiWidth || event?.target === el.novelAiHeight) {
      updateSizePresetFromDimensions();
    } else if (event?.target === el.novelAiAutoCharacterPosition) {
      syncCharacterPositionMode();
    }
    novelAiCharactersDraft = collectCharacters();
    updateRangeValues();
    renderCostPreview();
    updateNovelAiDuplicateWarnings(event?.target);
    saveSettingsDraft();
  };
  el.novelAiForm.addEventListener("input", onFormChange);
  el.novelAiForm.addEventListener("change", onFormChange);
  el.novelAiApiToken?.addEventListener("input", saveTokenFromForm);
  el.novelAiRememberToken?.addEventListener("change", saveTokenFromForm);
  el.novelAiClearTokenBtn?.addEventListener("click", clearNovelAiToken);
  el.novelAiForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    await generateImages();
  });
  el.novelAiLoopGenerateBtn.addEventListener("click", loopGenerateImages);
  el.novelAiSaveDefaultsBtn?.addEventListener("click", saveNovelAiDefaults);
  el.novelAiApplyDefaultsBtn?.addEventListener("click", applyNovelAiDefaults);
  el.novelAiDownloadDefaultsBtn?.addEventListener("click", downloadNovelAiDefaults);
  el.novelAiInjectDefaultsBtn?.addEventListener("click", () => el.novelAiDefaultsFile?.click());
  el.novelAiDefaultsFile?.addEventListener("change", async () => {
    await injectNovelAiDefaultsFromFile(el.novelAiDefaultsFile.files?.[0]);
  });
  el.novelAiRefreshStatusBtn.addEventListener("click", refreshStatus);
  el.novelAiRefreshAlbumBtn.addEventListener("click", async () => {
    novelAiHistoryPage = 1;
    await renderHistory({ reloadAlbum: novelAiLibraryView === "favorites" });
  });
  el.novelAiHistoryTabBtn?.addEventListener("click", () => setNovelAiLibraryView("history"));
  el.novelAiFavoritesTabBtn?.addEventListener("click", () => setNovelAiLibraryView("favorites"));
  el.novelAiClearHistoryBtn?.addEventListener("click", clearHistoryFromUi);
  el.novelAiHistoryPrevBtn?.addEventListener("click", async () => {
    if (novelAiHistoryPage <= 1) {
      return;
    }
    novelAiHistoryPage -= 1;
    await renderHistory();
    el.novelAiHistoryGrid?.scrollTo?.({ top: 0, left: 0 });
  });
  el.novelAiHistoryNextBtn?.addEventListener("click", async () => {
    const totalPages = Math.max(1, Math.ceil(novelAiHistoryTotal / NOVELAI_HISTORY_PAGE_SIZE));
    if (novelAiHistoryPage >= totalPages) {
      return;
    }
    novelAiHistoryPage += 1;
    await renderHistory();
    el.novelAiHistoryGrid?.scrollTo?.({ top: 0, left: 0 });
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && historyRefreshPending) {
      historyRefreshPending = false;
      void renderHistory();
    }
  });
  window.addEventListener("pagehide", () => {
    releaseHistoryImageResources();
    releaseMainImageResource();
    releaseImageViewerResource();
  });
  window.addEventListener("keydown", onHistoryKeyboardNavigation);
  el.novelAiBaseImagePreview.addEventListener("click", (event) => {
    if (event.target?.closest?.("[data-base-image-remove]")) {
      event.preventDefault();
      event.stopPropagation();
      clearBaseImagePreview();
      showToast("已移除 Image2Image 圖片");
      return;
    }
    el.novelAiBaseImageFile.click();
  });
  el.novelAiBaseImagePreview.addEventListener("keydown", (event) => {
    if (event.target?.closest?.("[data-base-image-remove]")) {
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      el.novelAiBaseImageFile.click();
    }
  });
  el.novelAiBaseImageFile.addEventListener("change", async () => {
    try {
      const file = el.novelAiBaseImageFile.files?.[0];
      if (file) {
        renderBaseImagePreview(await readImageFileAsDataUrl(file, { normalizeForNovelAi: true }));
        renderCostPreview();
        saveSettingsDraft({ includeReferenceImages: true });
      }
    } catch (error) {
      showToast(error.message || "Image2Image 讀取失敗", "error");
    } finally {
      el.novelAiBaseImageFile.value = "";
    }
  });
  el.novelAiClearBaseImageBtn.addEventListener("click", () => {
    clearBaseImagePreview();
  });
  el.novelAiAddCharacterBtn.addEventListener("click", () => {
    const current = collectCharacters();
    current.push({ id: makeClientId("nai_char"), name: `Character ${current.length + 1}`, prompt: "", negativePrompt: "", enabled: true, x: 0.5, y: 0.5 });
    renderCharacters(current);
    saveSettingsDraft();
  });
  el.novelAiAddFixedPromptBtn.addEventListener("click", () => {
    const current = collectFixedPromptSnippets();
    current.push(createFixedPromptSnippet(current.length));
    renderFixedPromptSnippets(current);
    saveSettingsDraft();
  });
  el.novelAiFixedPromptList.addEventListener("click", (event) => {
    const button = event.target?.closest?.("[data-fixed-prompt-action]");
    if (!button) {
      return;
    }
    const card = button.closest(".nai-fixed-prompt-card");
    const cards = Array.from(el.novelAiFixedPromptList.querySelectorAll(".nai-fixed-prompt-card"));
    const current = collectFixedPromptSnippets();
    const index = cards.indexOf(card);
    if (index < 0) {
      return;
    }
    if (button.dataset.fixedPromptAction === "remove") {
      current.splice(index, 1);
      renderFixedPromptSnippets(current);
    } else if (button.dataset.fixedPromptAction === "insert") {
      const snippet = current[index] || {};
      const name = snippet.name || `固定片段 ${index + 1}`;
      if (!snippet.prompt) {
        showToast("這個 Fixed Prompt 還沒有內容。", "error");
        return;
      }
      insertTextAtCursor(el.novelAiPrompt, promptSnippetPlaceholder(name));
    }
    saveSettingsDraft();
  });
  el.novelAiFixedPromptList.addEventListener("input", (event) => {
    const target = event?.target?.closest?.("[data-fixed-prompt-field]");
    if (target?.dataset.fixedPromptField === "name") {
      const card = target.closest(".nai-fixed-prompt-card");
      const insertButton = card?.querySelector('[data-fixed-prompt-action="insert"]');
      if (insertButton) {
        insertButton.textContent = target.value.trim() || "未命名片段";
      }
    }
    novelAiFixedPromptSnippets = collectFixedPromptSnippets();
    saveSettingsDraft();
  });
  el.novelAiAddRandomPromptBtn.addEventListener("click", () => {
    const current = collectRandomPromptSnippets();
    current.push(createRandomPromptSnippet(current.length));
    renderRandomPromptSnippets(current);
    const card = el.novelAiRandomPromptList.lastElementChild;
    card.querySelector(".rule-options").hidden = false;
    card.querySelector('[data-random-prompt-field="name"]').select();
    syncPoolCounts(collectRandomPromptSnippets());
    saveSettingsDraft();
  });
  el.novelAiRandomPromptList.addEventListener("click", (event) => {
    const button = event.target?.closest?.("[data-random-prompt-action]");
    if (!button) {
      return;
    }
    const card = button.closest(".nai-random-prompt-card");
    const cards = Array.from(el.novelAiRandomPromptList.querySelectorAll(".nai-random-prompt-card"));
    const current = collectRandomPromptSnippets();
    const index = cards.indexOf(card);
    if (index < 0) {
      return;
    }
    const action = button.dataset.randomPromptAction;
    if (action === "import") return card.querySelector("[data-pool-file]").click();
    if (action === "edit") {
      const options = card.querySelector(".rule-options");
      options.hidden = !options.hidden;
      return;
    }
    if (action === "try") {
      const trial = expandRandomPromptSnippet(current[index], "", Number(el.preferLiked.value) / 100);
      const output = card.querySelector("output");
      output.hidden = false;
      output.textContent = "試抽 " + trial.selected.length + " 項 · " + (trial.selected.join(", ") || "未抽取項目");
      return;
    }
    if (action === "remove") {
      if (!confirm("刪除此抽選片段？已儲存的偏好分會保留。")) return;
      current.splice(index, 1);
      renderRandomPromptSnippets(current);
    } else if (action === "insert") {
      const name = current[index]?.name || `片段 ${index + 1}`;
      insertTextAtCursor(el.novelAiPrompt, promptSnippetPlaceholder(name));
    }
    saveSettingsDraft();
  });
  el.novelAiRandomPromptList.addEventListener("paste", (event) => {
    const target = event.target?.closest?.('[data-random-prompt-field="randomText"]');
    const card = target?.closest(".nai-random-prompt-card");
    const name = card?.querySelector('[data-random-prompt-field="name"]')?.value || "";
    const text = event.clipboardData?.getData("text/plain");
    if (!target || !isArtistExtractionSnippet(name) || !text) {
      return;
    }
    event.preventDefault();
    target.setRangeText(text, target.selectionStart, target.selectionEnd, "end");
    normalizeArtistExtractionEditor(card);
    target.dispatchEvent(new Event("change", { bubbles:true }));
  });
  el.novelAiRandomPromptList.addEventListener("input", (event) => {
    const target = event?.target?.closest?.("[data-random-prompt-field]");
    if (!event.isComposing && target?.dataset.randomPromptField === "name") {
      normalizeArtistExtractionEditor(target.closest(".nai-random-prompt-card"));
    }
    if (!event.isComposing && target?.dataset.randomPromptField === "randomText" &&
        !/^(?:delete|history)/u.test(event.inputType || "")) {
      normalizeArtistExtractionEditor(target.closest(".nai-random-prompt-card"), { editing: true });
    }
    if (target?.dataset.randomPromptField === "name") {
      const card = target.closest(".nai-random-prompt-card");
      const insertButton = card?.querySelector('[data-random-prompt-action="insert"]');
      if (insertButton) {
        insertButton.textContent = target.value.trim() || "未命名片段";
      }
    }
    if (["weightMin", "weightMax", "weightBias"].includes(target?.dataset.randomPromptField)) {
      syncRandomPromptWeightBiasControl(target.closest(".nai-random-prompt-card"));
    }
    if (target) {
      const card = target.closest(".nai-random-prompt-card");
      parsedCards.delete(card);
      card.querySelector("output").hidden = true;
    }
  });
  el.novelAiRandomPromptList.addEventListener("compositionend", (event) => {
    const target = event.target?.closest?.('[data-random-prompt-field="randomText"]');
    if (target) {
      normalizeArtistExtractionEditor(target.closest(".nai-random-prompt-card"), { editing: true });
      parsedCards.delete(target.closest(".nai-random-prompt-card"));
      syncPoolCounts(collectRandomPromptSnippets());
      saveSettingsDraft();
    }
  });
  el.novelAiRandomPromptList.addEventListener("change", (event) => {
    const target = event?.target?.closest?.("[data-random-prompt-field]");
    if (!target) {
      return;
    }
    if (["name", "randomText"].includes(target.dataset.randomPromptField)) {
      normalizeArtistExtractionEditor(target.closest(".nai-random-prompt-card"));
    }
    if (["squareEnabled", "curlyEnabled", "weightEnabled", "weightMin", "weightMax", "weightBias"].includes(target.dataset.randomPromptField)) {
      syncRandomPromptWeightControls(target.closest(".nai-random-prompt-card"));
    }
    const card = target.closest(".nai-random-prompt-card");
    parsedCards.delete(card);
    card.querySelector("output").hidden = true;
  });
  el.novelAiCharacterList.addEventListener("click", (event) => {
    const button = event.target?.closest?.("[data-novelai-character-action]");
    if (!button) {
      return;
    }
    const action = button.dataset.novelaiCharacterAction;
    const card = button.closest(".nai-character-card");
    const cards = Array.from(el.novelAiCharacterList.querySelectorAll(".nai-character-card"));
    const current = collectCharacters();
    const index = cards.indexOf(card);
    if (action === "remove") {
      current.splice(index, 1);
      renderCharacters(current);
    } else if (action === "up" && index > 0) {
      [current[index - 1], current[index]] = [current[index], current[index - 1]];
      renderCharacters(current);
    } else if (action === "down" && index >= 0 && index < current.length - 1) {
      [current[index + 1], current[index]] = [current[index], current[index + 1]];
      renderCharacters(current);
    } else if (action === "toggle-position") {
      card.querySelector(".nai-position-grid").hidden = !card.querySelector(".nai-position-grid").hidden;
    } else if (action === "select-position") {
      const { x, y } = xyFromPositionCell(Number(button.dataset.row), Number(button.dataset.col));
      card.querySelector('[data-novelai-character-field="x"]').value = x;
      card.querySelector('[data-novelai-character-field="y"]').value = y;
      card.querySelector(".position-pad").style.setProperty("--x", (100 * x) + "%");
      card.querySelector(".position-pad").style.setProperty("--y", (100 * y) + "%");
      card.querySelector(".nai-position-button").textContent = `位置：${positionLabel(x, y)}`;
      card.querySelectorAll(".nai-position-grid button").forEach((item) => {
        const active = item === button;
        item.classList.toggle("active", active);
        item.textContent = active ? "●" : "";
      });
      card.querySelector(".nai-position-grid").hidden = true;
    }
    novelAiCharactersDraft = collectCharacters();
    saveSettingsDraft();
  });
  el.novelAiVibeList.addEventListener("click", (event) => handleReferenceListAction("vibe", event));
  el.novelAiVibeList.addEventListener("input", (event) => handleReferenceListAction("vibe", event));
  el.novelAiVibeList.addEventListener("change", (event) => handleReferenceListAction("vibe", event));
  el.novelAiPreciseList.addEventListener("click", (event) => handleReferenceListAction("precise", event));
  el.novelAiPreciseList.addEventListener("input", (event) => handleReferenceListAction("precise", event));
  el.novelAiPreciseList.addEventListener("change", (event) => handleReferenceListAction("precise", event));
  el.novelAiImportMetadataBtn.addEventListener("click", () => el.novelAiMetadataFile.click());
  el.novelAiCleanExternalImageBtn.addEventListener("click", () => el.novelAiCleanExternalImageFile.click());
  el.novelAiCleanExternalImageFile.addEventListener("change", async () => {
    await downloadCleanExternalImage(el.novelAiCleanExternalImageFile.files?.[0]);
  });
  el.novelAiMetadataFile.addEventListener("change", async () => {
    await importMetadataFromFile(el.novelAiMetadataFile.files?.[0]);
  });
  el.novelAiDropChoiceDialog.addEventListener("click", async (event) => {
    const button = event.target?.closest?.("[data-drop-action]");
    if (button) {
      await handleDropChoice(button.dataset.dropAction);
    }
  });
  el.novelAiDownloadDialog?.addEventListener("click", async (event) => {
    const button = event.target?.closest?.("[data-download-mode]");
    if (button) {
      await handleDownloadChoice(button.dataset.downloadMode);
    }
  });
  bindDialogBackdropClose(el.novelAiDropChoiceDialog, { close: closeDropChoiceDialog });
  bindDialogBackdropClose(el.novelAiContentDialog, { close: closeImageContentDialog });
  bindDialogBackdropClose(el.novelAiDownloadDialog, { close: closeDownloadDialog });
  bindDialogBackdropClose(el.novelAiImageViewerDialog, { close: closeImageViewerDialog });
  el.novelAiImageViewerDialog?.addEventListener("close", releaseImageViewerResource);
  if (el.novelAiImageViewerStage) {
    el.novelAiImageViewerStage.addEventListener("wheel", onImageViewerWheel, { passive: false });
    el.novelAiImageViewerStage.addEventListener("pointerdown", onImageViewerPointerDown);
    el.novelAiImageViewerStage.addEventListener("pointermove", onImageViewerPointerMove);
    el.novelAiImageViewerStage.addEventListener("pointerup", stopImageViewerDrag);
    el.novelAiImageViewerStage.addEventListener("pointercancel", stopImageViewerDrag);
    el.novelAiImageViewerStage.addEventListener("lostpointercapture", stopImageViewerDrag);
    el.novelAiImageViewerStage.addEventListener("dblclick", resetImageViewerTransform);
  }
  const onGlobalDragEnter = (event) => {
    if (!transferHasImage(event.dataTransfer)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    novelAiDragDepth += 1;
    setDropActive(true);
  };
  const onGlobalDragOver = (event) => {
    if (!transferHasImage(event.dataTransfer)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "copy";
    setDropActive(true);
  };
  const onGlobalDragLeave = (event) => {
    if (!transferHasImage(event.dataTransfer)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    novelAiDragDepth = Math.max(0, novelAiDragDepth - 1);
    if (novelAiDragDepth === 0) {
      setDropActive(false);
    }
  };
  const onGlobalDrop = async (event) => {
    const files = getImageFilesFromTransfer(event.dataTransfer);
    if (!transferHasImage(event.dataTransfer)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    novelAiDragDepth = 0;
    setDropActive(false);
    if (!files.length) {
      showToast("請拖入圖片檔案。", "error");
      return;
    }
    await showDropChoiceDialog(files);
  };
  window.addEventListener("dragenter", onGlobalDragEnter, true);
  window.addEventListener("dragover", onGlobalDragOver, true);
  window.addEventListener("dragleave", onGlobalDragLeave, true);
  window.addEventListener("drop", onGlobalDrop, true);
  document.addEventListener("paste", async (event) => {
    const files = getImageFilesFromTransfer(event.clipboardData);
    if (!files.length) {
      return;
    }
    event.preventDefault();
    await showDropChoiceDialog(files);
  });
}

let selectedImage = null;
let stageZoom = 1;
let bundledArtists = [];

function icon(name) {
  return '<svg class="icon" aria-hidden="true"><use href="./assets/icons.svg#' + name + '"/></svg>';
}

function showPromptTab(negative) {
  byId("negativePanel").hidden = !negative;
  byId("positivePanel").hidden = negative;
  byId("negativeTab").setAttribute("aria-pressed", String(negative));
  byId("positiveTab").setAttribute("aria-pressed", String(!negative));
}

function syncPoolCounts(snippets) {
  const cards = el.novelAiRandomPromptList.querySelectorAll(".nai-random-prompt-card");
  let total = 0;
  cards.forEach((card, index) => {
    const rule = snippets[index];
    if (!rule) return;
    const size = isArtistExtractionSnippet(rule.name) ? rule.randomItems.length : new Set(rule.randomItems.map(item => item.trim())).size;
    const count = card.querySelector("[data-pool-count]");
    total += size;
    count.textContent = size.toLocaleString() + " 項";
    const low = Math.min(size, rule.min), high = Math.min(size, rule.max);
    count.title = "每次抽 " + (low === high ? low : low + " 至 " + high) + " 項";
    const inserted = el.novelAiPrompt.value.includes(promptSnippetPlaceholder(rule.name)) ||
      el.novelAiPrompt.value.includes("{{" + rule.name + "}}");
    const insert = card.querySelector('[data-random-prompt-action="insert"]');
    insert.title = inserted ? "已插入，點選可再插入一次" : "點選插入 Base Prompt";
    card.querySelector("[data-pool-state]").textContent = inserted ? "已套用" : "點名稱插入";
  });
  byId("randomCount").textContent = total.toLocaleString() + " 項";
  if (syncPoolCounts.last?.length === snippets.length && snippets.every((s, i) => s === syncPoolCounts.last[i]) &&
      syncPoolCounts.bundle === bundledArtists) return;
  syncPoolCounts.last = snippets;
  syncPoolCounts.bundle = bundledArtists;
  const artists = new Set(snippets.filter(s => isArtistExtractionSnippet(s.name)).flatMap(s => s.randomItems));
  const missing = bundledArtists.filter(artist => !artists.has(artist)).length;
  byId("bundleArtists").hidden = !missing;
  byId("bundleArtists").textContent = "合併內建畫師清單（新增 " + missing + " 位）";
}

function zoomStage(value) {
  stageZoom = Math.min(4, Math.max(0.5, value));
  byId("zoomLevel").textContent = Math.round(stageZoom * 100) + "%";
  const canvas = el.novelAiOutputGrid;
  const preview = canvas.querySelector(".novelai-image-preview");
  if (preview) {
    preview.style.width = preview.style.height = stageZoom * 100 + "%";
    canvas.scrollLeft = (canvas.scrollWidth - canvas.clientWidth) / 2;
    canvas.scrollTop = (canvas.scrollHeight - canvas.clientHeight) / 2;
  }
}

let compactView;
function setSidebarOpen(open) {
  const sidebar = byId("studioSidebar");
  const toggle = byId("sidebarToggle");
  const overlay = open && compactView.matches;
  const returnFocus = !open && sidebar.contains(document.activeElement);
  el.novelAiForm.classList.toggle("collapsed", !open);
  sidebar.inert = !open;
  el.novelAiForm.querySelector(".stage").inert = overlay;
  byId("sidebarBackdrop").hidden = !overlay;
  toggle.setAttribute("aria-expanded", String(open));
  toggle.title = (open ? "收合" : "展開") + "提示詞與生成設定";
  toggle.querySelector("span").textContent = open ? "收合" : "提示詞與設定";
  toggle.setAttribute("aria-label", toggle.title);
  if (returnFocus) toggle.focus({ preventScroll: true });
}

function resetGenerationParameters() {
  const v5 = isNovelAiV5Model(activeModel());
  if (!el.novelAiSteps.disabled) el.novelAiSteps.value = v5 ? 23 : 28;
  if (!el.novelAiSampler.disabled) el.novelAiSampler.value = "k_euler_ancestral";
  if (!el.novelAiCfgRescale.disabled) el.novelAiCfgRescale.value = 0;
  el.novelAiScale.value = v5 ? 7 : 6;
  el.novelAiSeed.value = "";
  el.novelAiSeed.dispatchEvent(new Event("change", { bubbles:true }));
}

function bindSidebar() {
  compactView = window.matchMedia("(max-width: 860px)");
  const sidebar = byId("studioSidebar");
  const toggle = byId("sidebarToggle");
  const reset = () => setSidebarOpen(!compactView.matches);
  reset();
  compactView.addEventListener("change", reset);
  const drawer = byId("generationSettings");
  const advanced = byId("advancedSettings");
  byId("resetParameters").onclick = resetGenerationParameters;
  drawer.addEventListener("toggle", () => {
    if (!drawer.open) advanced.open = false;
    else if (!sidebar.inert) drawer.scrollIntoView({ block:"nearest" });
  });
  advanced.addEventListener("toggle", event => {
    if (event.target.open && !sidebar.inert) event.target.scrollIntoView({ block:"nearest" });
  });
  toggle.onclick = () => {
    setSidebarOpen(sidebar.inert);
    if (compactView.matches && !sidebar.inert) byId("closeSidebar").focus({ preventScroll:true });
  };
  byId("closeSidebar").onclick = byId("sidebarBackdrop").onclick = () => {
    setSidebarOpen(false);
    toggle.focus({ preventScroll:true });
  };
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented || sidebar.inert || document.querySelector("dialog[open]")) return;
    if (event.target.matches("select") && (!CSS.supports("selector(:open)") || event.target.matches(":open"))) return;
    if (CSS.supports("selector(:open)") && sidebar.querySelector("select:open")) return;
    if (drawer.open) {
      const current = advanced.open ? advanced : drawer;
      current.open = false;
      current.querySelector("summary").focus({ preventScroll:true });
      return;
    }
    setSidebarOpen(false);
  });
  byId("quickGenerate").onclick = () => {
    if (activeGenerationLoop) activeGenerationLoop.abort();
    else el.novelAiForm.requestSubmit(el.novelAiGenerateBtn);
  };
  // Make browser validation messages visible even inside a closed drawer or details element.
  el.novelAiForm.addEventListener("invalid", event => {
    setSidebarOpen(true);
    for (let node = event.target.parentElement; node && node !== sidebar; node = node.parentElement) {
      if (node.tagName === "DETAILS") node.open = true;
    }
  }, true);
}

function bindStudio() {
  feedback.bind();
  for (const id of ["weightsDialog", "tokenDialog", "toolsDialog"]) bindDialogBackdropClose(byId(id));
  document.querySelectorAll("[data-open]").forEach(button => {
    button.onclick = () => button.dataset.open === "weightsDialog" ? feedback.open() : byId(button.dataset.open).showModal();
  });
  document.querySelectorAll("[data-close]").forEach(button => {
    button.onclick = () => button.closest("dialog").close();
  });
  bindSidebar();
  document.querySelectorAll("[data-effort]").forEach(button => {
    button.onclick = () => {
      el.effort.value = button.dataset.effort;
      el.effort.dispatchEvent(new Event("change", { bubbles:true }));
    };
  });
  document.querySelectorAll("[data-size]").forEach(button => {
    button.onclick = () => {
      el.novelAiSizePreset.value = button.dataset.size;
      el.novelAiSizePreset.dispatchEvent(new Event("change", { bubbles:true }));
    };
  });
  byId("swapSize").onclick = () => {
    const w = el.novelAiWidth, h = el.novelAiHeight;
    [w.value, h.value] = [h.value, w.value];
    w.dispatchEvent(new Event("change", { bubbles:true }));
  };
  byId("randomSeed").onclick = () => {
    el.novelAiSeed.value = "";
    el.novelAiSeed.dispatchEvent(new Event("change", { bubbles:true }));
  };
  byId("positiveTab").onclick = () => showPromptTab(false);
  byId("negativeTab").onclick = () => showPromptTab(true);
  byId("zoomOut").onclick = () => zoomStage(stageZoom - 0.25);
  byId("zoomIn").onclick = () => zoomStage(stageZoom + 0.25);
  byId("zoomLevel").onclick = () => zoomStage(1);
  byId("fullPreview").onclick = () => {
    if (selectedImage) openImageViewerDialog(selectedImage);
  };
  byId("previewPrompt").onclick = () => {
    try {
      const settings = getGenerationSettings();
      if (!settings.prompt) throw new Error("請先輸入提示詞。");
      const preview = normalizeNovelAiGenerationRequest(settings);
      byId("contentTitle").textContent = "提示詞試抽 · 生成時會重新抽選";
      el.novelAiContentText.value = [
        preview.settings.prompt,
        ...formatPromptExpansionLines(settings.randomPrompt.expansions),
        preview.settings.negativePrompt && "【Undesired Content】\n" + preview.settings.negativePrompt
      ].filter(Boolean).join("\n\n");
      el.novelAiContentDialog.showModal();
    } catch (error) { showToast(error.message, "error"); }
  };
  byId("jumpReference").onclick = () => {
    byId("generationSettings").open = false;
    el.novelAiPreciseCard.scrollIntoView({ block:"start", behavior:"smooth" });
    byId("addPrecise").focus({ preventScroll:true });
  };
  byId("addPrecise").onclick = () => byId("preciseFiles").click();
  byId("preciseFiles").onchange = async event => {
    const field = event.target;
    const files = Array.from(field.files);
    field.value = "";
    try { if (files.length) await addFilesToCollection(files, "precise"); }
    catch (error) { showToast(error.message, "error"); }
  };
  el.novelAiRandomPromptList.addEventListener("change", async event => {
    if (!event.target.matches("[data-pool-file]")) return;
    const input = event.target;
    const file = input.files[0];
    if (!file) return;
    const card = input.closest(".nai-random-prompt-card");
    const field = card.querySelector("textarea");
    try {
      const text = await file.text();
      field.value = [field.value, text].filter(Boolean).join("\n");
      normalizeArtistExtractionEditor(card);
      field.dispatchEvent(new Event("change", { bubbles:true }));
      showToast("已加入清單，共 " + card.querySelector("[data-pool-count]").textContent);
    } catch (error) { showToast(error.message, "error"); }
    input.value = "";
  });
  byId("bundleArtists").onclick = () => {
    const rules = collectRandomPromptSnippets();
    let rule = rules.find(r => isArtistExtractionSnippet(r.name));
    if (!rule) {
      rule = { ...createRandomPromptSnippet(rules.length), name:"畫師抽取" };
      rules.push(rule);
    }
    rule.randomItems = normalizeArtistExtractionItems([...rule.randomItems, ...bundledArtists]);
    renderRandomPromptSnippets(rules);
    renderCostPreview();
    saveSettingsDraft();
    showToast("已合併畫師並移除重複項目");
  };
  fetch("./defaults/booru-artists-all.txt").then(response => {
    if (!response.ok) throw new Error("無法讀取內建畫師清單");
    return response.text();
  }).then(text => {
    bundledArtists = normalizeArtistExtractionItems([text]);
    syncPoolCounts(collectRandomPromptSnippets());
  }).catch(error => console.warn(error));
}

async function boot() {
  fillSelect(el.novelAiModel, NOVELAI_MODEL_OPTIONS, "nai-diffusion-4-5-full");
  fillSelect(el.novelAiSampler, NOVELAI_SAMPLER_OPTIONS, "k_euler_ancestral");
  fillSelect(el.novelAiNoiseSchedule, NOVELAI_NOISE_SCHEDULE_OPTIONS, "karras");
  try { await feedback.reload(); } catch { showToast("本機評分暫時無法讀取。", "error"); }
  const draftSettings = loadSettingsDraft();
  const hasDraft = hasSettingsDraft(draftSettings);
  let referenceDraft = null;
  if (hasDraft) {
    try {
      referenceDraft = await loadReferenceImageDraft();
    } catch (error) {
      console.warn("NovelAI 參考圖片草稿讀取失敗。", error);
    }
  }
  const defaultPayload = hasDraft ? { settings: {} } : await loadNovelAiDefaults();
  const defaultSettings = !hasDraft ? (defaultPayload.settings || {}) : {};
  const initialSettings = hasDraft && referenceDraft
    ? {
      ...draftSettings,
      baseImage: referenceDraft.baseImage || "",
      vibeTransfer: {
        ...(draftSettings.vibeTransfer || {}),
        images: referenceDraft.vibeTransfer?.images || []
      },
      preciseReference: {
        ...(draftSettings.preciseReference || {}),
        images: referenceDraft.preciseReference?.images || []
      }
    }
    : hasDraft
      ? draftSettings
      : defaultSettings;
  if (hasDraft) {
    novelAiRandomPromptSnippets = draftSettings.randomPromptSnippets?.length
      ? normalizeRandomPromptSnippets(draftSettings.randomPromptSnippets) : loadRandomPromptSnippets();
    novelAiFixedPromptSnippets = loadFixedPromptSnippets(novelAiRandomPromptSnippets);
  } else {
    const normalizedDefaults = normalizeSettings(defaultSettings);
    novelAiFixedPromptSnippets = normalizeFixedPromptSnippets(normalizedDefaults.fixedPromptSnippets);
    novelAiRandomPromptSnippets = normalizeRandomPromptSnippets(normalizedDefaults.randomPromptSnippets);
  }
  setFormSettings(initialSettings, {
    save: false,
    includeReferenceImages: hasDraft,
    includeBaseImage: hasDraft,
    clearBaseImage: !hasDraft || !initialSettings.baseImage,
    replaceFixedPromptSnippets: !hasDraft,
    replaceRandomPromptSnippets: !hasDraft
  });
  renderMainImage(null);
  bindEvents();
  bindStudio();
  initializeTokenForm();
  await renderHistory();
}

boot();
