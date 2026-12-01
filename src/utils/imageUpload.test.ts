import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMPRESSION_QUALITY_STEPS,
  MAX_DIMENSION_PX,
  MAX_UPLOAD_BYTES,
  TARGET_DATA_URI_MAX_BYTES,
  compressImageFileToDataUrl,
  computeResizedDimensions,
  encodeCanvasToDataUrl,
  validateImageFile,
  type CanvasLike,
} from './imageUpload';
import { CAR_CONSTRAINTS } from './garage';

function makeMockFile(size: number, type: string): File {
  return { size, type } as unknown as File;
}

function makeFakeBase64DataUrl(mime: 'image/webp' | 'image/jpeg' | 'image/png', totalLength: number): string {
  const prefix = `data:${mime};base64,`;
  const bodyLength = Math.max(4, totalLength - prefix.length);
  return `${prefix}${'A'.repeat(bodyLength)}`;
}

function createMockCanvas(
  toDataURLImpl: (type?: string, quality?: number) => string,
): {
  canvas: CanvasLike;
  drawCalls: Array<{ width: number; height: number }>;
  encodeCalls: Array<{ type: string | undefined; quality: number | undefined }>;
} {
  const drawCalls: Array<{ width: number; height: number }> = [];
  const encodeCalls: Array<{ type: string | undefined; quality: number | undefined }> = [];

  const canvas: CanvasLike = {
    width: 0,
    height: 0,
    getContext() {
      return {
        clearRect() {},
        drawImage(_img, _dx, _dy, dw, dh) {
          drawCalls.push({ width: dw, height: dh });
        },
      };
    },
    toDataURL(type?: string, quality?: number) {
      encodeCalls.push({ type, quality });
      return toDataURLImpl(type, quality);
    },
  };

  return { canvas, drawCalls, encodeCalls };
}

test('validateImageFile rejects files larger than 10 MB before processing', () => {
  const exactLimit = makeMockFile(MAX_UPLOAD_BYTES, 'image/jpeg');
  assert.equal(validateImageFile(exactLimit), null);

  const oversized = makeMockFile(MAX_UPLOAD_BYTES + 1, 'image/jpeg');
  const err = validateImageFile(oversized);
  assert.ok(err);
  assert.match(err, /10\s*MB/i);

  const badType = makeMockFile(1024, 'image/svg+xml');
  assert.match(validateImageFile(badType) ?? '', /PNG, JPG, or WEBP/i);
});

test('compressImageFileToDataUrl rejects > 10 MB files before creating object URLs or canvases', async () => {
  let touchedProcessing = false;
  await assert.rejects(
    () =>
      compressImageFileToDataUrl(makeMockFile(MAX_UPLOAD_BYTES + 100, 'image/png'), {
        createObjectUrl() {
          touchedProcessing = true;
          return 'blob:mock';
        },
        createCanvas() {
          touchedProcessing = true;
          throw new Error('should not be called');
        },
      }),
    /10\s*MB/i,
  );
  assert.equal(touchedProcessing, false);
});

test('computeResizedDimensions caps longest side at 1200px and never upscales smaller images', () => {
  assert.equal(MAX_DIMENSION_PX, 1200);

  // Landscape larger than 1200px
  assert.deepEqual(computeResizedDimensions(4000, 3000), { width: 1200, height: 900 });
  // Portrait larger than 1200px
  assert.deepEqual(computeResizedDimensions(1800, 2400), { width: 900, height: 1200 });
  // Square larger than 1200px
  assert.deepEqual(computeResizedDimensions(2000, 2000), { width: 1200, height: 1200 });
  // Already at 1200px
  assert.deepEqual(computeResizedDimensions(1200, 800), { width: 1200, height: 800 });
  // Smaller image must never be upscaled
  assert.deepEqual(computeResizedDimensions(640, 480), { width: 640, height: 480 });
  assert.deepEqual(computeResizedDimensions(300, 900), { width: 300, height: 900 });
});

test('compressImageFileToDataUrl encodes WebP at quality 0.8 and resizes longest side to 1200px', async () => {
  const { canvas, drawCalls, encodeCalls } = createMockCanvas((type) => {
    assert.equal(type, 'image/webp');
    return makeFakeBase64DataUrl('image/webp', 80_000);
  });

  let revokedUrl: string | null = null;
  const result = await compressImageFileToDataUrl(makeMockFile(2_500_000, 'image/jpeg'), {
    createObjectUrl: () => 'blob:car-photo',
    revokeObjectUrl: (url) => {
      revokedUrl = url;
    },
    loadImage: async () => ({ naturalWidth: 3600, naturalHeight: 2400, width: 3600, height: 2400 }),
    createCanvas: () => canvas,
  });

  assert.equal(revokedUrl, 'blob:car-photo');
  assert.deepEqual(drawCalls, [{ width: 1200, height: 800 }]);
  assert.deepEqual(encodeCalls, [{ type: 'image/webp', quality: 0.8 }]);
  assert.equal(result.width, 1200);
  assert.equal(result.height, 800);
  assert.equal(result.mimeType, 'image/webp');
  assert.equal(result.quality, 0.8);
  assert.ok(result.dataUrl.startsWith('data:image/webp;base64,'));
});

test('encodeCanvasToDataUrl falls back to JPEG when WebP encoding is not supported', () => {
  const calls: Array<{ type: string | undefined; quality: number | undefined }> = [];
  const canvas: Pick<CanvasLike, 'toDataURL'> = {
    toDataURL(type?: string, quality?: number) {
      calls.push({ type, quality });
      if (type === 'image/webp') {
        // Simulate Safari/older browser returning PNG when WebP encoding is unsupported
        return makeFakeBase64DataUrl('image/png', 10_000);
      }
      return makeFakeBase64DataUrl('image/jpeg', 50_000);
    },
  };

  const result = encodeCanvasToDataUrl(canvas, 0.8);
  assert.equal(result.mimeType, 'image/jpeg');
  assert.ok(result.dataUrl.startsWith('data:image/jpeg;base64,'));
  assert.deepEqual(calls, [
    { type: 'image/webp', quality: 0.8 },
    { type: 'image/jpeg', quality: 0.8 },
  ]);
});

test('compressImageFileToDataUrl retries at quality 0.7 then 0.6 when data URI exceeds ~250 KB', async () => {
  assert.deepEqual(COMPRESSION_QUALITY_STEPS, [0.8, 0.7, 0.6]);

  const sizeByQuality = new Map<number, number>([
    [0.8, TARGET_DATA_URI_MAX_BYTES + 60_000], // > 250 KB -> retry at 0.7
    [0.7, TARGET_DATA_URI_MAX_BYTES + 20_000], // > 250 KB -> retry at 0.6
    [0.6, TARGET_DATA_URI_MAX_BYTES - 30_000], // <= 250 KB -> stop
  ]);

  const { canvas, encodeCalls } = createMockCanvas((_type, quality) => {
    const length = sizeByQuality.get(quality ?? 0.8) ?? 100_000;
    return makeFakeBase64DataUrl('image/webp', length);
  });

  const result = await compressImageFileToDataUrl(makeMockFile(4_000_000, 'image/png'), {
    createObjectUrl: () => 'blob:heavy-photo',
    revokeObjectUrl: () => {},
    loadImage: async () => ({ naturalWidth: 800, naturalHeight: 600, width: 800, height: 600 }),
    createCanvas: () => canvas,
  });

  // Never upscaled
  assert.equal(result.width, 800);
  assert.equal(result.height, 600);
  assert.equal(result.quality, 0.6);
  assert.deepEqual(
    encodeCalls.map((c) => c.quality),
    [0.8, 0.7, 0.6],
  );
  assert.ok(result.dataUrl.length <= TARGET_DATA_URI_MAX_BYTES);
});

test('compressImageFileToDataUrl stops at quality 0.7 if second pass fits within ~250 KB', async () => {
  const { canvas, encodeCalls } = createMockCanvas((_type, quality) => {
    const length = quality === 0.8 ? TARGET_DATA_URI_MAX_BYTES + 10_000 : TARGET_DATA_URI_MAX_BYTES - 5_000;
    return makeFakeBase64DataUrl('image/webp', length);
  });

  const result = await compressImageFileToDataUrl(makeMockFile(1_500_000, 'image/webp'), {
    createObjectUrl: () => 'blob:medium-photo',
    revokeObjectUrl: () => {},
    loadImage: async () => ({ naturalWidth: 1200, naturalHeight: 900, width: 1200, height: 900 }),
    createCanvas: () => canvas,
  });

  assert.equal(result.quality, 0.7);
  assert.deepEqual(
    encodeCalls.map((c) => c.quality),
    [0.8, 0.7],
  );
});

test('compressImageFileToDataUrl throws when compressed output still exceeds Firestore 400,000-char limit', async () => {
  const { canvas } = createMockCanvas(() =>
    makeFakeBase64DataUrl('image/webp', CAR_CONSTRAINTS.IMAGE_DATA_URL_MAX + 1),
  );

  await assert.rejects(
    () =>
      compressImageFileToDataUrl(makeMockFile(5_000_000, 'image/png'), {
        createObjectUrl: () => 'blob:huge-photo',
        revokeObjectUrl: () => {},
        loadImage: async () => ({ naturalWidth: 2400, naturalHeight: 1600, width: 2400, height: 1600 }),
        createCanvas: () => canvas,
      }),
    /too large after compression/i,
  );
});
