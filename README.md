# HH Goa 2026: Frame Generator

Unofficial, fan-built shortlisting submission for [Hacker House Goa 2026](https://hhgoa.com). Upload a photo and get a branded frame back in seconds, with no login and one pass.

- **PFP Frame**: a circular profile-picture frame, ready for X.
- **Builder ID Card**: a badge with your photo, name, stack/role, and a generated builder title.

Everything (photo positioning, zoom, rendering) happens client-side on an HTML canvas, so nothing leaves the browser until you tap Share. It handles portrait, landscape, and off-center photos via cover-fit plus drag/pinch/zoom, and converts iPhone HEIC photos automatically.

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- Canvas 2D for compositing (no image-editing dependency)
- `heic2any` for HEIC to JPEG conversion in-browser
- `@vercel/blob` for the optional link-share flow (stores the generated image so the X link preview shows the real graphic instead of a blank card)

## Develop

```bash
npm install
npm run dev
```

## Share flow

- If the browser supports the Web Share API with file attachments (most mobile browsers), the generated image is shared directly.
- Otherwise the app uploads the PNG to Vercel Blob and opens a pre-filled X post linking to `/s/[slug]`, a page with proper `og:image`/`twitter:image` tags so the link unfurls with the actual graphic.
- If Blob isn't configured (no `BLOB_READ_WRITE_TOKEN`), it falls back to downloading the image and opening a text-only X compose window.

## Deploy

Deploy on [Vercel](https://vercel.com/new). To enable the link-share flow, add **Storage → Blob** to the project, which injects `BLOB_READ_WRITE_TOKEN` automatically. See `.env.example`.

Brand colors, fonts, dates, and the hashtag live in [`lib/brand.ts`](lib/brand.ts).
