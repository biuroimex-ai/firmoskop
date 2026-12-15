# Security Specification

## 1. Data Invariants
- Each user's company records, cases, timeline events, resolutions, meetings, powers of attorney, and duties are isolated under their own authenticated namespace `/users/{userId}`.
- Cross-user data access is completely restricted.
- An unauthenticated or incorrectly authenticated request must receive a `PERMISSION_DENIED` response for any operation on these paths.

## 2. Dirty Dozen Payloads
1. Attempting to read `/users/victimUid/companies/co-1` without credentials (Deny).
2. Attempting to write `/users/victimUid/companies/co-1` with user 'attackerUid' login credentials (Deny).
3. Attempting to read `/users/victimUid/cases/case-1` without credentials (Deny).
4. Attempting to write `/users/victimUid/cases/case-1` with user 'attackerUid' login credentials (Deny).
5. Attempting to delete `/users/victimUid/events/ev-1` with user 'attackerUid' login credentials (Deny).
6. Attempting to write `/users/victimUid/resolutions/res-1` as unauthenticated (Deny).
7. Attempting to write `/users/victimUid/meetings/meet-1` as unauthenticated (Deny).
8. Attempting to write `/users/victimUid/poas/poa-1` as unauthenticated (Deny).
9. Attempting to write `/users/victimUid/duties/duty-1` as unauthenticated (Deny).
10. Attempting to read `/users/victimUid` as an unauthenticated request (Deny).
11. Attempting to read `/users/victimUid/companies` as another registered user (Deny).
12. Attempting to update a document in `/users/victimUid/cases/` by bypassing the nested owner check (Deny).
