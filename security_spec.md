# Security Specification — Avaliação dos Vendedores Isorecort / Thermo-Iso

## 1. Data Invariants
1. A `Submission` can only be created by an authenticated, email-verified user whose `request.auth.uid` matches `ownerUid`, and whose `request.auth.token.email` matches `ownerEmail`.
2. Salespeople can ONLY read (`get`/`list`) their own `Submission` documents (`resource.data.ownerUid == request.auth.uid`); they cannot list, read, modify, or delete other salespeople's submissions.
3. Only verified Admins (`vendas.glassmax@gmail.com` with `email_verified == true` or registered in `/admins/{uid}`) can read all submissions, calibrate scores, delete submissions, or manage `/actionPlans`, `/questionValidations`, and `/admins`.
4. All document IDs (`submissionId`, `planId`, `questionId`, `adminUid`) must match `^[a-zA-Z0-9_-]+$` and be <= 128 chars.
5. `createdAt` is immutable and strictly enforced equal to `request.time` on create; `updatedAt` is strictly enforced equal to `request.time` on create and update.
6. Non-admin users cannot elevate privileges (`ownerUid`, `status: 'calibrated'`, `managerNotes` blocked on create; updates on `submissions` restricted solely to `isAdmin()`).

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated `create` on `/submissions/sub1` -> DENIED (`request.auth == null`).
2. Unverified email (`email_verified: false`) `create` on `/submissions/sub1` -> DENIED.
3. Spoofed `ownerUid` (`ownerUid: "other-uid"`) -> DENIED (`ownerUid != request.auth.uid`).
4. Shadow/Ghost field injection (`isAdmin: true`) on `/submissions/sub1` -> DENIED (`keys().hasOnly(...)`).
5. Client-forged timestamp (`createdAt: "2020-01-01"`) -> DENIED (`createdAt != request.time`).
6. Initial `status: "calibrated"` or non-empty `managerNotes` on non-admin create -> DENIED.
7. Oversized `sellerName` (> 100 chars) or `region` (> 100 chars) -> DENIED.
8. Path variable poisoning (`/submissions/../../etc/passwd` or 500-char ID) -> DENIED (`isValidId`).
9. Non-admin `list` on `/submissions` without `where('ownerUid', '==', uid)` -> DENIED.
10. Non-admin `update` or `delete` on `/submissions/sub1` -> DENIED.
11. Non-admin `read` or `write` on `/actionPlans/plan1` or `/questionValidations/q1` -> DENIED.
12. Spoofed `request.auth.token.email == 'vendas.glassmax@gmail.com'` with `email_verified: false` -> DENIED.
