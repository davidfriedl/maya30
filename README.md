# Maya Nr. 30 · Der Podcast zum Magazin

Mobile-first companion player for Maya's 30th birthday magazine, hosted permanently on GitHub Pages:

**Live URL (QR + NFC Target):** `https://davidfriedl.github.io/maya30/`  
**Interactive Sound Preview (before audio upload):** `https://davidfriedl.github.io/maya30/?demo`

## When the Final Podcast Audio Is Ready (Dec 9)

Replace the 36-second placeholder audio files with your final mastered episode from `master_and_package_episode.py`:

1. **Streaming file (`maya30_podcast.m4a`, `< 95 MB`):**
   Copy `maya30_podcast.m4a` into this repo root, commit, and push.
2. **Download file (`maya30_podcast_320kbps.mp3`):**
   - **If `< 95 MB`** (up to ~40 min at 320 kbps, or ~50 min at 256 kbps): replace `maya30_podcast_320kbps.mp3` right in this repo root and push — zero extra config needed!
   - **If `> 95 MB`** (for a longer 320 kbps MP3): delete the placeholder `maya30_podcast_320kbps.mp3` from the repo, upload the final MP3 to GitHub Release **`v1`** (supports up to 2 GB), and set `CONFIG.downloadUrl` in `app.js` to `https://github.com/davidfriedl/maya30/releases/download/v1/maya30_podcast_320kbps.mp3`.
3. **Chapter timestamps (`chapters.json`):**
   Update the `"start"` timestamps (`"MM:SS"` or seconds) in `chapters.json` with your final episode timestamps (or drop in the `chapters.json` exported by `analyze_descript_export.py`) and push — the collapsible Chapter Overview updates automatically.

## Print-Ready QR Codes (`qr/`)

All files in `qr/` encode `https://davidfriedl.github.io/maya30/` (Version 3-M, 29×29 modules, scan-verified):
- `qr/qr.svg` — Drop-in vector SVG for `booklet-design/assets/qr.svg` (0 margin; white border comes from magazine CSS)
- `qr/qr-standalone.svg` — Standalone print vector SVG with full 4-module white quiet zone
- `qr/qr.png` — High-resolution PNG (`1036×1036 px`) with 4-module white quiet zone
