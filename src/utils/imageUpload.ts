import { CAR_CONSTRAINTS } from './garage';

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_DIMENSION_PX = 1200;
export const TARGET_DATA_URI_MAX_BYTES = 250 * 1024; // ~250 KB (256,000 chars)
export const COMPRESSION_QUALITY_STEPS = [0.8, 0.7, 0.6] as const;

export interface ImageLike {
  naturalWidth?: number;
  naturalHeight?: number;
  width: number;
  height: number;
}

export interface CanvasContext2DLike {
  clearRect(x: number, y: number, w: number, h: number): void;
  drawImage(image: CanvasImageSource, dx: number, dy: number, dw: number, dh: number): void;
  imageSmoothingEnabled?: boolean;
  imageSmoothingQuality?: ImageSmoothingQuality;
}

export interface CanvasLike {
  width: number;
  height: number;
  getContext(contextId: '2d'): CanvasContext2DLike | null;
  toDataURL(type?: string, quality?: number): string;
}

export interface ImageCompressionDeps {
  createObjectUrl?: (file: Blob) => string;
  revokeObjectUrl?: (url: string) => void;
  loadImage?: (objectUrl: string) => Promise<ImageLike>;
  createCanvas?: () => CanvasLike;
}

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to decode this image file.'));
    img.src = objectUrl;
  });
}

export function computeResizedDimensions(
  naturalWidth: number,
  naturalHeight: number,
  maxDimension: number = MAX_DIMENSION_PX,
): { width: number; height: number } {
  const longestSide = Math.max(naturalWidth, naturalHeight);
  if (longestSide <= maxDimension) {
    return { width: naturalWidth, height: naturalHeight };
  }
  const scale = maxDimension / longestSide;
  return {
    width: Math.max(1, Math.round(naturalWidth * scale)),
    height: Math.max(1, Math.round(naturalHeight * scale)),
  };
}

export function encodeCanvasToDataUrl(
  canvas: Pick<CanvasLike, 'toDataURL'>,
  quality: number,
): { dataUrl: string; mimeType: 'image/webp' | 'image/jpeg' } {
  const webpDataUrl = canvas.toDataURL('image/webp', quality);
  // Browsers without WebP canvas encoding support fall back to image/png or empty output
  if (webpDataUrl.startsWith('data:image/webp;base64,')) {
    return { dataUrl: webpDataUrl, mimeType: 'image/webp' };
  }
  const jpegDataUrl = canvas.toDataURL('image/jpeg', quality);
  return { dataUrl: jpegDataUrl, mimeType: 'image/jpeg' };
}

export function validateImageFile(file: Pick<File, 'size' | 'type'>): string | null {
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'Image file exceeds the 10 MB limit. Please choose a smaller photo.';
  }
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return 'Please upload a PNG, JPG, or WEBP image.';
  }
  return null;
}

export interface CompressedImageResult {
  dataUrl: string;
  estimatedBytes: number;
  width: number;
  height: number;
  mimeType: 'image/webp' | 'image/jpeg';
  quality: number;
}

/**
 * Resizes and compresses a user-selected image file client-side via HTMLCanvasElement
 * (longest side at most 1200px, never upscaling smaller images; encoded as WebP at
 * quality 0.8 with JPEG fallback, stepping down to 0.7 then 0.6 if the data URI
 * exceeds ~250 KB) so it fits safely within Firestore's 400,000-character limit.
 */
export async function compressImageFileToDataUrl(
  file: File,
  deps: ImageCompressionDeps = {},
): Promise<CompressedImageResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const createObjectUrl = deps.createObjectUrl ?? ((blob: Blob) => URL.createObjectURL(blob));
  const revokeObjectUrl = deps.revokeObjectUrl ?? ((url: string) => URL.revokeObjectURL(url));
  const loadImage = deps.loadImage ?? loadImageElement;
  const createCanvas = deps.createCanvas ?? (() => document.createElement('canvas'));

  const objectUrl = createObjectUrl(file);
  try {
    const img = await loadImage(objectUrl);
    const naturalWidth = img.naturalWidth || img.width;
    const naturalHeight = img.naturalHeight || img.height;

    if (!naturalWidth || !naturalHeight) {
      throw new Error('Could not read image dimensions.');
    }

    let { width, height } = computeResizedDimensions(naturalWidth, naturalHeight, MAX_DIMENSION_PX);

    const canvas = createCanvas();
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas image processing is unavailable in this browser.');
    }

    const drawToCanvas = (w: number, h: number) => {
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img as unknown as CanvasImageSource, 0, 0, w, h);
    };

    drawToCanvas(width, height);

    let quality: number = COMPRESSION_QUALITY_STEPS[0];
    let encoded = encodeCanvasToDataUrl(canvas, quality);

    for (let i = 1; i < COMPRESSION_QUALITY_STEPS.length; i += 1) {
      if (encoded.dataUrl.length <= TARGET_DATA_URI_MAX_BYTES) break;
      quality = COMPRESSION_QUALITY_STEPS[i];
      encoded = encodeCanvasToDataUrl(canvas, quality);
    }

    // Safety fallback if a highly detailed image still exceeds Firestore's 400k char limit
    if (encoded.dataUrl.length > CAR_CONSTRAINTS.IMAGE_DATA_URL_MAX) {
      width = Math.max(1, Math.round(width * 0.75));
      height = Math.max(1, Math.round(height * 0.75));
      drawToCanvas(width, height);
      quality = COMPRESSION_QUALITY_STEPS[COMPRESSION_QUALITY_STEPS.length - 1];
      encoded = encodeCanvasToDataUrl(canvas, quality);
    }

    if (
      encoded.dataUrl.length > CAR_CONSTRAINTS.IMAGE_DATA_URL_MAX ||
      !CAR_CONSTRAINTS.IMAGE_DATA_URL_PATTERN.test(encoded.dataUrl)
    ) {
      throw new Error('Image is still too large after compression. Try a smaller photo.');
    }

    const base64Body = encoded.dataUrl.slice(encoded.dataUrl.indexOf(',') + 1);
    const estimatedBytes = Math.round((base64Body.length * 3) / 4);

    return {
      dataUrl: encoded.dataUrl,
      estimatedBytes,
      width,
      height,
      mimeType: encoded.mimeType,
      quality,
    };
  } finally {
    revokeObjectUrl(objectUrl);
  }
}
