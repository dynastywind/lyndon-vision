# Adding Your Own Photos

This guide is written for the workflow where your originals come out of
Lightroom Classic / Capture One / Phocus at 60–100 MP and you want them
to render fast and sharp on the web.

## TL;DR

1. Export web JPEGs from your editor at the sizes recommended below.
2. Drop the files into `src/assets/photos/`.
3. Edit `src/data/photos.ts` and set the `src` field on each photo.
4. (Optional) Set `HERO_PHOTO` near the top of `src/pages/index.astro`.
5. `npm run dev` → check at `http://localhost:4321`.

## Step 1 — Export sizes

**Short version: export one JPEG per photo, 2560 px on the long edge, q=85.**
The build resizes it to WebP at several widths and the browser picks the right
one; the JPEG itself is never served. The table below is background reading.

You do **not** want to ship 100 MP JPEGs to the web. The browser only
shows about 0.3 — 4 MP at most, depending on the slot. Anything more is
wasted bandwidth.

Recommended export sizes for this site (long edge, sRGB, no profile,
strip metadata):

| Slot                                  | Display logical size | Long edge | Format          | Quality   | Target file size |
| ------------------------------------- | -------------------- | --------- | --------------- | --------- | ---------------- |
| Hero (full-bleed background)          | up to 1920px wide    | **2560**  | JPEG (or AVIF)  | 85 / 70   | 400 — 900 KB     |
| Featured / `wide` card (span-2)       | up to 880px wide     | **2000**  | JPEG (or AVIF)  | 85 / 70   | 250 — 600 KB     |
| Standard / `tall` / `square` card     | up to 600px wide     | **1600**  | JPEG (or AVIF)  | 80 / 65   | 150 — 400 KB     |
| Mobile thumbnail fallback             | up to 600px wide     | 800       | JPEG            | 80        | 60 — 200 KB      |
| About-section portrait                | up to 600px wide     | 1600      | JPEG            | 85        | 200 — 500 KB     |

Why these numbers, given that your sensor is 60 — 100 MP:

- Display devices cap out at around **4K (3840 × 2160 = 8.3 MP)** for
  full-screen, and most laptops are still 1440 × 900 native at 2× DPR
  → effectively 2880 × 1800 = 5 MP. **2560 px on the long edge is the
  practical ceiling for web.**
- A photo card is at most ~440 × 550 logical px on a 1320 px container
  (3-col grid). At 2× DPR that's 880 × 1100 native → **1600 px long
  edge gives you a comfortable 1.5× retina margin.**
- Past quality 85 the JPEG file size grows roughly linearly while
  perceived quality plateaus. 80 — 85 is the sweet spot for online
  display.

### Lightroom Classic export preset

```
File Settings:
  Image Format: JPEG
  Quality:      85
  Color Space:  sRGB
  Limit File Size: (unchecked)

Image Sizing:
  Resize to Fit: Long Edge
  Don't Enlarge: ✓
  Long Edge:    2560
  Resolution:   72 ppi   (irrelevant for web, just put 72)

Output Sharpening:
  Sharpen For: Screen
  Amount:      Standard

Metadata:
  Include: Copyright Only
  Remove Location Info: ✓ (privacy)
```

### Capture One / Phocus equivalents

Both have "Process Recipe" / "Output Recipe" with the same parameters.
Save one recipe named `Web 2560 q85`.

### macOS ImageMagick / sips one-liners

If you'd rather batch from the terminal:

```bash
# 100 MP TIFF → 2560 px long edge JPEG q=85, sRGB, stripped metadata
mogrify -resize '2560x2560>' -quality 85 -strip \
        -colorspace sRGB -path out/ /Users/you/Pictures/exports/*.tif

# Same with sips (built into macOS, slightly slower):
for f in *.jpg; do
  sips --resampleHeightWidthMax 2560 -s format jpeg -s formatOptions 85 \
       "$f" --out "out/$f"
done
```

## Step 2 — Drop the files in

One file per photo in `src/assets/photos/`, named after its `photos.ts` id
(`1-001.jpg`, `2-014.jpg`, …). No size suffixes or extra versions needed.

## Step 3 — Wire it in `src/data/photos.ts`

Set `src` to `'/photos/<file>'`. The path is looked up in
`src/assets/photos/` and optimised automatically:

```ts
{
  id: 'l-001',
  title: 'Glacial Edge',
  date: '2024-02-05',
  location: 'Jökulsárlón, Iceland',
  category: 'Landscape',
  preset: 'mountain',     // still used as a fallback
  palette: 'midnight',    // still used as a fallback
  aspect: 'tall',
  featured: true,
  src: '/photos/l-001.jpg',
  alt: 'A receding glacier shelf at first light, Iceland, 2024',
},
```

When `src` is undefined, the procedural SVG placeholder still renders
— so you can ship the site with only some photos in place and fill in
the rest over time.

## Step 4 — Hero image

Open `src/pages/index.astro`, find the line near the top:

```ts
const HERO_PHOTO: string | undefined = undefined;
```

Set it to a file in `src/assets/photos/`:

```ts
const HERO_PHOTO = '/photos/hero-2560.jpg';
```

The hero applies a dark gradient overlay automatically, so your
original tones don't have to be already-dark — just make sure the
focal point is in the upper-middle of the frame so it isn't covered
by the bottom-fade.

## Panoramas (The Long Frame)

Export the panorama about 8000px wide, put it in `src/assets/photos/`, and add
an entry to `PANORAMAS` near the top of `src/pages/index.astro`. Strips appear
in the order listed.

## Step 5 — How the optimisation works

`src/lib/images.ts` runs every photo through Astro's image pipeline during
`npm run build`. Settings, if you want to tune them:

| Slot          | Widths generated          | Where                 |
| ------------- | ------------------------- | --------------------- |
| Grid card     | 480 / 800 / 960 / 1200    | `PhotoCard.astro`     |
| Lightbox      | 2200 (1600 for portrait)  | `PhotoCard.astro`     |
| Hero          | 960 / 1440 / 1920 / 2560  | `pages/index.astro`   |
| Panorama      | 4000 / 8000               | `pages/index.astro`   |
| About portrait| 480 / 800 / 1200          | `pages/index.astro`   |

Results are cached in `node_modules/.astro`, so only new photos are processed
on later builds.

## Step 6 — Sanity check

```bash
npm run dev       # http://localhost:4321
```

Open DevTools → Network → Img. Check:

- Card images are mostly **under 300 KB**, the hero under 600 KB
- The right size is being served at each viewport (resize the
  window — the browser should swap to a smaller srcset entry)
- In a production build (`npm run build && npm run preview`), images are `image/webp`
- Lazy-loaded cards don't fetch until you scroll near them

If a card is downloading the full original, check that the file is in
`src/assets/photos/` and not `public/photos/`.

## Reference: my recommended pipeline

For someone shooting Hasselblad X2D / Sony A7R V at 60—100 MP:

1. **Cull and edit at full resolution** in Capture One / Lightroom.
2. Export **one web JPEG** per chosen photo: long edge 2560, q=85.
3. Drop it into `src/assets/photos/` and set `src` in `photos.ts`.
4. Keep the print-ready full-resolution versions in your archive,
   never the website. The website is for *deciding to email you* — not
   for delivering high-quality reproductions.
