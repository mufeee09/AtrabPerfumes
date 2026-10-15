import React, { useState, useRef, useEffect } from "react";
import {
  UploadCloud,
  Check,
  RefreshCw,
  AlertCircle,
  Sparkles,
  Plus,
  Trash2,
  Maximize2,
  Layers,
  GripVertical,
  ChevronLeft,
  ChevronRight,
  Star,
} from "lucide-react";
import ImageCropModal from "./ImageCropModal";

export default function ImageUploadField({
  label = "Image Asset",
  value = "",
  values = [],
  onChange,
  helperText = "",
  aspectRatio = "1:1", // "1:1" | "4:5"
  recommendedSize = "512 × 512 px",
  targetWidth = 512,
  targetHeight = 512,
  multiple = false,
  onClear = null, // optional: single mode shows a "Remove" button that calls this
  clearLabel = "Remove",
  compact = false, // single mode: one slim row (thumbnail + Upload/Replace) instead of preview card + big drop zone
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState("");
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [pendingFiles, setPendingFiles] = useState([]);
  const [cropBatch, setCropBatch] = useState(0); // new key per batch → crop editor always starts fresh
  const [notice, setNotice] = useState("");
  const fileInputRef = useRef(null);
  // file fingerprint → uploaded URL, so picking the same file again never adds a duplicate
  const uploadedByFileRef = useRef(new Map());

  // ---- Drag-to-reorder (pointer events → works with mouse, pen and touch) ----
  const tileRefs = useRef([]);
  const dragRef = useRef(null); // { from, over, startX, startY, active, pointerId }
  const [dragState, setDragState] = useState(null); // { from, over } while dragging

  // Derive active image list for multiple mode or single value
  const imageList = multiple
    ? Array.isArray(values) && values.length > 0
      ? values
      : value
      ? [value]
      : []
    : value
    ? [value]
    : [];

  const fileKey = (f) => `${f.name}|${f.size}|${f.lastModified}`;

  const handleFilesSelected = (fileList) => {
    if (!fileList || fileList.length === 0) return;
    setNotice("");

    const validFiles = [];
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      if (!file.type.startsWith("image/")) {
        setError("Please select valid image files (PNG, JPG, WebP, SVG).");
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        setError("Each image size must not exceed 15MB.");
        return;
      }
      validFiles.push(file);
    }

    // Multiple mode: skip files picked twice in this batch, or already uploaded and still in the gallery
    let toCrop = validFiles;
    if (multiple) {
      const seen = new Set();
      toCrop = validFiles.filter((f) => {
        const k = fileKey(f);
        if (seen.has(k)) return false;
        seen.add(k);
        const url = uploadedByFileRef.current.get(k);
        return !(url && imageList.includes(url));
      });
      const skipped = validFiles.length - toCrop.length;
      if (skipped > 0) {
        setNotice(
          toCrop.length === 0
            ? "That photo is already in the gallery."
            : `${skipped} photo${skipped > 1 ? "s were" : " was"} already in the gallery and skipped.`
        );
      }
    }

    if (toCrop.length > 0) {
      setError("");
      setPendingFiles(toCrop);
      setCropBatch((n) => n + 1);
      setCropModalOpen(true);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  const onFileInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFilesSelected(e.target.files);
      // Reset input value so same file can be selected again if needed
      e.target.value = "";
    }
  };

  // Called once when ImageCropModal finishes the batch (one URL per file, in order)
  const handleCropComplete = (uploadedUrls) => {
    if (!uploadedUrls || uploadedUrls.length === 0) return;
    uploadedUrls.forEach((url, i) => {
      const f = pendingFiles[i];
      if (f && url) uploadedByFileRef.current.set(fileKey(f), url);
    });

    if (multiple) {
      // Append only URLs that aren't already in the gallery (never duplicates)
      const merged = [...imageList];
      uploadedUrls.forEach((url) => {
        if (url && !merged.includes(url)) merged.push(url);
      });
      onChange(merged);
    } else {
      onChange(uploadedUrls[uploadedUrls.length - 1]);
    }
  };

  // Multiple mode: set an image as primary (move to index 0)
  const handleSetPrimary = (index) => {
    if (!multiple || index === 0) return;
    const reordered = [
      imageList[index],
      ...imageList.filter((_, i) => i !== index),
    ];
    onChange(reordered);
  };

  const moveImage = (from, to) => {
    if (from === to || to < 0 || to >= imageList.length) return;
    const next = [...imageList];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  // Index of the tile whose box is closest to the pointer
  const indexAtPoint = (x, y) => {
    let best = -1;
    let bestDist = Infinity;
    tileRefs.current.forEach((el, i) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = x - (r.left + r.width / 2);
      const dy = y - (r.top + r.height / 2);
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  };

  const onTilePointerDown = (e, idx) => {
    if (e.button !== 0 || e.target.closest("button")) return; // let Make Primary / delete clicks through
    dragRef.current = { from: idx, over: idx, startX: e.clientX, startY: e.clientY, active: false, pointerId: e.pointerId };
    // Listen on window: tiles are re-ordered (DOM nodes move) mid-drag, and the
    // pointer may be released outside the grid.
    window.addEventListener("pointermove", handlersRef.current.move);
    window.addEventListener("pointerup", handlersRef.current.end);
    window.addEventListener("pointercancel", handlersRef.current.end);
  };

  const onTilePointerMove = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (!d.active) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 6) return; // small threshold = still a click
      d.active = true;
    }
    // Grid slots don't move while dragging (only their content does), so the
    // nearest slot index is exactly the target position.
    const over = indexAtPoint(e.clientX, e.clientY);
    if (over !== -1 && over !== d.over) d.over = over;
    setDragState({ from: d.from, over: d.over });
  };

  const endDrag = (e) => {
    const d = dragRef.current;
    if (!d || (e && d.pointerId !== e.pointerId)) return;
    dragRef.current = null;
    window.removeEventListener("pointermove", handlersRef.current.move);
    window.removeEventListener("pointerup", handlersRef.current.end);
    window.removeEventListener("pointercancel", handlersRef.current.end);
    setDragState(null);
    if (d.active) moveImage(d.from, d.over);
  };

  // Stable listener identities that always call the latest closures
  const latest = useRef({});
  latest.current = { move: onTilePointerMove, end: endDrag };
  const handlersRef = useRef({
    move: (e) => latest.current.move(e),
    end: (e) => latest.current.end(e),
  });
  useEffect(
    () => () => {
      window.removeEventListener("pointermove", handlersRef.current.move);
      window.removeEventListener("pointerup", handlersRef.current.end);
      window.removeEventListener("pointercancel", handlersRef.current.end);
    },
    []
  );

  const onTileKeyDown = (e, idx) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      moveImage(idx, idx - 1);
    } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      moveImage(idx, idx + 1);
    }
  };

  // While dragging, show the list in its would-be order so tiles slide into place
  const displayOrder = (() => {
    const order = imageList.map((_, i) => i);
    if (!dragState || dragState.from === dragState.over) return order;
    const [item] = order.splice(dragState.from, 1);
    order.splice(dragState.over, 0, item);
    return order;
  })();

  // Multiple mode: remove any image (including the last one)
  const handleRemoveExtraImage = (index) => {
    if (!multiple) return;
    setNotice("");
    const filtered = imageList.filter((_, i) => i !== index);
    onChange(filtered);
  };

  return (
    <div className="space-y-3">
      {/* Field Header: Label & Recommended Size Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono">
          {label}
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-mono text-amber-300 bg-amber-400/10 px-2.5 py-0.5 rounded-md border border-amber-400/25 flex items-center gap-1 font-semibold whitespace-nowrap">
            <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
            <span className="hidden sm:inline">Size:</span> {recommendedSize}
          </span>
          {multiple && (
            <span className="hidden sm:inline text-[10px] font-mono text-emerald-300 bg-emerald-400/10 px-2 py-0.5 rounded-md border border-emerald-400/20">
              Multiple Photos
            </span>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-2.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-200 text-xs font-mono flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-red-400 hover:text-white text-xs cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {notice && (
        <div role="status" className="p-2.5 rounded-xl bg-amber-400/10 border border-amber-300/25 text-amber-100 text-xs font-mono flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} className="text-amber-300/80 hover:text-white text-xs cursor-pointer shrink-0">
            OK
          </button>
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        onChange={onFileInputChange}
        className="hidden"
      />

      {/* ---------------- LIVE PREVIEW DISPLAY ---------------- */}
      {imageList.length > 0 && (
        <div className="space-y-2.5">
          {/* Single Mode Preview (Header / Footer Logo) */}
          {!multiple && !compact && (
            <div className="relative p-3.5 rounded-2xl bg-black/40 border border-white/15 flex flex-col sm:flex-row items-center gap-4">
              {/* Aspect-Ratio Box */}
              <div
                style={
                  aspectRatio === "4:5"
                    ? { aspectRatio: "4 / 5", width: "100px" }
                    : { aspectRatio: "1 / 1", width: "90px" }
                }
                className="rounded-xl bg-[#121316] border border-amber-300/30 overflow-hidden flex items-center justify-center shrink-0 shadow-md p-1.5"
              >
                <img
                  src={imageList[0]}
                  alt="Live asset preview"
                  className="w-full h-full object-contain filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
                  onError={(e) => {
                    e.target.style.display = "none";
                  }}
                />
              </div>

              {/* Status and Dimensions details (No URL shown, No X button) */}
              <div className="flex-grow min-w-0 text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-1.5 text-emerald-400 text-xs font-mono font-medium">
                  <Check className="w-4 h-4" />
                  <span>Live Asset Active</span>
                </div>
                <p className="text-[11px] text-white/50 font-mono mt-0.5">
                  Optimized for {recommendedSize} • 100% Crisp Scaling
                </p>
                <p className="text-[10px] text-amber-200/60 font-light mt-1">
                  Click below to browse or drop an image to adapt and replace anytime.
                </p>
              </div>

              {/* Change / Replace (+ optional Remove) */}
              <div className="flex sm:flex-col gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs font-mono cursor-pointer transition-colors"
                >
                  Replace Image
                </button>
                {onClear && (
                  <button
                    type="button"
                    onClick={onClear}
                    className="px-3.5 py-1.5 rounded-xl border border-red-500/25 bg-red-500/10 hover:bg-red-500/20 text-red-200 text-xs font-mono cursor-pointer transition-colors"
                  >
                    {clearLabel}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Multiple Mode Preview (Product Flacon Views) */}
          {multiple && (
            <div className="p-3 sm:p-4 rounded-2xl bg-black/40 border border-white/15 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 sm:gap-3">
                <span className="text-[11px] font-mono text-amber-200 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  Flacon Views ({imageList.length})
                </span>
                <span className="text-[10px] text-white/40 font-mono">
                  <span className="sm:hidden">Drag to reorder · tap ☆ to make a photo the primary</span>
                  <span className="hidden sm:inline">Drag to reorder · first photo is the storefront Primary</span>
                </span>
              </div>

              {/* Grid of Flacon Images — drag (mouse/touch) or Arrow keys to reorder */}
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 sm:gap-3 select-none">
                {displayOrder.map((origIdx, pos) => {
                  const url = imageList[origIdx];
                  const isDragging = dragState && dragState.from === origIdx;
                  const isPrimarySlot = pos === 0;
                  return (
                    <div
                      key={url + origIdx}
                      ref={(el) => (tileRefs.current[pos] = el)}
                      onPointerDown={(e) => onTilePointerDown(e, origIdx)}
                      onKeyDown={(e) => onTileKeyDown(e, origIdx)}
                      tabIndex={0}
                      role="listitem"
                      aria-label={`Photo ${pos + 1} of ${imageList.length}${isPrimarySlot ? ", primary" : ""}. Drag or use arrow keys to reorder.`}
                      className={`relative rounded-xl border overflow-hidden group aspect-[4/5] bg-[#121316] touch-none outline-none focus-visible:ring-2 focus-visible:ring-amber-300 transition-[transform,box-shadow,opacity] duration-200 ${
                        dragState ? "cursor-grabbing" : "cursor-grab"
                      } ${
                        isDragging
                          ? "scale-[1.04] opacity-90 ring-2 ring-amber-300 shadow-[0_12px_30px_rgba(0,0,0,0.6)] z-10"
                          : ""
                      } ${
                        isPrimarySlot
                          ? "border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.25)]"
                          : "border-white/10 hover:border-white/30"
                      }`}
                    >
                      <img
                        src={url}
                        alt={`Flacon view ${pos + 1}`}
                        draggable={false}
                        className="w-full h-full object-cover pointer-events-none"
                      />

                      {/* Primary badge / Make Primary */}
                      {isPrimarySlot ? (
                        <div className="absolute top-1.5 left-1.5 h-6 sm:h-auto px-1.5 sm:px-2 sm:py-0.5 rounded-md bg-amber-400 text-black text-[8px] sm:text-[9px] font-mono font-bold uppercase tracking-wider shadow-sm flex items-center gap-1">
                          <Star className="w-2.5 h-2.5 fill-current sm:hidden" />
                          <span className="hidden sm:inline">Primary</span>
                        </div>
                      ) : (
                        !dragState && (
                          <button
                            type="button"
                            onClick={() => handleSetPrimary(origIdx)}
                            className="absolute top-1.5 left-1.5 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 focus-visible:opacity-100 w-6 h-6 sm:w-auto sm:h-auto sm:px-2 sm:py-0.5 flex items-center justify-center rounded-md bg-black/75 hover:bg-amber-400 hover:text-black text-white text-[9px] font-mono backdrop-blur-sm transition-all cursor-pointer"
                            title="Set as Primary storefront photo"
                            aria-label={`Make photo ${pos + 1} the primary photo`}
                          >
                            <Star className="w-3 h-3 sm:hidden" />
                            <span className="hidden sm:inline">Make Primary</span>
                          </button>
                        )
                      )}

                      {/* Delete */}
                      {!dragState && (
                        <button
                          type="button"
                          onClick={() => handleRemoveExtraImage(origIdx)}
                          className="absolute top-1.5 right-1.5 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 focus-visible:opacity-100 w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md bg-red-600/85 hover:bg-red-500 text-white transition-all cursor-pointer"
                          title={imageList.length === 1 ? "Remove this photo (add another before saving)" : "Remove this photo view"}
                          aria-label={`Remove photo ${pos + 1}`}
                        >
                          <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        </button>
                      )}

                      {/* Bottom bar: position + move buttons + grip */}
                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 px-1.5 pt-4 pb-1.5 bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
                        <span className="px-1.5 py-0.5 rounded bg-black/60 text-[9px] font-mono text-white/80 tabular-nums">
                          {pos + 1}
                        </span>
                        {!dragState && (
                          <div className="hidden sm:flex items-center gap-0.5 pointer-events-auto [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => moveImage(origIdx, origIdx - 1)}
                              disabled={origIdx === 0}
                              className="p-1 rounded bg-black/70 hover:bg-white/20 text-white disabled:opacity-30 cursor-pointer"
                              title="Move left"
                            >
                              <ChevronLeft className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveImage(origIdx, origIdx + 1)}
                              disabled={origIdx === imageList.length - 1}
                              className="p-1 rounded bg-black/70 hover:bg-white/20 text-white disabled:opacity-30 cursor-pointer"
                              title="Move right"
                            >
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                        <GripVertical className="w-3.5 h-3.5 text-white/70 drop-shadow" aria-hidden="true" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------- COMPACT ROW (e.g. social channel logos) ---------------- */}
      {compact && !multiple && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={onDrop}
          className={`flex items-center gap-3 p-2.5 sm:p-3 rounded-2xl border transition-colors ${
            isDragOver ? "border-amber-300 bg-amber-300/10" : imageList.length ? "border-white/10 bg-black/30" : "border-dashed border-white/15 bg-white/[0.02]"
          }`}
        >
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-14 h-14 shrink-0 rounded-xl bg-[#121316] border border-amber-300/25 overflow-hidden flex items-center justify-center p-1.5 cursor-pointer"
            aria-label={imageList.length ? "Replace image" : "Upload image"}
          >
            {imageList.length ? (
              <img src={imageList[0]} alt="Current logo" className="w-full h-full object-contain" onError={(e) => (e.target.style.display = "none")} />
            ) : (
              <UploadCloud className="w-5 h-5 text-amber-300" />
            )}
          </button>
          <div className="min-w-0 flex-1">
            <p className={`text-xs font-medium truncate ${imageList.length ? "text-emerald-300" : "text-white/85"}`}>
              {imageList.length ? "Custom logo set" : "Using built-in icon"}
            </p>
            <p className="text-[10px] text-white/40 font-mono truncate">{imageList.length ? "Tap to replace" : "Upload PNG / SVG"}</p>
          </div>
          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 px-3 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-white text-[11px] font-mono whitespace-nowrap cursor-pointer transition-colors"
            >
              {imageList.length ? "Replace" : "Upload"}
            </button>
            {imageList.length > 0 && onClear && (
              <button
                type="button"
                onClick={onClear}
                title={clearLabel}
                className="h-8 px-3 rounded-lg border border-red-500/25 bg-red-500/10 hover:bg-red-500/20 text-red-200 text-[11px] font-mono whitespace-nowrap cursor-pointer transition-colors"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      )}

      {/* ---------------- DROP / BROWSE ZONE ---------------- */}
      {!compact && (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={onDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${
          isDragOver
            ? "border-amber-300 bg-amber-300/10 scale-[1.01]"
            : "border-white/15 bg-white/[0.02] hover:bg-white/[0.05] hover:border-amber-300/40"
        }`}
      >
        <div className="space-y-1.5">
          <UploadCloud className="w-6 h-6 text-amber-300 mx-auto" />
          <p className="text-xs text-white/90 font-medium">
            {multiple
              ? "Click to browse or drop multiple product images"
              : imageList.length > 0
              ? "Click to browse or drop a new image to adapt & replace"
              : "Click to browse or drop image here"}
          </p>
          <p className="text-[10px] text-white/40 font-mono">
            Directly adapts to <span className="text-amber-200">{recommendedSize}</span> and uploads to Cloudinary
          </p>
        </div>
      </div>
      )}

      {/* Helper Text */}
      {helperText && (
        <p className="text-[10px] text-white/40 font-light pl-1">{helperText}</p>
      )}

      {/* ---------------- INTERACTIVE EDIT / ADAPT MODAL ---------------- */}
      {cropModalOpen && (
      <ImageCropModal
        key={cropBatch}
        isOpen={cropModalOpen}
        onClose={() => setCropModalOpen(false)}
        files={pendingFiles}
        aspectRatio={aspectRatio}
        recommendedSize={recommendedSize}
        targetWidth={targetWidth}
        targetHeight={targetHeight}
        onComplete={handleCropComplete}
      />
      )}
    </div>
  );
}
