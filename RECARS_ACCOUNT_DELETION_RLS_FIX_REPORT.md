# RECARS — Account Deletion Security & Supabase RLS Fix Report

**Date:** 2026-12-02  
**Status:** Verified Locally (Production Build + Live Supabase PostgreSQL Hardened)  
**Note on External Deployment:** Code changes in this repository and DDL/RLS hardening on the live Supabase PostgreSQL instance (`kgzzobdvwryijuubyzbh`) have been verified directly; production Vercel deployment still requires publishing the updated codebase, and server-side OTP/Firebase Admin cleanup requires setting `SMTP_PASS` / `SMS_OTP_WEBHOOK_URL` / `FIREBASE_SERVICE_ACCOUNT_KEY` where applicable.

---

## 1. Account Deletion Security Architecture

### Customer Data Graph Audited
Inspection of `lib/schema.sql`, `lib/db.ts`, `lib/imageOptimizer.ts`, and live `information_schema.columns` identified customer PII across 13 persistence targets:
1. `public.customers` (primary profile: `id`, `name`, `phone`, `email`, `city`, `address`)
2. `public.customer_cars` (FK `customer_id -> customers(id) ON DELETE SET NULL`, `seller_name`, `seller_phone`, `seller_address`, `notes`, `photos`)
3. `public.car_inquiries` (`user_name`, `user_phone`, `user_email`, `message`)
4. `public.test_drives` (`user_name`, `user_phone`)
5. `public.pdi_bookings` (`customer_name`, `customer_phone`, `customer_email`, `special_instructions`)
6. `public.car_care_enquiries` (`customer_name`, `customer_phone`, `customer_email`, `additional_requirements`, `internal_notes`)
7. `public.negotiations` (`customer_name`, `customer_phone`, `customer_email`, `notes`)
8. `public.car_finder_requests` (`customer_name`, `customer_phone`, `customer_email`, `additional_requirements`, `internal_notes`)
9. `public.email_notifications` (`customer_name`, `customer_phone`, `customer_email`, `payload`)
10. `public.wishlists` (`user_identifier`)
11. `public.uploaded_images`, local `public/uploads/`, and Supabase Storage `car-images` objects referenced in `customer_cars.photos`
12. `public.device_tokens` (`metadata->>'userId'`, `metadata->>'email'`, `metadata->>'phone'`)
13. `public.auth_otps` (`identifier`)

### Changes Implemented
- **[app/api/account/delete/route.ts](file:///Users/javedsayed/Documents/recars/app/api/account/delete/route.ts)**
  - Requires a verified customer session via `verifyCustomerRequest(request)` (`Authorization: Bearer <token>` or signed `recars_user_session` HTTP-only cookie). Unauthenticated requests (including raw `{ email }`, `{ phone }`, `{ userId }`, `{ customerId }`) strictly return **HTTP 401**.
  - Rejects cross-user tampering with **HTTP 403** whenever client-supplied `userId`, `customerId`, `email`, or `phone` differs from the authenticated `session`.
  - Requires explicit destructive confirmation (`confirm === true` or `confirmText.toUpperCase() === 'DELETE'`), returning **HTTP 400** otherwise.
  - Normalizes phone variants (`raw`, `last10`, `+91<last10>`, `91<last10>`) and runs a PostgreSQL transaction (`BEGIN` / `FOR UPDATE` / `COMMIT`) to delete `wishlists`, `uploaded_images`, `device_tokens`, `auth_otps`, and `customers`, anonymize `customer_cars`, `car_inquiries`, `test_drives`, `pdi_bookings`, `car_care_enquiries`, `negotiations`, `car_finder_requests`, and `email_notifications`, record non-PII SHA-256 hashes in `public.deleted_accounts`, unlink matching disk files in `public/uploads/` (and remove `car-images` bucket objects if `SUPABASE_SERVICE_ROLE_KEY` is configured), optionally delete matching Firebase Auth identities via Identity Toolkit `accounts:delete` when a matching `firebaseIdToken` is supplied, and clear `recars_user_session` / `recars_admin_session` cookies (`Max-Age=0`).
- **[lib/security.ts](file:///Users/javedsayed/Documents/recars/lib/security.ts)**
  - Updated `verifyCustomerRequest()` to validate HMAC signature & expiry AND confirm the customer record still exists in `public.customers` (`SELECT id, name, phone, email, city FROM public.customers WHERE id = $1 LIMIT 1`), immediately invalidating previously issued cookies/Bearer tokens upon deletion.
- **[app/api/auth/route.ts](file:///Users/javedsayed/Documents/recars/app/api/auth/route.ts)**
  - Added `isAccountDeleted()` checking `public.deleted_accounts` hashes across `send_otp`, `google`, `apple`, `login`, `signup`, and `verify_otp` (returning **HTTP 403** for deleted identifiers).
  - Updated `verify_otp` to support `purpose === 'delete_account'` exclusively for existing customer accounts, returning a signed customer session token.
- **[app/api/customers/route.ts](file:///Users/javedsayed/Documents/recars/app/api/customers/route.ts)**
  - Closed unauthenticated bypass on `POST /api/customers` by requiring `verifyAdminRequest(request)` (**HTTP 401** if unauthenticated).
- **[app/delete-account/page.tsx](file:///Users/javedsayed/Documents/recars/app/delete-account/page.tsx) & [app/account/page.tsx](file:///Users/javedsayed/Documents/recars/app/account/page.tsx)**
  - Web `/delete-account` verifies OTP via `POST /api/auth` (`action: 'verify_otp'`, `purpose: 'delete_account'`) to obtain an authenticated session token before calling `POST /api/account/delete`.
  - Web `/account` submits `{ confirm: true, confirmText: 'DELETE' }` using the authenticated session.

---

## 2. Supabase Row Level Security & Privilege Hardening

### Declarative Schema & Live Database State
Updated [lib/schema.sql](file:///Users/javedsayed/Documents/recars/lib/schema.sql) and applied matching DDL to live Supabase PostgreSQL (`aws-0-ap-northeast-1.pooler.supabase.com:6543`):

- **RLS Enabled (`rowsecurity = true`) on all 19 tables in `public`:**
  `auth_otps`, `car_care_enquiries`, `car_finder_requests`, `car_inquiries`, `cars`, `customer_cars`, `customers`, `dealers`, `deleted_accounts`, `device_tokens`, `email_notifications`, `negotiations`, `pdi_bookings`, `ppf_packages`, `settings`, `test_drives`, `uploaded_images`, `vehicle_views`, `wishlists`.
- **Least-Privilege Table & Sequence Grants:**
  - `REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated, PUBLIC`
  - `REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated, PUBLIC`
  - `GRANT SELECT ON public.cars TO anon, authenticated`
  - `GRANT SELECT ON public.ppf_packages TO anon, authenticated`
- **Public RLS Policies Retained:**
  - `public.cars`: `"Allow public read published cars"` (`FOR SELECT TO anon, authenticated USING (COALESCE(listing_status, 'Published') = 'Published')`)
  - `public.ppf_packages`: `"Allow public read ppf packages"` (`FOR SELECT TO anon, authenticated USING (true)`)
- **Supabase Storage (`storage.objects`) Hardening:**
  - Dropped anonymous mutation policies `"Allow Delete to car-images"`, `"Allow Updates to car-images"`, and `"Allow Uploads to car-images"`.
  - Retained only `"Public Access to car-images"` (`FOR SELECT TO public USING (bucket_id = 'car-images')`).
- **Application Runtime Note:** Next.js API routes query PostgreSQL directly via `pg.Pool` (`DATABASE_URL`, `postgres` role) and do not bypass server authorization checks through client `anon` Supabase calls.

---

## 3. Verification Results

### Static Analysis & Production Build
- `npx tsc --noEmit`: exited `0` (0 errors)
- `npx eslint lib/security.ts app/api/auth/route.ts app/api/account/delete/route.ts app/api/customers/route.ts app/delete-account/page.tsx app/account/page.tsx`: exited `0` (0 errors; 8 pre-existing warnings in `app/account/page.tsx`)
- `npx next build --webpack`: exited `0` (46/46 static pages + dynamic routes built cleanly)

### Security Test Matrix (Executed against `npx next start -p 3099` + Live Supabase)
All synthetic `@recars-test.invalid` test records and `audit_%` rows were removed after verification (`Remaining test customers: 0`).

| Test | Scenario | Expected | Verified Result |
| --- | --- | --- | --- |
| **Test A** | Unauthenticated `POST /api/account/delete` (`{}`) | `HTTP 401` | **PASS** (`401`) |
| **Test B** | Authenticated deletion without confirmation (`confirm: true` / `DELETE` omitted) | `HTTP 400`, user intact | **PASS** (`400`, customer row retained) |
| **Test C** | Unauthenticated deletion with `{ email }`, `{ phone }`, `{ userId }` + `POST /api/customers` | `HTTP 401` | **PASS** (`401` on all 4 requests) |
| **Test D** | Cross-user deletion (User A submits User B `email`, `phone`, `userId`, `customerId`) | `HTTP 403`, User B intact | **PASS** (`403` on all 4 variants, User B intact) |
| **Test E** | Authenticated User A self-deletion with confirmation | `HTTP 200`, cookie cleared, full PII graph deleted/anonymized, audit hashes stored | **PASS** (`200`, `recars_user_session` `Max-Age=0`, all 12 data tables verified + `deleted_accounts` hashes written) |
| **Test F** | Post-deletion old Bearer token reuse (`GET /api/auth`, `POST /api/account/delete`) & deleted user re-auth (`send_otp`, `login`) | Token rejected / `401`, re-auth rejected (`403`) | **PASS** (`authenticated: false`, `401`, `403`, `403`) |
| **Test G & H** | `SET LOCAL ROLE anon` and `SET LOCAL ROLE authenticated` across 17 restricted tables, write to `cars`, read public catalog, and `storage.objects` policies | Restricted tables/writes denied; public catalog reads allowed; storage mutations removed | **PASS** (17/17 private tables & `cars` write denied for both roles; `cars` & `ppf_packages` `SELECT` succeeded; `storage.objects` has only `SELECT`) |
