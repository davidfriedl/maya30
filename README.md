# Maya Nr. 30 · Der Podcast zum Magazin

Mobile-first companion player for Maya's 30th birthday magazine, hosted permanently on GitHub Pages:

**Live URL (QR + NFC Target):** `https://davidfriedl.github.io/maya30/`

## Live Audio Setup (Final 2:23:54 Mastered Episode)

- **Streaming & Direct Download (`maya30_podcast.m4a`, `< 95 MB`):** Encoded directly from the lossless `Maya30_Final_Master.wav` at `48 kHz` Stereo AAC-LC (`+faststart`) with all **16 embedded chapters**, hosted same-origin on GitHub Pages for instant, never-expiring iOS Safari streaming & scrubbing.
- **Chapters (`chapters.json`):** All 16 final chapters (Intro + F01–F10 + Maya in Zahlen + Werbung Kurvex + Outro & Geburtstagslied) with exact millisecond cue timestamps.
- **Optional Upgrade to Full 345 MB `320 kbps` MP3 Download (GitHub Release `v1`):**
  GitHub caps individual git repo files at `100 MB`. If you want the yellow **Podcast herunterladen** button to serve the full `345 MB` `Maya30_Podcast_Final_320kbps.mp3` (from Google Drive) instead of the ~90 MB M4A:
  1. Create a GitHub Release tagged **`v1`** on `davidfriedl/maya30` and upload `Maya30_Podcast_Final_320kbps.mp3` (up to 2 GB supported).
  2. Set `CONFIG.downloadUrl` in `app.js` to `https://github.com/davidfriedl/maya30/releases/download/v1/Maya30_Podcast_Final_320kbps.mp3`, `CONFIG.downloadFilename` to `'Maya_Nr30_Podcast.mp3'`, and the `.dl-pill` badge in `index.html` back to `MP3`.

## Print-Ready QR Codes (`qr/`)

All files in `qr/` encode `https://davidfriedl.github.io/maya30/` (Version 3-M, 29×29 modules, scan-verified):
- `qr/qr.svg` — Drop-in vector SVG for `booklet-design/assets/qr.svg` (0 margin; white border comes from magazine CSS)
- `qr/qr-standalone.svg` — Standalone print vector SVG with full 4-module white quiet zone
- `qr/qr.png` — High-resolution PNG (`1036×1036 px`) with 4-module white quiet zone
