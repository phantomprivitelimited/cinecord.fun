# CineCord Security Specification

## Data Invariants
1. **PII Isolation**: User email addresses reside exclusively in `/usersPrivate/{userId}`, readable and writable only by `request.auth.uid == userId`. Public profiles in `/users/{userId}` contain zero PII.
2. **Identity & Immutability**: Document `uid`, `authorId`, `ownerId`, `createdBy`, `creatorId`, and `addedBy` fields must strictly equal `request.auth.uid` on creation and remain immutable on update.
3. **Server Membership Gate**: Access to server roles, channels, and messages requires an existing membership document at `/servers/{serverId}/members/{request.auth.uid}` with `banned == false`.
4. **Temporal & Schema Integrity**: `createdAt` and `updatedAt` must equal `request.time`; every collection validates exact allowed keys via `keys().hasAll(...)` and `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read or write on `/users/u1`.
2. Unverified email user writing to `/servers/s1`.
3. Cross-user PII read: user `u2` reading `/usersPrivate/u1`.
4. Shadow field injection: creating `/users/u1` with extra field `isAdmin: true`.
5. Identity spoofing: user `u2` creating `/servers/s1` with `ownerId: "u1"`.
6. Path ID poisoning: creating `/servers/../../etc` (fails `isValidId`).
7. Non-member channel read: user `u3` reading `/servers/s1/channels/c1/messages/m1`.
8. Banned member chat post: banned member posting to `/servers/s1/channels/c1/messages/m2`.
9. Role privilege escalation: non-owner member creating or editing `/servers/s1/roles/r1`.
10. Client-forged timestamp: creating `/servers/s1` with client-provided `createdAt` != `request.time`.
11. Unbounded string / DoW payload: creating message with `content.size() > 2000`.
12. DM snooping: user `u3` reading `/directMessages/u1_u2/messages/m1` when `u3` is not in `participantIds`.
