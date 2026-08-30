# NovelAI Image Static

Pure static NovelAI image generation page with a responsive generation control bar.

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
