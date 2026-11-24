# uri.visuals — Photography, Videography & Post-Production Portfolio (v2)

Cinematic editorial portfolio and built-in **Studio CMS (`/admin`)** for **uri.visuals** (Uriel), rebuilt on **Vite 6 + React 19 + TypeScript 5 + Tailwind CSS v4**.

## Key Highlights & v2 Architecture
- **99.8% Smaller Initial Payload:** All 45 high-resolution photographs live as immutable static WebP assets under [`public/assets/uploads/`](public/assets/uploads) instead of a 7.2 MB render-blocking base64 script, shrinking portfolio metadata ([`public/data/site.json`](public/data/site.json)) to **~16 KB**.
- **Hero Cinema Showreel Engine:** Crossfading Ken Burns showreel across curated wide-format concert & street frames (`reel` mode), plus support for looping background video (`video`), single still (`image`), and minimal solid (`solid`), with Dark Cinema & Warm Archival Light themes.
- **Smart 12-Column Bento Showcase:** Zero-orphan dynamic column packing, 3-mode gallery switcher (`Bento`, `35mm Reel`, `Director's Index`), search & discipline filters (`Photography`, `Videography`, `Editing`), and radial tungsten-gold pointer spotlight.
- **Immersive Project Viewer & Contact Sheet:**
  - **Stage Carousel:** Keyboard (`←` / `→`), touch swipe, scrollable filmstrip, Vimeo/YouTube aspect-ratio lock, and **Theater Mode (`F`)**.
  - **Editorial Contact Sheet (`G`):** Inspect 17–24+ frame shoots at a glance (`FIG. 01` … `FIG. 24`) and jump to any frame.
  - **Before / After Color-Grade Wipe:** Zero-distortion `clip-path` comparison slider.
  - **Shareable Deep Links & Project Switcher:** Direct `?project=<slug>&frame=<n>` URLs and `[` / `]` project navigation.
- **Admin Studio v2 (`/admin` or `Shift + A`):**
  - **Undo / Redo History** (`Cmd/Ctrl + Z` / `Shift + Z`) and IndexedDB local draft auto-save.
  - **Split Live Preview** with Desktop / Tablet / Mobile viewport switching.
  - **Client-Side WebP & Video Processor:** Scales and encodes uploaded photos to WebP blobs in `public/assets/uploads/` and extracts video posters/durations automatically.
  - **Atomic Single-Commit GitHub Publisher:** Uses GitHub's Git Data Trees API so uploading multiple photos, videos, and `public/data/site.json` creates **one single commit** on `main` and triggers **one fast Vercel deployment**.

## Local Development

```bash
npm install
npm run dev
```

- **Portfolio:** `http://localhost:5173/`
- **Admin Studio:** `http://localhost:5173/admin` (or press `Shift + A` on the portfolio)

## Production Build

```bash
npm run build
npm run preview
```
