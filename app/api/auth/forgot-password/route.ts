import { NextResponse } from 'next/server';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { db } from '@/lib/db';
import { checkRateLimit, rateLimitExceededResponse, safeParseJsonBody } from '@/lib/rate-limit';

const AUTH_SECRET = process.env.AUTH_SECRET || 'ai-campus-os-dev-secret-change-in-prod';
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const CODE_TTL_MS = 2 * 60 * 1000; // Strict 2 minutes expiry
const RESET_TOKEN_TTL_MS = 10 * 60 * 1000; // 10 minutes after code verification

interface ChallengePayload {
  purpose: 'otp_challenge';
  email: string;
  userId: number;
  codeHash: string;
  exp: number;
}

interface ResetTokenPayload {
  purpose: 'password_reset';
  email: string;
  userId: number;
  exp: number;
}

async function safeAuditLog(entry: {
  actorId?: number | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  target?: string | null;
  details?: Record<string, any> | string | null;
}) {
  try {
    const auditMod: any = await import('@/lib/audit-log').catch(() => null);
    if (auditMod && typeof auditMod.recordAuditLog === 'function') {
      await auditMod.recordAuditLog(entry);
    }
  } catch {
    // Non-blocking audit log
  }
}

function signObject<T extends object>(payload: T): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedObject<T extends { exp: number; purpose: string }>(
  token: string,
  expectedPurpose: T['purpose']
): T | null {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expectedSig = crypto.createHmac('sha256', AUTH_SECRET).update(encoded).digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
    if (!parsed || parsed.purpose !== expectedPurpose) return null;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function hashOtpCode(email: string, code: string): string {
  return crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(`${email.toLowerCase()}:${code}`)
    .digest('hex');
}

function generateSixDigitCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

async function sendVerificationEmail(toEmail: string, code: string) {
  if (!SMTP_USER || !SMTP_PASS) {
    throw new Error('SMTP_NOT_CONFIGURED');
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: `"AI Campus OS Security" <${SMTP_USER}>`,
    to: toEmail,
    subject: 'AI Campus OS — Password Reset Verification Code (Valid 2 Mins)',
    text: [
      'Hello,',
      '',
      'A password reset verification request was received for your AI Campus OS account.',
      `Your 6-digit verification code is: ${code}`,
      '',
      'This code is valid for 2 minutes only. If you did not request this, ignore this email.',
      'Your existing password is never displayed or sent.',
    ].join('\n'),
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #111;">
        <h3>AI Campus OS — Identity Verification</h3>
        <p>Use the verification code below to confirm your account ownership before setting a new password:</p>
        <div style="font-size: 24px; font-weight: bold; letter-spacing: 6px; padding: 12px 16px; background: #f3f4f6; display: inline-block; border-radius: 6px;">
          ${code}
        </div>
        <p style="margin-top: 12px; color: #b91c1c; font-weight: bold;">
          Valid for 2 minutes only.
        </p>
        <p style="color: #555; font-size: 13px;">
          If you did not request this, please ignore this email. Original passwords are never shown or sent.
        </p>
      </div>
    `,
  });
}

export async function POST(req: Request) {
  try {
    const rate = checkRateLimit(
      req,
      { windowMs: 60 * 1000, maxRequests: 8, keyPrefix: 'forgot_password' }
    );
    if (!rate.allowed) {
      return rateLimitExceededResponse(
        rate.retryAfterSeconds,
        `Too many password reset attempts. Please wait ${rate.retryAfterSeconds}s.`
      );
    }

    const parsedBody = await safeParseJsonBody<{
      stage?: 'request_code' | 'verify_code' | 'reset_password';
      email?: string;
      username?: string;
      code?: string;
      challengeToken?: string;
      resetToken?: string;
      newPassword?: string;
    }>(req, 16 * 1024);

    if (!parsedBody.ok) {
      return NextResponse.json(
        { success: false, message: parsedBody.error },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const body = parsedBody.data;
    const stage = body.stage || 'request_code';

    // STAGE 1: Confirm username & auto-fetch registered Gmail, then send 2-min verification code
    if (stage === 'request_code') {
      const usernameInput = typeof body.username === 'string' ? body.username.trim() : '';
      const fallbackEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

      if (!usernameInput && !fallbackEmail) {
        return NextResponse.json(
          { success: false, message: 'Username is required to confirm identity before password reset.' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      if (usernameInput.length > 120 || fallbackEmail.length > 255) {
        return NextResponse.json(
          { success: false, message: 'Input exceeds allowed length.' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      let users: any[] = [];
      if (usernameInput) {
        const [rows]: any = await db.query(
          'SELECT id, username, email, role FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1',
          [usernameInput]
        );
        users = rows || [];
      } else {
        const [rows]: any = await db.query(
          'SELECT id, username, email, role FROM users WHERE LOWER(email) = ? LIMIT 1',
          [fallbackEmail]
        );
        users = rows || [];
      }

      if (!users || users.length === 0) {
        await safeAuditLog({
          actorEmail: fallbackEmail || null,
          action: 'FORGOT_PASSWORD_USERNAME_NOT_FOUND',
          target: usernameInput || fallbackEmail,
        });
        return NextResponse.json(
          {
            success: false,
            message: 'Username match nahi hua. Sahi registered username daalein.',
          },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const user = users[0];

      // If both username and email were provided, verify they belong to the same user
      if (fallbackEmail && String(user.email || '').trim().toLowerCase() !== fallbackEmail) {
        await safeAuditLog({
          actorId: user.id ?? null,
          actorEmail: user.email,
          actorRole: user.role || 'unknown',
          action: 'FORGOT_PASSWORD_OWNERSHIP_MISMATCH',
          target: `user:${user.id}`,
        });
        return NextResponse.json(
          {
            success: false,
            message: 'Username aur registered Gmail match nahi hue.',
          },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const resolvedEmail = String(user.email || '').trim().toLowerCase();
      if (!resolvedEmail) {
        return NextResponse.json(
          {
            success: false,
            message: 'Is username ke saath koi registered Gmail link nahi hai.',
          },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const code = generateSixDigitCode();
      const challengeToken = signObject<ChallengePayload>({
        purpose: 'otp_challenge',
        email: resolvedEmail,
        userId: Number(user.id),
        codeHash: hashOtpCode(resolvedEmail, code),
        exp: Date.now() + CODE_TTL_MS,
      });

      try {
        await sendVerificationEmail(resolvedEmail, code);
      } catch (mailErr: any) {
        if (mailErr?.message === 'SMTP_NOT_CONFIGURED') {
          return NextResponse.json(
            {
              success: false,
              message:
                'Gmail SMTP is not configured yet (set SMTP_USER and SMTP_PASS in .env.local to send 2-minute verification codes).',
            },
            { status: 503, headers: { 'Cache-Control': 'no-store' } }
          );
        }
        console.error('Forgot password email send error:', mailErr);
        return NextResponse.json(
          { success: false, message: 'Unable to send verification code to Gmail right now.' },
          { status: 502, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      await safeAuditLog({
        actorId: user.id ?? null,
        actorEmail: resolvedEmail,
        actorRole: user.role || 'unknown',
        action: 'FORGOT_PASSWORD_CODE_SENT',
        target: `user:${user.id}`,
        details: { ttlSeconds: 120 },
      });

      return NextResponse.json(
        {
          success: true,
          email: resolvedEmail,
          username: user.username,
          challengeToken,
          expiresInSeconds: 120,
          message: `Username verified! 2-minute code sent to registered Gmail (${resolvedEmail}).`,
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    // STAGE 2: Verify 2-minute code & issue short-lived resetToken
    if (stage === 'verify_code') {
      const challengeToken = typeof body.challengeToken === 'string' ? body.challengeToken.trim() : '';
      const code = typeof body.code === 'string' ? body.code.trim() : '';

      if (!challengeToken || !/^\d{6}$/.test(code)) {
        return NextResponse.json(
          { success: false, message: 'Valid 2-minute challenge token and 6-digit code are required' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const challenge = verifySignedObject<ChallengePayload>(challengeToken, 'otp_challenge');
      if (!challenge) {
        return NextResponse.json(
          {
            success: false,
            message: 'Verification code expired (2-minute window ended) or invalid. Request a new code.',
          },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const providedHash = hashOtpCode(challenge.email, code);
      const aBuf = Buffer.from(providedHash);
      const bBuf = Buffer.from(challenge.codeHash);
      if (aBuf.length !== bBuf.length || !crypto.timingSafeEqual(aBuf, bBuf)) {
        await safeAuditLog({
          actorId: challenge.userId,
          actorEmail: challenge.email,
          action: 'FORGOT_PASSWORD_CODE_INVALID',
          target: `user:${challenge.userId}`,
        });
        return NextResponse.json(
          { success: false, message: 'Incorrect verification code.' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const resetToken = signObject<ResetTokenPayload>({
        purpose: 'password_reset',
        email: challenge.email,
        userId: challenge.userId,
        exp: Date.now() + RESET_TOKEN_TTL_MS,
      });

      await safeAuditLog({
        actorId: challenge.userId,
        actorEmail: challenge.email,
        action: 'FORGOT_PASSWORD_CODE_VERIFIED',
        target: `user:${challenge.userId}`,
      });

      return NextResponse.json(
        {
          success: true,
          resetToken,
          message: 'Identity verified! You can now set a new password.',
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    // STAGE 3: Set new password ONLY with verified resetToken
    if (stage === 'reset_password') {
      const resetToken = typeof body.resetToken === 'string' ? body.resetToken.trim() : '';
      const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

      if (!resetToken) {
        return NextResponse.json(
          { success: false, message: 'Identity verification is required before setting a new password.' },
          { status: 401, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      if (newPassword.length < 6 || newPassword.length > 256) {
        return NextResponse.json(
          { success: false, message: 'New password must be between 6 and 256 characters.' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const verifiedReset = verifySignedObject<ResetTokenPayload>(resetToken, 'password_reset');
      if (!verifiedReset) {
        return NextResponse.json(
          { success: false, message: 'Reset session expired or invalid. Please verify your Gmail again.' },
          { status: 400, headers: { 'Cache-Control': 'no-store' } }
        );
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await db.query('UPDATE users SET password = ? WHERE id = ? AND LOWER(email) = ?', [
        hashedPassword,
        verifiedReset.userId,
        verifiedReset.email.toLowerCase(),
      ]);

      await safeAuditLog({
        actorId: verifiedReset.userId,
        actorEmail: verifiedReset.email,
        action: 'PASSWORD_RESET_COMPLETED',
        target: `user:${verifiedReset.userId}`,
      });

      return NextResponse.json(
        {
          success: true,
          message: 'Password updated securely! Please login with your new password.',
        },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    return NextResponse.json(
      { success: false, message: 'Unsupported password reset stage' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Forgot Password Route Error:', error);
    return NextResponse.json(
      { success: false, message: 'Unable to process password reset request right now.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}