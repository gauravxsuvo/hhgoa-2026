"use client";

import { useCallback, useEffect, useRef } from "react";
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
    }
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLCanvasElement>) => {
      if (!img) return;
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
    },
    [img, transform, onTransformChange, format]
  );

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
      onWheel={handleWheel}
      className={`w-full h-auto rounded-2xl shadow-2xl shadow-black/40 touch-none select-none ${
        img ? "cursor-grab active:cursor-grabbing" : ""
      }`}
      style={{ aspectRatio: `${w} / ${h}` }}
      aria-label="Live preview, drag to reposition your photo"
    />
  );
}
