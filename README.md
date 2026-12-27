# Merry Christmas 2026 | Squaglia Family Edition

Permanent family holiday keepsake webpage for the Squaglia family (featuring Amparo’s note, Jesse’s Cast-Iron Pizza video & recipes, curated playlists, and the Grandma Helen audio archive), plus a print-ready US Letter QR card.

**Planned live site:** https://jw-uxpnw.github.io/squaglia-holiday-2026/

## Repository Structure

```text
squaglia-holiday-2026/
├── site/                                     # Published to GitHub Pages
│   ├── index.html                            # Single-page holiday card (mobile-first)
│   ├── styles.css                            # Spruce, cranberry & warm archival paper design system
│   ├── app.js                                # Recipe tabs, playlists, Grandma Helen listening deck & photo lightbox
│   ├── content.json                          # All editable copy, recipes, playlists, audio tracks & photos
│   └── assets/
│       ├── audio/                            # 11 curated Grandma Helen highlights + complete 47-min 1980 session
│       ├── downloads/                        # Highlights ZIP & printable Cast-Iron Pizza recipe cards PDF
│       ├── helen/                            # Keepsake photos of Grandma Helen
│       ├── photos/                           # Painted portraits of Jesse & Amparo
│       └── video/                            # Cast-Iron Pizza video & poster
├── print/
│   ├── squaglia-holiday-card-2026-letter.pdf # Print-ready US Letter card with static vector SVG QR code
│   └── squaglia-holiday-card-2026-letter.html
├── scripts/
│   └── build_card.py                         # Generates US Letter QR card PDF via headless Chrome
└── .github/workflows/
    └── deploy-pages.yml                      # Auto-deploys site/ to GitHub Pages on push to main
```

## Making Updates

- **Update note, photos, or tracks:** Edit [`site/content.json`](site/content.json) and push to `main`.
- **Rebuild the US Letter print card:**
  ```bash
  /Users/jw/.gemini/antigravity/scratch/holiday-2026/.venv/bin/python scripts/build_card.py
  ```
