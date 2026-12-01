import { useCallback, useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import type { Car, CarStatus, CarWritePayload } from '../types/car';

function mapSnapshotToCar(snap: QueryDocumentSnapshot<DocumentData> | { id: string; data: () => DocumentData | undefined }): Car {
  const data = snap.data() ?? {};
  const rawStatus = data.status;
  const status: CarStatus =
    rawStatus === 'owned' || rawStatus === 'wishlist' || rawStatus === 'dream'
      ? rawStatus
      : 'owned';

  return {
    id: snap.id,
    make: typeof data.make === 'string' ? data.make : '',
    model: typeof data.model === 'string' ? data.model : '',
    year: typeof data.year === 'number' ? data.year : new Date().getFullYear(),
    status,
    color: typeof data.color === 'string' ? data.color : '',
    mileage: typeof data.mileage === 'number' ? data.mileage : null,
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    notes: typeof data.notes === 'string' ? data.notes : '',
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
  };
}

export function useGarageCars() {
  const { user, loading: authLoading } = useAuth();
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;

    if (!user || !db) {
      setCars([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const carsPath = `users/${user.uid}/cars`;
    const carsRef = collection(db, 'users', user.uid, 'cars');
    const carsQuery = query(carsRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      carsQuery,
      (snapshot) => {
        const list = snapshot.docs.map((docSnap) => mapSnapshotToCar(docSnap));
        setCars(list);
        setLoading(false);
        setError(null);
      },
      (snapshotError) => {
        setLoading(false);
        setError('Unable to load your garage right now. Please check your connection or permissions.');
        try {
          handleFirestoreError(snapshotError, OperationType.LIST, carsPath);
        } catch {
          // Structured error logged via handleFirestoreError; surfaced in UI state
        }
      },
    );

    return () => unsubscribe();
  }, [user, authLoading]);

  const addCar = useCallback(
    async (payload: CarWritePayload): Promise<string> => {
      if (!user || !db) {
        throw new Error('You must be signed in to add a vehicle.');
      }
      const carsPath = `users/${user.uid}/cars`;
      try {
        const docRef = await addDoc(collection(db, 'users', user.uid, 'cars'), {
          make: payload.make,
          model: payload.model,
          year: payload.year,
          status: payload.status,
          color: payload.color,
          mileage: payload.mileage,
          imageUrl: payload.imageUrl,
          notes: payload.notes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return docRef.id;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, carsPath);
      }
    },
    [user],
  );

  const updateCar = useCallback(
    async (carId: string, payload: CarWritePayload): Promise<void> => {
      if (!user || !db) {
        throw new Error('You must be signed in to update a vehicle.');
      }
      const carPath = `users/${user.uid}/cars/${carId}`;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'cars', carId), {
          make: payload.make,
          model: payload.model,
          year: payload.year,
          status: payload.status,
          color: payload.color,
          mileage: payload.mileage,
          imageUrl: payload.imageUrl,
          notes: payload.notes,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, carPath);
      }
    },
    [user],
  );

  const deleteCar = useCallback(
    async (carId: string): Promise<void> => {
      if (!user || !db) {
        throw new Error('You must be signed in to delete a vehicle.');
      }
      const carPath = `users/${user.uid}/cars/${carId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'cars', carId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, carPath);
      }
    },
    [user],
  );

  const fetchCarById = useCallback(
    async (carId: string): Promise<Car | null> => {
      if (!user || !db) {
        throw new Error('You must be signed in to view a vehicle.');
      }
      const carPath = `users/${user.uid}/cars/${carId}`;
      try {
        const snap = await getDoc(doc(db, 'users', user.uid, 'cars', carId));
        if (!snap.exists()) return null;
        return mapSnapshotToCar(snap);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, carPath);
      }
    },
    [user],
  );

  return {
    cars,
    loading,
    error,
    addCar,
    updateCar,
    deleteCar,
    fetchCarById,
  };
}
