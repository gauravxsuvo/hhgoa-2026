import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { list } from "@vercel/blob";
import { BRAND } from "@/lib/brand";

interface ShareMeta {
  imageUrl: string;
  format: "pfp" | "card";
}

async function getShareMeta(slug: string): Promise<ShareMeta | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  const { blobs } = await list({ prefix: `shares/${slug}` });
  const pngBlob = blobs.find((b) => b.pathname.endsWith(".png"));
  const jsonBlob = blobs.find((b) => b.pathname.endsWith(".json"));
  if (!pngBlob) return null;

  let format: "pfp" | "card" = "pfp";
  if (jsonBlob) {
    try {
      const res = await fetch(jsonBlob.url, { cache: "no-store" });
      const meta = await res.json();
      if (meta.format === "card") format = "card";
    } catch {
      // fall back to default format label
    }
  }
  return { imageUrl: pngBlob.url, format };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getShareMeta(slug);
  if (!data) return { title: "Frame not found | HH Goa" };

  const title =
    data.format === "card"
      ? "My Hacker House Goa 2026 Builder ID"
      : "My Hacker House Goa 2026 profile frame";
  const description = `Made with the HH Goa 2026 frame generator. ${BRAND.hashtag}`;

  return {
    title,
    description,
    openGraph: { title, description, images: [data.imageUrl], type: "website" },
    twitter: { card: "summary_large_image", title, description, images: [data.imageUrl] },
  };
}

export default async function SharePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getShareMeta(slug);
  if (!data) notFound();

  return (
    <div className="mx-auto flex min-h-full max-w-lg flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={data.imageUrl}
        alt="Hacker House Goa 2026 frame"
        className="w-full max-w-sm rounded-2xl shadow-2xl shadow-black/40"
      />
      <div className="flex w-full max-w-sm flex-col gap-3">
        <a href={data.imageUrl} download className="pixel-btn bg-hh-pink text-hh-cream">
          Download PNG
        </a>
        <Link href="/" className="pixel-btn bg-hh-yellow text-hh-green-darker">
          Make your own →
        </Link>
        <a
          href={BRAND.applyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-xs uppercase tracking-widest text-hh-cream/60 hover:text-hh-yellow"
        >
          Apply to Hacker House Goa 2026
        </a>
      </div>
    </div>
  );
}
