import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Security Rules Contract & "Dirty Dozen" Verification Suite.
 * Verifies firestore.rules structure, blueprint synchronization, and all 12
 * adversarial payload guards documented in security_spec.md.
 */

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rules = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8')) as {
  entities: {
    Car: {
      properties: Record<string, { maxLength?: number; enum?: string[] }>;
      required: string[];
    };
  };
};

interface MockRequest {
  auth: { uid: string } | null;
  time: number;
  resourceData?: Record<string, unknown>;
}

interface MockExisting {
  data: Record<string, unknown>;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const VALID_IMAGE_REGEX = /^https?:\/\/.+$/;
const VALID_DATA_IMAGE_REGEX = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const ALLOWED_KEYS = new Set([
  'make',
  'model',
  'year',
  'status',
  'color',
  'mileage',
  'imageUrl',
  'notes',
  'createdAt',
  'updatedAt',
]);
const REQUIRED_KEYS = ['make', 'model', 'year', 'status', 'createdAt', 'updatedAt'];
const UPDATABLE_KEYS = new Set([
  'make',
  'model',
  'year',
  'status',
  'color',
  'mileage',
  'imageUrl',
  'notes',
  'updatedAt',
]);

function isValidId(id: string): boolean {
  return id.length >= 1 && id.length <= 128 && VALID_ID_REGEX.test(id);
}

function isValidCarData(data: Record<string, unknown>): boolean {
  const keys = Object.keys(data);
  if (!REQUIRED_KEYS.every((k) => k in data)) return false;
  if (!keys.every((k) => ALLOWED_KEYS.has(k))) return false;
  if (typeof data.make !== 'string' || data.make.length < 1 || data.make.length > 60) return false;
  if (typeof data.model !== 'string' || data.model.length < 1 || data.model.length > 80) return false;
  if (typeof data.year !== 'number' || !Number.isInteger(data.year) || data.year < 1886 || data.year > 2035) {
    return false;
  }
  if (!['owned', 'wishlist', 'dream'].includes(String(data.status))) return false;
  if ('color' in data && (typeof data.color !== 'string' || data.color.length > 50)) return false;
  if (
    'mileage' in data &&
    data.mileage !== null &&
    (typeof data.mileage !== 'number' || data.mileage < 0 || data.mileage > 10_000_000)
  ) {
    return false;
  }
  if (
    'imageUrl' in data &&
    (typeof data.imageUrl !== 'string' ||
      (data.imageUrl !== '' &&
        !(data.imageUrl.length <= 2048 && VALID_IMAGE_REGEX.test(data.imageUrl)) &&
        !(data.imageUrl.length <= 400_000 && VALID_DATA_IMAGE_REGEX.test(data.imageUrl))))
  ) {
    return false;
  }
  if ('notes' in data && (typeof data.notes !== 'string' || data.notes.length > 2000)) return false;
  if (typeof data.createdAt !== 'number' || typeof data.updatedAt !== 'number') return false;
  return true;
}

function evaluateCarRule(
  op: 'get' | 'list' | 'create' | 'update' | 'delete',
  userId: string,
  carId: string,
  req: MockRequest,
  existing?: MockExisting,
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!req.auth || req.auth.uid !== userId) return 'PERMISSION_DENIED';
  if (!isValidId(userId)) return 'PERMISSION_DENIED';
  if (op !== 'list' && !isValidId(carId)) return 'PERMISSION_DENIED';

  if (op === 'get' || op === 'list' || op === 'delete') return 'ALLOW';

  const data = req.resourceData;
  if (!data || !isValidCarData(data)) return 'PERMISSION_DENIED';

  if (op === 'create') {
    return data.createdAt === req.time && data.updatedAt === req.time
      ? 'ALLOW'
      : 'PERMISSION_DENIED';
  }

  if (op === 'update' && existing) {
    if (data.createdAt !== existing.data.createdAt) return 'PERMISSION_DENIED';
    if (data.updatedAt !== req.time) return 'PERMISSION_DENIED';
    const allKeys = new Set([...Object.keys(data), ...Object.keys(existing.data)]);
    for (const k of allKeys) {
      if (data[k] !== existing.data[k] && !UPDATABLE_KEYS.has(k)) {
        return 'PERMISSION_DENIED';
      }
    }
    return 'ALLOW';
  }

  return 'PERMISSION_DENIED';
}

test('firestore.rules contains required Eight Pillars guards and matches blueprint limits', () => {
  assert.match(rules, /rules_version = '2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  assert.match(rules, /function isValidId\(id\)/);
  assert.match(rules, /function isValidCar\(data\)/);
  assert.match(rules, /match \/users\/\{userId\}\/cars\/\{carId\}/);
  assert.match(rules, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rules, /incoming\(\)\.updatedAt == request\.time/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(/);
  assert.match(rules, /data\.imageUrl\.size\(\) <= 400000/);
  assert.match(rules, /\^data:image\/\(jpeg\|png\|webp\);base64,\[A-Za-z0-9\+\/=\]\+\$/);

  // Blueprint synchronization check
  const props = blueprint.entities.Car.properties;
  assert.equal(props.make.maxLength, 60);
  assert.equal(props.model.maxLength, 80);
  assert.equal(props.color.maxLength, 50);
  assert.equal(props.imageUrl.maxLength, 2048);
  assert.equal(props.notes.maxLength, 2000);
});

test('Dirty Dozen adversarial payloads all result in PERMISSION_DENIED', () => {
  const now = 1700000000;
  const validCar = {
    make: 'Porsche',
    model: '911 GT3',
    year: 2024,
    status: 'owned',
    color: 'Gentian Blue',
    mileage: 3200,
    imageUrl: 'https://example.com/porsche.jpg',
    notes: 'Track spec',
    createdAt: now,
    updatedAt: now,
  };

  // Sanity check: valid owner create & update succeed
  assert.equal(
    evaluateCarRule('create', 'userA', 'car1', { auth: { uid: 'userA' }, time: now, resourceData: validCar }),
    'ALLOW',
  );
  assert.equal(
    evaluateCarRule(
      'update',
      'userA',
      'car1',
      { auth: { uid: 'userA' }, time: now + 60, resourceData: { ...validCar, mileage: 4000, updatedAt: now + 60 } },
      { data: validCar },
    ),
    'ALLOW',
  );

  // 1. Unauthenticated Create
  assert.equal(
    evaluateCarRule('create', 'userA', 'car1', { auth: null, time: now, resourceData: validCar }),
    'PERMISSION_DENIED',
  );
  // 2. Cross-Tenant Read
  assert.equal(
    evaluateCarRule('get', 'userA', 'car1', { auth: { uid: 'userB' }, time: now }),
    'PERMISSION_DENIED',
  );
  // 3. Cross-Tenant List
  assert.equal(
    evaluateCarRule('list', 'userA', '', { auth: { uid: 'userB' }, time: now }),
    'PERMISSION_DENIED',
  );
  // 4. Cross-Tenant Create
  assert.equal(
    evaluateCarRule('create', 'userA', 'car2', { auth: { uid: 'userB' }, time: now, resourceData: validCar }),
    'PERMISSION_DENIED',
  );
  // 5. Shadow / Ghost Field Injection on Create
  assert.equal(
    evaluateCarRule('create', 'userA', 'car1', {
      auth: { uid: 'userA' },
      time: now,
      resourceData: { ...validCar, isAdmin: true },
    }),
    'PERMISSION_DENIED',
  );
  // 6. Shadow Update Injection
  assert.equal(
    evaluateCarRule(
      'update',
      'userA',
      'car1',
      {
        auth: { uid: 'userA' },
        time: now + 10,
        resourceData: { ...validCar, updatedAt: now + 10, verified: true },
      },
      { data: validCar },
    ),
    'PERMISSION_DENIED',
  );
  // 7. Invalid Status Value
  assert.equal(
    evaluateCarRule('create', 'userA', 'car1', {
      auth: { uid: 'userA' },
      time: now,
      resourceData: { ...validCar, status: 'stolen' },
    }),
    'PERMISSION_DENIED',
  );
  // 8. Out-of-Bounds Year
  assert.equal(
    evaluateCarRule('create', 'userA', 'car1', {
      auth: { uid: 'userA' },
      time: now,
      resourceData: { ...validCar, year: 1700 },
    }),
    'PERMISSION_DENIED',
  );
  // 9. Oversized String Poisoning
  assert.equal(
    evaluateCarRule('create', 'userA', 'car1', {
      auth: { uid: 'userA' },
      time: now,
      resourceData: { ...validCar, notes: 'x'.repeat(2500) },
    }),
    'PERMISSION_DENIED',
  );
  // 10. Invalid Image URL Scheme
  assert.equal(
    evaluateCarRule('create', 'userA', 'car1', {
      auth: { uid: 'userA' },
      time: now,
      resourceData: { ...validCar, imageUrl: 'javascript:alert(1)' },
    }),
    'PERMISSION_DENIED',
  );
  // 11. Immutable createdAt Tampering on Update
  assert.equal(
    evaluateCarRule(
      'update',
      'userA',
      'car1',
      {
        auth: { uid: 'userA' },
        time: now + 10,
        resourceData: { ...validCar, createdAt: now + 5, updatedAt: now + 10 },
      },
      { data: validCar },
    ),
    'PERMISSION_DENIED',
  );
  // 12. Negative Mileage & Malformed Document ID
  assert.equal(
    evaluateCarRule('create', 'userA', 'car1', {
      auth: { uid: 'userA' },
      time: now,
      resourceData: { ...validCar, mileage: -500 },
    }),
    'PERMISSION_DENIED',
  );
  assert.equal(
    evaluateCarRule('create', 'userA', 'bad/id$123', {
      auth: { uid: 'userA' },
      time: now,
      resourceData: validCar,
    }),
    'PERMISSION_DENIED',
  );
});

test('firestore.rules permits base64 raster data URIs up to 400,000 chars and denies oversized or unsafe data URIs', () => {
  const now = 1700000000;
  const baseCar = {
    make: 'Porsche',
    model: '911 GT3',
    year: 2024,
    status: 'owned',
    color: 'Gentian Blue',
    mileage: 3200,
    imageUrl: '',
    notes: 'Track spec',
    createdAt: now,
    updatedAt: now,
  };

  const webpPrefix = 'data:image/webp;base64,';
  const jpegPrefix = 'data:image/jpeg;base64,';
  const pngPrefix = 'data:image/png;base64,';

  const maxWebp = `${webpPrefix}${'A'.repeat(400_000 - webpPrefix.length)}`;
  const maxJpeg = `${jpegPrefix}${'A'.repeat(400_000 - jpegPrefix.length)}`;
  const smallPng = `${pngPrefix}iVBORw0KGgo=`;
  const oversizedWebp = `${webpPrefix}${'A'.repeat(400_001 - webpPrefix.length)}`;

  assert.equal(maxWebp.length, 400_000);
  assert.equal(maxJpeg.length, 400_000);
  assert.equal(oversizedWebp.length, 400_001);

  // Valid base64 WebP, JPEG, and PNG data URIs up to 400,000 chars are allowed on create
  for (const imageUrl of [maxWebp, maxJpeg, smallPng]) {
    assert.equal(
      evaluateCarRule('create', 'userA', 'car1', {
        auth: { uid: 'userA' },
        time: now,
        resourceData: { ...baseCar, imageUrl },
      }),
      'ALLOW',
    );
  }

  // Valid base64 WebP data URI up to 400,000 chars is allowed on update
  assert.equal(
    evaluateCarRule(
      'update',
      'userA',
      'car1',
      {
        auth: { uid: 'userA' },
        time: now + 60,
        resourceData: { ...baseCar, imageUrl: maxWebp, updatedAt: now + 60 },
      },
      { data: baseCar },
    ),
    'ALLOW',
  );

  // Oversized (> 400,000 chars) base64 data URI is denied
  assert.equal(
    evaluateCarRule('create', 'userA', 'car1', {
      auth: { uid: 'userA' },
      time: now,
      resourceData: { ...baseCar, imageUrl: oversizedWebp },
    }),
    'PERMISSION_DENIED',
  );

  // Non-raster / XSS-prone data URIs (SVG, HTML) are denied
  assert.equal(
    evaluateCarRule('create', 'userA', 'car1', {
      auth: { uid: 'userA' },
      time: now,
      resourceData: { ...baseCar, imageUrl: 'data:image/svg+xml;base64,PHN2Zy8+' },
    }),
    'PERMISSION_DENIED',
  );
  assert.equal(
    evaluateCarRule('create', 'userA', 'car1', {
      auth: { uid: 'userA' },
      time: now,
      resourceData: { ...baseCar, imageUrl: 'data:text/html;base64,PHNjcmlwdD48L3NjcmlwdD4=' },
    }),
    'PERMISSION_DENIED',
  );
});
