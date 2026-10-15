// Cloudinary Integration Utility for Atrab Aromatics
// Pre-configured with user credentials

export const DEFAULT_CLOUDINARY_CONFIG = {
  cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "",
  uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "",
  folder: import.meta.env.VITE_CLOUDINARY_FOLDER || "atrab_aromatics/products",
};

/**
 * Retrieve active Cloudinary configuration (from localStorage or default)
 */
export function getCloudinaryConfig() {
  try {
    const saved = localStorage.getItem("atrab_cloudinary_config");
    if (saved) {
      return { ...DEFAULT_CLOUDINARY_CONFIG, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.warn("Could not read Cloudinary config from localStorage:", e);
  }
  return DEFAULT_CLOUDINARY_CONFIG;
}

/**
 * Save updated Cloudinary configuration
 */
export function saveCloudinaryConfig(config) {
  try {
    localStorage.setItem("atrab_cloudinary_config", JSON.stringify(config));
    window.dispatchEvent(new CustomEvent("atrab_cloudinary_updated", { detail: config }));
  } catch (e) {
    console.error("Could not save Cloudinary config:", e);
  }
}

/**
 * Upload an image file directly to Cloudinary via unsigned REST API
 * @param {File|Blob} file - The image file to upload
 * @param {Function} [onProgress] - Optional progress callback (percent: number)
 * @returns {Promise<{ url: string, publicId: string }>}
 */
export async function uploadToCloudinary(file, onProgress) {
  const config = getCloudinaryConfig();
  const { cloudName, uploadPreset, folder } = config;

  if (!cloudName || !uploadPreset) {
    throw new Error("Cloudinary Cloud Name or Upload Preset is not configured.");
  }

  const url = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);
  if (folder) {
    formData.append("folder", folder);
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const res = JSON.parse(xhr.responseText);
          resolve({
            url: res.secure_url || res.url,
            publicId: res.public_id,
            width: res.width,
            height: res.height,
            format: res.format,
          });
        } catch (e) {
          reject(new Error("Invalid response format from Cloudinary."));
        }
      } else {
        try {
          const errRes = JSON.parse(xhr.responseText);
          reject(new Error(errRes.error?.message || `Upload failed with status ${xhr.status}`));
        } catch {
          reject(new Error(`Upload failed with status ${xhr.status}: ${xhr.statusText}`));
        }
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error during Cloudinary image upload. Check internet connection."));
    };

    xhr.send(formData);
  });
}
