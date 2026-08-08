"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  clampTransform,
  drawScene,
  getCropBox,
  type CardFields,
  type PhotoTransform,
} from "@/lib/canvasDraw";
import { FORMAT_META, type ExportFormat } from "@/lib/brand";

interface Props {
  format: ExportFormat;
  img: HTMLImageElement | null;
  transform: PhotoTransform;
  fields: CardFields;
  onTransformChange: (t: PhotoTransform) => void;
  fontsReady: boolean;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

function svgCursor(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 18 18`;
}

const GRAB_CURSOR = `${svgCursor(
  `<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'><circle cx='18' cy='18' r='15' fill='rgba(5,41,24,0.55)' stroke='#FEE101' stroke-width='2'/><g stroke='#FEE101' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' fill='none'><path d='M18 9v18M9 18h18'/><path d='M18 9l-3.2 3.2M18 9l3.2 3.2M18 27l-3.2-3.2M18 27l3.2-3.2M9 18l3.2-3.2M9 18l3.2 3.2M27 18l-3.2-3.2M27 18l-3.2 3.2'/></g></svg>`
)}, grab`;

const GRABBING_CURSOR = `${svgCursor(
  `<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'><circle cx='18' cy='18' r='15' fill='#FEE101' stroke='#052918' stroke-width='2'/><g stroke='#052918' stroke-width='2.2' stroke-linecap='round' fill='none'><path d='M18 12v12M12 18h12'/></g></svg>`
)}, grabbing`;

export default function StudioCanvas({
  format,
  img,
  transform,
  fields,
  onTransformChange,
  fontsReady,
  canvasRef,
}: Props) {
  const dragState = useRef<{
    pointers: Map<number, { x: number; y: number }>;
    startTransform: PhotoTransform;
    startDist?: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const { w, h } = FORMAT_META[format];

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawScene(ctx, format, img, transform, fields);
  }, [canvasRef, format, img, transform, fields]);

  useEffect(() => {
    if (!fontsReady) return;
    redraw();
  }, [redraw, fontsReady]);

  const toCanvasPoint = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current!;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
    },
    [canvasRef]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!img) return;
      const canvas = canvasRef.current!;
      canvas.setPointerCapture(e.pointerId);
      const pt = toCanvasPoint(e.clientX, e.clientY);
      if (!dragState.current) {
        dragState.current = { pointers: new Map(), startTransform: transform };
      }
      dragState.current.pointers.set(e.pointerId, pt);
      if (dragState.current.pointers.size === 1) {
        dragState.current.startTransform = transform;
      } else if (dragState.current.pointers.size === 2) {
        const pts = Array.from(dragState.current.pointers.values());
        dragState.current.startDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        dragState.current.startTransform = transform;
      }
      setIsDragging(true);
    },
    [img, transform, toCanvasPoint, canvasRef]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!img || !dragState.current || !dragState.current.pointers.has(e.pointerId)) return;
      const pt = toCanvasPoint(e.clientX, e.clientY);
      const prevMap = dragState.current.pointers;
      prevMap.set(e.pointerId, pt);
      const box = getCropBox(format);

      if (prevMap.size === 1) {
        const next = clampTransform(
          { scale: transform.scale, x: transform.x + e.movementX, y: transform.y + e.movementY },
          img.naturalWidth,
          img.naturalHeight,
          box
        );
        onTransformChange(next);
      } else if (prevMap.size === 2) {
        const pts = Array.from(prevMap.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const startDist = dragState.current.startDist || dist;
        const ratio = dist / startDist;
        const next = clampTransform(
          {
            scale: dragState.current.startTransform.scale * ratio,
            x: transform.x,
            y: transform.y,
          },
          img.naturalWidth,
          img.naturalHeight,
          box
        );
        onTransformChange(next);
      }
    },
    [img, transform, toCanvasPoint, onTransformChange, format]
  );

  const endPointer = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    dragState.current?.pointers.delete(e.pointerId);
    if (dragState.current && dragState.current.pointers.size === 0) {
      dragState.current = null;
      setIsDragging(false);
    }
  }, []);

  // Latest values for the native wheel listener below, so it doesn't need to be
  // torn down and rebuilt on every transform change just to avoid a stale closure.
  const latest = useRef({ img, transform, format, onTransformChange });
  useEffect(() => {
    latest.current = { img, transform, format, onTransformChange };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e: WheelEvent) => {
      const { img, transform, format, onTransformChange } = latest.current;
      if (!img) return;
      // React's onWheel is registered passively, so preventDefault there is a
      // silent no-op and the page scrolls underneath the zoom. A native
      // listener with passive:false is the only way to actually stop it.
      e.preventDefault();
      const box = getCropBox(format);
      const delta = -e.deltaY * 0.0015;
      const next = clampTransform(
        { scale: transform.scale * (1 + delta), x: transform.x, y: transform.y },
        img.naturalWidth,
        img.naturalHeight,
        box
      );
      onTransformChange(next);
    };

    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [canvasRef]);

  return (
    <canvas
      ref={canvasRef}
      width={w}
      height={h}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onPointerLeave={endPointer}
      className="h-auto w-full touch-none select-none rounded-2xl shadow-2xl shadow-black/40"
      style={{
        aspectRatio: `${w} / ${h}`,
        cursor: img ? (isDragging ? GRABBING_CURSOR : GRAB_CURSOR) : "default",
      }}
      aria-label="Live preview, drag to reposition your photo"
    />
  );
}
