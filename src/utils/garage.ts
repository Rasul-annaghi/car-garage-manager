import type {
  Car,
  CarFormValues,
  CarSortOption,
  CarStatus,
  CarStatusFilter,
  CarValidationErrors,
  CarWritePayload,
  GarageStats,
} from '../types/car';

// Validation constants synchronized verbatim with firebase-blueprint.json and firestore.rules
export const CAR_CONSTRAINTS = {
  MAKE_MAX: 60,
  MODEL_MAX: 80,
  YEAR_MIN: 1886,
  YEAR_MAX: 2035,
  COLOR_MAX: 50,
  MILEAGE_MIN: 0,
  MILEAGE_MAX: 10_000_000,
  IMAGE_URL_MAX: 2048,
  IMAGE_DATA_URL_MAX: 400_000,
  NOTES_MAX: 2000,
  IMAGE_URL_PATTERN: /^(|https?:\/\/.+)$/,
  IMAGE_DATA_URL_PATTERN: /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/,
  VALID_STATUSES: ['owned', 'wishlist', 'dream'] as const,
} as const;

export function isDataImageUrl(url: string): boolean {
  return CAR_CONSTRAINTS.IMAGE_DATA_URL_PATTERN.test(url.trim());
}

export function isValidImageUrlValue(url: string): boolean {
  const trimmed = url.trim();
  if (trimmed === '') return true;
  if (trimmed.startsWith('data:')) {
    return (
      trimmed.length <= CAR_CONSTRAINTS.IMAGE_DATA_URL_MAX &&
      CAR_CONSTRAINTS.IMAGE_DATA_URL_PATTERN.test(trimmed)
    );
  }
  return (
    trimmed.length <= CAR_CONSTRAINTS.IMAGE_URL_MAX &&
    CAR_CONSTRAINTS.IMAGE_URL_PATTERN.test(trimmed)
  );
}

export const EMPTY_CAR_FORM: CarFormValues = {
  make: '',
  model: '',
  year: '',
  status: 'owned',
  color: '',
  mileage: '',
  imageUrl: '',
  notes: '',
};

export function carToFormValues(car: Car): CarFormValues {
  return {
    make: car.make,
    model: car.model,
    year: String(car.year),
    status: car.status,
    color: car.color ?? '',
    mileage: car.mileage !== null && car.mileage !== undefined ? String(car.mileage) : '',
    imageUrl: car.imageUrl ?? '',
    notes: car.notes ?? '',
  };
}

export function validateCarForm(values: CarFormValues): CarValidationErrors {
  const errors: CarValidationErrors = {};

  const make = values.make.trim();
  if (!make) {
    errors.make = 'Make is required.';
  } else if (make.length > CAR_CONSTRAINTS.MAKE_MAX) {
    errors.make = `Make must be ${CAR_CONSTRAINTS.MAKE_MAX} characters or fewer.`;
  }

  const model = values.model.trim();
  if (!model) {
    errors.model = 'Model is required.';
  } else if (model.length > CAR_CONSTRAINTS.MODEL_MAX) {
    errors.model = `Model must be ${CAR_CONSTRAINTS.MODEL_MAX} characters or fewer.`;
  }

  const yearRaw = values.year.trim();
  if (!yearRaw) {
    errors.year = 'Year is required.';
  } else {
    const parsedYear = Number(yearRaw);
    if (
      !Number.isInteger(parsedYear) ||
      parsedYear < CAR_CONSTRAINTS.YEAR_MIN ||
      parsedYear > CAR_CONSTRAINTS.YEAR_MAX
    ) {
      errors.year = `Enter a valid year between ${CAR_CONSTRAINTS.YEAR_MIN} and ${CAR_CONSTRAINTS.YEAR_MAX}.`;
    }
  }

  if (!CAR_CONSTRAINTS.VALID_STATUSES.includes(values.status)) {
    errors.status = 'Select a valid status.';
  }

  const color = values.color.trim();
  if (color.length > CAR_CONSTRAINTS.COLOR_MAX) {
    errors.color = `Color must be ${CAR_CONSTRAINTS.COLOR_MAX} characters or fewer.`;
  }

  const mileageRaw = values.mileage.trim();
  if (mileageRaw !== '') {
    const parsedMileage = Number(mileageRaw);
    if (
      !Number.isFinite(parsedMileage) ||
      parsedMileage < CAR_CONSTRAINTS.MILEAGE_MIN ||
      parsedMileage > CAR_CONSTRAINTS.MILEAGE_MAX
    ) {
      errors.mileage = `Mileage must be between ${CAR_CONSTRAINTS.MILEAGE_MIN} and ${CAR_CONSTRAINTS.MILEAGE_MAX.toLocaleString()} km.`;
    }
  }

  const imageUrl = values.imageUrl.trim();
  if (imageUrl !== '') {
    if (imageUrl.startsWith('data:')) {
      if (imageUrl.length > CAR_CONSTRAINTS.IMAGE_DATA_URL_MAX) {
        errors.imageUrl = 'Uploaded image is too large. Please choose a smaller photo.';
      } else if (!CAR_CONSTRAINTS.IMAGE_DATA_URL_PATTERN.test(imageUrl)) {
        errors.imageUrl = 'Uploaded image must be a valid PNG, JPG, or WEBP image.';
      }
    } else if (imageUrl.length > CAR_CONSTRAINTS.IMAGE_URL_MAX) {
      errors.imageUrl = `Image URL must be ${CAR_CONSTRAINTS.IMAGE_URL_MAX} characters or fewer.`;
    } else if (!CAR_CONSTRAINTS.IMAGE_URL_PATTERN.test(imageUrl)) {
      errors.imageUrl = 'Image URL must start with http:// or https://.';
    } else {
      try {
        const parsed = new URL(imageUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          errors.imageUrl = 'Image URL must use http:// or https://.';
        }
      } catch {
        errors.imageUrl = 'Enter a valid image URL.';
      }
    }
  }

  const notes = values.notes.trim();
  if (notes.length > CAR_CONSTRAINTS.NOTES_MAX) {
    errors.notes = `Notes must be ${CAR_CONSTRAINTS.NOTES_MAX} characters or fewer.`;
  }

  return errors;
}

export function hasValidationErrors(errors: CarValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function sanitizeCarPayload(values: CarFormValues): CarWritePayload {
  const mileageRaw = values.mileage.trim();
  const parsedMileage = mileageRaw === '' ? null : Math.round(Number(mileageRaw));
  const trimmedImageUrl = values.imageUrl.trim();
  const maxImageLen = trimmedImageUrl.startsWith('data:')
    ? CAR_CONSTRAINTS.IMAGE_DATA_URL_MAX
    : CAR_CONSTRAINTS.IMAGE_URL_MAX;

  return {
    make: values.make.trim().slice(0, CAR_CONSTRAINTS.MAKE_MAX),
    model: values.model.trim().slice(0, CAR_CONSTRAINTS.MODEL_MAX),
    year: Math.trunc(Number(values.year.trim())),
    status: values.status,
    color: values.color.trim().slice(0, CAR_CONSTRAINTS.COLOR_MAX),
    mileage: parsedMileage !== null && Number.isFinite(parsedMileage) ? parsedMileage : null,
    imageUrl: trimmedImageUrl.slice(0, maxImageLen),
    notes: values.notes.trim().slice(0, CAR_CONSTRAINTS.NOTES_MAX),
  };
}

export function computeGarageStats(cars: readonly Car[]): GarageStats {
  let owned = 0;
  let wishlist = 0;
  let dream = 0;

  for (const car of cars) {
    if (car.status === 'owned') owned += 1;
    else if (car.status === 'wishlist') wishlist += 1;
    else if (car.status === 'dream') dream += 1;
  }

  return {
    total: cars.length,
    owned,
    wishlist,
    dream,
  };
}

function getTimestampMillis(ts: Car['createdAt']): number {
  if (!ts) return 0;
  if (ts instanceof Date) return ts.getTime();
  if (typeof (ts as { toMillis?: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function filterAndSortCars(
  cars: readonly Car[],
  searchQuery: string,
  statusFilter: CarStatusFilter,
  sortBy: CarSortOption,
): Car[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = cars.filter((car) => {
    if (statusFilter !== 'all' && car.status !== statusFilter) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = `${car.make} ${car.model} ${car.year} ${car.color ?? ''}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'year') {
      if (b.year !== a.year) return b.year - a.year;
      return `${a.make} ${a.model}`.localeCompare(`${b.make} ${b.model}`);
    }

    if (sortBy === 'make') {
      const makeCmp = a.make.localeCompare(b.make, undefined, { sensitivity: 'base' });
      if (makeCmp !== 0) return makeCmp;
      const modelCmp = a.model.localeCompare(b.model, undefined, { sensitivity: 'base' });
      if (modelCmp !== 0) return modelCmp;
      return b.year - a.year;
    }

    // Default: newest first
    const timeDiff = getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
    if (timeDiff !== 0) return timeDiff;
    return b.year - a.year;
  });
}

export function formatMileage(mileage: number | null | undefined): string {
  if (mileage === null || mileage === undefined || !Number.isFinite(mileage)) {
    return 'Mileage not set';
  }
  return `${new Intl.NumberFormat('en-US').format(mileage)} km`;
}

export function getStatusLabel(status: CarStatus): string {
  switch (status) {
    case 'owned':
      return 'Owned';
    case 'wishlist':
      return 'Wishlist';
    case 'dream':
      return 'Dream';
  }
}

export function getUserDisplayInitial(
  displayName?: string | null,
  email?: string | null,
): string {
  const source = (displayName?.trim() || email?.trim() || 'G').charAt(0).toUpperCase();
  return source || 'G';
}

export function getUserFirstName(
  displayName?: string | null,
  email?: string | null,
): string {
  if (displayName && displayName.trim()) {
    return displayName.trim().split(/\s+/)[0];
  }
  if (email && email.includes('@')) {
    return email.split('@')[0];
  }
  return 'Driver';
}

export function mapAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before finishing. Please try again.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in was interrupted. Please try again.';
    case 'auth/popup-blocked':
      return 'Popups are blocked in this browser. Redirecting to Google sign-in…';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled in Firebase Authentication yet. Enable Email/Password in your Firebase Console or continue with Google.';
    case 'auth/network-request-failed':
      return 'Network error while connecting to Firebase. Check your connection and retry.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Unable to complete authentication. Please try again.';
  }
}
