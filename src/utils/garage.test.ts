import test from 'node:test';
import assert from 'node:assert/strict';
import type { Car, CarFormValues } from '../types/car';
import {
  CAR_CONSTRAINTS,
  computeGarageStats,
  filterAndSortCars,
  formatMileage,
  getUserDisplayInitial,
  getUserFirstName,
  hasValidationErrors,
  mapAuthErrorMessage,
  sanitizeCarPayload,
  validateCarForm,
} from './garage';

const sampleCars: Car[] = [
  {
    id: 'car-1',
    make: 'Porsche',
    model: '911 Carrera S',
    year: 2023,
    status: 'owned',
    color: 'Gentian Blue Metallic',
    mileage: 14200,
    imageUrl: 'https://example.com/911.jpg',
    notes: 'Sport Chrono package',
    createdAt: new Date('2026-01-10T10:00:00Z'),
    updatedAt: new Date('2026-01-10T10:00:00Z'),
  },
  {
    id: 'car-2',
    make: 'BMW',
    model: 'M3 Touring',
    year: 2025,
    status: 'wishlist',
    color: 'Isle of Man Green',
    mileage: 0,
    imageUrl: '',
    notes: 'Daily driver candidate',
    createdAt: new Date('2026-03-15T12:00:00Z'),
    updatedAt: new Date('2026-03-15T12:00:00Z'),
  },
  {
    id: 'car-3',
    make: 'Ferrari',
    model: 'F40',
    year: 1990,
    status: 'dream',
    color: 'Rosso Corsa',
    mileage: 8400,
    imageUrl: '',
    notes: 'Ultimate poster car',
    createdAt: new Date('2026-02-01T09:00:00Z'),
    updatedAt: new Date('2026-02-01T09:00:00Z'),
  },
];

test('computeGarageStats tallies total, owned, wishlist, and dream counts accurately', () => {
  const stats = computeGarageStats(sampleCars);
  assert.deepEqual(stats, { total: 3, owned: 1, wishlist: 1, dream: 1 });
  assert.deepEqual(computeGarageStats([]), { total: 0, owned: 0, wishlist: 0, dream: 0 });
});

test('filterAndSortCars filters by status and search query across make/model/color', () => {
  const ownedOnly = filterAndSortCars(sampleCars, '', 'owned', 'newest');
  assert.equal(ownedOnly.length, 1);
  assert.equal(ownedOnly[0].id, 'car-1');

  const searchPorsche = filterAndSortCars(sampleCars, 'carrera', 'all', 'newest');
  assert.equal(searchPorsche.length, 1);
  assert.equal(searchPorsche[0].make, 'Porsche');

  const combinedMismatch = filterAndSortCars(sampleCars, 'Ferrari', 'owned', 'newest');
  assert.equal(combinedMismatch.length, 0);
});

test('filterAndSortCars sorts by newest, year descending, and make A-Z', () => {
  const newest = filterAndSortCars(sampleCars, '', 'all', 'newest');
  assert.deepEqual(
    newest.map((c) => c.id),
    ['car-2', 'car-3', 'car-1'],
  );

  const byYear = filterAndSortCars(sampleCars, '', 'all', 'year');
  assert.deepEqual(
    byYear.map((c) => c.year),
    [2025, 2023, 1990],
  );

  const byMake = filterAndSortCars(sampleCars, '', 'all', 'make');
  assert.deepEqual(
    byMake.map((c) => c.make),
    ['BMW', 'Ferrari', 'Porsche'],
  );
});

test('validateCarForm rejects empty required fields, bad URLs, out-of-bounds years, and negative mileage', () => {
  const invalid: CarFormValues = {
    make: '   ',
    model: '',
    year: '1700',
    status: 'owned',
    color: 'A'.repeat(CAR_CONSTRAINTS.COLOR_MAX + 1),
    mileage: '-10',
    imageUrl: 'javascript:alert(1)',
    notes: 'N'.repeat(CAR_CONSTRAINTS.NOTES_MAX + 1),
  };

  const errors = validateCarForm(invalid);
  assert.equal(hasValidationErrors(errors), true);
  assert.ok(errors.make);
  assert.ok(errors.model);
  assert.ok(errors.year);
  assert.ok(errors.color);
  assert.ok(errors.mileage);
  assert.ok(errors.imageUrl);
  assert.ok(errors.notes);
});

test('validateCarForm accepts valid input and sanitizeCarPayload trims and normalizes fields', () => {
  const valid: CarFormValues = {
    make: '  Porsche ',
    model: ' 911 GT3 ',
    year: '2024',
    status: 'dream',
    color: '  Shark Blue ',
    mileage: '4500',
    imageUrl: 'https://cdn.example.com/gt3.jpg',
    notes: '  Manual transmission ',
  };

  const errors = validateCarForm(valid);
  assert.equal(hasValidationErrors(errors), false);

  const payload = sanitizeCarPayload(valid);
  assert.deepEqual(payload, {
    make: 'Porsche',
    model: '911 GT3',
    year: 2024,
    status: 'dream',
    color: 'Shark Blue',
    mileage: 4500,
    imageUrl: 'https://cdn.example.com/gt3.jpg',
    notes: 'Manual transmission',
  });

  const noMileage = sanitizeCarPayload({ ...valid, mileage: '' });
  assert.equal(noMileage.mileage, null);
});

test('formatting and auth error mapping helpers return clean human-readable output', () => {
  assert.equal(formatMileage(14200), '14,200 km');
  assert.equal(formatMileage(0), '0 km');
  assert.equal(formatMileage(null), 'Mileage not set');

  assert.equal(getUserDisplayInitial('Alex Rivera', 'alex@example.com'), 'A');
  assert.equal(getUserDisplayInitial(null, 'driver@garage.app'), 'D');
  assert.equal(getUserFirstName('Alex Rivera', 'alex@example.com'), 'Alex');
  assert.equal(getUserFirstName(null, 'anothertest@test.com'), 'anothertest');

  assert.match(mapAuthErrorMessage({ code: 'auth/wrong-password' }), /Incorrect email or password/i);
  assert.match(mapAuthErrorMessage({ code: 'auth/email-already-in-use' }), /already exists/i);
  assert.match(mapAuthErrorMessage({ code: 'auth/popup-closed-by-user' }), /popup was closed/i);
});
