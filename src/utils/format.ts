import type { IssuePhoto } from '../types/echo';

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Recently';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 45) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatFullDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Unknown date';

  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatIssueId(sequence: number): string {
  return `ECHO-${String(sequence).padStart(4, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_UPLOAD_FILE_BYTES = 5 * 1024 * 1024; // 5 MB raw upload limit

/**
 * Validates and compresses an uploaded photo client-side so real student
 * photographs preview crisply and persist safely inside browser localStorage.
 */
export async function processImageFile(file: File): Promise<IssuePhoto> {
  if (
    !(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.type)
  ) {
    throw new Error(
      'Unsupported file format. Please upload a JPG, PNG, or WEBP image.'
    );
  }

  if (file.size > MAX_UPLOAD_FILE_BYTES) {
    throw new Error(
      `Image is too large (${formatFileSize(file.size)}). Maximum allowed size is 5 MB.`
    );
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read the selected image file.'));
    };
    reader.onerror = () =>
      reject(new Error('Failed to read the selected image file.'));
    reader.readAsDataURL(file);
  });

  // Resize/compress down to max 960px dimension to protect localStorage quota
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () =>
      reject(new Error('The selected file does not appear to be a valid image.'));
    el.src = rawDataUrl;
  });

  const maxDim = 760;
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      dataUrl: rawDataUrl,
      fileName: file.name,
      mimeType: file.type as IssuePhoto['mimeType'],
      sizeBytes: file.size,
      uploadedAt: new Date().toISOString(),
    };
  }

  ctx.drawImage(img, 0, 0, width, height);

  let outputMime: IssuePhoto['mimeType'] =
    file.type === 'image/png' && file.size < 180_000
      ? 'image/png'
      : 'image/jpeg';
  let quality = outputMime === 'image/jpeg' ? 0.72 : 0.85;
  let compressedDataUrl = canvas.toDataURL(outputMime, quality);

  // Ensure every real phone photo stays safely under Firestore's 350KB dataUrl limit
  if (compressedDataUrl.length > 320_000) {
    outputMime = 'image/jpeg';
    for (const q of [0.62, 0.52, 0.42]) {
      compressedDataUrl = canvas.toDataURL('image/jpeg', q);
      if (compressedDataUrl.length <= 320_000) break;
    }
  }

  if (compressedDataUrl.length > 340_000) {
    const scale = 0.7;
    canvas.width = Math.max(320, Math.round(width * scale));
    canvas.height = Math.max(240, Math.round(height * scale));
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    compressedDataUrl = canvas.toDataURL('image/jpeg', 0.55);
  }

  return {
    dataUrl: compressedDataUrl,
    fileName: file.name.slice(0, 160),
    mimeType: outputMime,
    sizeBytes: Math.round((compressedDataUrl.length * 3) / 4),
    uploadedAt: new Date().toISOString(),
  };
}
