import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';

// Ephemeral development fallback generated once per process lifecycle (never committed or predictable)
const devEphemeralKey = crypto.randomBytes(32).toString('hex');

/**
 * Secret key used for signing session tokens and administrative state.
 * Fails closed in production if no server-side secret environment variable is configured.
 */
function getSecuritySecret(): string {
  const secret =
    process.env.ADMIN_JWT_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL;

  if (secret && secret.length >= 32) {
    return crypto.createHash('sha256').update(secret).digest('hex');
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('Authentication secret is required in production (set ADMIN_JWT_SECRET or SESSION_SECRET).');
  }

  return devEphemeralKey;
}

export interface AdminSessionPayload {
  id: string;
  email: string;
  name: string;
  role: 'admin';
  loginTime: string;
  exp: number; // Expiration epoch in seconds
}

/**
 * Signs an admin session payload with HMAC-SHA256 to prevent forgery.
 * Output format: <base64Payload>.<hexSignature>
 */
export function signAdminSession(admin: { id: string; email: string; name: string }): string {
  const payload: AdminSessionPayload = {
    id: admin.id,
    email: admin.email.toLowerCase().trim(),
    name: admin.name || 'Recars Administrator',
    role: 'admin',
    loginTime: new Date().toISOString(),
    // 7 days expiration
    exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const secret = getSecuritySecret();
  if (!secret) {
    throw new Error('Admin authentication signing failed: ADMIN_JWT_SECRET is required in production.');
  }
  const signature = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('hex');

  return `${payloadB64}.${signature}`;
}

/**
 * Verifies and decodes a signed admin session token.
 * Returns null if token is missing, malformed, expired, or tampered with.
 */
export function verifyAdminToken(token: string | undefined | null): AdminSessionPayload | null {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadB64, signature] = parts;
  if (!payloadB64 || !signature) return null;

  try {
    const secret = getSecuritySecret();
    if (!secret) {
      // Fail closed in production when secrets are unconfigured
      return null;
    }

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payloadB64)
      .digest('hex');

    // Constant-time comparison to prevent timing attacks
    const sigBuffer = Buffer.from(signature, 'hex');
    const expectedBuffer = Buffer.from(expectedSignature, 'hex');
    if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
      return null;
    }

    const jsonStr = Buffer.from(payloadB64, 'base64url').toString('utf-8');
    const decoded: AdminSessionPayload = JSON.parse(jsonStr);

    if (!decoded || decoded.role !== 'admin' || !decoded.email) {
      return null;
    }

    // Expiry check
    const now = Math.floor(Date.now() / 1000);
    if (decoded.exp && decoded.exp < now) {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}

/**
 * Authoritative Server-Side Admin Authentication Check.
 * Checks the signed `recars_admin_session` cookie or `Authorization: Bearer <token>` header.
 * REJECTS any unauthenticated query parameters like `?admin=true` or spoofable `x-recars-role` headers!
 */
export async function verifyAdminRequest(
  request?: Request | NextRequest
): Promise<AdminSessionPayload | null> {
  try {
    // 1. Check HTTP-only signed cookie
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get('recars_admin_session')?.value;
    const verifiedCookie = verifyAdminToken(sessionCookie);
    if (verifiedCookie) {
      return verifiedCookie;
    }

    // 2. Check Authorization Bearer header if provided
    if (request) {
      const authHeader = request.headers.get('authorization');
      if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
        const token = authHeader.substring(7).trim();
        const verifiedBearer = verifyAdminToken(token);
        if (verifiedBearer) {
          return verifiedBearer;
        }
      }
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * In-memory sliding window rate limiter for Route Handlers.
 */
interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const rateLimitMap = new Map<string, RateLimitRecord>();

// Cleanup stale entries every 5 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, value] of rateLimitMap.entries()) {
      if (value.resetTime < now) {
        rateLimitMap.delete(key);
      }
    }
  }, 5 * 60 * 1000);
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowSeconds: number
): { allowed: boolean; remaining: number; retryAfter?: number } {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const record = rateLimitMap.get(key);

  if (!record || record.resetTime < now) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1 };
  }

  if (record.count >= maxRequests) {
    const retryAfter = Math.ceil((record.resetTime - now) / 1000);
    return { allowed: false, remaining: 0, retryAfter };
  }

  record.count += 1;
  return { allowed: true, remaining: maxRequests - record.count };
}

export interface CustomerSessionPayload {
  id: string;
  email: string;
  phone: string;
  name: string;
  city: string;
  role: 'customer';
  loginTime: string;
  exp: number;
}

export function signCustomerSession(customer: {
  id: string;
  email?: string;
  phone?: string;
  name?: string;
  city?: string;
}): string {
  const payload: CustomerSessionPayload = {
    id: customer.id,
    email: (customer.email || '').toLowerCase().trim(),
    phone: (customer.phone || '').trim(),
    name: customer.name || 'Recars Customer',
    city: customer.city || 'Hyderabad',
    role: 'customer',
    loginTime: new Date().toISOString(),
    exp: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60, // 30 days
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const secret = getSecuritySecret();
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`customer:${payloadB64}`)
    .digest('hex');

  return `${payloadB64}.${signature}`;
}

export function verifyCustomerToken(token: string | undefined | null): CustomerSessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, signature] = parts;
  if (!payloadB64 || !signature) return null;

  try {
    const secret = getSecuritySecret();
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(`customer:${payloadB64}`)
      .digest('hex');

    const sigBuffer = Buffer.from(signature, 'hex');
    const expectedBuffer = Buffer.from(expectedSignature, 'hex');
    if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
      return null;
    }

    const decoded: CustomerSessionPayload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
    if (!decoded || decoded.role !== 'customer' || !decoded.id) return null;
    const now = Math.floor(Date.now() / 1000);
    if (decoded.exp && decoded.exp < now) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function verifyCustomerRequest(
  request?: Request | NextRequest
): Promise<CustomerSessionPayload | null> {
  try {
    let verified: CustomerSessionPayload | null = null;

    if (request) {
      const authHeader = request.headers.get('authorization');
      if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
        const token = authHeader.substring(7).trim();
        verified = verifyCustomerToken(token);
      }
    }

    if (!verified) {
      const cookieStore = await cookies();
      const sessionCookie = cookieStore.get('recars_user_session')?.value;
      verified = verifyCustomerToken(sessionCookie);
    }

    if (!verified) return null;

    // Confirm the customer account still exists and has not been deleted
    const { pool } = await import('@/lib/db');
    const { rows } = await pool.query<{
      id: string;
      name: string | null;
      phone: string | null;
      email: string | null;
      city: string | null;
    }>(`SELECT id, name, phone, email, city FROM public.customers WHERE id = $1 LIMIT 1`, [verified.id]);

    if (!rows.length) {
      return null;
    }

    const row = rows[0];
    return {
      ...verified,
      id: row.id,
      name: row.name || verified.name,
      phone: (row.phone || verified.phone || '').trim(),
      email: (row.email || verified.email || '').toLowerCase().trim(),
      city: row.city || verified.city,
    };
  } catch {
    return null;
  }
}

const GOOGLE_OAUTH_WEB_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
  '1050261472123-i5310up0rkp01ukjvi5img71ojbhnnt0.apps.googleusercontent.com';

export interface VerifiedOAuthIdentity {
  email: string;
  emailVerified: boolean;
  name: string;
  phone?: string;
  uid?: string;
}

/**
 * Verifies a Google OIDC ID token server-side via Google's tokeninfo endpoint.
 * Validates issuer, audience, expiration, and verified email status.
 */
export async function verifyGoogleIdToken(idToken: string): Promise<VerifiedOAuthIdentity | null> {
  if (!idToken || typeof idToken !== 'string') return null;
  try {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return null;
    const info = await res.json();

    const validIssuers = ['accounts.google.com', 'https://accounts.google.com'];
    if (!validIssuers.includes(String(info.iss || ''))) return null;

    if (String(info.aud || '') !== GOOGLE_OAUTH_WEB_CLIENT_ID) return null;

    const exp = Number(info.exp || 0);
    if (!exp || exp < Math.floor(Date.now() / 1000)) return null;

    const emailVerified = info.email_verified === true || info.email_verified === 'true';
    const email = String(info.email || '').trim().toLowerCase();
    if (!email || !emailVerified) return null;

    return {
      email,
      emailVerified: true,
      name: String(info.name || email.split('@')[0]).trim(),
      uid: String(info.sub || ''),
    };
  } catch {
    return null;
  }
}

/**
 * Verifies a Firebase Auth ID token server-side via Firebase Identity Toolkit.
 */
export async function verifyFirebaseIdToken(firebaseIdToken: string): Promise<VerifiedOAuthIdentity | null> {
  if (!firebaseIdToken || typeof firebaseIdToken !== 'string') return null;
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: firebaseIdToken }),
        cache: 'no-store',
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const user = Array.isArray(data?.users) ? data.users[0] : null;
    if (!user) return null;

    const email = String(user.email || '').trim().toLowerCase();
    const phone = String(user.phoneNumber || '').trim();
    if (!email && !phone) return null;

    return {
      email,
      emailVerified: Boolean(user.emailVerified),
      name: String(user.displayName || (email ? email.split('@')[0] : 'Recars Customer')).trim(),
      phone,
      uid: String(user.localId || ''),
    };
  } catch {
    return null;
  }
}

/**
 * Extracts client IP address safely from standard proxy headers.
 */
export function getClientIp(request: Request | NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }
  return '127.0.0.1';
}
