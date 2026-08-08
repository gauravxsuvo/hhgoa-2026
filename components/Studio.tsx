"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import StudioCanvas from "./StudioCanvas";
import { fileToImage } from "@/lib/imageLoad";
import { randomBuilderTitle } from "@/lib/builderTitles";
import {
  MAX_ZOOM,
  clampTransform,
  getCropBox,
  initialTransform,
  type CardFields,
  type PhotoTransform,
} from "@/lib/canvasDraw";
import { BRAND, FORMAT_META, type ExportFormat } from "@/lib/brand";

type ShareState = "idle" | "preparing" | "shared" | "error";

function buildCaption(format: ExportFormat, fields: CardFields) {
  if (format === "pfp") {
    return `New profile picture, shipping from Hacker House Goa 2026. ${BRAND.hashtag}`;
  }
  const who = fields.name ? fields.name : "A builder";
  const title = fields.title || "Certified Builder";
  return `${who} is heading to Hacker House Goa 2026 as ${title}. ${BRAND.hashtag}`;
}

export default function Studio() {
  const [format, setFormat] = useState<ExportFormat>("pfp");
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [imgLoading, setImgLoading] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);
  const [transform, setTransform] = useState<PhotoTransform>(initialTransform());
  const [fontsReady, setFontsReady] = useState(false);
  const [fields, setFields] = useState<CardFields>({
    name: "",
    role: "",
    title: randomBuilderTitle(),
  });
  const [shareState, setShareState] = useState<ShareState>("idle");
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      document.fonts.load('700 100px "Imbue"'),
      document.fonts.load('600 100px "Imbue"'),
      document.fonts.load('500 100px "Imbue"'),
      document.fonts.load('700 30px "Victor Mono"'),
      document.fonts.load('600 30px "Victor Mono"'),
      document.fonts.ready,
    ]).finally(() => {
      if (!cancelled) setFontsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleFile = useCallback(async (file: File) => {
    setImgError(null);
    setImgLoading(true);
    try {
      const image = await fileToImage(file);
      setImg(image);
      setTransform(initialTransform());
    } catch (e) {
      setImgError(e instanceof Error ? e.message : "Could not read that photo.");
    } finally {
      setImgLoading(false);
    }
  }, []);

  const onFormatChange = useCallback((next: ExportFormat) => {
    setFormat(next);
    setTransform(initialTransform());
  }, []);

  const onZoomSlider = useCallback(
    (value: number) => {
      if (!img) return;
      const box = getCropBox(format);
      setTransform((t) =>
        clampTransform({ ...t, scale: value }, img.naturalWidth, img.naturalHeight, box)
      );
    },
    [img, format]
  );

  const resetPosition = useCallback(() => setTransform(initialTransform()), []);

  const rerollTitle = useCallback(() => {
    setFields((f) => ({ ...f, title: randomBuilderTitle(f.title) }));
  }, []);

  const exportBlob = useCallback((): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const canvas = canvasRef.current;
      if (!canvas) return reject(new Error("Canvas not ready"));
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))),
        "image/png",
        0.95
      );
    });
  }, []);

  const handleDownload = useCallback(async () => {
    try {
      const blob = await exportBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hhgoa-2026-${format}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      setImgError("Couldn't export the image. Try again.");
    }
  }, [exportBlob, format]);

  const handleShare = useCallback(async () => {
    if (!img) return;
    setShareState("preparing");
    setShareMsg(null);
    const text = buildCaption(format, fields);

    try {
      const blob = await exportBlob();
      const file = new File([blob], `hhgoa-2026-${format}.png`, { type: "image/png" });

      const nav = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
        share?: (data: ShareData) => Promise<void>;
      };

      if (nav.canShare && nav.canShare({ files: [file] }) && nav.share) {
        try {
          await nav.share({ files: [file], text, title: BRAND.eventName });
          setShareState("shared");
          return;
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") {
            setShareState("idle");
            return;
          }
        }
      }

      try {
        const form = new FormData();
        form.append("image", blob, "frame.png");
        form.append("format", format);
        const res = await fetch("/api/share", { method: "POST", body: form });
        if (!res.ok) throw new Error("upload-failed");
        const data: { url: string } = await res.json();
        const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
          text
        )}&url=${encodeURIComponent(data.url)}`;
        window.open(tweetUrl, "_blank", "noopener,noreferrer");
        setShareState("shared");
      } catch {
        await handleDownload();
        const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(tweetUrl, "_blank", "noopener,noreferrer");
        setShareMsg("We downloaded your image — attach it to the tweet that just opened.");
        setShareState("shared");
      }
    } catch {
      setShareState("error");
      setShareMsg("Something went wrong preparing your share. Try downloading instead.");
    }
  }, [img, format, fields, exportBlob, handleDownload]);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const meta = FORMAT_META[format];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <header className="flex flex-col items-center gap-2 pb-8 text-center sm:pb-10">
        <p className="font-mono text-xs font-semibold tracking-[0.3em] text-hh-yellow/80">
          {BRAND.location} · {BRAND.dates}
        </p>
        <h1 className="font-display text-4xl font-semibold text-hh-cream sm:text-5xl md:text-6xl">
          Build your <span className="text-hh-yellow">#FrameInGoa</span>
        </h1>
        <p className="max-w-xl font-mono text-sm text-hh-cream/70 sm:text-base">
          Upload a photo. Get a Hacker House Goa 2026 profile frame or Builder ID card in seconds.
          Download it, or share it straight to X.
        </p>
      </header>

      <div className="mb-6 flex justify-center">
        <div className="inline-flex rounded-full border-2 border-hh-yellow/40 bg-black/20 p-1">
          {(Object.keys(FORMAT_META) as ExportFormat[]).map((f) => (
            <button
              key={f}
              onClick={() => onFormatChange(f)}
              className={`rounded-full px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest transition sm:px-6 sm:text-sm ${
                format === f
                  ? "bg-hh-yellow text-hh-green-darker"
                  : "text-hh-cream/70 hover:text-hh-cream"
              }`}
            >
              {FORMAT_META[f].label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start">
        <div className="flex flex-col items-center gap-4">
          <div
            className="relative w-full max-w-[520px]"
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
          >
            <StudioCanvas
              format={format}
              img={img}
              transform={transform}
              fields={fields}
              onTransformChange={setTransform}
              fontsReady={fontsReady}
              canvasRef={canvasRef}
            />
            {!img && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className={`absolute inset-4 flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed text-center transition ${
                  dragOver
                    ? "border-hh-yellow bg-hh-green-darker/70"
                    : "border-hh-cream/30 bg-hh-green-darker/40 hover:border-hh-yellow/60"
                }`}
              >
                <span className="font-display text-2xl text-hh-yellow sm:text-3xl">
                  Drop a photo
                </span>
                <span className="font-mono text-xs text-hh-cream/70 sm:text-sm">
                  or tap to choose · JPG, PNG, HEIC
                </span>
              </button>
            )}
            {imgLoading && (
              <div className="absolute inset-4 flex items-center justify-center rounded-xl bg-hh-green-darker/80">
                <span className="font-mono text-sm text-hh-yellow">Reading photo…</span>
              </div>
            )}
          </div>

          {img && (
            <div className="w-full max-w-[520px] space-y-3 rounded-xl border border-hh-cream/15 bg-black/15 p-4">
              <div className="flex items-center justify-between font-mono text-xs uppercase tracking-widest text-hh-cream/60">
                <span>Drag photo to reposition</span>
                <button onClick={resetPosition} className="text-hh-yellow hover:underline">
                  Reset
                </button>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-hh-cream/60">−</span>
                <input
                  type="range"
                  min={1}
                  max={MAX_ZOOM}
                  step={0.01}
                  value={transform.scale}
                  onChange={(e) => onZoomSlider(parseFloat(e.target.value))}
                  className="flex-1"
                  aria-label="Zoom"
                />
                <span className="font-mono text-xs text-hh-cream/60">+</span>
              </div>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="font-mono text-xs text-hh-cream/60 underline hover:text-hh-yellow"
              >
                Use a different photo
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.heic,.heif"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
              e.target.value = "";
            }}
          />

          {imgError && (
            <p className="font-mono text-sm text-hh-pink" role="alert">
              {imgError}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div className="rounded-2xl border border-hh-cream/15 bg-black/15 p-5">
            <p className="mb-1 font-mono text-xs uppercase tracking-widest text-hh-cream/50">
              {meta.sub} · {meta.w}×{meta.h}
            </p>

            {format === "card" && (
              <div className="mt-3 flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-mono text-xs uppercase tracking-widest text-hh-cream/60">
                    Name
                  </span>
                  <input
                    value={fields.name}
                    onChange={(e) => setFields((f) => ({ ...f, name: e.target.value }))}
                    maxLength={40}
                    placeholder="Ada Lovelace"
                    className="rounded-lg border border-hh-cream/20 bg-hh-green-darker/60 px-3 py-2 font-display text-lg text-hh-cream outline-none placeholder:text-hh-cream/30 focus:border-hh-yellow"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-mono text-xs uppercase tracking-widest text-hh-cream/60">
                    Stack / role
                  </span>
                  <input
                    value={fields.role}
                    onChange={(e) => setFields((f) => ({ ...f, role: e.target.value }))}
                    maxLength={30}
                    placeholder="Full-stack · Rust & React"
                    className="rounded-lg border border-hh-cream/20 bg-hh-green-darker/60 px-3 py-2 font-mono text-sm text-hh-cream outline-none placeholder:text-hh-cream/30 focus:border-hh-yellow"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-mono text-xs uppercase tracking-widest text-hh-cream/60">
                    Builder title
                  </span>
                  <div className="flex gap-2">
                    <input
                      value={fields.title}
                      onChange={(e) => setFields((f) => ({ ...f, title: e.target.value }))}
                      maxLength={40}
                      className="flex-1 rounded-lg border border-hh-cream/20 bg-hh-green-darker/60 px-3 py-2 font-mono text-sm text-hh-cream outline-none placeholder:text-hh-cream/30 focus:border-hh-yellow"
                    />
                    <button
                      onClick={rerollTitle}
                      title="Generate a new title"
                      className="rounded-lg border border-hh-yellow/50 px-3 font-mono text-sm text-hh-yellow hover:bg-hh-yellow/10"
                    >
                      ⟳
                    </button>
                  </div>
                </label>
              </div>
            )}

            {format === "pfp" && (
              <p className="mt-2 font-mono text-sm text-hh-cream/60">
                Position your photo, then download — it&rsquo;s ready to set as your X profile
                picture.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <button
              onClick={handleDownload}
              disabled={!img}
              className="pixel-btn bg-hh-pink text-hh-cream disabled:cursor-not-allowed disabled:opacity-40"
            >
              Download PNG
            </button>
            <button
              onClick={handleShare}
              disabled={!img || shareState === "preparing"}
              className="pixel-btn bg-hh-yellow text-hh-green-darker disabled:cursor-not-allowed disabled:opacity-40"
            >
              {shareState === "preparing" ? "Preparing…" : `Share to X`}
            </button>
            {shareMsg && (
              <p className="text-center font-mono text-xs text-hh-cream/60">{shareMsg}</p>
            )}
            <p className="text-center font-mono text-xs text-hh-cream/40">
              Tagged {BRAND.hashtag} automatically
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
