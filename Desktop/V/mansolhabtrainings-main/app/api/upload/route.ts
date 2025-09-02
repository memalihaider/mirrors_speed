import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { Client } from "basic-ftp";
import { writeFileSync, unlinkSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { logger } from "@/lib/utils";

export const runtime = "nodejs";
export const maxDuration = 60; // allow longer for large uploads/FTP
export const dynamic = "force-dynamic";

// Enable verbose logging for uploads only when explicitly enabled and not in production
const DEBUG = process.env.DEBUG_UPLOADS === "true" && process.env.NODE_ENV !== "production";
const debug = (...args: any[]) => { if (DEBUG) logger.debug(...args); };

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Define limits so we can use them for early header-based checks
    const maxFileSizes = {
      courseBanner: 10 * 1024 * 1024, // 10MB for images
      sectionVideo: 128 * 1024 * 1024, // 128MB for videos
      sectionResource: 50 * 1024 * 1024, // 50MB for documents
      transactionImage: 10 * 1024 * 1024, // 10MB for images
      idCardFront: 10 * 1024 * 1024, // 10MB for images
      idCardBack: 10 * 1024 * 1024, // 10MB for images
      personalPhoto: 10 * 1024 * 1024, // 10MB for images
    } as const;

    // Early check using Content-Length header if uploadType provided in query
    const url = new URL(request.url);
    const uploadTypeQuery = url.searchParams.get("uploadType") as keyof typeof maxFileSizes | null;
    const contentLength = request.headers.get("content-length");
    if (uploadTypeQuery && contentLength) {
      const maxSize = maxFileSizes[uploadTypeQuery];
      if (maxSize) {
        const bodyBytes = parseInt(contentLength, 10);
        // Add ~1MB overhead for multipart boundaries/fields
        const allowedBodyBytes = maxSize + 1 * 1024 * 1024;
        if (!Number.isNaN(bodyBytes) && bodyBytes > allowedBodyBytes) {
          const maxSizeMB = Math.round(maxSize / (1024 * 1024));
          const bodyMB = Math.round(bodyBytes / (1024 * 1024));
          return NextResponse.json(
            {
              error: "File too large",
              details: `Request size (${bodyMB}MB) exceeds maximum allowed size of ${maxSizeMB}MB for ${uploadTypeQuery}`,
              hint: "Please compress your file or upload a smaller one.",
            },
            { status: 413 }
          );
        }
      }
    }

    const data = await request.formData();
    const file: File | null = data.get("file") as unknown as File;
    const uploadType = (data.get("uploadType") as string) || uploadTypeQuery || "";

    if (!file) {
      return NextResponse.json({ error: "No file received" }, { status: 400 });
    }

    // Debug: Log file details
    debug(`File details: name=${file.name}, type=${file.type}, size=${file.size}`);

    const maxSize = maxFileSizes[uploadType as keyof typeof maxFileSizes];
    if (!maxSize) {
      return NextResponse.json({ error: "Invalid upload type" }, { status: 400 });
    }

    if (file.size > maxSize) {
      const maxSizeMB = Math.round(maxSize / (1024 * 1024));
      const fileSizeMB = Math.round(file.size / (1024 * 1024));
      return NextResponse.json(
        {
          error: "File too large",
          details: `File size (${fileSizeMB}MB) exceeds maximum allowed size of ${maxSizeMB}MB for ${uploadType}`,
        },
        { status: 413 }
      );
    }

    // Validate file types
    const allowedTypes = {
      courseBanner: [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
        "image/bmp",
        "image/tiff",
        "image/svg+xml",
      ],
      sectionVideo: [
        "video/mp4",
        "video/webm",
        "video/ogg",
        "video/avi",
        "video/mov",
        "video/mkv",
        "video/flv",
        "video/wmv",
        "video/m4v",
        "video/3gp",
        "video/ogv",
        "video/mpg",
        "video/mpeg",
      ],
      sectionResource: [
        // Documents
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "text/plain",
        "application/vnd.ms-powerpoint",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/x-excel",
        "application/x-msexcel",
        "application/excel",
        "application/vnd.ms-excel.sheet.macroEnabled.12",
        "application/vnd.ms-excel.template.macroEnabled.12",
        "text/csv",
        "application/csv",
        "text/comma-separated-values",
        "application/rtf",
        "application/vnd.oasis.opendocument.text",
        "application/vnd.oasis.opendocument.spreadsheet",
        "application/vnd.oasis.opendocument.presentation",
        // Images
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
        "image/bmp",
        "image/tiff",
        "image/svg+xml",
        // Videos
        "video/mp4",
        "video/webm",
        "video/ogg",
        "video/avi",
        "video/mov",
        "video/mkv",
        "video/flv",
        "video/wmv",
        "video/m4v",
        // Audio
        "audio/mp3",
        "audio/wav",
        "audio/aac",
        "audio/ogg",
        "audio/flac",
        "audio/m4a",
        "audio/wma",
        // Archives
        "application/zip",
        "application/x-rar-compressed",
        "application/x-7z-compressed",
        "application/x-tar",
        "application/gzip",
      ],
      transactionImage: [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
        "image/bmp",
        "image/tiff",
      ],
      idCardFront: [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
        "image/bmp",
        "image/tiff",
      ],
      idCardBack: [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
        "image/bmp",
        "image/tiff",
      ],
      personalPhoto: [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
        "image/gif",
        "image/bmp",
        "image/tiff",
      ],
    } as const;

    // Check MIME type first
    const allowedMimeTypes = allowedTypes[uploadType as keyof typeof allowedTypes] as readonly string[] | undefined;
    const isValidMimeType = allowedMimeTypes?.includes(file.type as string);

    // If MIME type check fails, check file extension as fallback
    let isValidFile = isValidMimeType;

    if (!isValidMimeType) {
      const fileExtension = file.name.toLowerCase().split(".").pop();
      debug(`MIME type check failed. File extension: ${fileExtension}`);

      // Define allowed extensions for each upload type
      const allowedExtensions = {
        courseBanner: ["jpg", "jpeg", "png", "webp", "gif", "bmp", "tiff", "svg"],
        sectionVideo: [
          "mp4",
          "webm",
          "ogg",
          "avi",
          "mov",
          "mkv",
          "flv",
          "wmv",
          "m4v",
          "3gp",
          "ogv",
          "mpg",
          "mpeg",
        ],
        sectionResource: [
          "pdf",
          "doc",
          "docx",
          "txt",
          "ppt",
          "pptx",
          "xls",
          "xlsx",
          "xlsm",
          "xltx",
          "xltm",
          "csv",
          "rtf",
          "odt",
          "ods",
          "odp",
          "jpg",
          "jpeg",
          "png",
          "webp",
          "gif",
          "bmp",
          "tiff",
          "svg",
          "mp4",
          "webm",
          "ogg",
          "avi",
          "mov",
          "mkv",
          "flv",
          "wmv",
          "m4v",
          "mp3",
          "wav",
          "aac",
          "ogg",
          "flac",
          "m4a",
          "wma",
          "zip",
          "rar",
          "7z",
          "tar",
          "gz",
        ],
        transactionImage: ["jpg", "jpeg", "png", "webp", "gif", "bmp", "tiff"],
        idCardFront: ["jpg", "jpeg", "png", "webp", "gif", "bmp", "tiff"],
        idCardBack: ["jpg", "jpeg", "png", "webp", "gif", "bmp", "tiff"],
        personalPhoto: ["jpg", "jpeg", "png", "webp", "gif", "bmp", "tiff"],
      } as const;

      const allowedExts = allowedExtensions[uploadType as keyof typeof allowedExtensions] as readonly string[] | undefined;
      isValidFile = allowedExts?.includes(fileExtension || "") || false;

      if (isValidFile) {
        debug(`File accepted based on extension: ${fileExtension}`);
      }
    }

    if (!isValidFile) {
      debug(`File rejected: type=${file.type}, name=${file.name}`);
      return NextResponse.json(
        {
          error: "Invalid file type",
          details: `File type ${file.type} not allowed for ${uploadType}`,
        },
        { status: 400 }
      );
    }

    // Generate unique filename
    const timestamp = Date.now();
    const filename = `${timestamp}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;

    // Convert file to buffer and create temporary file
    let buffer: Buffer;
    try {
      const bytes = await file.arrayBuffer();
      buffer = Buffer.from(bytes);
    } catch (e) {
      logger.apiError("UPLOAD_READ_FILE", e);
      return NextResponse.json(
        {
          error: "Upload failed",
          details: "Could not process file in memory. Try a smaller file.",
        },
        { status: 413 }
      );
    }

    const tempFilePath = join(tmpdir(), filename);
    writeFileSync(tempFilePath, buffer);

    // Upload to Hostinger via FTP
    const client = new Client();

    try {
      debug("Attempting FTP connection...");

      await client.access({
        host: process.env.HOSTINGER_FTP_HOST,
        user: process.env.HOSTINGER_FTP_USER,
        password: process.env.HOSTINGER_FTP_PASSWORD,
        port: parseInt(process.env.HOSTINGER_FTP_PORT || "21"),
      });

      debug("FTP connection successful");

      // Check current directory and list contents
      const currentDir = await client.pwd();
      debug(`Current FTP directory: ${currentDir}`);

      try {
        const contents = await client.list();
        debug(
          "Available directories:",
          contents.filter((f) => f.isDirectory).map((f) => f.name)
        );
      } catch (listError) {
        debug("Could not list directory contents");
      }

      // Since we're in /public_html and uploads directory exists, try direct upload
      try {
        // First, try to navigate to the upload type directory
        const targetPath = `uploads/${uploadType}`;
        debug(`Trying to navigate to: ${targetPath}`);
        
        try {
          await client.cd(targetPath);
          debug(`Successfully navigated to ${targetPath}`);

          // Upload directly to this directory
          debug(`Uploading file: ${filename}`);
          await client.uploadFrom(tempFilePath, filename);
          debug(`Upload successful: ${targetPath}/${filename}`);
        } catch (navError) {
          debug(
            `Navigation failed: ${
              navError instanceof Error ? navError.message : String(navError)
            }`
          );
          debug(`Creating directory structure and uploading...`);

          // Go back to public_html root
          await client.cd("/public_html");

          // Try a step-by-step navigation approach
          try {
            // Navigate to uploads directory
            await client.cd("uploads");
            debug("Navigated to uploads directory");

            // Try to navigate to upload type directory, create if doesn't exist
            try {
              await client.cd(uploadType);
              debug(`Navigated to ${uploadType} directory`);
            } catch (cdError) {
              debug(`${uploadType} directory doesn't exist, creating it`);
              await client.ensureDir(uploadType);
              await client.cd(uploadType);
              debug(`Created and navigated to ${uploadType} directory`);
            }

            // Now upload the file directly
            debug(`Uploading file: ${filename}`);
            await client.uploadFrom(tempFilePath, filename);
            debug(`Upload successful: uploads/${uploadType}/${filename}`);

          } catch (stepError) {
            debug(`Step-by-step approach failed: ${stepError instanceof Error ? stepError.message : String(stepError)}`);

            // Final fallback - try absolute path from root
            await client.cd("/public_html");
            const absolutePath = `uploads/${uploadType}/${filename}`;
            debug(`Final attempt with absolute path: ${absolutePath}`);
            await client.uploadFrom(tempFilePath, absolutePath);
            debug(`Upload successful with absolute path: ${absolutePath}`);
          }
        }
      } catch (uploadError) {
        debug(
          "Upload error:",
          uploadError instanceof Error
            ? uploadError.message
            : String(uploadError)
        );
        throw uploadError;
      }

      // Clean up temporary file
      unlinkSync(tempFilePath);

      client.close();

      // File should be accessible at the domain
      debug(
        `File should be accessible at: ${process.env.HOSTINGER_DOMAIN}/uploads/${uploadType}/${filename}`
      );

      // Return the public URL from your Hostinger domain
      const fileUrl = `${process.env.HOSTINGER_DOMAIN}/uploads/${uploadType}/${filename}`;

      // Test if file is accessible (optional - for debugging)
      try {
        const testResponse = await fetch(fileUrl, { method: "HEAD" });
        debug(
          `File accessibility test: ${testResponse.status} for ${fileUrl}`
        );
      } catch (testError) {
        debug(
          `File accessibility test failed: ${
            testError instanceof Error ? testError.message : String(testError)
          }`
        );
      }

      return NextResponse.json({
        url: fileUrl,
        filename: filename,
        size: file.size,
        type: file.type,
      });
    } catch (ftpError) {
      logger.apiError("UPLOAD_FTP", ftpError);

      // Clean up temporary file if it exists
      try {
        const tempFilePath = join(tmpdir(), filename);
        unlinkSync(tempFilePath);
      } catch (cleanupError) {
        // Ignore cleanup errors
      }

      try {
        client.close();
      } catch (closeError) {
        logger.apiError("UPLOAD_CLOSE_FTP", closeError);
      }

      return NextResponse.json(
        {
          error: "Failed to upload to server",
          details:
            ftpError instanceof Error ? ftpError.message : String(ftpError),
        },
        { status: 500 }
      );
    }
  } catch (error) {
    logger.apiError("UPLOAD_POST", error);
    return NextResponse.json(
      { error: "Upload failed", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
