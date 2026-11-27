# Maya Nr. 30 · Der Podcast zum Magazin

Mobile-first companion player for Maya's 30th birthday magazine, hosted permanently on GitHub Pages:

**Live URL (QR + NFC Target):** `https://davidfriedl.github.io/maya30/`  
**Interactive Sound Preview (before audio upload):** `https://davidfriedl.github.io/maya30/?demo`

## When the Final Podcast Audio Is Ready (Dec 9)

1. Run `master_and_package_episode.py` on your Descript Master WAV to generate:
   - `maya30_podcast.m4a` (48 kHz AAC-LC streaming master, `< 92 MB`)
   - `maya30_podcast_320kbps.mp3` (maximum-quality 320 kbps CBR MP3 download)
2. Commit and push `maya30_podcast.m4a` to the root of this repository:
   ```bash
   cp ~/Podcasts/Maya30_Podcast/05_Final_Release_Web/maya30_podcast.m4a .
   git add maya30_podcast.m4a
   git commit -m "Add final Maya Nr. 30 podcast audio"
   git push
   ```
3. Attach `maya30_podcast_320kbps.mp3` to GitHub Release **`v1`** (powers the yellow **„Podcast herunterladen“** button):
   ```bash
   gh release create v1 ~/Podcasts/Maya30_Podcast/05_Final_Release_Web/maya30_podcast_320kbps.mp3 \
     --title "Maya Nr. 30 · Podcast Audio" \
     --notes "320 kbps MP3 download master"
   ```

## Print-Ready QR Codes (`qr/`)

All files in `qr/` encode `https://davidfriedl.github.io/maya30/` (Version 3-M, 29×29 modules, scan-verified):
- `qr/qr.svg` — Drop-in vector SVG for `booklet-design/assets/qr.svg` (0 margin; white border comes from magazine CSS)
- `qr/qr-standalone.svg` — Standalone print vector SVG with full 4-module white quiet zone
- `qr/qr.png` — High-resolution PNG (`1036×1036 px`) with 4-module white quiet zone
