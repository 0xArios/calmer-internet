# Calmer Internet

**27 free tools that run entirely in your browser. No signup. No uploads. No cookies.**

🌐 Live site: **https://calmer-internet.vercel.app**

Most online file tools wrap a ten-line browser API in cookie banners, fake
countdown timers, and forced sign-ups. Calmer Internet is the opposite: a
quiet workshop of everyday utilities — compress a photo, make a PDF, create a
QR code, trim a video, audit an AI skill — that do their work on your device
and never send your files anywhere. There is no backend, no database, and no
account system. Open a tool, use it, leave.

## Tools

### Images

| Tool | What it does |
| --- | --- |
| [Compress image](https://calmer-internet.vercel.app/tools/compress-image/) | Make JPG, PNG and WebP files lighter without losing the details that matter |
| [Resize & convert](https://calmer-internet.vercel.app/tools/resize-image/) | Set exact pixel dimensions or switch between JPG, PNG and WebP |
| [Crop image](https://calmer-internet.vercel.app/tools/crop-image/) | 1:1, 4:3, 16:9 or custom ratios, with pointer, touch and keyboard controls |
| [Circle crop](https://calmer-internet.vercel.app/tools/circle-crop/) | Cut a photo into a perfect circle with a transparent PNG background |
| [Rotate & flip](https://calmer-internet.vercel.app/tools/rotate-flip/) | Rotate 90° left or right, flip horizontal or vertical |
| [Image format converter](https://calmer-internet.vercel.app/tools/convert-image/) | Convert between JPG, PNG and WebP — PNG to JPG, JPG to PNG, anything to WebP |
| [HEIC to JPG](https://calmer-internet.vercel.app/tools/heic-to-jpg/) | Convert iPhone HEIC photos to JPG or PNG — batch, with a quality slider |
| [Compress PNG](https://calmer-internet.vercel.app/tools/compress-png/) | Lossless PNG re-encode, transparency kept |
| [Compress JPG](https://calmer-internet.vercel.app/tools/compress-jpg/) | JPG quality slider with a live size comparison |
| [Add text to photo](https://calmer-internet.vercel.app/tools/add-text-to-photo/) | Write on a photo — drag the text into place, pick a font and colour |
| [Grid splitter](https://calmer-internet.vercel.app/tools/grid-splitter/) | Split one photo into a 3×3, 3×2 or 3×1 grid for your Instagram feed, numbered in posting order |
| [Watermark](https://calmer-internet.vercel.app/tools/watermark/) | Stamp a photo with a text or logo watermark — position, size and opacity |
| [Resize for Instagram](https://calmer-internet.vercel.app/tools/resize-instagram/) | Square posts, portraits, stories and reels — 1:1, 4:5, 9:16 and landscape |
| [Resize for YouTube thumbnail](https://calmer-internet.vercel.app/tools/resize-youtube-thumbnail/) | Exactly 1280×720, 16:9, fit or cropped |

### Video

| Tool | What it does |
| --- | --- |
| [Compress video](https://calmer-internet.vercel.app/tools/video/compress/) | Shrink a video file locally, no upload queue |
| [Trim video](https://calmer-internet.vercel.app/tools/video/trim/) | Cut a clip to the part you need |
| [Extract audio](https://calmer-internet.vercel.app/tools/video/extract-audio/) | Pull the audio track out of a video as MP3 |

### Documents & text

| Tool | What it does |
| --- | --- |
| [Images to PDF](https://calmer-internet.vercel.app/tools/images-to-pdf/) | Turn a set of images into one clean, ordered PDF |
| [Markdown to PDF](https://calmer-internet.vercel.app/tools/markdown-to-pdf/) | Paste Markdown, preview it live, save it as a real-text PDF |
| [QR code generator](https://calmer-internet.vercel.app/tools/qr-code/) | QR codes for links, text and Wi-Fi networks |
| [Password generator](https://calmer-internet.vercel.app/tools/password-generator/) | Secure passwords generated on your device |
| [Text tools](https://calmer-internet.vercel.app/tools/password-generator/) | Everyday text utilities alongside the password generator |
| [Word counter](https://calmer-internet.vercel.app/tools/word-counter/) | Count words, characters and reading time as you type |
| [Instagram fonts](https://calmer-internet.vercel.app/tools/instagram-fonts/) | Bold, italic, script and more — copy-paste fancy text for your bio and captions |
| [Instagram line breaks](https://calmer-internet.vercel.app/tools/instagram-line-breaks/) | Keep the blank lines in your Instagram captions with an invisible line-break character |

### AI, in your browser

| Tool | What it does |
| --- | --- |
| [Skill Review](https://calmer-internet.vercel.app/tools/skill-review/) | Inspect an AI skill (SKILL.md) for suspicious instructions and code before installing it |
| [Micro Agents](https://calmer-internet.vercel.app/tools/micro-agents/) | Tiny AI models that run in your browser — chat, speech-to-text, OCR, translation and more |

## How it works

Everything is client-side. Image, PDF, QR, password and text work happens in
plain browser JavaScript (Canvas and ImageBitmap for photos). Video uses
WebCodecs first with a single-thread ffmpeg.wasm fallback — the headers for
that are scoped to `/tools/video/` only. Micro Agents load small open models
through Transformers.js and cache them in the browser; nothing is sent to a
server. Skill Review scans locally and never executes skill code or calls an
LLM; its optional GitHub mode only fetches public files you ask for.

Built with [Astro](https://astro.build) (static output) and vanilla
JavaScript and CSS. Fonts are self-hosted (Inter + Instrument Serif via
Fontsource). No UI frameworks, no cookies, no tracking pixels — anonymous
page-view counts only.

## Run it locally

```sh
npm install
npm run dev      # local dev server
npm run build    # static output in dist/
npm run preview  # serve the production build
```

No environment variables are required. The `prebuild` hook copies the pinned
FFmpeg.wasm runtime from `node_modules` into the gitignored `public/ffmpeg/`
folder; those generated files are not committed.

## Deploy

The live site is deployed on Vercel from `main` (import the repo, build
command `npm run build`, output directory `dist/`). Every push to `main`
deploys automatically.

## Project structure

```
src/
  pages/          # home, about, privacy, advertise + one page per tool
  pages/tools/    # tool pages (Astro)
  scripts/        # one vanilla JS module per tool
  components/     # header, footer, tool shell, ad slot (ads off in V1)
  layouts/        # base layout, fonts, SEO
  styles/         # global.css — the whole design system
public/           # favicon, OG image, robots.txt
```

`BUILD_NOTES.md` is the running log of what was built, changed and verified,
newest first.

## Privacy

Tools run directly in your browser. Your files stay on your device — no
upload queue, no account, no fuss. See
[Privacy](https://calmer-internet.vercel.app/privacy/) on the live site.

## License

[MIT](LICENSE) — use it, fork it, learn from it.

## Contact

Questions or ideas: **dazai0x13@gmail.com**
