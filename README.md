# NovelAI Image Static

Pure static NovelAI image generation page with a responsive generation control bar.

The page loads a versioned script URL so reopening it after an update picks up the current editor behavior without clearing local settings or images.

Supports NovelAI Diffusion V5 Full / Curated and the existing V4.5, V4, and V3 models. V5 uses `params_version: 4` with the Karras noise schedule; Variety+ is disabled, while Vibe Transfer and Precise Reference are hidden until NovelAI adds support.

Live site:

```text
https://nightsay2002.github.io/novelai-image-static/
```

Repository:

```text
https://github.com/NightSay2002/novelai-image-static
```

## Run Locally

```bash
python3 -m http.server 8080
```

Open:

```text
http://localhost:8080/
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
```
