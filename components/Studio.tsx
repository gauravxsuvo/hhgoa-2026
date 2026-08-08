"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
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
import { DiceIcon, DownloadIcon, DragHintIcon, ShareIcon, UploadIcon } from "./icons";

type ShareState = "idle" | "preparing" | "shared" | "error";

function buildCaption(format: ExportFormat, fields: CardFields) {
  if (format === "pfp") {
    return `New profile picture, shipping from Hacker House Goa 2026. ${BRAND.hashtag}`;
  }
  const who = fields.name ? fields.name : "A builder";
  const title = fields.title || "Certified Builder";
  return `${who} is heading to Hacker House Goa 2026 as ${title}. ${BRAND.hashtag}`;
}

const springy = { type: "spring" as const, stiffness: 420, damping: 32 };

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
  const [toast, setToast] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const handleFile = useCallback(async (file: File) => {
    setImgError(null);
    setImgLoading(true);
    try {
      const image = await fileToImage(file);
      setImg(image);
      setTransform(initialTransform());
      setHasInteracted(false);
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
      setHasInteracted(true);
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
      showToast("Downloaded. Check your files.");
    } catch {
      setImgError("Couldn't export the image. Try again.");
    }
  }, [exportBlob, format, showToast]);

  const handleShare = useCallback(async () => {
    if (!img) return;
    setShareState("preparing");
    const text = buildCaption(format, fields);

    // Only trust the OS share sheet on touch devices, where it usually goes
    // straight into the X app with the image attached. On desktop it tends to
    // land on some generic picker instead of X, which isn't what "Share to X"
    // promises, so there we go straight to X's own compose window.
    const isTouchDevice =
      typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

    try {
      const blob = await exportBlob();

      if (isTouchDevice) {
        const file = new File([blob], `hhgoa-2026-${format}.png`, { type: "image/png" });
        const nav = navigator as Navigator & {
          canShare?: (data?: ShareData) => boolean;
          share?: (data: ShareData) => Promise<void>;
        };

        if (nav.canShare?.({ files: [file] }) && nav.share) {
          try {
            await nav.share({ files: [file], text, title: BRAND.eventName });
            setShareState("shared");
            showToast("Shared. See you in Goa.");
            return;
          } catch (err) {
            if (err instanceof Error && err.name === "AbortError") {
              setShareState("idle");
              return;
            }
            // Share sheet failed for some other reason: fall through to the
            // guaranteed X compose window below.
          }
        }
      }

      let shareUrl: string | undefined;
      try {
        const form = new FormData();
        form.append("image", blob, "frame.png");
        form.append("format", format);
        const res = await fetch("/api/share", { method: "POST", body: form });
        if (res.ok) {
          const data: { url: string } = await res.json();
          shareUrl = data.url;
        }
      } catch {
        // No shareable link. We still open X below with just the caption.
      }

      const tweetUrl = shareUrl
        ? `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`
        : `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
      window.open(tweetUrl, "_blank", "noopener,noreferrer");

      // X's compose window has no way to accept a pre-attached image from a
      // link, only a real file drag/drop. The link (when we have one) still
      // unfurls into a preview card on its own after X crawls it, but that
      // can take a few seconds and isn't guaranteed to render live in the
      // compose box. So we always hand over the actual file too, downloaded
      // and ready to drag straight into the post for a guaranteed image.
      await handleDownload();
      showToast("Opened X and downloaded the image. Drag it into the post to attach it.");
      setShareState("shared");
    } catch {
      setShareState("error");
      showToast("Something went wrong. Try downloading instead.");
    }
  }, [img, format, fields, exportBlob, handleDownload, showToast]);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const onCanvasFirstInteract = useCallback(() => setHasInteracted(true), []);

  const meta = FORMAT_META[format];
  const formats = Object.keys(FORMAT_META) as ExportFormat[];

  return (
    <section className="mx-auto w-full max-w-[1680px] px-4 pb-16 pt-2 sm:px-6 lg:px-10 xl:px-16">
      <div className="mb-8 flex justify-center">
        <div className="relative inline-flex rounded-full border-2 border-hh-yellow/40 bg-black/20 p-1">
          {formats.map((f) => (
            <button
              key={f}
              onClick={() => onFormatChange(f)}
              className="relative z-10 rounded-full px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest transition-colors sm:px-6 sm:text-sm"
            >
              {format === f && (
                <motion.span
                  layoutId="tab-pill"
                  transition={springy}
                  className="absolute inset-0 -z-10 rounded-full bg-hh-yellow"
                />
              )}
              <span className={format === f ? "text-hh-green-darker" : "text-hh-cream/70"}>
                {FORMAT_META[f].label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,520px)] lg:items-start">
        <motion.div layout transition={springy} className="glass-card flex items-center justify-center overflow-hidden p-4 sm:p-5">
          <div className="w-full">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-mono text-xs uppercase tracking-widest text-hh-cream/50">Preview</p>
            <p className="font-mono text-xs uppercase tracking-widest text-hh-cream/50">
              {meta.w}×{meta.h}
            </p>
          </div>

          <div
            className="relative mx-auto w-full max-w-[680px]"
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
          >
            <div
              onPointerDownCapture={onCanvasFirstInteract}
              onWheelCapture={onCanvasFirstInteract}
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
            </div>

            <AnimatePresence>
              {!img && (
                <motion.button
                  key="dropzone"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => fileInputRef.current?.click()}
                  className="group absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl text-center"
                >
                  <div
                    className={`absolute inset-0 rounded-xl transition-colors ${
                      dragOver ? "bg-hh-green-darker/75" : "bg-hh-green-darker/55 group-hover:bg-hh-green-darker/65"
                    }`}
                    style={{
                      backgroundImage:
                        "radial-gradient(circle, rgba(5,20,10,0.72) 0%, rgba(5,20,10,0.35) 62%, rgba(5,20,10,0.12) 100%)",
                    }}
                  />
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                    className={`relative flex h-14 w-14 items-center justify-center rounded-full border-2 transition-colors ${
                      dragOver ? "border-hh-yellow bg-hh-yellow/20" : "border-hh-cream/50"
                    }`}
                  >
                    <UploadIcon className="h-6 w-6 text-hh-yellow" />
                  </motion.div>
                  <span className="relative font-display text-2xl text-hh-cream sm:text-3xl">
                    Drop a photo
                  </span>
                  <span className="relative font-mono text-xs text-hh-cream/70 sm:text-sm">
                    or tap to choose · JPG, PNG, HEIC
                  </span>
                </motion.button>
              )}

              {imgLoading && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-4 flex items-center justify-center rounded-xl bg-hh-green-darker/80"
                >
                  <span className="font-mono text-sm text-hh-yellow">Reading photo…</span>
                </motion.div>
              )}

              {img && !hasInteracted && (
                <motion.div
                  key="drag-hint"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ delay: 0.4 }}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <motion.div
                    animate={{ scale: [1, 1.12, 1], opacity: [0.85, 1, 0.85] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-black/40 text-hh-cream backdrop-blur-sm"
                  >
                    <DragHintIcon className="h-7 w-7" />
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <AnimatePresence>
            {img && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="mt-4 space-y-3 border-t border-hh-cream/10 pt-4">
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
              </motion.div>
            )}
          </AnimatePresence>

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
            <p className="mt-3 font-mono text-sm text-hh-pink" role="alert">
              {imgError}
            </p>
          )}
          </div>
        </motion.div>

        <motion.div layout transition={springy} className="glass-card flex flex-col p-5">
          <p className="mb-3 font-mono text-xs uppercase tracking-widest text-hh-cream/50">
            {meta.sub}
          </p>

            <AnimatePresence mode="wait">
              {format === "card" ? (
                <motion.div
                  key="card-form"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.22 }}
                  className="flex flex-col gap-4"
                >
                  <label className="flex flex-col gap-1.5">
                    <span className="font-mono text-xs uppercase tracking-widest text-hh-cream/60">
                      Name
                    </span>
                    <input
                      value={fields.name}
                      onChange={(e) => setFields((f) => ({ ...f, name: e.target.value }))}
                      maxLength={40}
                      placeholder="Ada Lovelace"
                      className="rounded-lg border border-hh-cream/20 bg-hh-green-darker/60 px-3 py-2 font-display text-lg text-hh-cream outline-none transition-colors placeholder:text-hh-cream/30 focus:border-hh-yellow"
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
                      className="rounded-lg border border-hh-cream/20 bg-hh-green-darker/60 px-3 py-2 font-mono text-sm text-hh-cream outline-none transition-colors placeholder:text-hh-cream/30 focus:border-hh-yellow"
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
                        className="flex-1 rounded-lg border border-hh-cream/20 bg-hh-green-darker/60 px-3 py-2 font-mono text-sm text-hh-cream outline-none transition-colors placeholder:text-hh-cream/30 focus:border-hh-yellow"
                      />
                      <motion.button
                        whileTap={{ scale: 0.9, rotate: 90 }}
                        onClick={rerollTitle}
                        title="Generate a new title"
                        className="flex items-center justify-center rounded-lg border border-hh-yellow/50 px-3 text-hh-yellow hover:bg-hh-yellow/10"
                      >
                        <DiceIcon className="h-4 w-4" />
                      </motion.button>
                    </div>
                  </label>
                </motion.div>
              ) : (
                <motion.ul
                  key="pfp-tips"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.22 }}
                  className="flex flex-col gap-3 font-mono text-sm text-hh-cream/70"
                >
                  {[
                    "Cover-fit crop, so any photo fills the ring with no pre-cropping.",
                    "Drag to reposition, pinch or scroll to zoom in tighter.",
                    "Branding sits inside the circle-safe zone, so it survives X's avatar crop.",
                  ].map((t) => (
                    <li key={t} className="flex gap-2.5">
                      <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-hh-yellow" />
                      {t}
                    </li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>

            <div className="my-5 border-t border-dashed border-hh-cream/15" />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ y: 1, scale: 0.98 }}
                onClick={handleDownload}
                disabled={!img}
                className="pixel-btn flex items-center justify-center gap-2 bg-hh-pink text-hh-cream disabled:cursor-not-allowed disabled:opacity-40"
              >
                <DownloadIcon className="h-4 w-4" />
                Download
              </motion.button>
              <motion.button
                whileHover={{ y: -2 }}
                whileTap={{ y: 1, scale: 0.98 }}
                onClick={handleShare}
                disabled={!img || shareState === "preparing"}
                className="pixel-btn flex items-center justify-center gap-2 bg-hh-yellow text-hh-green-darker disabled:cursor-not-allowed disabled:opacity-40"
              >
                {shareState === "preparing" ? (
                  "Preparing…"
                ) : (
                  <>
                    <ShareIcon className="h-4 w-4" />
                    Share to X
                  </>
                )}
              </motion.button>
            </div>
            <p className="mt-3 text-center font-mono text-xs text-hh-cream/40">
              Tagged {BRAND.hashtag} automatically
            </p>
        </motion.div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 12, x: "-50%" }}
            className="fixed bottom-6 left-1/2 z-30 rounded-full border border-hh-yellow/40 bg-hh-green-darker px-5 py-2.5 font-mono text-sm text-hh-cream shadow-2xl shadow-black/40"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
