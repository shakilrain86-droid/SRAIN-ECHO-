# SRAIN ECHO Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: Unmatched Firestore paths deny all reads and writes.
2. **Verified Identity**: All writes and private reads require `request.auth != null && request.auth.token.email_verified == true`.
3. **No Privilege Escalation**: Users can create their own profile (`users/{uid}`) only with `plan: 'free'` and default permissions (`echoAllowed: true`, `mp3Allowed: true`, `voiceChangersAllowed: true`), and cannot modify `plan`, `echoAllowed`, `mp3Allowed`, or `voiceChangersAllowed`. Only verified admins (`shakilrain86@gmail.com` or `admins/{uid}`) may mutate plans, permissions, grants, branding, or admin docs.
4. **PII Isolation**: User email and mobile live strictly in `users/{uid}/private/info`, accessible only to `uid` owner or verified admin.
5. **Immutable Ownership & Timestamps**: `uid` / `ownerId` and `createdAt` cannot change after creation. `createdAt == request.time` on create; `updatedAt == request.time` on update.
6. **Path ID Hardening**: All dynamic document IDs (`userId`, `recordingId`, `grantId`, `feedbackId`, `adminUid`) enforce `size() <= 128` and `^[a-zA-Z0-9_\-]+$`.
7. **No Binary Audio Blobs**: `recordings` stores metadata and optional `driveFileId` only (strict `size()` bounds on every string).
8. **Secure List Queries**: Every `allow list` verifies `resource.data.ownerId == request.auth.uid` (or `isAdmin()`), never delegating filtering to client code.
9. **Terminal State Locking**: Feedback entries marked `resolved == true` cannot be edited by non-admins.

## 2. "Dirty Dozen" Adversarial Payloads (Must All Be Denied)
1. **Self-Assigned Lifetime Plan**: Creating `/users/alice` with `{ plan: "lifetime" }`.
2. **Shadow / Ghost Field**: Updating `/users/alice` with `{ displayName: "Alice", isAdmin: true }`.
3. **Cross-User Profile Hijack**: Alice updating `/users/bob` displayName.
4. **Cross-User PII Read**: Alice reading `/users/bob/private/info`.
5. **Forged Admin Email (Unverified)**: Token with `email: "shakilrain86@gmail.com"` and `email_verified: false` writing `/config/branding`.
6. **Spoofed Recording Owner**: Alice creating `/users/alice/recordings/rec1` with `{ ownerId: "bob" }`.
7. **Oversized ID Poisoning**: Creating `/users/alice/recordings/<1500-char-string>`.
8. **Invalid Feedback Rating**: Creating `/feedback/f1` with `{ rating: 99 }`.
9. **Non-Admin Feedback Reply**: Alice updating `/feedback/f1` with `{ adminReply: "Free pro!" }`.
10. **Terminal State Mutation**: Non-admin updating `/feedback/f1` after `resolved == true`.
11. **Client Timestamp Forgery**: Creating `/users/alice/recordings/rec1` with `createdAt: "2020-01-01T00:00:00Z"`.
12. **Blanket Feedback Scrape**: Non-admin listing `/feedback` without matching `ownerId == request.auth.uid`.
