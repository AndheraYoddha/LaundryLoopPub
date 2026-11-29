# Security Specification: Family Laundry Scheduler

## 1. Data Invariants

1. **Approved Verified Household Access**: All read and write operations are strictly restricted to authenticated users whose email is verified (`request.auth.token.email_verified == true`).
2. **Approved Household Email Bound**: Only authorized household accounts (e.g. `doyourhome@gmail.com` or custom configured family account) have access to family schedules and loads.
3. **Weekly Allocation Integrity**: Weekly schedule allocations must map the 7 days of the week, preserving the fairness rule (2 days each for Mother, Father, Me, and 1 day for shared Bedding).
4. **Load Occurrence Invariants**:
   - `id`: Unique alphanumeric/dash identifier (length <= 128).
   - `scheduledDate` and `originalDate`: Must follow YYYY-MM-DD pattern.
   - `assignedTo` and `originalOwner`: Restricted to `['Mother', 'Father', 'Me', 'Bedding']`.
   - `status`: Restricted to `['planned', 'washing', 'drying', 'completed', 'delayed', 'skipped']`.
   - `notes`: Max length 500 characters.
   - `delayReason`: Max length 200 characters.
5. **No Shadow Fields**: All writes must only include explicitly allowed fields.
6. **Immortal Fields**: Once created, `id`, `originalDate`, and `originalOwner` cannot be modified or forged during updates.

## 2. The "Dirty Dozen" Payloads (Adversarial Tests)

1. **Unauthenticated Read Attack**: A request without auth headers attempting to read `/households/default/loads`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Attack**: Authenticated user with `email_verified == false` attempting to read or write schedules. Expected: `PERMISSION_DENIED`.
3. **Arbitrary User Spoofing**: An authenticated and verified user with an unapproved email attempting to access `/households/default/loads`. Expected: `PERMISSION_DENIED`.
4. **Ghost Field Injection (Shadow Update)**: Updating a laundry load with an extra field `{ status: 'completed', isHacked: true }`. Expected: `PERMISSION_DENIED`.
5. **ID Poisoning Attack**: Attempting to create a load document with a 2KB junk character ID string. Expected: `PERMISSION_DENIED`.
6. **Date Format Poisoning**: Attempting to set `scheduledDate: 'tomorrow'` or invalid SQL/NoSQL payload instead of `YYYY-MM-DD`. Expected: `PERMISSION_DENIED`.
7. **Invalid Assignee Spoofing**: Attempting to set `assignedTo: 'Guest'` or arbitrary strings. Expected: `PERMISSION_DENIED`.
8. **Invalid Status Transition Poisoning**: Attempting to set `status: 'deleted'` or `status: 'superuser'`. Expected: `PERMISSION_DENIED`.
9. **Oversized String Buffer Overflow (Denial of Wallet)**: Injecting 1MB text into `notes` or `delayReason`. Expected: `PERMISSION_DENIED`.
10. **Immutable Field Tampering**: Attempting to overwrite `originalOwner` from 'Mother' to 'Me' to erase fairness history. Expected: `PERMISSION_DENIED`.
11. **Original Date Forgery**: Attempting to rewrite `originalDate` on an existing postponed load. Expected: `PERMISSION_DENIED`.
12. **Blanket List Scraping**: Attempting to query the entire database without household scope. Expected: `PERMISSION_DENIED`.
