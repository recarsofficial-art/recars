import crypto from 'crypto';
import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { dbFindCustomer, dbUpsertCustomer, safeDbQuery, DatabaseError } from '@/lib/db';
import {
  checkRateLimit,
  getClientIp,
  signCustomerSession,
  verifyCustomerRequest,
  verifyFirebaseIdToken,
  verifyGoogleIdToken,
} from '@/lib/security';

const SAFE_UNAVAILABLE_MESSAGE = 'Login is temporarily unavailable. Please try again shortly.';

function hashIdentifier(value: string): string {
  return crypto.createHash('sha256').update(value.toLowerCase().trim()).digest('hex');
}

function expandIdentifierVariants(values: Array<string | undefined | null>): string[] {
  const variants = new Set<string>();
  for (const raw of values) {
    if (!raw) continue;
    const trimmed = String(raw).trim();
    if (!trimmed) continue;
    variants.add(trimmed.toLowerCase());
    if (!trimmed.includes('@')) {
      const digits = trimmed.replace(/\D/g, '');
      if (digits.length >= 10) {
        const last10 = digits.slice(-10);
        variants.add(last10);
        variants.add(`+91${last10}`);
        variants.add(`91${last10}`);
      }
    }
  }
  return Array.from(variants);
}

async function isAccountDeleted(identifiers: Array<string | undefined | null>): Promise<boolean> {
  const variants = expandIdentifierVariants(identifiers);
  if (variants.length === 0) return false;
  const hashes = Array.from(new Set(variants.map(hashIdentifier)));
  const res = await safeDbQuery<{ id: string }>(
    `SELECT id FROM public.deleted_accounts WHERE identifier_hash = ANY($1::text[]) LIMIT 1`,
    [hashes],
    'checkDeletedAccount'
  );
  return res.rows.length > 0;
}

function hashOtp(identifier: string, otp: string): string {
  const secret = process.env.ADMIN_JWT_SECRET || process.env.SESSION_SECRET || process.env.DATABASE_URL || '';
  return crypto
    .createHash('sha256')
    .update(`${identifier.toLowerCase().trim()}:${otp}:${secret}`)
    .digest('hex');
}

async function sendEmailOtp(toEmail: string, otp: string, purpose: string): Promise<boolean> {
  const smtpPass = process.env.SMTP_PASS;
  const smtpUser = process.env.SMTP_USER || 'recars.in@gmail.com';
  if (!smtpPass) return false;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: { user: smtpUser, pass: smtpPass },
  });

  const subject =
    purpose === 'delete_account'
      ? 'Recars Account Deletion Verification Code'
      : 'Your Recars Sign-In Verification Code';

  await transporter.sendMail({
    from: process.env.SMTP_FROM || `"Recars Security" <${smtpUser}>`,
    to: toEmail,
    subject,
    text: `Your Recars verification code is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`,
    html: `<p>Your Recars verification code is <strong>${otp}</strong>.</p><p>This code expires in 5 minutes. If you did not request this, please ignore this email.</p>`,
  });
  return true;
}

async function sendSmsOtp(phone: string, otp: string): Promise<boolean> {
  const webhookUrl = process.env.SMS_OTP_WEBHOOK_URL;
  if (!webhookUrl) return false;
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.SMS_OTP_API_KEY ? { Authorization: `Bearer ${process.env.SMS_OTP_API_KEY}` } : {}),
    },
    body: JSON.stringify({ phone, otp, message: `Your Recars OTP is ${otp}. Valid for 5 minutes.` }),
  });
  return res.ok;
}

function attachCustomerCookie(
  response: NextResponse,
  token: string
): NextResponse {
  response.cookies.set('recars_user_session', token, {
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  return response;
}

export async function GET(request: Request) {
  try {
    const session = await verifyCustomerRequest(request);
    if (!session) {
      const res = NextResponse.json({ authenticated: false }, { status: 200 });
      res.cookies.delete('recars_user_session');
      return res;
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: session.id,
        name: session.name,
        phone: session.phone,
        email: session.email || '',
        city: session.city || 'Hyderabad',
      },
    });
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    const body = await request.json().catch(() => ({}));
    const { action, phoneOrEmail, otp, name, phone, email, city, idToken, firebaseIdToken, purpose } = body;

    if (action === 'logout') {
      const response = NextResponse.json({ success: true, message: 'Logged out successfully' });
      response.cookies.set('recars_user_session', '', {
        path: '/',
        maxAge: 0,
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
      });
      return response;
    }

    // 1. Send OTP Challenge
    if (action === 'send_otp') {
      const identifier = String(phoneOrEmail || email || phone || '').trim();
      if (!identifier || identifier.length < 5) {
        return NextResponse.json(
          { success: false, error: 'Please provide a valid email address or mobile number.' },
          { status: 400 }
        );
      }

      const ipLimit = checkRateLimit(`otp-send-ip:${clientIp}`, 10, 15 * 60);
      const idLimit = checkRateLimit(`otp-send-id:${identifier.toLowerCase()}`, 5, 15 * 60);
      if (!ipLimit.allowed || !idLimit.allowed) {
        return NextResponse.json(
          { success: false, error: 'Too many verification code requests. Please wait before retrying.' },
          { status: 429 }
        );
      }

      const otpCode = String(crypto.randomInt(100000, 999999));
      const otpPurpose = purpose === 'delete_account' ? 'delete_account' : 'login';
      const normalizedId = identifier.toLowerCase();

      if (await isAccountDeleted([normalizedId])) {
        return NextResponse.json(
          { success: false, error: 'This account has been permanently deleted and cannot be accessed.' },
          { status: 403 }
        );
      }

      const hashed = hashOtp(normalizedId, otpCode);
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

      const isEmail = normalizedId.includes('@');
      let delivered = false;
      if (isEmail) {
        delivered = await sendEmailOtp(normalizedId, otpCode, otpPurpose).catch(() => false);
      } else {
        delivered = await sendSmsOtp(identifier, otpCode).catch(() => false);
      }

      if (!delivered) {
        return NextResponse.json(
          {
            success: false,
            error: isEmail
              ? 'Email verification service is not configured yet. Please sign in with Google.'
              : 'SMS OTP delivery is not configured yet. Please use Google Sign-In or verified email.',
          },
          { status: 503 }
        );
      }

      await safeDbQuery(
        `INSERT INTO public.auth_otps (identifier, otp_hash, purpose, expires_at)
         VALUES ($1, $2, $3, $4)`,
        [normalizedId, hashed, otpPurpose, expiresAt],
        'insertAuthOtp'
      );

      return NextResponse.json({
        success: true,
        message: `Verification code sent to ${isEmail ? 'your email' : 'your mobile number'}.`,
      });
    }

    // 2. Google Sign-In (Strict Server-Side Token Verification)
    if (action === 'google') {
      const rl = checkRateLimit(`google-auth:${clientIp}`, 20, 15 * 60);
      if (!rl.allowed) {
        return NextResponse.json({ success: false, error: 'Too many authentication attempts.' }, { status: 429 });
      }

      const verified =
        (idToken ? await verifyGoogleIdToken(String(idToken)) : null) ||
        (firebaseIdToken ? await verifyFirebaseIdToken(String(firebaseIdToken)) : null);

      if (!verified || !verified.email) {
        return NextResponse.json(
          { success: false, error: 'Invalid or expired Google authentication token.' },
          { status: 401 }
        );
      }

      if (await isAccountDeleted([verified.email, verified.phone])) {
        return NextResponse.json(
          { success: false, error: 'This account has been permanently deleted and cannot be used to sign in.' },
          { status: 403 }
        );
      }

      const existing = await dbFindCustomer(verified.email);
      const userObj = existing
        ? {
            id: existing.id,
            name: existing.name || verified.name,
            phone: existing.phone || verified.phone || '',
            email: existing.email || verified.email,
            city: existing.city || city || 'Hyderabad',
          }
        : {
            id: await dbUpsertCustomer({
              id: '',
              name: verified.name,
              phone: verified.phone || '',
              email: verified.email,
              city: city || 'Hyderabad',
            }),
            name: verified.name,
            phone: verified.phone || '',
            email: verified.email,
            city: city || 'Hyderabad',
          };

      const sessionToken = signCustomerSession(userObj);
      const response = NextResponse.json({
        success: true,
        user: userObj,
        token: sessionToken,
        message: 'Signed in with Google successfully',
      });
      return attachCustomerCookie(response, sessionToken);
    }

    // 3. Apple Sign-In (Requires Firebase ID Token or verified Apple identity token)
    if (action === 'apple') {
      const verified = firebaseIdToken ? await verifyFirebaseIdToken(String(firebaseIdToken)) : null;
      if (!verified) {
        return NextResponse.json(
          { success: false, error: 'Valid Apple / Firebase identity verification token is required.' },
          { status: 401 }
        );
      }

      const authEmail = verified.email;
      if (await isAccountDeleted([authEmail, verified.phone])) {
        return NextResponse.json(
          { success: false, error: 'This account has been permanently deleted and cannot be used to sign in.' },
          { status: 403 }
        );
      }

      const existing = authEmail ? await dbFindCustomer(authEmail) : null;
      const userObj = existing
        ? {
            id: existing.id,
            name: existing.name || verified.name,
            phone: existing.phone || '',
            email: existing.email || authEmail,
            city: existing.city || city || 'Hyderabad',
          }
        : {
            id: await dbUpsertCustomer({
              id: '',
              name: verified.name,
              phone: verified.phone || '',
              email: authEmail,
              city: city || 'Hyderabad',
            }),
            name: verified.name,
            phone: verified.phone || '',
            email: authEmail,
            city: city || 'Hyderabad',
          };

      const sessionToken = signCustomerSession(userObj);
      const response = NextResponse.json({
        success: true,
        user: userObj,
        token: sessionToken,
        message: 'Signed in with Apple successfully',
      });
      return attachCustomerCookie(response, sessionToken);
    }

    // 4. Verified OTP / Firebase Token Login & Signup
    if (action === 'login' || action === 'signup' || action === 'verify_otp') {
      const rawIdentifier = String(phoneOrEmail || email || phone || '').trim();
      const otpInput = String(otp || '').trim();

      const rl = checkRateLimit(`auth-verify:${clientIp}:${rawIdentifier.toLowerCase()}`, 10, 15 * 60);
      if (!rl.allowed) {
        return NextResponse.json(
          { success: false, error: 'Too many failed verification attempts. Please try again later.' },
          { status: 429 }
        );
      }

      let verifiedEmail = '';
      let verifiedPhone = '';
      let verifiedName = String(name || '').trim();

      if (firebaseIdToken) {
        const fbUser = await verifyFirebaseIdToken(String(firebaseIdToken));
        if (!fbUser) {
          return NextResponse.json(
            { success: false, error: 'Verification token is invalid or expired.' },
            { status: 401 }
          );
        }
        verifiedEmail = fbUser.email;
        verifiedPhone = fbUser.phone || '';
        if (!verifiedName) verifiedName = fbUser.name;
      } else {
        if (!rawIdentifier || !otpInput) {
          return NextResponse.json(
            { success: false, error: 'A valid verification code (OTP) is required to authenticate.' },
            { status: 400 }
          );
        }

        const normalizedId = rawIdentifier.toLowerCase();
        const expectedPurpose =
          action === 'verify_otp' && purpose === 'delete_account' ? 'delete_account' : 'login';
        const otpRes = await safeDbQuery<{
          id: string;
          otp_hash: string;
          attempts: number;
          expires_at: string;
        }>(
          `SELECT id, otp_hash, attempts, expires_at
           FROM public.auth_otps
           WHERE identifier = $1 AND purpose = $2 AND consumed = false
           ORDER BY created_at DESC LIMIT 1`,
          [normalizedId, expectedPurpose],
          'findLatestOtp'
        );

        const otpRow = otpRes.rows[0];
        if (!otpRow || new Date(otpRow.expires_at).getTime() < Date.now() || otpRow.attempts >= 5) {
          return NextResponse.json(
            { success: false, error: 'Verification code is invalid, expired, or locked. Please request a new code.' },
            { status: 401 }
          );
        }

        const expectedHash = hashOtp(normalizedId, otpInput);
        const match = crypto.timingSafeEqual(
          Buffer.from(otpRow.otp_hash, 'hex'),
          Buffer.from(expectedHash, 'hex')
        );

        if (!match) {
          await safeDbQuery(
            `UPDATE public.auth_otps SET attempts = attempts + 1 WHERE id = $1`,
            [otpRow.id],
            'incrementOtpAttempts'
          );
          return NextResponse.json(
            { success: false, error: 'Incorrect verification code. Please check and try again.' },
            { status: 401 }
          );
        }

        await safeDbQuery(
          `UPDATE public.auth_otps SET consumed = true WHERE id = $1`,
          [otpRow.id],
          'consumeOtp'
        );

        if (normalizedId.includes('@')) {
          verifiedEmail = normalizedId;
        } else {
          verifiedPhone = rawIdentifier;
        }
      }

      const lookupKey = verifiedEmail || verifiedPhone;
      if (await isAccountDeleted([verifiedEmail, verifiedPhone, lookupKey])) {
        return NextResponse.json(
          { success: false, error: 'This account has been permanently deleted and cannot be used to sign in.' },
          { status: 403 }
        );
      }

      const existing = await dbFindCustomer(lookupKey);
      if (action === 'verify_otp' && purpose === 'delete_account' && !existing) {
        return NextResponse.json(
          { success: false, error: 'Customer account not found or already deleted.' },
          { status: 404 }
        );
      }

      const finalName =
        existing?.name ||
        verifiedName ||
        (verifiedEmail ? verifiedEmail.split('@')[0] : `Customer ${verifiedPhone.slice(-4)}`);

      const userObj = existing
        ? {
            id: existing.id,
            name: finalName,
            phone: existing.phone || verifiedPhone,
            email: existing.email || verifiedEmail,
            city: existing.city || city || 'Hyderabad',
          }
        : {
            id: await dbUpsertCustomer({
              id: '',
              name: finalName,
              phone: verifiedPhone || '',
              email: verifiedEmail || '',
              city: city || 'Hyderabad',
            }),
            name: finalName,
            phone: verifiedPhone || '',
            email: verifiedEmail || '',
            city: city || 'Hyderabad',
          };

      const sessionToken = signCustomerSession(userObj);
      const response = NextResponse.json({
        success: true,
        user: userObj,
        token: sessionToken,
        message: 'Verified & logged in successfully',
      });
      return attachCustomerCookie(response, sessionToken);
    }

    return NextResponse.json({ success: false, error: 'Invalid authentication request.' }, { status: 400 });
  } catch (error: unknown) {
    const errObj = error as { code?: string; message?: string } | null;
    const isConnError =
      error instanceof DatabaseError
        ? error.isConnectionError
        : errObj?.code === '08006' ||
          errObj?.code === '08001' ||
          errObj?.code === 'ECONNRESET' ||
          errObj?.code === 'ETIMEDOUT' ||
          (errObj?.message &&
            (errObj.message.includes('EMAXCONNSESSION') ||
              errObj.message.includes('connection') ||
              errObj.message.includes('pool')));

    console.error('[AUTH_API_ERROR]', {
      timestamp: new Date().toISOString(),
      code: errObj?.code || 'UNKNOWN',
      message: errObj?.message,
      isConnectionError: isConnError,
    });

    const statusCode = isConnError ? 503 : 500;
    return NextResponse.json({ success: false, error: SAFE_UNAVAILABLE_MESSAGE }, { status: statusCode });
  }
}
