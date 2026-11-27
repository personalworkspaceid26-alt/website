# Security Specification — BioKita Link-in-Bio

## 1. Data Invariants
1. **Owner-Only Private Account (`/users/{userId}`)**: A user profile document containing Google account PII (`email`) may only be read, created, updated, or deleted when `request.auth != null`, `request.auth.token.email_verified == true`, and `request.auth.uid == userId` (`uid == request.auth.uid`). Listing `/users` is strictly forbidden.
2. **Strict Ownership of Bio Pages (`/bioPages/{pageId}`)**: A bio page at `/bioPages/{pageId}` must have `pageId == request.auth.uid` and `ownerId == request.auth.uid` on writes. Unauthenticated or non-owner users can never create, update, or delete another user's bio page.
3. **No Scraping (`allow list: if false`)**: Collection-level `list` queries on both `/users` and `/bioPages` are explicitly denied so attackers cannot enumerate users or scrape pages.
4. **Immutable Ownership & Temporal Integrity**: `uid`, `ownerId`, and `createdAt` cannot be modified after creation. Both `createdAt` (on create) and `updatedAt` (on create and update) must equal `request.time`.
5. **Bounded Payload Sizes & Strict Schema Keys**: Every string field enforces `.size()` bounds matching `firebase-blueprint.json`, `links` array is capped at `<= 30` items, and shadow/ghost fields are rejected via `keys().hasAll(...) && keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Create `/bioPages/user123` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Create `/bioPages/user123` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing (UID Mismatch)**: Authenticated as `alice`, write `/bioPages/bob` or set `ownerId: "bob"` -> `PERMISSION_DENIED`.
4. **PII Leak (Read Other User)**: Authenticated as `alice`, `get /users/bob` -> `PERMISSION_DENIED`.
5. **Collection Scraping (List Query)**: `list /users` or `list /bioPages` -> `PERMISSION_DENIED`.
6. **Shadow Field Injection (Ghost Field)**: Create `/bioPages/alice` with extra key `isAdmin: true` -> `PERMISSION_DENIED`.
7. **Shadow Update Injection**: Update `/bioPages/alice` changing `profile` plus undocumented field `role: "admin"` -> `PERMISSION_DENIED`.
8. **Immutable Field Tampering**: Update `/bioPages/alice` changing `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Create or update `/bioPages/alice` with `updatedAt` != `request.time` -> `PERMISSION_DENIED`.
10. **Path ID Poisoning**: Access `/bioPages/../../bad$id` or 200-char ID failing `isValidId` -> `PERMISSION_DENIED`.
11. **Array Exhaustion (Denial of Wallet)**: Write `/bioPages/alice` with `links.size() == 31` -> `PERMISSION_DENIED`.
12. **String Size Overflow / Type Poisoning**: Set `profile.displayName` to a 500-char string or a number -> `PERMISSION_DENIED`.
