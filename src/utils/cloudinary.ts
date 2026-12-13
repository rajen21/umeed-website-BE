import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import { v4 as uuidv4 } from "uuid";

let configured = false;

/** Lazily configure Cloudinary so Docker/CI builds succeed without runtime credentials. */
function ensureCloudinaryConfigured(): void {
  if (configured) return;

  const cloudinaryUrl = process.env.CLOUDINARY_URL?.trim();
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloudinaryUrl) {
    // CLOUDINARY_URL is automatically read by the SDK when present,
    // and we still enforce secure HTTPS URLs.
    cloudinary.config({ secure: true });
    configured = true;
    return;
  }

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary configuration is missing. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET (or CLOUDINARY_URL).",
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
  configured = true;
}

type CloudinaryResourceType = "image" | "video" | "raw";

function resolveResourceType(mimeType: string): CloudinaryResourceType {
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("image/")) return "image";
  return "raw";
}

function sanitizeFolder(folder: string): string {
  const cleaned = folder
    .replace(/[^a-zA-Z0-9/_-]/g, "")
    .replace(/^\/+|\/+$/g, "");
  return cleaned || "umeed/uploads";
}

/**
 * Uploads an in-memory file buffer to Cloudinary and returns its HTTPS URL.
 */
export async function uploadFileToCloudinary(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string,
  folder: string = process.env.CLOUDINARY_FOLDER || "umeed/uploads",
): Promise<string> {
  ensureCloudinaryConfigured();

  const resourceType = resolveResourceType(mimeType);
  const safeFolder = sanitizeFolder(folder);
  const dotIdx = fileName.lastIndexOf(".");
  const ext = dotIdx > 0 ? fileName.slice(dotIdx) : "";
  // Raw assets (e.g. PDFs) keep their extension in public_id so Cloudinary serves the proper filename/extension.
  const publicId = resourceType === "raw" ? `${uuidv4()}${ext}` : uuidv4();

  const result = await new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: safeFolder,
        public_id: publicId,
        resource_type: resourceType,
        overwrite: false,
      },
      (error, uploadResult) => {
        if (error) {
          reject(error);
          return;
        }
        if (!uploadResult?.secure_url) {
          reject(new Error("Cloudinary upload returned no URL"));
          return;
        }
        resolve(uploadResult);
      },
    );

    stream.end(fileBuffer);
  });

  return result.secure_url;
}

/**
 * Parses a Cloudinary delivery URL into `{ resourceType, publicId }` for deletion.
 */
function parseCloudinaryUrl(
  fileUrl: string,
): { resourceType: CloudinaryResourceType; publicId: string } | null {
  try {
    const parsed = new URL(fileUrl);
    if (!parsed.hostname.endsWith("res.cloudinary.com")) {
      return null;
    }

    // Standard URL shape: /<cloud_name>/<resource_type>/upload/(transformations/)?(v123/)?<public_id>[.<ext>]
    const match = parsed.pathname.match(
      /^\/[^/]+\/(image|video|raw)\/upload\/(?:.*\/)?v\d+\/(.+)$/,
    );
    const fallbackMatch = parsed.pathname.match(
      /^\/[^/]+\/(image|video|raw)\/upload\/(.+)$/,
    );
    const hit = match ?? fallbackMatch;
    if (!hit) return null;

    const resourceType = hit[1] as CloudinaryResourceType;
    const rawPath = decodeURIComponent(hit[2]);
    // For image/video assets, Cloudinary public_id excludes the trailing format extension.
    // For raw assets, public_id includes the extension we uploaded with.
    const publicId =
      resourceType === "raw" ? rawPath : rawPath.replace(/\.[^/.]+$/, "");

    return publicId ? { resourceType, publicId } : null;
  } catch {
    return null;
  }
}

/**
 * Deletes a file from Cloudinary using its public URL.
 * Gracefully returns false for legacy non-Cloudinary URLs (e.g. older S3 URLs).
 */
export async function deleteFileFromCloudinary(
  fileUrl: string,
): Promise<boolean> {
  const parsed = parseCloudinaryUrl(fileUrl);
  if (!parsed) {
    console.warn(
      "File URL is not a recognized Cloudinary URL; skipping remote delete.",
    );
    return false;
  }

  ensureCloudinaryConfigured();

  const res = await cloudinary.uploader.destroy(parsed.publicId, {
    resource_type: parsed.resourceType,
    invalidate: true,
  });

  return res.result === "ok" || res.result === "not found";
}
