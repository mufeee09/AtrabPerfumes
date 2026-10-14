import React, { useState, useRef } from "react";
import { UploadCloud, Image as ImageIcon, Link as LinkIcon, X, Check, RefreshCw, AlertCircle } from "lucide-react";
import { uploadToCloudinary } from "../../utils/cloudinary";

export default function ImageUploadField({
  label = "Image Asset",
  value = "",
  onChange,
  placeholder = "Upload image or enter URL...",
  helperText = "Supports PNG, JPG, WebP. Direct Cloudinary upload.",
}) {
  const [activeTab, setActiveTab] = useState("upload"); // "upload" | "url"
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file (PNG, JPG, WebP, SVG).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image size exceeds 10MB limit.");
      return;
    }

    setError("");
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const result = await uploadToCloudinary(file, (progress) => {
        setUploadProgress(progress);
      });
      onChange(result.url);
      setIsUploading(false);
      setUploadProgress(0);
    } catch (err) {
      console.error("Cloudinary upload failed:", err);
      setError(err.message || "Upload failed. Please check Cloudinary settings.");
      setIsUploading(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const onFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono">
          {label}
        </label>
        <div className="flex items-center gap-1 bg-white/[0.04] p-0.5 rounded-lg border border-white/10 text-[10px] font-mono">
          <button
            type="button"
            onClick={() => setActiveTab("upload")}
            className={`px-2.5 py-0.5 rounded-md transition-all cursor-pointer ${
              activeTab === "upload" ? "bg-amber-300 text-black font-semibold" : "text-white/60 hover:text-white"
            }`}
          >
            Cloudinary
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("url")}
            className={`px-2.5 py-0.5 rounded-md transition-all cursor-pointer ${
              activeTab === "url" ? "bg-amber-300 text-black font-semibold" : "text-white/60 hover:text-white"
            }`}
          >
            Direct URL
          </button>
        </div>
      </div>

      {error && (
        <div className="p-2.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span className="flex-grow">{error}</span>
          <button type="button" onClick={() => setError("")} className="text-red-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Preview if image URL exists */}
      {value && (
        <div className="relative group p-2 rounded-2xl bg-black/40 border border-white/10 flex items-center gap-3">
          <div className="w-14 h-14 rounded-xl bg-black/60 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
            <img
              src={value}
              alt="Preview"
              className="w-full h-full object-contain"
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
          </div>
          <div className="flex-grow min-w-0">
            <p className="text-[11px] font-mono text-white/90 truncate">{value}</p>
            <p className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 mt-0.5">
              <Check className="w-3 h-3" /> Live Asset Loaded
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange("")}
            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 hover:text-red-200 border border-red-500/20 transition-colors cursor-pointer"
            title="Remove image"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload View */}
      {activeTab === "upload" ? (
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={onFileChange}
            className="hidden"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={onDrop}
            onClick={() => !isUploading && fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${
              isDragOver
                ? "border-amber-300 bg-amber-300/10"
                : "border-white/15 bg-white/[0.02] hover:bg-white/[0.05] hover:border-amber-300/40"
            } ${isUploading ? "pointer-events-none opacity-80" : ""}`}
          >
            {isUploading ? (
              <div className="space-y-2 py-2">
                <RefreshCw className="w-6 h-6 animate-spin text-amber-400 mx-auto" />
                <p className="text-xs font-mono text-amber-200">
                  Uploading to Cloudinary... {uploadProgress}%
                </p>
                <div className="w-48 h-1.5 bg-white/10 rounded-full mx-auto overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <UploadCloud className="w-6 h-6 text-amber-300 mx-auto" />
                <p className="text-xs text-white/80 font-medium">
                  Click to browse or drop image here
                </p>
                <p className="text-[10px] text-white/40 font-mono">
                  Uploads directly to Cloudinary folder <span className="text-amber-200">atrab_aromatics/products</span>
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Direct URL View */
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
            <LinkIcon className="w-4 h-4" />
          </div>
          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs font-mono outline-none focus:border-amber-300/80 transition-all"
          />
        </div>
      )}

      {helperText && (
        <p className="text-[10px] text-white/40 font-light pl-1">{helperText}</p>
      )}
    </div>
  );
}
