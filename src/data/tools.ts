export interface ToolMeta {
  slug: string;
  url: string;
  name: string;
  category: 'Images' | 'Documents' | 'Text & Security' | 'Video' | 'AI' | 'Text';
  categorySlug: string;
  shortDesc: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  formats: string[];
  icon:
    | 'image-down'
    | 'resize'
    | 'crop'
    | 'circle'
    | 'rotate'
    | 'convert'
    | 'instagram'
    | 'youtube'
    | 'text'
    | 'file-pdf'
    | 'markdown'
    | 'qr'
    | 'lock'
    | 'video'
    | 'shield'
    | 'micro';
  isNew?: boolean;
  related: string[];
}

export const TOOL_CATEGORIES = [
  { name: 'Images', slug: 'images', index: '01', blurb: 'Lossless and lossy compression, exact resizing, format conversion, and framing.' },
  { name: 'Documents', slug: 'documents', index: '02', blurb: 'Turn photos or Markdown notes into clean, printable PDFs without cloud converters.' },
  { name: 'Text & Security', slug: 'text-security', index: '03', blurb: 'Offline QR codes for links and Wi-Fi, cryptographic passwords, and text cleanup.' },
  { name: 'Video', slug: 'video', index: '04', blurb: 'Local WebAssembly video compression, trimming, and audio extraction.' },
  { name: 'AI', slug: 'ai', index: '05', blurb: 'Prompt-injection skill auditing and tiny in-browser AI models.' },
  { name: 'Text', slug: 'text', index: '06', blurb: 'Instagram-ready text tools — fancy fonts for bios and captions that keep their line breaks.' },
] as const;

export const TOOLS: ToolMeta[] = [
  {
    slug: 'compress-image',
    url: '/tools/compress-image/',
    name: 'Compress Image',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Make JPG, PNG, and WebP files lighter without losing the details that matter.',
    seoTitle: 'Compress Image Online Free — JPG, PNG & WebP Optimizer',
    seoDescription:
      'Compress JPG, PNG, and WebP images directly in your browser. Reduce photo file size privately with live quality preview and zero server uploads.',
    keywords: [
      'compress image',
      'image compressor',
      'reduce jpg size',
      'compress png',
      'webp optimizer',
      'private image compression',
      'offline image compressor',
    ],
    formats: ['JPG', 'PNG', 'WebP', 'Zero upload'],
    icon: 'image-down',
    related: ['resize-image', 'crop-image', 'images-to-pdf'],
  },
  {
    slug: 'resize-image',
    url: '/tools/resize-image/',
    name: 'Resize & Convert Image',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Set exact pixel dimensions or switch between JPG, PNG, and WebP in seconds.',
    seoTitle: 'Resize Image Online Free — By Pixels, % or KB',
    seoDescription:
      'Resize images online free — exact pixels, percentage or target KB. JPG, PNG & WebP, no upload, no sign-up.',
    keywords: [
      'resize image',
      'image resizer',
      'convert jpg to webp',
      'png to jpg converter',
      'change image dimensions',
      'browser image converter',
    ],
    formats: ['Pixels / %', 'JPG ↔ PNG ↔ WebP', 'Aspect lock'],
    icon: 'resize',
    related: ['compress-image', 'crop-image', 'images-to-pdf'],
  },
  {
    slug: 'crop-image',
    url: '/tools/crop-image/',
    name: 'Crop Image',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Frame photos to 1:1 square, 4:3, 16:9, or custom ratios with keyboard and touch support.',
    seoTitle: 'Crop Image Online Free — Square, 4:3, 16:9 & Custom Frame',
    seoDescription:
      'Crop photos to square, 4:3, 16:9, or custom aspect ratios in your browser. Private client-side photo cropping with no account required.',
    keywords: [
      'crop image',
      'photo cropper',
      'crop to 16:9',
      'square profile crop',
      'aspect ratio cropper',
      'offline image crop',
    ],
    formats: ['1:1', '4:3', '16:9', 'Custom'],
    icon: 'crop',
    related: ['resize-image', 'compress-image', 'images-to-pdf'],
  },
  {
    slug: 'circle-crop',
    url: '/tools/circle-crop/',
    name: 'Circle Crop',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Cut a photo into a perfect circle with a transparent background for avatars and profile pictures.',
    seoTitle: 'Circle Crop Image Online — Transparent PNG Avatar Maker',
    seoDescription:
      'Crop any image into a perfect circle in your browser. Drag to position, adjust the size, and download a transparent PNG for avatars and profile pictures.',
    keywords: [
      'circle crop image',
      'crop image into circle',
      'circular image cropper',
      'transparent png avatar',
      'round profile picture maker',
      'circle photo crop',
    ],
    formats: ['PNG', 'Transparent', 'Drag to position'],
    icon: 'circle',
    related: ['crop-image', 'resize-image', 'compress-image'],
  },
  {
    slug: 'rotate-flip',
    url: '/tools/rotate-flip/',
    name: 'Rotate & Flip Image',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Rotate photos 90° left or right and flip them horizontally or vertically, right in your browser.',
    seoTitle: 'Rotate & Flip Image Online — Free Photo Rotator',
    seoDescription:
      'Rotate images 90 degrees left or right and flip them horizontally or vertically in your browser. Fix sideways photos privately with no upload.',
    keywords: [
      'rotate image',
      'flip image',
      'rotate photo 90 degrees',
      'flip image horizontal',
      'fix sideways photo',
      'rotate png jpg',
    ],
    formats: ['90° Rotate', 'Flip H / V', 'JPG / PNG / WebP'],
    icon: 'rotate',
    related: ['crop-image', 'circle-crop', 'compress-image'],
  },
  {
    slug: 'convert-image',
    url: '/tools/convert-image/',
    name: 'Image Format Converter',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Convert between JPG, PNG and WebP in one place — PNG to JPG, JPG to PNG, or anything to WebP.',
    seoTitle: 'PNG to JPG Converter — Free JPG, PNG & WebP Converter',
    seoDescription:
      'Convert PNG to JPG, JPG to PNG, JPG to WebP & WebP to JPG online free. No upload, no sign-up, batch.',
    keywords: [
      'png to jpg',
      'jpg to png',
      'image to webp',
      'convert png to jpg',
      'convert jpg to png',
      'image format converter',
      'webp converter',
    ],
    formats: ['JPG ↔ PNG ↔ WebP', 'Quality control', 'No upload'],
    icon: 'convert',
    related: ['compress-image', 'resize-image', 'heic-to-jpg'],
  },
  {
    slug: 'heic-to-jpg',
    url: '/tools/heic-to-jpg/',
    name: 'HEIC to JPG',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Convert iPhone HEIC photos to JPG or PNG in your browser — batch, with a quality slider.',
    seoTitle: 'Batch HEIC to JPG Converter Online Free — iPhone Photos to JPG',
    seoDescription:
      'Batch convert HEIC photos to JPG free in your browser. iPhone photos to JPG or PNG, download all as ZIP, no upload, no signup — your files never leave your device.',
    keywords: [
      'heic to jpg',
      'heic to jpg converter online free',
      'convert heic to jpg',
      'iphone photo to jpg',
      'heif to jpg',
    ],
    formats: ['HEIC / HEIF', 'JPG / PNG', 'Batch + ZIP'],
    icon: 'convert',
    isNew: true,
    related: ['convert-image', 'compress-image', 'resize-image'],
  },
  {
    slug: 'resize-instagram',
    url: '/tools/resize-instagram/',
    name: 'Resize for Instagram',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Resize photos for Instagram posts, portraits, stories and reels — 1:1, 4:5, 9:16 and landscape, ready to upload.',
    seoTitle: 'Resize Image for Instagram Free — Post, Story, Reel',
    seoDescription:
      'Resize any photo for Instagram free in your browser — 1080×1080 post, 1080×1350 portrait, 1080×1920 story & reel. No upload, no signup.',
    keywords: [
      'resize image for instagram',
      'instagram post size',
      'instagram story size 1080x1920',
      'resize photo for instagram',
      'instagram image resizer',
      '1080x1080',
    ],
    formats: ['1:1 · 1080²', '4:5 · 1080×1350', '9:16 · 1080×1920', 'Fit / Fill'],
    icon: 'instagram',
    related: ['resize-image', 'circle-crop', 'compress-image'],
  },
  {
    slug: 'resize-youtube-thumbnail',
    url: '/tools/resize-youtube-thumbnail/',
    name: 'Resize for YouTube Thumbnail',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Resize any image to the perfect YouTube thumbnail size — 1280×720, 16:9, ready to upload.',
    seoTitle: 'Resize Image for YouTube Thumbnail — 1280×720 (16:9)',
    seoDescription:
      'Resize any image to a YouTube thumbnail 1280×720 (16:9) free in your browser. Under 2 MB, no upload, no signup.',
    keywords: [
      'resize image for youtube thumbnail',
      'youtube thumbnail size',
      '1280x720 thumbnail',
      'youtube thumbnail resizer',
      'thumbnail maker',
    ],
    formats: ['1280×720', '16:9', 'Fit / Fill'],
    icon: 'youtube',
    related: ['resize-image', 'resize-instagram', 'compress-image'],
  },
  {
    slug: 'compress-png',
    url: '/tools/compress-png/',
    name: 'Compress PNG',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Shrink PNG files by re-encoding them in your browser — same pixels, smaller file, transparency kept.',
    seoTitle: 'Compress PNG Online Free — Reduce PNG File Size',
    seoDescription:
      'Compress PNG free in your browser — reduce PNG file size without losing transparency. No upload, no signup, no 5 MB limit.',
    keywords: [
      'compress png',
      'reduce png size',
      'png compressor',
      'png optimizer',
      'shrink png file',
      'compress png online free',
    ],
    formats: ['PNG', 'Lossless', 'Transparency kept'],
    icon: 'image-down',
    related: ['compress-jpg', 'compress-image', 'convert-image'],
  },
  {
    slug: 'compress-jpg',
    url: '/tools/compress-jpg/',
    name: 'Compress JPG',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Shrink JPG photos with a quality slider — smaller files for the web, with a live size comparison.',
    seoTitle: 'Compress JPG Online Free — Reduce JPG File Size',
    seoDescription:
      'Compress JPG free in your browser — reduce JPG file size with a quality slider. No upload, no signup, no 5 MB limit.',
    keywords: [
      'compress jpg',
      'reduce jpg size',
      'jpg compressor',
      'jpeg optimizer',
      'shrink jpg file',
      'compress jpg online free',
    ],
    formats: ['JPG', 'Quality slider', 'Size compare'],
    icon: 'image-down',
    related: ['compress-png', 'compress-image', 'convert-image'],
  },
  {
    slug: 'add-text-to-photo',
    url: '/tools/add-text-to-photo/',
    name: 'Add Text to Photo',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Write text on any photo — drag it into place, pick a font, size and colour, then download.',
    seoTitle: 'Add Text to Photo Online Free — Write on Pictures',
    seoDescription:
      'Add text to a photo free in your browser — pick a font, size and colour, drag it into place. No signup, no watermark, no upload.',
    keywords: [
      'add text to photo',
      'write text on image',
      'text on picture',
      'caption photo online',
      'add text to image free',
    ],
    formats: ['Drag to place', 'Fonts & colours', 'JPG / PNG'],
    icon: 'text',
    related: ['circle-crop', 'resize-instagram', 'compress-image'],
  },
  {
    slug: 'grid-splitter',
    url: '/tools/grid-splitter/',
    name: 'Grid Splitter',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Split one photo into a 3×3, 3×2 or 3×1 grid for your Instagram feed — numbered in posting order.',
    seoTitle: 'Instagram Grid Splitter — Split Photo into 3×3 Tiles',
    seoDescription:
      'Split a photo into Instagram grid tiles free in your browser — 3×3, 1×3 carousel & more. Download as ZIP, post in reverse order.',
    keywords: [
      'instagram grid splitter',
      'split photo into grid',
      'instagram grid maker',
      '3x3 grid instagram',
      'split image for instagram',
    ],
    formats: ['3×3 · 9 tiles', '3×2 · 6 tiles', 'ZIP download'],
    icon: 'crop',
    isNew: true,
    related: ['resize-instagram', 'circle-crop', 'crop-image'],
  },
  {
    slug: 'watermark',
    url: '/tools/watermark/',
    name: 'Watermark',
    category: 'Images',
    categorySlug: 'images',
    shortDesc: 'Stamp your photos with a text or logo watermark — position, size and opacity, then download at full resolution.',
    seoTitle: 'Add Watermark to Photo Online Free — Text & Logo Watermark',
    seoDescription:
      'Add a watermark to a photo free in your browser — text or logo, opacity, position or tiled. Batch supported. No upload, no signup.',
    keywords: [
      'add watermark to photo',
      'watermark image online',
      'photo watermark maker',
      'logo watermark',
      'watermark maker free',
    ],
    formats: ['Text / Logo', '9 positions', 'JPG / PNG / WebP'],
    icon: 'text',
    isNew: true,
    related: ['add-text-to-photo', 'compress-image', 'resize-instagram'],
  },
  {
    slug: 'images-to-pdf',
    url: '/tools/images-to-pdf/',
    name: 'Images to PDF',
    category: 'Documents',
    categorySlug: 'documents',
    shortDesc: 'Combine and reorder JPG or PNG images into one clean, printable PDF.',
    seoTitle: 'JPG to PDF Converter — Free, Offline, No Upload',
    seoDescription:
      'Convert JPG & PNG images to PDF free in your browser. Combine multiple photos into one PDF — no upload, no signup, no watermark.',
    keywords: [
      'images to pdf',
      'jpg to pdf',
      'png to pdf',
      'combine photos into pdf',
      'offline pdf maker',
      'private pdf converter',
    ],
    formats: ['A4', 'Letter', 'Fit-to-image', 'Reorder'],
    icon: 'file-pdf',
    related: ['markdown-to-pdf', 'resize-pdf', 'compress-image'],
  },
  {
    slug: 'markdown-to-pdf',
    url: '/tools/markdown-to-pdf/',
    name: 'Markdown to PDF',
    category: 'Documents',
    categorySlug: 'documents',
    shortDesc: 'Paste Markdown and save a clean, selectable-text PDF with tables and code blocks.',
    seoTitle: 'Markdown to PDF Converter — Clean Printable Documents',
    seoDescription:
      'Convert Markdown to PDF free in your browser. Paste .md or ChatGPT text and download a clean, printable PDF — no upload, no signup.',
    keywords: [
      'markdown to pdf',
      'md to pdf',
      'markdown converter',
      'printable markdown',
      'markdown to html',
      'client-side markdown pdf',
    ],
    formats: ['.md', 'PDF', 'HTML', 'Tables & Code'],
    icon: 'markdown',
    isNew: true,
    related: ['images-to-pdf', 'resize-pdf', 'skill-review'],
  },
  {
    slug: 'resize-pdf',
    url: '/tools/resize-pdf/',
    name: 'Resize PDF',
    category: 'Documents',
    categorySlug: 'documents',
    shortDesc: 'Change PDF page size to A4, A5, Letter or a custom scale — text stays selectable.',
    seoTitle: 'Resize PDF Online Free — Change Page Size to A4, A5 or Letter',
    seoDescription:
      'Resize PDF pages free in your browser. Convert page size to A4, A5, Letter or Legal, or scale by percentage — no upload, no signup.',
    keywords: [
      'resize pdf',
      'change pdf page size',
      'pdf to a4',
      'a4 to a5 pdf',
      'scale pdf pages',
      'offline pdf resizer',
    ],
    formats: ['A4', 'A5', 'Letter', 'Scale %'],
    icon: 'file-pdf',
    isNew: true,
    related: ['images-to-pdf', 'markdown-to-pdf', 'compress-image'],
  },
  {
    slug: 'qr-code',
    url: '/tools/qr-code/',
    name: 'QR Code Generator',
    category: 'Text & Security',
    categorySlug: 'text-security',
    shortDesc: 'Create a downloadable PNG or SVG QR code for a URL, text, or Wi-Fi network.',
    seoTitle: 'Free QR Code Generator — No Signup, PNG & SVG',
    seoDescription:
      'Free QR code generator for links, text & Wi-Fi. No signup, no expiry — download PNG or SVG, 100% in your browser.',
    keywords: [
      'qr code generator',
      'wifi qr code',
      'free qr maker',
      'svg qr code',
      'offline qr generator',
      'no tracking qr code',
    ],
    formats: ['URL', 'Wi-Fi', 'SVG / PNG'],
    icon: 'qr',
    related: ['password-generator', 'compress-image', 'markdown-to-pdf'],
  },
  {
    slug: 'password-generator',
    url: '/tools/password-generator/',
    name: 'Password & Text Utilities',
    category: 'Text & Security',
    categorySlug: 'text-security',
    shortDesc: 'Generate cryptographic passwords and count, deduplicate, or transform text.',
    seoTitle: 'Free Password Generator — Strong & Random, No Signup',
    seoDescription:
      'Generate strong, random passwords free — cryptographic & offline, nothing stored or sent. Custom length, symbols & passphrases.',
    keywords: [
      'password generator',
      'random password',
      'word counter',
      'character counter',
      'remove duplicate lines',
      'case converter',
      'offline text tools',
    ],
    formats: ['Web Crypto', 'Word Count', 'Dedupe'],
    icon: 'lock',
    related: ['qr-code', 'markdown-to-pdf', 'word-counter'],
  },
  {
    slug: 'word-counter',
    url: '/tools/word-counter/',
    name: 'Word Counter',
    category: 'Text & Security',
    categorySlug: 'text-security',
    shortDesc: 'Count words, characters, sentences and paragraphs as you type — live, free, private.',
    seoTitle: 'Word Counter — Free Word & Character Counter Online',
    seoDescription:
      'Count words, characters, sentences and paragraphs free in your browser. Live as you type — no upload, no signup.',
    keywords: [
      'word counter',
      'character counter',
      'count words online',
      'word count checker',
      'free word counter',
    ],
    formats: ['Words', 'Characters', 'Reading time'],
    icon: 'text',
    isNew: true,
    related: ['password-generator', 'qr-code', 'markdown-to-pdf'],
  },
  {
    slug: 'kernel-atlas',
    url: '/tools/kernel-atlas/',
    name: 'Kernel Atlas',
    category: 'Text & Security',
    categorySlug: 'text-security',
    shortDesc: 'Interactive map of the Linux kernel: subsystems, syscalls, journeys, and a defensive attack-surface view.',
    seoTitle: 'Linux Kernel Map — Interactive Kernel Atlas & Syscall Journeys',
    seoDescription:
      'Explore the Linux kernel as a layered interactive map: 25 subsystems, source paths, syscalls, step-by-step syscall journeys, and a defensive attack-surface view. Free, no signup.',
    keywords: [
      'linux kernel map',
      'kernel subsystems diagram',
      'syscall journey',
      'linux kernel architecture',
      'kernel attack surface',
      'user space kernel space',
    ],
    formats: ['25 subsystems', '3 journeys', 'Learn / Attack'],
    icon: 'shield',
    isNew: true,
    related: ['skill-review', 'password-generator', 'micro-agents'],
  },
  {
    slug: 'video',
    url: '/tools/video/',
    name: 'Video Tools',
    category: 'Video',
    categorySlug: 'video',
    shortDesc: 'Compress, trim, convert video, or extract audio locally using FFmpeg in the browser.',
    seoTitle: 'Compress Video Online Free — Trim & Extract Audio',
    seoDescription:
      'Compress, trim and extract audio from videos free in your browser. No upload, no signup, no watermark — your files never leave your device.',
    keywords: [
      'compress video in browser',
      'trim video online',
      'extract audio from video',
      'ffmpeg wasm video tool',
      'private video converter',
      'offline video compressor',
    ],
    formats: ['MP4', 'WebM', 'Trim', 'Audio Extract'],
    icon: 'video',
    related: ['video-compress', 'video-trim', 'video-extract-audio'],
  },
  {
    slug: 'video-compress',
    url: '/tools/video/compress/',
    name: 'Compress Video',
    category: 'Video',
    categorySlug: 'video',
    shortDesc: 'Shrink MP4 & WebM videos smaller in your browser — no upload, no watermark.',
    seoTitle: 'Compress Video Online Free — No Upload, No Watermark',
    seoDescription:
      'Compress video online free in your browser — shrink MP4 & WebM with no upload, no signup, no watermark.',
    keywords: [
      'compress video online free',
      'compress video',
      'reduce video file size',
      'compress mp4',
      'shrink video size',
      'video compressor',
    ],
    formats: ['MP4', 'WebM', '720p / 480p', 'No watermark'],
    icon: 'video',
    related: ['video-trim', 'video-extract-audio', 'video'],
  },
  {
    slug: 'video-trim',
    url: '/tools/video/trim/',
    name: 'Trim Video',
    category: 'Video',
    categorySlug: 'video',
    shortDesc: 'Cut MP4 & WebM videos to the exact seconds, right in your browser.',
    seoTitle: 'Trim Video Online Free — Cut MP4 in Your Browser',
    seoDescription:
      'Trim video online free in your browser — cut MP4 & WebM to the exact seconds, no upload, no signup, no watermark.',
    keywords: [
      'trim video online',
      'trim video',
      'cut video online',
      'trim mp4',
      'cut mp4 online',
    ],
    formats: ['MP4', 'WebM', 'Start / End', 'No watermark'],
    icon: 'video',
    related: ['video-compress', 'video-extract-audio', 'video'],
  },
  {
    slug: 'video-extract-audio',
    url: '/tools/video/extract-audio/',
    name: 'Extract Audio',
    category: 'Video',
    categorySlug: 'video',
    shortDesc: 'Pull the audio out of any video as MP3 or WAV, locally in your browser.',
    seoTitle: 'Extract Audio from Video — Free Video to MP3',
    seoDescription:
      'Extract audio from video free in your browser — video to MP3 & WAV, no upload, no signup, no watermark.',
    keywords: [
      'extract audio from video',
      'video to mp3',
      'video to mp3 converter',
      'extract mp3 from video',
      'video to wav',
    ],
    formats: ['MP3', 'WAV', 'No upload', 'No watermark'],
    icon: 'video',
    related: ['video-compress', 'video-trim', 'video'],
  },
  {
    slug: 'skill-review',
    url: '/tools/skill-review/',
    name: 'Skill Review',
    category: 'AI',
    categorySlug: 'ai',
    shortDesc: 'Audit AI agent skills and SKILL.md bundles for prompt injection and suspicious code.',
    seoTitle: 'Claude Skill Security Scanner — Check Before Install',
    seoDescription:
      'Scan any SKILL.md or agent bundle for prompt injection, hidden instructions, secrets and malware — free, in your browser, nothing uploaded.',
    keywords: [
      'skill review',
      'ai skill scanner',
      'prompt injection scanner',
      'skill.md security',
      'agent skill audit',
      'claude skill checker',
    ],
    formats: ['SKILL.md', 'ZIP / Folder', 'GitHub URL'],
    icon: 'shield',
    related: ['micro-agents', 'markdown-to-pdf', 'password-generator'],
  },
  {
    slug: 'micro-agents',
    url: '/tools/micro-agents/',
    name: 'Micro Agents',
    category: 'AI',
    categorySlug: 'ai',
    shortDesc: 'Tiny ONNX AI models that run in your browser — chat, speech-to-text, OCR, and translation.',
    seoTitle: 'Free Local AI Chat in Your Browser — No Signup, No Upload',
    seoDescription:
      'Free in-browser AI chat, OCR and speech-to-text. Models run locally on your device — no signup, no upload, nothing leaves your browser.',
    keywords: [
      'browser ai',
      'local ai models',
      'webgpu chat',
      'offline ocr',
      'browser speech to text',
      'onnx transformers.js',
    ],
    formats: ['WebGPU', 'Chat', 'OCR', 'Whisper STT'],
    icon: 'micro',
    isNew: true,
    related: ['skill-review', 'video', 'password-generator'],
  },
  {
    slug: 'instagram-fonts',
    url: '/tools/instagram-fonts/',
    name: 'Instagram Fonts',
    category: 'Text',
    categorySlug: 'text',
    shortDesc: 'Turn plain text into bold, italic, script and more — copy-paste styles for your Instagram bio and captions.',
    seoTitle: 'Free Instagram Fonts Generator — Copy & Paste',
    seoDescription:
      'Free Instagram fonts generator — type once, copy bold, italic, cursive & fancy text for your bio, name & captions. No signup, runs in your browser.',
    keywords: [
      'instagram fonts',
      'instagram fonts generator',
      'fancy text generator',
      'bold text for instagram',
      'instagram bio fonts',
      'copy paste fonts',
    ],
    formats: ['Bold / Italic', 'Script / Fraktur', '10 styles'],
    icon: 'instagram',
    isNew: true,
    related: ['instagram-line-breaks', 'resize-instagram', 'add-text-to-photo'],
  },
  {
    slug: 'instagram-line-breaks',
    url: '/tools/instagram-line-breaks/',
    name: 'Instagram Line Breaks',
    category: 'Text',
    categorySlug: 'text',
    shortDesc: 'Keep the blank lines in your Instagram captions — paste, copy, and the line breaks survive.',
    seoTitle: 'Instagram Line Break Generator — Caption Spacer',
    seoDescription:
      'Free Instagram line break generator: keep blank lines in captions & bios. Paste your caption, copy with invisible spacers — no signup.',
    keywords: [
      'instagram line break',
      'instagram line break generator',
      'caption line breaks',
      'instagram caption formatter',
      'keep line breaks instagram',
    ],
    formats: ['2,200 chars', '30 hashtags', 'Copy ready'],
    icon: 'text',
    isNew: true,
    related: ['instagram-fonts', 'resize-instagram', 'add-text-to-photo'],
  },
];

export const TOOL_ICONS: Record<ToolMeta['icon'], string> = {
  'image-down':
    '<rect x="4" y="5" width="16" height="14" rx="1"/><circle cx="9" cy="10" r="1.5"/><path d="m5 17 5-5 3 3 2-2 4 4M22 13v7m-3-3 3 3 3-3"/>',
  resize:
    '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>',
  crop: '<path d="M8 3v13a2 2 0 0 0 2 2h11M3 8h13a2 2 0 0 1 2 2v11"/>',
  circle:
    '<circle cx="12" cy="12" r="8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  rotate: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
  convert: '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>',
  instagram:
    '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  youtube: '<rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9.5v5l4.5-2.5z"/>',
  text: '<path d="M5 6h14M12 6v13M9 19h6"/>',
  'file-pdf':
    '<path d="M7 3h7l5 5v13H7zM14 3v5h5M9 15h2a1.5 1.5 0 0 1 0 3H9v-5m5 5v-5h1a2.5 2.5 0 0 1 0 5h-1m5-5h-2v5m0-2h2"/>',
  qr: '<rect x="4" y="4" width="7" height="7"/><rect x="6" y="6" width="3" height="3"/><rect x="17" y="4" width="3" height="3"/><rect x="4" y="17" width="7" height="3"/><path d="M15 12h2v2h-2zm4 3h2v2h-2zm-4 4h2v2h-2zm-2-7h2m5-8h2v2h-2z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="1"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
  video:
    '<rect x="3" y="5" width="15" height="14" rx="1"/><path d="m18 10 5-3v10l-5-3zM10 9l4 3-4 3z"/>',
  shield: '<path d="M12 3 20 6v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z"/><path d="m8 12 3 3 5-6"/>',
  micro: '<rect x="5" y="5" width="14" height="14" rx="1"/><path d="M9 12h.01M15 12h.01M9 16h6"/>',
  markdown:
    '<path d="M7 3h7l5 5v13H7zM14 3v5h5M9 16l1.5-4 1.5 4 1.5-4 1.5 4"/>',
};

export function getToolBySlug(slug: string): ToolMeta | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export function getRelatedTools(tool: ToolMeta): ToolMeta[] {
  return tool.related
    .map((slug) => getToolBySlug(slug))
    .filter((t): t is ToolMeta => Boolean(t));
}
