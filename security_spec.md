# Security Specification — AdDUssistant Firestore Rules

## 1. Data Invariants
1. **Strict Owner Isolation**: Both `/users/{userId}/roadmaps/{roadmapId}` and `/users/{userId}/suite/{suiteId}` may only be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId` and `data.ownerId == request.auth.uid`.
2. **Path & ID Hardening**: `userId`, `roadmapId`, and `suiteId` must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, 1–128 chars).
3. **Immutable Ownership & Creation Time**: `ownerId` and `createdAt` can never be mutated on update.
4. **Server Timestamp Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Bounded Payload Sizes**: Strings (`programCode` <= 40, `programName` <= 200, `divisionCode` <= 20), numeric bounds (`formationGoalHours` 0..500), and arrays (`semesters` <= 30, `scheduleItems` <= 40, `attendanceCourses` <= 30, `deliverables` <= 120, `prerequisiteOverrides` <= 80) are strictly bounded to prevent storage exhaustion.
6. **Zero Blanket Access**: Default-deny catch-all (`/{document=**}`) blocks all unmapped paths including `test/connection`.

## 2. "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/uidA/suite/default` with `auth = null`.
2. **Cross-User Read**: `GET /users/uidA/suite/default` with `auth.uid = 'uidB'`.
3. **Unverified Email Write**: `CREATE /users/uidA/suite/default` with `auth.token.email_verified = false`.
4. **Owner Spoofing**: `CREATE /users/uidA/suite/default` with `ownerId: 'uidB'` while signed in as `uidA`.
5. **Shadow Field Injection (Create)**: `CREATE /users/uidA/suite/default` including `{ ..., isAdmin: true }`.
6. **Shadow Field Injection (Update)**: `UPDATE /users/uidA/suite/default` including `{ ..., role: 'superadmin' }`.
7. **Immutable Field Mutation**: `UPDATE` attempting to change `ownerId` or `createdAt` on roadmap or suite.
8. **Client Timestamp Forgery**: `CREATE` or `UPDATE` setting `updatedAt` to a client-supplied date instead of `request.time`.
9. **Path ID Poisoning**: `CREATE /users/uidA/suite/bad$id!@#` violating `isValidId`.
10. **Oversized String Exhaustion**: `CREATE /users/uidA/roadmaps/default` with `programName` exceeding 200 characters.
11. **Unbounded Array Exhaustion**: `CREATE /users/uidA/suite/default` with `deliverables` length > 120 or `scheduleItems` > 40.
12. **Type Poisoning on Update**: `UPDATE /users/uidA/suite/default` setting `formationGoalHours` to a string or `scheduleItems[0]` to a string instead of a map.
