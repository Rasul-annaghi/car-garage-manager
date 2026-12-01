# GARAGE Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every vehicle document at `/users/{userId}/cars/{carId}` is strictly private to the signed-in user where `request.auth.uid == userId`. No user can read, list, create, update, or delete another user's vehicles.
2. **Default Deny Catch-All**: Any collection or path outside `/users/{userId}/cars/{carId}` is explicitly denied for both reads and writes.
3. **Path Variable Hardening**: Both `userId` and `carId` on single-document operations (`get`, `create`, `update`, `delete`) must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, length `<= 128`).
4. **Schema & Size Boundaries (Synced with `firebase-blueprint.json`)**:
   - Required fields: `make` (string, 1..60), `model` (string, 1..80), `year` (int, 1886..2035), `status` (`owned` | `wishlist` | `dream`), `createdAt` (timestamp), `updatedAt` (timestamp).
   - Optional fields: `color` (string, <= 50), `mileage` (null or number >= 0 && <= 10000000), `imageUrl` (string, <= 2048, empty or `^https?://.+`), `notes` (string, <= 2000).
   - No shadow/unknown fields allowed (`hasOnly`).
5. **Temporal Integrity & Immutability**:
   - On `create`: `createdAt == request.time` and `updatedAt == request.time`.
   - On `update`: `createdAt == existing().createdAt` (immutable), `updatedAt == request.time`, and `affectedKeys().hasOnly(...)` restricts modifications strictly to mutable vehicle attributes.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Create**: Create `/users/userA/cars/car1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-Tenant Read**: User B attempts `get` on `/users/userA/cars/car1` -> `PERMISSION_DENIED`.
3. **Cross-Tenant List**: User B attempts `list` on `/users/userA/cars` -> `PERMISSION_DENIED`.
4. **Cross-Tenant Create**: User B attempts `create` under `/users/userA/cars/car2` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: User A attempts to create a car with an extra field `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Shadow Update Injection**: User A attempts to update a car adding an unknown field `verified: true` -> `PERMISSION_DENIED`.
7. **Invalid Status Value**: User A attempts to create/update a car with `status: "stolen"` -> `PERMISSION_DENIED`.
8. **Out-of-Bounds Year**: User A attempts to create a car with `year: 1700` or `year: "2024"` -> `PERMISSION_DENIED`.
9. **Oversized String Poisoning**: User A attempts to write a 3,000-character `notes` field or 100-character `make` -> `PERMISSION_DENIED`.
10. **Invalid Image URL Scheme (XSS/Injection)**: User A attempts to set `imageUrl: "javascript:alert(1)"` -> `PERMISSION_DENIED`.
11. **Timestamp Forgery & Immutable `createdAt` Tampering**: User A attempts to forge `createdAt` on create or alter `createdAt` on update -> `PERMISSION_DENIED`.
12. **Negative Mileage / Malformed Document ID**: User A attempts `mileage: -500` or document ID exceeding 128 chars / invalid characters -> `PERMISSION_DENIED`.
