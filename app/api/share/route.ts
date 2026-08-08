import { NextRequest, NextResponse } from "next/server";
import { put } from "@vercel/blob";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return NextResponse.json({ error: "Sharing isn't configured yet" }, { status: 501 });
    }

    const form = await req.formData();
    const image = form.get("image");
    const format = String(form.get("format") || "pfp");

    if (!(image instanceof Blob)) {
      return NextResponse.json({ error: "Missing image" }, { status: 400 });
    }
    if (image.size > 8 * 1024 * 1024) {
      return NextResponse.json({ error: "Image too large" }, { status: 413 });
    }

    const slug = crypto.randomUUID().replace(/-/g, "").slice(0, 12);

    await put(`shares/${slug}.png`, image, {
      access: "public",
      addRandomSuffix: false,
      contentType: "image/png",
    });

    const meta = { format, createdAt: Date.now() };
    await put(`shares/${slug}.json`, JSON.stringify(meta), {
      access: "public",
      addRandomSuffix: false,
      contentType: "application/json",
    });

    const origin = req.nextUrl.origin;
    return NextResponse.json({ url: `${origin}/s/${slug}`, slug });
  } catch (err) {
    console.error("share upload failed", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
