import type { Timestamp } from 'firebase/firestore';

export type CarStatus = 'owned' | 'wishlist' | 'dream';

export type CarStatusFilter = 'all' | CarStatus;

export type CarSortOption = 'newest' | 'year' | 'make';

export interface Car {
  id: string;
  make: string;
  model: string;
  year: number;
  status: CarStatus;
  color: string;
  mileage: number | null;
  imageUrl: string;
  notes: string;
  createdAt: Timestamp | Date | null;
  updatedAt: Timestamp | Date | null;
}

export interface CarFormValues {
  make: string;
  model: string;
  year: string;
  status: CarStatus;
  color: string;
  mileage: string;
  imageUrl: string;
  notes: string;
}

export interface CarWritePayload {
  make: string;
  model: string;
  year: number;
  status: CarStatus;
  color: string;
  mileage: number | null;
  imageUrl: string;
  notes: string;
}

export interface CarValidationErrors {
  make?: string;
  model?: string;
  year?: string;
  status?: string;
  color?: string;
  mileage?: string;
  imageUrl?: string;
  notes?: string;
}

export interface GarageStats {
  total: number;
  owned: number;
  wishlist: number;
  dream: number;
}
