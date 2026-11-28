import { NextResponse } from 'next/server';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  keyPrefix?: string;
}

const rateLimitStore = new Map<string, RateLimitEntry>();
const MAX_STORE_SIZE = 5000;
let lastSweepAt = 0;

function sweepExpiredEntries(now: number) {
  if (now - lastSweepAt < 30_000 && rateLimitStore.size < MAX_STORE_SIZE) {
    return;
  }
  lastSweepAt = now;

  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetAt <= now) {
      rateLimitStore.delete(key);
    }
  }

  while (rateLimitStore.size >= MAX_STORE_SIZE) {
    const oldestKey = rateLimitStore.keys().next().value;
    if (oldestKey === undefined) break;
    rateLimitStore.delete(oldestKey);
  }
}

export function getClientIp(req: Request): string {
  const forwardedFor = req.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const firstIp = forwardedFor.split(',')[0]?.trim();
    if (firstIp) return firstIp.slice(0, 64);
  }

  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);

  return 'local-client';
}

export function checkRateLimit(
  req: Request,
  options: RateLimitOptions,
  extraIdentifier = ''
): {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  sweepExpiredEntries(now);

  const ip = getClientIp(req);
  const prefix = options.keyPrefix || 'api';
  const cleanExtra = extraIdentifier.trim().toLowerCase().slice(0, 120);
  const bucketKey = `${prefix}:${ip}${cleanExtra ? `:${cleanExtra}` : ''}`;

  const existing = rateLimitStore.get(bucketKey);

  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(bucketKey, {
      count: 1,
      resetAt: now + options.windowMs,
    });
    return {
      allowed: true,
      remaining: Math.max(options.maxRequests - 1, 0),
      retryAfterSeconds: Math.ceil(options.windowMs / 1000),
    };
  }

  if (existing.count >= options.maxRequests) {
    const retryAfterSeconds = Math.max(Math.ceil((existing.resetAt - now) / 1000), 1);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  existing.count += 1;
  rateLimitStore.set(bucketKey, existing);

  return {
    allowed: true,
    remaining: Math.max(options.maxRequests - existing.count, 0),
    retryAfterSeconds: Math.max(Math.ceil((existing.resetAt - now) / 1000), 1),
  };
}

export function rateLimitExceededResponse(retryAfterSeconds: number, message?: string) {
  return NextResponse.json(
    {
      success: false,
      message:
        message ||
        `Too many requests. Please wait ${retryAfterSeconds} seconds and try again.`,
      retryAfterSeconds,
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSeconds),
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}

export async function safeParseJsonBody<T = Record<string, any>>(
  req: Request,
  maxBytes = 64 * 1024
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const rawText = await req.text();
    if (!rawText) {
      return { ok: false, error: 'Request body is empty' };
    }
    if (Buffer.byteLength(rawText, 'utf8') > maxBytes) {
      return { ok: false, error: 'Request payload too large' };
    }
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Invalid JSON payload' };
    }
    return { ok: true, data: parsed as T };
  } catch {
    return { ok: false, error: 'Malformed JSON request' };
  }
}