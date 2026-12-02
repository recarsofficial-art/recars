import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { pool } from '@/lib/db';
import {
  checkRateLimit,
  getClientIp,
  verifyCustomerRequest,
  verifyFirebaseIdToken,
} from '@/lib/security';

function hashIdentifier(value: string): string {
  return crypto.createHash('sha256').update(value.toLowerCase().trim()).digest('hex');
}

function normalizeEmail(value: unknown): string {
  return typeof value === 'string' ? value.toLowerCase().trim() : '';
}

function digitsOnly(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\D/g, '') : '';
}

function expandPhoneVariants(phone: string): string[] {
  const trimmed = phone.trim();
  if (!trimmed) return [];
  const variants = new Set<string>([trimmed]);
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 10) {
    const last10 = digits.slice(-10);
    variants.add(last10);
    variants.add(`+91${last10}`);
    variants.add(`91${last10}`);
  }
  return Array.from(variants);
}

function phonesMatch(supplied: unknown, sessionPhone: string): boolean {
  const sStr = typeof supplied === 'string' ? supplied.trim() : '';
  if (!sStr) return true;
  if (!sessionPhone) return false;
  if (sStr === sessionPhone) return true;
  const sDigits = digitsOnly(sStr);
  const sessDigits = digitsOnly(sessionPhone);
  if (sDigits.length >= 10 && sessDigits.length >= 10) {
    return sDigits.slice(-10) === sessDigits.slice(-10);
  }
  return sDigits !== '' && sDigits === sessDigits;
}

function extractSafeUploadFilename(urlOrPath: string): string | null {
  const cleaned = urlOrPath.split('?')[0].split('#')[0].trim();
  const base = path.basename(cleaned);
  if (!base || base === '.' || base === '..' || !/^[a-zA-Z0-9._-]+$/.test(base)) {
    return null;
  }
  return base;
}

async function cleanupDiskAndStorageFiles(urls: string[]): Promise<void> {
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  const supabaseBucketPaths: string[] = [];

  for (const rawUrl of urls) {
    if (typeof rawUrl !== 'string' || !rawUrl.trim()) continue;
    if (rawUrl.includes('/storage/v1/object/public/car-images/')) {
      const idx = rawUrl.indexOf('/storage/v1/object/public/car-images/');
      const objectPath = rawUrl
        .slice(idx + '/storage/v1/object/public/car-images/'.length)
        .split('?')[0];
      if (objectPath) supabaseBucketPaths.push(objectPath);
    }

    const fn = extractSafeUploadFilename(rawUrl);
    if (fn) {
      const localPath = path.join(uploadsDir, fn);
      if (localPath.startsWith(uploadsDir + path.sep)) {
        try {
          if (fs.existsSync(localPath)) {
            fs.unlinkSync(localPath);
          }
        } catch {
          // Best-effort cleanup in case deployment uses a read-only filesystem
        }
      }
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (supabaseBucketPaths.length > 0 && supabaseUrl && serviceKey) {
    try {
      const client = createClient(supabaseUrl, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      await client.storage.from('car-images').remove(supabaseBucketPaths);
    } catch {
      // Non-fatal if bucket object was already removed
    }
  }
}

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const rl = checkRateLimit(`account-delete:${clientIp}`, 10, 300);
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many deletion requests. Please try again later.' },
        { status: 429 }
      );
    }

    // 1. Strictly Require Authenticated Customer Session (never trust raw email/phone/userId/customerId)
    const session = await verifyCustomerRequest(request);
    if (!session) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Authentication required: A verified customer session is required before deleting an account.',
        },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));

    // 2. Reject Cross-User Account Deletion Attempts (403 Forbidden)
    const suppliedUserId =
      typeof body.userId === 'string' && body.userId.trim()
        ? body.userId.trim()
        : typeof body.customerId === 'string' && body.customerId.trim()
          ? body.customerId.trim()
          : '';
    if (suppliedUserId && suppliedUserId !== session.id) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: You are not authorized to delete another customer account.' },
        { status: 403 }
      );
    }

    const suppliedEmail = normalizeEmail(body.email);
    const sessionEmail = normalizeEmail(session.email);
    if (suppliedEmail && suppliedEmail !== sessionEmail) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Supplied email does not match your authenticated session.' },
        { status: 403 }
      );
    }

    if (typeof body.phone === 'string' && body.phone.trim() && !phonesMatch(body.phone, session.phone)) {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Supplied phone number does not match your authenticated session.' },
        { status: 403 }
      );
    }

    // 3. Require Explicit Destructive Confirmation
    const confirmed =
      body.confirm === true || String(body.confirmText || '').trim().toUpperCase() === 'DELETE';
    if (!confirmed) {
      return NextResponse.json(
        { success: false, error: 'Explicit deletion confirmation (confirm: true or DELETE) is required.' },
        { status: 400 }
      );
    }

    const targetId = session.id;
    const targetEmail = sessionEmail;
    const targetPhone = (session.phone || '').trim();
    const phoneVariants = expandPhoneVariants(targetPhone);
    const emailVariants = targetEmail ? [targetEmail] : [];
    const allWishlistIdentifiers = Array.from(new Set([targetId, ...emailVariants, ...phoneVariants].filter(Boolean)));
    const allOtpIdentifiers = Array.from(new Set([...emailVariants, ...phoneVariants.map((p) => p.toLowerCase())].filter(Boolean)));
    const reason = typeof body.reason === 'string' ? body.reason.slice(0, 200) : 'User requested deletion';

    const photoUrlsToClean: string[] = [];

    // 4. Execute Transactional PII Deletion & Anonymization across complete customer data graph
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Ensure authenticated customer record exists inside lock scope before proceeding
      const custRes = await client.query<{ id: string }>(
        `SELECT id FROM public.customers WHERE id = $1 FOR UPDATE`,
        [targetId]
      );
      if (!custRes.rows.length) {
        await client.query('ROLLBACK');
        return NextResponse.json(
          { success: false, error: 'Authenticated customer account no longer exists.' },
          { status: 401 }
        );
      }

      // 4a. Delete customer wishlists
      if (allWishlistIdentifiers.length > 0) {
        await client.query(
          `DELETE FROM public.wishlists WHERE user_identifier = ANY($1::text[])`,
          [allWishlistIdentifiers]
        );
      }

      // 4b. Collect & delete uploaded personal photos from customer_cars + anonymize customer_cars PII
      const sellPhotosRes = await client.query<{ photos: unknown }>(
        `SELECT photos FROM public.customer_cars
         WHERE customer_id = $1
            OR (cardinality($2::text[]) > 0 AND seller_phone = ANY($2::text[]))`,
        [targetId, phoneVariants]
      );

      const filenames: string[] = [];
      for (const r of sellPhotosRes.rows) {
        if (Array.isArray(r.photos)) {
          for (const p of r.photos) {
            if (typeof p === 'string' && p.trim()) {
              photoUrlsToClean.push(p);
              const fn = extractSafeUploadFilename(p);
              if (fn) filenames.push(fn);
            }
          }
        }
      }
      if (filenames.length > 0) {
        await client.query(
          `DELETE FROM public.uploaded_images WHERE filename = ANY($1::text[])`,
          [filenames]
        );
      }

      await client.query(
        `UPDATE public.customer_cars
         SET customer_id = NULL,
             seller_name = 'Deleted User',
             seller_phone = 'DELETED',
             seller_address = NULL,
             notes = NULL,
             photos = '[]'::jsonb,
             updated_at = NOW()
         WHERE customer_id = $1
            OR (cardinality($2::text[]) > 0 AND seller_phone = ANY($2::text[]))`,
        [targetId, phoneVariants]
      );

      // 4c. Anonymize inquiries, test drives, PDI bookings, car care enquiries, negotiations, car finder requests, and email notifications
      if (targetEmail || phoneVariants.length > 0) {
        await client.query(
          `UPDATE public.car_inquiries
           SET user_name = 'Deleted User',
               user_phone = 'DELETED',
               user_email = NULL,
               message = '[Removed]',
               updated_at = NOW()
           WHERE ($1 <> '' AND LOWER(user_email) = $1)
              OR (cardinality($2::text[]) > 0 AND user_phone = ANY($2::text[]))`,
          [targetEmail, phoneVariants]
        );

        if (phoneVariants.length > 0) {
          await client.query(
            `UPDATE public.test_drives
             SET user_name = 'Deleted User',
                 user_phone = 'DELETED',
                 updated_at = NOW()
             WHERE user_phone = ANY($1::text[])`,
            [phoneVariants]
          );
        }

        await client.query(
          `UPDATE public.pdi_bookings
           SET customer_name = 'Deleted User',
               customer_phone = 'DELETED',
               customer_email = NULL,
               special_instructions = NULL,
               updated_at = NOW()
           WHERE ($1 <> '' AND LOWER(customer_email) = $1)
              OR (cardinality($2::text[]) > 0 AND customer_phone = ANY($2::text[]))`,
          [targetEmail, phoneVariants]
        );

        await client.query(
          `UPDATE public.car_care_enquiries
           SET customer_name = 'Deleted User',
               customer_phone = 'DELETED',
               customer_email = NULL,
               additional_requirements = NULL,
               internal_notes = NULL,
               updated_at = NOW()
           WHERE ($1 <> '' AND LOWER(customer_email) = $1)
              OR (cardinality($2::text[]) > 0 AND customer_phone = ANY($2::text[]))`,
          [targetEmail, phoneVariants]
        );

        await client.query(
          `UPDATE public.negotiations
           SET customer_name = 'Deleted User',
               customer_phone = 'DELETED',
               customer_email = NULL,
               notes = NULL,
               updated_at = NOW()
           WHERE ($1 <> '' AND LOWER(customer_email) = $1)
              OR (cardinality($2::text[]) > 0 AND customer_phone = ANY($2::text[]))`,
          [targetEmail, phoneVariants]
        );

        await client.query(
          `UPDATE public.car_finder_requests
           SET customer_name = 'Deleted User',
               customer_phone = 'DELETED',
               customer_email = NULL,
               additional_requirements = NULL,
               internal_notes = NULL,
               updated_at = NOW()
           WHERE ($1 <> '' AND LOWER(customer_email) = $1)
              OR (cardinality($2::text[]) > 0 AND customer_phone = ANY($2::text[]))`,
          [targetEmail, phoneVariants]
        );

        await client.query(
          `UPDATE public.email_notifications
           SET customer_name = 'Deleted User',
               customer_phone = 'DELETED',
               customer_email = NULL,
               payload = '{}'::jsonb,
               updated_at = NOW()
           WHERE ($1 <> '' AND LOWER(customer_email) = $1)
              OR (cardinality($2::text[]) > 0 AND customer_phone = ANY($2::text[]))`,
          [targetEmail, phoneVariants]
        );
      }

      // 4d. Delete device push tokens tied to this user
      await client.query(
        `DELETE FROM public.device_tokens
         WHERE COALESCE(metadata->>'userId', '') = $1
            OR ($2 <> '' AND LOWER(COALESCE(metadata->>'email', '')) = $2)
            OR (cardinality($3::text[]) > 0 AND COALESCE(metadata->>'phone', '') = ANY($3::text[]))`,
        [targetId, targetEmail, phoneVariants]
      );

      // 4e. Delete OTP challenges
      if (allOtpIdentifiers.length > 0) {
        await client.query(`DELETE FROM public.auth_otps WHERE identifier = ANY($1::text[])`, [
          allOtpIdentifiers,
        ]);
      }

      // 4f. Delete primary customer profile record
      await client.query(`DELETE FROM public.customers WHERE id = $1`, [targetId]);
      if (targetEmail || phoneVariants.length > 0) {
        await client.query(
          `DELETE FROM public.customers
           WHERE ($1 <> '' AND LOWER(email) = $1)
              OR (cardinality($2::text[]) > 0 AND phone = ANY($2::text[]))`,
          [targetEmail, phoneVariants]
        );
      }

      // 4g. Record non-PII deletion audit hashes so deleted accounts cannot be reused or silently recreated
      const auditIdentifiers = Array.from(new Set([...emailVariants, ...phoneVariants].filter(Boolean)));
      if (auditIdentifiers.length === 0) auditIdentifiers.push(targetId);
      for (const ident of auditIdentifiers) {
        await client.query(
          `INSERT INTO public.deleted_accounts (customer_id, identifier_hash, reason) VALUES ($1, $2, $3)`,
          [targetId, hashIdentifier(ident), reason]
        );
      }

      await client.query('COMMIT');
    } catch (txErr) {
      await client.query('ROLLBACK');
      throw txErr;
    } finally {
      client.release();
    }

    // 5. Cleanup any disk or Supabase Storage copies referenced by removed customer_cars photos
    if (photoUrlsToClean.length > 0) {
      await cleanupDiskAndStorageFiles(photoUrlsToClean);
    }

    // 6. Delete Firebase Auth account if caller provides a Firebase ID token belonging to this session
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    if (body.firebaseIdToken && apiKey) {
      const fbUser = await verifyFirebaseIdToken(String(body.firebaseIdToken)).catch(() => null);
      const fbMatchesSession =
        fbUser &&
        ((fbUser.email && fbUser.email === targetEmail) ||
          (fbUser.phone && phonesMatch(fbUser.phone, targetPhone)));
      if (fbMatchesSession) {
        await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken: String(body.firebaseIdToken) }),
          }
        ).catch(() => {});
      }
    }

    const response = NextResponse.json({
      success: true,
      message:
        'Your Recars account and associated personal profile data have been permanently deleted and anonymized.',
    });

    const cookieClearOpts = {
      path: '/',
      maxAge: 0,
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: process.env.NODE_ENV === 'production',
    };
    response.cookies.set('recars_user_session', '', cookieClearOpts);
    response.cookies.set('recars_admin_session', '', cookieClearOpts);
    return response;
  } catch (error: unknown) {
    console.error('Account deletion API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process account deletion. Please contact support at Recars.in@gmail.com.' },
      { status: 500 }
    );
  }
}
