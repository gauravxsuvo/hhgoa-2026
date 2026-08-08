<p align="center">
  <img src="public/banner.png" alt="HH Goa 2026 Frame Generator banner" width="100%" />
</p>

# HH Goa 2026 Frame Generator

A shortlisting submission for [Hacker House Goa 2026](https://hhgoa.com). Upload a photo and get a branded graphic back in a few seconds: either a circular profile frame ready for X, or a full Builder ID card with your name, stack, and a generated title. There is no login and no waiting around. Everything runs on your own device until you choose to share.

This is an unofficial, fan-built tool. It is not affiliated with 247pm Studio or the official Hacker House Goa organizers.

## What it does

**PFP Frame.** Drop in any photo and it gets cover-fit into a circular frame with the event's branding around the edge, sized for an X profile picture. Drag to reposition, pinch or scroll to zoom.

**Builder ID Card.** The same photo positioning, plus your name, your stack or role, and a builder title. The title can be typed in or generated at random from a pool of Goa-and-hacker-house-flavored options, and rerolled as many times as you like.

Both formats export as a real PNG at full resolution, not a screenshot or a canvas preview. What is on screen is exactly what gets downloaded.

## Why it looks the way it does

The colors, fonts, tagline, and hashtag are pulled directly from the real hhgoa.com: the deep green and yellow palette, the pink accent, the Imbue and Victor Mono typefaces, and the goa sticker motif. The layout and artwork underneath are original, drawn with a hand-built canvas engine rather than a stock template, so the output is unmistakably tied to this event instead of looking like a generic hackathon badge generator.

## Handling real photos

Most people will not crop their photo before uploading it, so the tool does that work instead. Any aspect ratio, portrait or landscape, gets cover-fit into the frame with no gaps or letterboxing, and you can drag, pinch, scroll, or use the zoom slider to fine-tune the crop. iPhone photos in HEIC format are converted to a usable image automatically, in the browser, before anything is drawn.

## Sharing

Tapping Share to X tries a few things in order:

1. On a phone, if the browser supports sharing a file directly, the generated image is handed straight to whatever app you pick, attached and ready to post.
2. Otherwise, the image is uploaded to Vercel Blob storage and a pre-filled X post opens with a link back to a page built specifically for that image, complete with the Open Graph tags needed for the link to unfurl with the actual graphic instead of a blank card.
3. If neither of those is available, the image downloads and a text-only compose window opens so it can be attached by hand.

## Stack

- Next.js (App Router) with TypeScript and Tailwind
- Canvas 2D for all the compositing, no image-editing library involved
- `heic2any` for HEIC conversion in the browser
- `@vercel/blob` for the optional link-share flow
- `motion` for the interface animation

## Running it locally

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Deploying

The project deploys to [Vercel](https://vercel.com/new) with no configuration. To turn on the full link-share experience, add **Storage → Blob** to the Vercel project, which injects the `BLOB_READ_WRITE_TOKEN` environment variable automatically. Without it, sharing still works, it just falls back to the download-and-attach-by-hand path described above. See `.env.example`.

## Project layout

```
app/               routes, layout, the dynamic OG share page, the upload API
components/        the studio UI, the canvas, icons
lib/                brand constants, the canvas drawing engine, builder titles
public/             static assets, including this banner
```

Brand colors, dates, and copy live in one place: `lib/brand.ts`. The actual drawing logic for both formats lives in `lib/canvasDraw.ts`.

## Built by

[GitHub](https://github.com/gauravxsuvo) &middot; [LinkedIn](https://linkedin.com/in/gauravxsuvo) &middot; [X](https://x.com/suvoisreal)
