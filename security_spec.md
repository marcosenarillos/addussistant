# Security Specification — AdDUssistant Firestore Rules

## 1. Data Invariants
1. **Strict Owner Isolation**: A roadmap document at `/users/{userId}/roadmaps/{roadmapId}` may only be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId` and `data.ownerId == request.auth.uid`.
2. **Path & ID Hardening**: Both `userId` and `roadmapId` must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
3. **Immutable Ownership & Creation Time**: `ownerId` and `createdAt` can never be mutated on update.
4. **Server Timestamp Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Bounded Payload Sizes**: Strings (`programCode` <= 40, `programName` <= 200, `divisionCode` <= 20) and arrays (`semesters.size() <= 30`) are strictly bounded to prevent storage exhaustion.
6. **Zero Blanket Access**: Default-deny catch-all (`/{document=**}`) blocks all unmapped paths including `test/connection`.

## 2. "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/uidA/roadmaps/default` with `auth = null`.
2. **Cross-User Read**: `GET /users/uidA/roadmaps/default` with `auth.uid = 'uidB'`.
3. **Unverified Email Write**: `CREATE /users/uidA/roadmaps/default` with `auth.token.email_verified = false`.
4. **Owner Spoofing**: `CREATE /users/uidA/roadmaps/default` with `ownerId: 'uidB'` while signed in as `uidA`.
5. **Shadow Field Injection (Create)**: `CREATE` including `{ ..., isAdmin: true }`.
6. **Shadow Field Injection (Update)**: `UPDATE` including `{ ..., role: 'superadmin' }`.
7. **Immutable Field Mutation**: `UPDATE` attempting to change `ownerId` or `createdAt`.
8. **Client Timestamp Forgery**: `CREATE` or `UPDATE` setting `updatedAt` to a client-supplied date instead of `request.time`.
9. **Path ID Poisoning**: `CREATE /users/uidA/roadmaps/bad$id!@#` violating `isValidId`.
10. **Oversized String Exhaustion**: `CREATE` with `programName` exceeding 200 characters.
11. **Unbounded Array Exhaustion**: `CREATE` with `semesters` array length > 30.
12. **Type Poisoning on Update**: `UPDATE` setting `semesters` to a string or `programCode` to a boolean.
