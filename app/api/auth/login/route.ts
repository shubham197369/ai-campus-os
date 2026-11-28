import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const AUTH_SECRET = process.env.AUTH_SECRET!;
const SYSTEM_ADMIN_EMAIL = (process.env.SYSTEM_ADMIN_EMAIL || '').trim().toLowerCase();
const SYSTEM_ADMIN_PASSWORD = process.env.SYSTEM_ADMIN_PASSWORD || '';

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
    // Do not block auth flow if audit log table/module is optional in a given environment
  }
}

function signSessionToken(payload: {
  id: number;
  email: string;
  username: string;
  role: string;
  exp: number;
}) {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    const password = typeof body?.password === 'string' ? body.password : '';
    const selectedRole = typeof body?.selectedRole === 'string' ? body.selectedRole.trim() : '';

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Email/username and password are required' },
        { status: 400 }
      );
    }

    if (email.length > 255 || password.length > 256) {
      return NextResponse.json(
        { success: false, message: 'Invalid credentials format' },
        { status: 400 }
      );
    }

    const [users]: any = await db.query(
      'SELECT * FROM users WHERE email = ? OR username = ? LIMIT 1',
      [email, email]
    );

    if (!users || users.length === 0) {
      await safeAuditLog({
        actorEmail: email,
        actorRole: selectedRole || 'unknown',
        action: 'LOGIN_FAILED',
        target: email,
        details: { reason: 'user_not_found' },
      });
      return NextResponse.json(
        { success: false, message: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const user = users[0];
    const dbRoleRaw = String(user.role || '').trim();
    const dbRoleLower = dbRoleRaw.toLowerCase();
    const userEmailLower = String(user.email || '').trim().toLowerCase();

    // STRICT APPROVAL CHECK FOR STAFF / TEACHERS / HOD / ADMIN
    const isStaff =
      dbRoleLower === 'teacher_hod' ||
      dbRoleLower === 'principal' ||
      dbRoleLower === 'teacher' ||
      dbRoleLower === 'system_admin' ||
      dbRoleLower === 'admin';

    const isApproved = user.is_approved === 1 || user.is_approved === true;

    if (isStaff && !isApproved && userEmailLower !== SYSTEM_ADMIN_EMAIL) {
      await safeAuditLog({
        actorId: user.id ?? null,
        actorEmail: user.email,
        actorRole: dbRoleRaw,
        action: 'LOGIN_BLOCKED_UNAPPROVED',
        target: `user:${user.id}`,
        details: { reason: 'pending_admin_approval' },
      });
      return NextResponse.json(
        {
          success: false,
          message: 'Your account is not approved by admin yet! Please wait for authorization.',
        },
        { status: 403 }
      );
    }

    let isPasswordValid = false;
    if (
      SYSTEM_ADMIN_EMAIL &&
      SYSTEM_ADMIN_PASSWORD &&
      userEmailLower === SYSTEM_ADMIN_EMAIL &&
      password === SYSTEM_ADMIN_PASSWORD
    ) {
      isPasswordValid = true;
    } else if (typeof user.password === 'string' && user.password.length > 0) {
      isPasswordValid = await bcrypt.compare(password, user.password);
    }

    if (!isPasswordValid) {
      await safeAuditLog({
        actorId: user.id ?? null,
        actorEmail: user.email,
        actorRole: dbRoleRaw,
        action: 'LOGIN_FAILED',
        target: `user:${user.id}`,
        details: { reason: 'invalid_password' },
      });
      return NextResponse.json(
        { success: false, message: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Optional check: if frontend sent a portal/role selection that conflicts with DB role,
    // we never trust selectedRole over DB role.
    if (selectedRole) {
      const normalizedSelected = selectedRole.toLowerCase().replace(/\s+/g, '_');
      const isAdminPortalSelected =
        normalizedSelected.includes('admin') || normalizedSelected.includes('principal');
      const isDbAdmin =
        dbRoleLower === 'principal' ||
        dbRoleLower === 'system_admin' ||
        dbRoleLower === 'admin';

      if (isAdminPortalSelected && !isDbAdmin) {
        await safeAuditLog({
          actorId: user.id ?? null,
          actorEmail: user.email,
          actorRole: dbRoleRaw,
          action: 'LOGIN_ROLE_DENIED',
          target: `portal:${normalizedSelected}`,
          details: { selectedRole, dbRole: dbRoleRaw },
        });
        return NextResponse.json(
          {
            success: false,
            message: 'Access Denied: Your account does not have Principal/Admin privileges.',
          },
          { status: 403 }
        );
      }
    }

    const sessionPayload = {
      id: user.id,
      email: user.email,
      username: user.username,
      role: dbRoleRaw,
      exp: Date.now() + 1000 * 60 * 60 * 24, // 24 hours
    };

    const token = signSessionToken(sessionPayload);

    await safeAuditLog({
      actorId: user.id ?? null,
      actorEmail: user.email,
      actorRole: dbRoleRaw,
      action: 'LOGIN_SUCCESS',
      target: `session:${user.id}`,
      details: { role: dbRoleRaw },
    });

    const response = NextResponse.json(
      {
        success: true,
        message: 'Login successful!',
        user: {
          id: user.id,
          name: user.username,
          email: user.email,
          role: dbRoleRaw,
        },
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );

    response.cookies.set('campus_session', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24,
      secure: process.env.NODE_ENV === 'production',
    });

    return response;
  } catch (error: any) {
    console.error('POST /api/auth/login Error:', error);
    return NextResponse.json(
      { success: false, error: 'Authentication service error' },
      { status: 500 }
    );
  }
}