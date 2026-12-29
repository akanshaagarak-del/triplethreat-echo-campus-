# ECHO — Firestore Security Specification

## Overview
ECHO is an anonymous, real-time DSATM campus issue-tracking platform with zero PII (no emails, names, phone numbers, or user accounts required). All devices share three top-level collections: `/issues/{issueId}`, `/activities/{activityId}`, and `/meta/echo_state`.

## Data Invariants
1. Only the 11 approved DSATM locations are accepted on `/issues` and `/activities`.
2. Every document ID matches `^[a-zA-Z0-9_-]+$` and is `<= 80` characters.
3. All required fields must be present and no unknown/shadow fields are accepted (`hasAll` + `hasOnly`).
4. Every string field enforces strict `.size()` bounds; photo `dataUrl` is capped at `350000` chars (well under Firestore's 1 MB document limit).
5. `matchedKeywords` is capped at `20` items and `confirmedBy` is capped at `500` items with element-0 string type checks.
6. Immutable fields (`id`, `location`, `category`, `description`, `createdAt`) cannot be modified after creation.
7. Updates on `/issues/{issueId}` are strictly partitioned into named actions (`confirm`, `status`, `severity`) with `affectedKeys().hasOnly(...)` and wrapped inside `isValidIssue(incoming())`.
8. Confirmation updates must increment `confirmations` by exactly `+1` and `confirmedBy` by at most `+1` (preventing arbitrary vote inflation).

## Dirty Dozen Payloads (Must Fail with PERMISSION_DENIED)
1. **Shadow field injection** on create (`isVerified: true` or `admin: true`).
2. **Unapproved campus location** (`location: "Parking Lot Z"`).
3. **Invalid category enum** (`category: "Hackathon"`).
4. **Oversized ID poisoning** (200-char `issueId`).
5. **Oversized description** (2000-char `description`).
6. **Oversized photo payload** (900KB `dataUrl`).
7. **Unbounded array injection** (`confirmedBy` with 600 items).
8. **Type poisoning on update** (`confirmations: "lots"`).
9. **Vote inflation exploit** (`confirmations` jumping from `2` to `99`).
10. **Immutable field tampering** (changing `location` or `createdAt` on update).
11. **Invalid status enum** (`status: "Deleted"`).
12. **Arbitrary unknown collection write** (`/users/abc` or `/admins/me`).
