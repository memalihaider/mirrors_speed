"use client";

import Image from "next/image";
import toast from "react-hot-toast";
import { useState } from "react";
import { Upload, X } from "lucide-react";
import { logger } from "@/lib/utils";

interface FileUploadProps {
  value: string;
  onChange: (url?: string) => void;
  endpoint: string;
  page: string;
}

const MAX_SIZES: Record<string, number> = {
  courseBanner: 10 * 1024 * 1024,
  sectionVideo: 128 * 1024 * 1024,
  sectionResource: 50 * 1024 * 1024,
  transactionImage: 10 * 1024 * 1024,
  idCardFront: 10 * 1024 * 1024,
  idCardBack: 10 * 1024 * 1024,
  personalPhoto: 10 * 1024 * 1024,
};

const FileUpload = ({ value, onChange, endpoint, page }: FileUploadProps) => {
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState<number>(0);

  // Determine if we should show image preview
  const shouldShowImagePreview = value !== "" && 
                                 (endpoint.includes("Image") || 
                                  endpoint.includes("Photo") || 
                                  endpoint.includes("Card") ||
                                  endpoint === "courseBanner");

  // Determine image dimensions based on endpoint
  const getImageDimensions = () => {
    if (endpoint === "personalPhoto") {
      return "w-[200px] h-[250px]"; // Portrait for personal photos
    } else if (endpoint === "idCardFront" || endpoint === "idCardBack") {
      return "w-[280px] h-[180px]"; // Landscape for ID cards
    } else {
      return "w-[280px] h-[200px]"; // Default for course images and transaction proofs
    }
  };

  // Get appropriate alt text
  const getAltText = () => {
    switch (endpoint) {
      case "transactionImage":
        return "Transaction proof";
      case "idCardFront":
        return "ID Card Front";
      case "idCardBack":
        return "ID Card Back";
      case "personalPhoto":
        return "Personal Photo";
      case "courseBanner":
        return "Course Banner";
      default:
        return "Uploaded image";
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Preflight size check to avoid 413 and wasted upload
    const maxSize = MAX_SIZES[endpoint] ?? 10 * 1024 * 1024;
    if (file.size > maxSize) {
      const fileMB = Math.round(file.size / (1024 * 1024));
      const maxMB = Math.round(maxSize / (1024 * 1024));
      toast.error(`File is ${fileMB}MB. Max allowed for ${endpoint} is ${maxMB}MB.`);
      return;
    }

    setIsUploading(true);
    setProgress(0);
    
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("uploadType", endpoint);

      // For videos, use XMLHttpRequest to get upload progress events
      if (endpoint === "sectionVideo") {
        const maxAttempts = 3;
        let lastError: any = null;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          try {
            await new Promise<void>((resolve, reject) => {
              try {
                const xhr = new XMLHttpRequest();
                xhr.open("POST", `/api/upload?uploadType=${encodeURIComponent(endpoint)}`);

                // Progress events for upload
                xhr.upload.onprogress = (e: ProgressEvent) => {
                  if (e.lengthComputable) {
                    const percent = Math.round((e.loaded / e.total) * 100);
                    setProgress(percent);
                  }
                };

                xhr.onload = () => {
                  try {
                    if (xhr.status >= 200 && xhr.status < 300) {
                      const result = JSON.parse(xhr.responseText || "{}");
                      if (result?.url) {
                        onChange(result.url);
                        toast.success("File uploaded successfully!");
                        resolve();
                      } else {
                        reject(new Error("Unexpected server response"));
                      }
                    } else {
                      let errMsg = `Upload failed (${xhr.status})`;
                      try {
                        const err = JSON.parse(xhr.responseText || "{}");
                        errMsg = err?.details || err?.error || errMsg;
                      } catch {}
                      const error = new Error(errMsg) as any;
                      (error as any).status = xhr.status;
                      reject(error);
                    }
                  } catch (parseErr) {
                    reject(parseErr);
                  }
                };

                xhr.onerror = () => {
                  const error = new Error("Network error during upload");
                  (error as any).status = 0;
                  reject(error);
                };

                xhr.send(formData);
              } catch (err) {
                reject(err as Error);
              }
            });
            // If we reach here, upload succeeded; break out of retry loop
            lastError = null;
            break;
          } catch (err: any) {
            lastError = err;
            const status = err?.status as number | undefined;
            // Do not retry on client or validation errors (4xx)
            const shouldRetry = !status || status >= 500;
            if (attempt < maxAttempts && shouldRetry) {
              const delay = 500 * Math.pow(2, attempt - 1);
              await new Promise(res => setTimeout(res, delay));
              continue;
            } else {
              throw err;
            }
          }
        }
        if (lastError) throw lastError;
      } else {
        // For non-video uploads, fall back to fetch
        const response = await fetch(`/api/upload?uploadType=${encodeURIComponent(endpoint)}`, {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          const err = await response.json().catch(() => ({} as any));
          const message = (err && (err.details || err.error)) || "Upload failed";
          throw new Error(message);
        }

        const result = await response.json();
        onChange(result.url);
        toast.success("File uploaded successfully!");
      }
    } catch (error: any) {
      logger.error("Upload error:", error);
      const desc = error?.message || "An error occurred during upload. Please try again.";
      toast.error(desc);
    } finally {
      setIsUploading(false);
    }
  };

  const removeFile = () => {
    onChange("");
  };

  return (
    <div className="flex flex-col gap-2">
      {shouldShowImagePreview && (
        <div className="relative">
          <Image
            src={value}
            alt={getAltText()}
            width={500}
            height={500}
            className={`${getImageDimensions()} object-cover rounded-xl border shadow-sm`}
          />
          <div className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
            ✓ Uploaded
          </div>
          <button
            onClick={removeFile}
            className="absolute top-2 left-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {value !== "" && endpoint === "sectionVideo" && (
        <div className="relative w-full max-w-md">
          <video 
            controls 
            className="w-full h-auto rounded-lg border shadow-sm"
            src={value}
          >
            Your browser does not support the video tag.
          </video>
          <div className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
            ✓ Uploaded
          </div>
          <button
            onClick={removeFile}
            className="absolute top-2 left-2 bg-red-500 text-white p-1 rounded-full hover:bg-red-600"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {value !== "" && endpoint === "sectionResource" && (
        <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg border">
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-700">File uploaded successfully</p>
            <p className="text-xs text-gray-500 truncate">{value}</p>
          </div>
          <button
            onClick={removeFile}
            className="bg-red-500 text-white p-1 rounded hover:bg-red-600"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Upload area */}
      {!value && (
        <div className="w-[280px] h-[200px] border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center hover:border-gray-400 transition-colors">
          <input
            type="file"
            onChange={handleFileUpload}
            disabled={isUploading}
            className="hidden"
            id={`file-upload-${endpoint}`}
            accept={
              endpoint === "sectionVideo" ? "video/*" :
              endpoint.includes("Image") || endpoint.includes("Photo") || endpoint === "courseBanner" ? "image/*" :
              "*"
            }
          />
          <label
            htmlFor={`file-upload-${endpoint}`}
            className="cursor-pointer flex flex-col items-center justify-center w-full h-full"
          >
            <Upload className="w-10 h-10 text-gray-400 mb-2" />
            <p className="text-sm text-gray-600 text-center">
              {isUploading ? "Uploading..." : "Click to upload file"}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {endpoint === "sectionVideo" ? "Video files" :
               endpoint.includes("Image") || endpoint.includes("Photo") || endpoint === "courseBanner" ? "Image files" :
               "All file types"}
            </p>
          </label>
        </div>
      )}

      {/* Progress bar for video uploads */}
      {isUploading && endpoint === "sectionVideo" && (
        <div className="w-full max-w-md">
          <div className="h-2 w-full bg-gray-200 rounded overflow-hidden">
            <div
              className="h-2 bg-blue-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-1 text-xs text-gray-600">{progress}%</div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
