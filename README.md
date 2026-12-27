# NovelAI Image Studio

## 使用方式

開啟 [線上版](https://nightsay2002.github.io/novelai-image-static/)，或用 `node scripts/build-standalone.mjs` 建立可直接開啟的 `dist/NovelAI-Image-Studio.html`。圖片預覽預設留空，生成圖片或從歷史、收藏中選取圖片後才會顯示。可先用「試抽」或「預覽展開」在本機檢查提示詞。實際生成需要自己的 NovelAI Token。

### 左側面板與生成設定

桌面版按預覽左上角的「收合」可隱藏左欄，按「提示詞與設定」可再次展開。手機版預設收合。面板收起後，預覽上方的「生成圖片」每次只送出一張，方便逐張評分。

- 生成按鈕上方的「生成設定」抽屜預設收合，只顯示 Steps、Guidance、Seed、Sampler 和 CFG Rescale。種子碼留空時顯示嫩芽圖示，每張使用隨機種子。
- 點摘要可展開步數、引導強度、種子碼、採樣器、模型、Effort 與圖片尺寸。「進階設定」可調整 CFG Rescale 和模型支援的其他參數。點右上角箭頭收合，調整的數值會保留。
- 右上角的重設按鈕只還原摘要中的五項參數，保留模型、尺寸、提示詞、參考圖和抽選權重。
- V5 的 Base Prompt 下方可切換 Transparent BG 和 Quality Tags（Standard、Light、None）。在「負面提示詞」下方選擇 UC Preset（Heavy、Light、Furry Focus、Human Focus、None）。舊草稿沒有 UC 設定時預設選 None，保留原本手填的負面提示詞。
- 「預覽展開」會顯示本次試抽套用品質標籤與負面預設後的內容。正式生成時會重新抽選。

### 逐張抽選

- 內建清單為 628 位畫師。新草稿已在 Base Prompt 加入 `||畫師抽取||`，預設每張抽 2 至 5 位。舊草稿保留原設定，可按「合併內建畫師清單」補齊項目，再點片段名稱插入提示詞。原始預設留在 `defaults/legacy-defaults.json`。
- 每行一項，可貼上文字或點選上傳圖示追加 TXT。項目數會排除空行與重複內容。一般規則的重複行能增加權重，同一次抽選只會出現一次。每張圖獨立抽選，畫師可以連續出現。
- 「連續生成」逐張送出，每次重新抽選。輸入 0 會持續到手動停止。按停止時，會等已送出的生成完成。
- 開始「連續生成」後，可切換分頁或最小化視窗。圖片會逐張存入本機歷史，回到分頁時會更新清單。請保持分頁開啟、電腦醒著且網路連線正常。瀏覽器若凍結或卸載分頁，生成可能會暫停或中斷。
- 預覽下方的「喜歡」和「不喜歡」只調整這張圖實際抽中的項目。每個項目在同一張圖只計一次，再按同一個按鈕取消，改按另一個會換票。未評分沒有扣分。用方向鍵切換圖片，可跨頁瀏覽。

### 權重管理

參考 [Style Evolver 偏好計算](https://github.com/NightSay2002/novelai-style-evolver/blob/main/src/preference.js) 的遞減回饋，改為逐張評分。每個項目依規則名稱和項目文字分開記錄。以淨讚數計算，回頭改票時可還原先前的分數。

- 令 `n = 喜歡次數 − 不喜歡次數`，偏好分為 `sign(n) × 20 × (sqrt(1 + 0.3 × |n|) − 1)`。抽選權重為 `基礎倍率 × exp(clamp(偏好分 / 5, −3, 3))`。這是相對權重，不是百分比。它與送給 NovelAI 的提示詞強度分開設定。
- 每次有 20% 機會在完整清單等機率抽選。另有預設 20% 的機會先按權重抽一個正分項目，其餘名額按全清單權重補齊。這項機率可調為 0 至 60%。沒有正分項目時直接按全清單權重抽選。
- 「權重管理」可搜尋、排序及修改基礎倍率。手動修改後按「儲存調整」。圖片評分會自動保存，清空歷史或刪圖只移除圖片及其評分標記，保留累積權重。
- 權重資料保存在瀏覽器 IndexedDB。單檔版、本機網站和 GitHub Pages 的儲存空間各自獨立。更換位置或清除瀏覽器資料前，先匯出權重 JSON。匯入會取代全部累積權重，並清除現有圖片的評分標記。備份只包含規則、項目、評分次數和倍率。圖片及 Token 不在權重備份內。

### NAI 5

V5 Full 可切換 High 和 Medium。Medium 固定使用 14 步、Euler Ancestral 和 Heavy 負面預設。V5 Full 與 Curated 可使用角色、風格、角色與風格、服裝參考，角色類型另有「偏好相同服裝」。支援多張參考圖、強度 0 至 5、透明背景、引號文字、自訂角色座標。參考圖會在本機依長寬比縮放並置中裁切，生成時送往 NovelAI。詳見 [NovelAI 更新說明](https://novelai.net/updates)。

## Source project

Pure static NovelAI image generation page with a responsive generation control bar.

The page loads a versioned script URL so reopening it after an update picks up the current editor behavior without clearing local settings or images.

Supports NovelAI Diffusion V5 Full / Curated and the existing V4.5, V4, and V3 models. V5 uses `params_version: 4` with the Karras noise schedule. Vibe Transfer and Variety+ are disabled on V5.

Original live site:

```text
https://nightsay2002.github.io/novelai-image-static/
```

Repository:

```text
https://github.com/NightSay2002/novelai-image-static
```

## Run Locally

```bash
python -m http.server 8080 --bind 127.0.0.1
```

Open:

```text
http://127.0.0.1:8080/
```

## Token Storage

- By default, the NovelAI token is saved only in `sessionStorage`.
- If `記住 Token` is checked, the token is saved in `localStorage`.
- The token is not written to image metadata, exported settings, URLs, or repo files.

## Local Data

- Settings draft, prompt snippets, and local defaults are stored in `localStorage`.
- Random Prompt rules named `畫師抽取` or `画师抽取` normalize artists on paste, edit completion, and load: remove bracket wrappers and repeated artist prefixes, convert spaces to underscores, preserve underscores and parentheses, lowercase names, and split/deduplicate entries into lines. For example, `[artist:kedama milk][artist:ask(askzy)]` becomes `artist:kedama_milk` and `artist:ask(askzy)` on separate lines. Other rules keep their existing behavior.
- Typing the first letter on a new artist line adds `artist:` without moving the caret away from the name. Bare names and leading colons are accepted (`:kazutake_hazano` becomes `artist:kazutake_hazano`). Blank lines and temporary duplicates remain editable until completion; deletion, undo and IME composition are left uninterrupted.
- Artist extraction also removes pasted numeric weights: both `0.9::kazutake_hazano::` and `0.9::artist:kazutake_hazano::` become `artist:kazutake_hazano`. The rule's own random weight settings still apply during generation.
- Generated image history is stored in IndexedDB.
- History uses paged thumbnails and Blob storage, with clear, favorite, and unfavorite actions. Generation and favorite changes preserve the current library tab and page, while the Up/Down arrow keys continue across page boundaries.
- Image2Image, Vibe Transfer, and Precise Reference drafts survive page reloads.
- Bundled defaults are loaded from `defaults/novelai-defaults.json`.
- `保存預設` saves the current defaults to this browser.
- `啟用預設` applies this browser's saved defaults first, then falls back to bundled defaults.
- `下載預設` exports a defaults JSON file.
- `注入預設` imports a defaults JSON file, saves it to this browser, and applies it.
- Image downloads can be saved with prompt metadata or as a pure image.
- Metadata import supports PNG text chunks and NovelAI Alpha/RGB stealth metadata.
- Pure-image downloads remove PNG text chunks and NovelAI Alpha/RGB stealth metadata.
- External PNG/JPEG/WebP/GIF files can be selected or dropped, cleaned locally, and downloaded as a new static `-clean.png`. Re-encoding removes source EXIF/XMP/text metadata and known NovelAI Alpha/RGB stealth metadata without uploading or saving to history. Animated files export only one frame. Limit: 50 MB and 40 million pixels per image; unsupported browsers fail without downloading the original.

## Checks

```bash
node --check novelai.js
node --test
node scripts/build-standalone.mjs
```
