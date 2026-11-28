# Security Specification — Dapur Bu Ratna

## 1. Data Invariants
1. Every document under `/users/{userId}/...` belongs strictly to `userId` (`ownerId == request.auth.uid == userId`), and requires `request.auth != null && request.auth.token.email_verified == true`.
2. A `ProductionSchedule` cannot be created unless its `orderId` references an existing `Order` document under `/users/{userId}/orders/{orderId}`.
3. `ownerId` and `createdAt` are immutable once created. `createdAt` and `updatedAt` must strictly equal `request.time`.
4. An `Order` whose status has reached `'Selesai'` is terminal and cannot be modified further by regular updates.
5. Document IDs must strictly match `^[a-zA-Z0-9_-]+$` and be <= 128 characters.
6. Ghost / shadow fields outside the allowed blueprint schema are rejected via `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Read `/users/u1/orders/o1` with `auth: null`.
2. **Unverified Email Write**: Create order with `auth.token.email_verified: false`.
3. **Cross-Tenant Read/Write**: User `u2` tries to read or create an order under `/users/u1/orders/o1`.
4. **Identity Spoofing**: User `u1` tries to create an order under `/users/u1/orders/o2` with `ownerId: "u2"`.
5. **Ghost Field Injection**: Create recipe with extra field `isAdmin: true`.
6. **Oversized ID Poisoning**: Create order with ID length > 128 chars or containing spaces/slashes.
7. **Orphaned Schedule**: Create schedule under `/users/u1/schedules/s1` referencing nonexistent `orderId: "missing-order"`.
8. **Immutable Field Tampering**: Update order trying to modify `createdAt` or `ownerId`.
9. **Terminal State Violation**: Update order whose existing `status == "Selesai"` back to `"Diproses"`.
10. **Client Timestamp Forgery**: Create order with client-forged `createdAt` != `request.time`.
11. **Invalid Enum / Value Poisoning**: Create order with `quantity: -5` or `status: "Hacked"`.
12. **PII Cross-Read**: User `u2` attempts `get` on `/users/u1/private/profile`.
