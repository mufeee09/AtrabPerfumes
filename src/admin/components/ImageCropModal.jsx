import React, { useState, useEffect, useRef } from "react";
import {
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCw,
  RefreshCw,
  Check,
  ChevronRight,
  Sparkles,
  Info,
} from "lucide-react";
import { uploadToCloudinary } from "../../utils/cloudinary";

/**
 * ImageCropModal
 * Allows interactive zooming, panning, fit/fill toggling, and adapting
 * images to exact target pixel sizes (512x512 for logos, 800x1000 for products)
 * before directly uploading to Cloudinary.
 */
export default function ImageCropModal({
  isOpen,
  onClose,
  files = [],
  aspectRatio = "1:1", // "1:1" | "4:5"
  recommendedSize = "512 × 512 px",
  targetWidth = 512,
  targetHeight = 512,
  onComplete, // (urls: string[]) => void
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [uploadedUrls, setUploadedUrls] = useState([]);
  const [imageSrc, setImageSrc] = useState(null);
  const [scale, setScale] = useState(1);
  const [fitMode, setFitMode] = useState("cover"); // "cover" | "contain"
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");

  const currentFile = files[currentIndex];
  const containerRef = useRef(null);
  const imageRef = useRef(null);
  // Active pointers (for one-finger drag and two-finger pinch zoom on phones)
  const pointersRef = useRef(new Map());
  const uploadLockRef = useRef(false);
  const pinchRef = useRef(null);

  // Lock page scroll while the editor is open; Escape closes it
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  // Load current file into preview image
  useEffect(() => {
    if (!currentFile) {
      setImageSrc(null);
      return;
    }

    const objectUrl = URL.createObjectURL(currentFile);
    setImageSrc(objectUrl);
    setScale(1);
    setFitMode("cover");
    setOffset({ x: 0, y: 0 });
    setRotation(0);
    setError("");

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [currentFile]);

  if (!isOpen || !currentFile) return null;

  // Frame size: fills the phone width but never pushes the controls off-screen
  const ratioStyles =
    aspectRatio === "4:5"
      ? { aspectRatio: "4 / 5", width: "min(100%, 340px, calc((100dvh - 330px) * 0.8))", minWidth: "200px" }
      : { aspectRatio: "1 / 1", width: "min(100%, 360px, calc(100dvh - 330px))", minWidth: "220px" };

  const clampScale = (v) => Math.min(2.5, Math.max(0.5, Number(v.toFixed(2))));
  const pinchDistance = () => {
    const [a, b] = [...pointersRef.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  // Pointer drag for panning (+ pinch to zoom with two fingers)
  const handlePointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      pinchRef.current = { dist: pinchDistance(), scale };
      setIsDragging(false);
      return;
    }
    setIsDragging(true);
    setDragStart({
      x: e.clientX - offset.x,
      y: e.clientY - offset.y,
    });
  };

  const handlePointerMove = (e) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const ratio = pinchDistance() / (pinchRef.current.dist || 1);
      setScale(clampScale(pinchRef.current.scale * ratio));
      return;
    }
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handlePointerUp = (e) => {
    pointersRef.current.delete(e?.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 1) {
      // continue dragging with the remaining finger
      const [pt] = [...pointersRef.current.values()];
      setDragStart({ x: pt.x - offset.x, y: pt.y - offset.y });
      setIsDragging(true);
      return;
    }
    setIsDragging(false);
  };

  const handleWheel = (e) => {
    setScale((s) => clampScale(s - e.deltaY * 0.0015));
  };

  const handleReset = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setRotation(0);
    setFitMode("cover");
  };

  const toggleFitMode = () => {
    setFitMode((prev) => (prev === "cover" ? "contain" : "cover"));
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  /**
   * Render final adapted image to Canvas at exact targetWidth & targetHeight
   * and upload directly to Cloudinary
   */
  const handleCropAndUpload = async () => {
    if (!imageRef.current || uploadLockRef.current) return; // ignore double-clicks
    uploadLockRef.current = true;
    setIsUploading(true);
    setUploadProgress(0);
    setError("");

    try {
      const img = imageRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext("2d");

      if (!ctx) throw new Error("Could not initialize 2D canvas context.");

      // For transparent logos, do not paint a solid background
      const isPngOrSvg = currentFile.type.includes("png") || currentFile.type.includes("svg");
      if (!isPngOrSvg) {
        ctx.fillStyle = "#141416";
        ctx.fillRect(0, 0, targetWidth, targetHeight);
      }

      ctx.save();
      // Translate to canvas center for rotation & scaling
      ctx.translate(targetWidth / 2, targetHeight / 2);
      ctx.rotate((rotation * Math.PI) / 180);

      // Determine dimensions based on fitMode
      const naturalWidth = img.naturalWidth || targetWidth;
      const naturalHeight = img.naturalHeight || targetHeight;

      let drawWidth = targetWidth;
      let drawHeight = targetHeight;

      const imgAspect = naturalWidth / naturalHeight;
      const canvasAspect = targetWidth / targetHeight;

      if (fitMode === "cover") {
        if (imgAspect > canvasAspect) {
          drawHeight = targetHeight * scale;
          drawWidth = drawHeight * imgAspect;
        } else {
          drawWidth = targetWidth * scale;
          drawHeight = drawWidth / imgAspect;
        }
      } else {
        // "contain"
        if (imgAspect > canvasAspect) {
          drawWidth = targetWidth * scale;
          drawHeight = drawWidth / imgAspect;
        } else {
          drawHeight = targetHeight * scale;
          drawWidth = drawHeight * imgAspect;
        }
      }

      // Convert preview container offset to canvas coordinates
      const previewEl = containerRef.current;
      const previewWidth = previewEl?.clientWidth || targetWidth;
      const scaleFactor = targetWidth / previewWidth;

      const drawX = -drawWidth / 2 + offset.x * scaleFactor;
      const drawY = -drawHeight / 2 + offset.y * scaleFactor;

      ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
      ctx.restore();

      // Convert canvas to Blob
      const outputMime = isPngOrSvg ? "image/png" : "image/jpeg";
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, outputMime, isPngOrSvg ? 1.0 : 0.92)
      );

      if (!blob) throw new Error("Failed to generate adapted image blob.");

      // Upload to Cloudinary
      const result = await uploadToCloudinary(blob, (progress) => {
        setUploadProgress(progress);
      });

      const nextUrls = [...uploadedUrls, result.url];
      setUploadedUrls(nextUrls);
      setIsUploading(false);
      uploadLockRef.current = false;

      // If more files exist in queue, advance to next
      if (currentIndex + 1 < files.length) {
        setCurrentIndex((prev) => prev + 1);
      } else {
        // All files adapted and uploaded!
        onComplete(nextUrls);
        onClose();
      }
    } catch (err) {
      console.error("Adaptation and upload error:", err);
      setError(err.message || "Failed to adapt and upload image.");
      setIsUploading(false);
      uploadLockRef.current = false;
    }
  };

  const isLast = currentIndex + 1 >= files.length;
  const toolBtn =
    "h-10 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-white/80 hover:text-white text-[11px] font-mono flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40";

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/85 sm:backdrop-blur-md flex items-end sm:items-center justify-center sm:p-5 animate-in fade-in duration-200"
      onKeyDown={(e) => e.key === "Escape" && !isUploading && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Adjust image"
        className="relative w-full sm:max-w-xl max-h-[100dvh] sm:max-h-[94vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#18191d] border-t sm:border border-amber-300/25 shadow-[0_25px_60px_rgba(0,0,0,0.95)] overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 flex items-center gap-3 px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 border-b border-white/[0.07]">
          <div className="w-9 h-9 shrink-0 rounded-xl bg-amber-400/10 border border-amber-300/20 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-amber-300" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-serif text-base sm:text-lg text-white leading-tight truncate">
              <span className="sm:hidden">Adjust image</span>
              <span className="hidden sm:inline">Adapt & Perfect Asset Preview</span>
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              <span className="px-2 py-px rounded-full text-[10px] font-mono bg-amber-400/10 text-amber-300 border border-amber-400/20 whitespace-nowrap">
                {recommendedSize}
              </span>
              {files.length > 1 && (
                <span className="px-2 py-px rounded-full text-[10px] font-mono bg-emerald-400/10 text-emerald-300 border border-emerald-400/20 whitespace-nowrap">
                  {currentIndex + 1} of {files.length}
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isUploading}
            aria-label="Close"
            className="w-9 h-9 shrink-0 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30"
          >
            <X className="w-[18px] h-[18px]" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 sm:py-5">
          {error && (
            <div role="alert" className="mb-4 p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-red-200 text-xs font-mono">
              {error}
            </div>
          )}

          {/* Interactive crop frame */}
          <div className="flex flex-col items-center">
            <div
              ref={containerRef}
              style={ratioStyles}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerLeave={(e) => e.pointerType === "mouse" && handlePointerUp(e)}
              onWheel={handleWheel}
              className={`relative rounded-2xl ring-2 ring-amber-300/40 overflow-hidden cursor-grab active:cursor-grabbing select-none touch-none shadow-[0_15px_35px_rgba(0,0,0,0.6)] ${
                aspectRatio === "1:1" ? "bg-[radial-gradient(#282930_1px,transparent_1px)] bg-[size:16px_16px] bg-[#121316]" : "bg-[#121316]"
              }`}
            >
              {/* Rule-of-thirds guides */}
              <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none z-10 opacity-20">
                <div className="border-r border-b border-amber-200" />
                <div className="border-r border-b border-amber-200" />
                <div className="border-b border-amber-200" />
                <div className="border-r border-b border-amber-200" />
                <div className="border-r border-b border-amber-200" />
                <div className="border-b border-amber-200" />
                <div className="border-r border-amber-200" />
                <div className="border-r border-amber-200" />
                <div />
              </div>

              {imageSrc && (
                <img
                  ref={imageRef}
                  src={imageSrc}
                  alt="Framing preview"
                  draggable={false}
                  style={{
                    transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale}) rotate(${rotation}deg)`,
                    transformOrigin: "center center",
                    objectFit: fitMode,
                    width: "100%",
                    height: "100%",
                    transition: isDragging || pinchRef.current ? "none" : "transform 0.1s ease-out",
                  }}
                  className="pointer-events-none"
                />
              )}
            </div>
            <p className="mt-2.5 text-[10px] sm:text-[11px] text-white/40 font-mono flex items-center gap-1.5 text-center">
              <Info className="w-3.5 h-3.5 shrink-0 text-amber-300/70" />
              <span>
                Drag to reposition<span className="sm:hidden"> · pinch to zoom</span>
                <span className="hidden sm:inline"> · scroll or use the slider to zoom</span>
              </span>
            </p>
          </div>

          {/* Controls */}
          <div className="mt-4 rounded-2xl bg-black/30 border border-white/[0.08] p-3 sm:p-4 space-y-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setScale((s) => clampScale(s - 0.1))}
                className="w-9 h-9 shrink-0 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white flex items-center justify-center cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <input
                type="range"
                min="0.5"
                max="2.5"
                step="0.05"
                value={scale}
                onChange={(e) => setScale(parseFloat(e.target.value))}
                aria-label="Zoom"
                className="flex-1 min-w-0 h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-amber-300"
              />
              <button
                type="button"
                onClick={() => setScale((s) => clampScale(s + 0.1))}
                className="w-9 h-9 shrink-0 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white flex items-center justify-center cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <span className="shrink-0 w-11 text-right text-[11px] font-mono text-amber-200 tabular-nums">{Math.round(scale * 100)}%</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button type="button" onClick={toggleFitMode} className={toolBtn} title={fitMode === "cover" ? "Fit whole image (contain)" : "Fill frame (cover)"}>
                {fitMode === "cover" ? <Minimize2 className="w-3.5 h-3.5 text-amber-300" /> : <Maximize2 className="w-3.5 h-3.5 text-amber-300" />}
                <span>{fitMode === "cover" ? "Fit" : "Fill"}</span>
              </button>
              <button type="button" onClick={handleRotate} className={toolBtn} title="Rotate 90°">
                <RotateCw className="w-3.5 h-3.5 text-amber-300" />
                <span>Rotate</span>
              </button>
              <button type="button" onClick={handleReset} className={toolBtn} title="Reset position, zoom and rotation">
                <RefreshCw className="w-3.5 h-3.5 text-amber-300" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 sm:px-6 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:pb-5 border-t border-white/[0.07] bg-[#18191d] space-y-3">
          {isUploading && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-amber-200">
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Uploading…
                </span>
                <span className="tabular-nums">{uploadProgress}%</span>
              </div>
              <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-amber-400 to-amber-200 transition-all duration-200" style={{ width: `${uploadProgress}%` }} />
              </div>
            </div>
          )}
          <div className="grid grid-cols-[auto_1fr] gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading}
              className="h-11 px-5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-mono text-xs cursor-pointer transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCropAndUpload}
              disabled={isUploading}
              className="h-11 min-w-0 px-4 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-amber-200 hover:from-amber-300 hover:to-amber-100 text-black font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-amber-400/20 cursor-pointer active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {isUploading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-black shrink-0" />
                  <span>Processing…</span>
                </>
              ) : !isLast ? (
                <>
                  <span className="truncate">Save & next</span>
                  <span className="opacity-60 tabular-nums">{currentIndex + 1}/{files.length}</span>
                  <ChevronRight className="w-4 h-4 shrink-0" />
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 text-black shrink-0" />
                  <span className="truncate">
                    <span className="sm:hidden">Save & upload</span>
                    <span className="hidden sm:inline">Adapt & Upload to Cloudinary</span>
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
