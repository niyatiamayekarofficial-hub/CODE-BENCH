# Security Specification — CODE BENCH (`userProgress`)

## 1. Data Invariants
1. Every `/userProgress/{userId}` document is strictly owned by `request.auth.uid == userId` AND `ownerId == request.auth.uid`.
2. Users must be authenticated (`request.auth != null`) and have a verified email (`request.auth.token.email_verified == true`) for all write operations.
3. No PII (`email`, `phone`, `address`) is stored inside `/userProgress/{userId}`.
4. `allow list` is explicitly denied — learners may only `get` their own document ID.
5. `ownerId` and `createdAt` are immutable after creation.
6. `createdAt` (on create) and `updatedAt` (on create & update) must strictly equal `request.time`.
7. `activeTrack` is restricted to `['sql', 'nosql', 'python', 'javascript', 'nodejs']`; `theme` is restricted to `['v6', 'v7']`.
8. `completedLessonIds` is a list of max 100 entries (first item validated as string <= 64 chars when non-empty).
9. `lastLessonByTrack` and `sandboxDrafts` must contain exactly the 5 track keys, with strict string type and length bounds (`<= 64` for lesson IDs, `<= 10000` for sandbox drafts).
10. No shadow/ghost keys may be written on either create or update (`hasAll`/`hasOnly` + `affectedKeys().hasOnly(...)`).
11. All document IDs are hardened via `isValidId(userId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated read/write**: `auth = null` attempting `get`/`create` on `/userProgress/alice`. -> `PERMISSION_DENIED`
2. **Cross-user get**: `auth.uid = 'bob'` attempting `get` on `/userProgress/alice`. -> `PERMISSION_DENIED`
3. **Cross-user create/spoofed ownerId**: `auth.uid = 'bob'` creating `/userProgress/bob` with `ownerId: 'alice'`. -> `PERMISSION_DENIED`
4. **Collection list scraping**: `auth.uid = 'alice'` issuing `list` on `/userProgress`. -> `PERMISSION_DENIED`
5. **Unverified email write**: `auth = { uid: 'alice', email_verified: false }` writing `/userProgress/alice`. -> `PERMISSION_DENIED`
6. **Shadow/Ghost field injection (create)**: payload adds `isAdmin: true`. -> `PERMISSION_DENIED`
7. **Shadow/Ghost field injection (update)**: update modifies `isAdmin: true` or `ownerId`. -> `PERMISSION_DENIED`
8. **Immutable timestamp tampering**: update changes `createdAt` or supplies client `updatedAt != request.time`. -> `PERMISSION_DENIED`
9. **Invalid enum poisoning**: setting `activeTrack: 'ruby'` or `theme: 'neon'`. -> `PERMISSION_DENIED`
10. **Array flooding (Denial of Wallet)**: `completedLessonIds` containing 101 items or non-string first element `[123]`. -> `PERMISSION_DENIED`
11. **Draft payload bomb**: `sandboxDrafts.sql` exceeding 10,000 characters. -> `PERMISSION_DENIED`
12. **ID poisoning**: writing `/userProgress/../../admin$bad` or an ID > 128 chars. -> `PERMISSION_DENIED`

## 3. Verification
See `firestore.rules.test.ts` for automated rule invariant assertions mirroring all 12 Dirty Dozen payloads and ESLint security-rules static verification.
