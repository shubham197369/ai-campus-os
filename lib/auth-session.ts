import { NextRequest } from 'next/server';
import crypto from 'crypto';

const AUTH_SECRET = process.env.AUTH_SECRET || 'ai-campus-os-dev-secret-change-in-prod';

export interface VerifiedSession {
  id: number;
  email: string;
  username: string;
  role: string;
  exp: number;
}

export function verifySessionToken(token?: string | null): VerifiedSession | null {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBufA = Buffer.from(providedSig);
  const sigBufB = Buffer.from(expectedSig);
  if (sigBufA.length !== sigBufB.length) return null;
  if (!crypto.timingSafeEqual(sigBufA, sigBufB)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (
      !parsed ||
      typeof parsed.id !== 'number' ||
      typeof parsed.email !== 'string' ||
      !parsed.email.trim() ||
      typeof parsed.username !== 'string' ||
      !parsed.username.trim() ||
      typeof parsed.role !== 'string' ||
      !parsed.role.trim() ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp) ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return parsed as VerifiedSession;
  } catch {
    return null;
  }
}

export function verifySessionFromRequest(req: NextRequest | Request): VerifiedSession | null {
  // NextRequest has req.cookies; fallback to Cookie header for standard Request
  const anyReq = req as NextRequest;
  const cookieToken = anyReq.cookies?.get?.('campus_session')?.value;
  if (cookieToken) {
    return verifySessionToken(cookieToken);
  }

  const cookieHeader = req.headers.get('cookie') || '';
  const match = cookieHeader
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('campus_session='));

  if (!match) return null;
  const rawVal = match.slice('campus_session='.length);
  return verifySessionToken(decodeURIComponent(rawVal));
}

export function isAdminRole(role?: string | null): boolean {
  const normalized = String(role || '').toUpperCase().trim();
  return ['PRINCIPAL', 'SYSTEM_ADMIN', 'ADMIN'].includes(normalized);
}