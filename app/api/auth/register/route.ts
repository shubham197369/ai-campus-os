import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';

const ALLOWED_ROLES = new Set([
  'student',
  'teacher_hod',
  'teacher',
  'principal',
  'admin',
  'system_admin',
]);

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
    // Do not block registration flow if audit log module/table is unavailable
  }
}

export async function POST(req: Request) {
  try {
    const { name, email, password, role } = await req.json();

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const rawPassword = typeof password === 'string' ? password : '';

    if (!cleanName || !cleanEmail || !rawPassword) {
      return NextResponse.json(
        { success: false, message: 'All fields are required' },
        { status: 400, headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    if (cleanName.length > 120 || cleanEmail.length > 255 || rawPassword.length > 256) {
      return NextResponse.json(
        { success: false, message: 'Input length exceeds allowed limit' },
        { status: 400, headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    const normalizedRole = typeof role === 'string' && role.trim()
      ? role.trim().toLowerCase()
      : 'student';

    if (!ALLOWED_ROLES.has(normalizedRole)) {
      return NextResponse.json(
        { success: false, message: 'Invalid role selected' },
        { status: 400, headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    // Check if user already exists to prevent duplicate registrations
    const [existingUser]: any = await db.query('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (existingUser.length > 0) {
      return NextResponse.json(
        { success: false, message: 'User with this email already exists!' },
        { status: 400, headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    const hashedPassword = await bcrypt.hash(rawPassword, 10);
    const assignedRole = normalizedRole || 'student';
    const isApproved = (assignedRole === 'student') ? 1 : 0; // Staff requires approval

    const [insertResult]: any = await db.query(
      'INSERT INTO users (username, email, password, role, is_approved) VALUES (?, ?, ?, ?, ?)',
      [cleanName, cleanEmail, hashedPassword, assignedRole, isApproved]
    );

    await safeAuditLog({
      actorId: insertResult?.insertId ?? null,
      actorEmail: cleanEmail,
      actorRole: assignedRole,
      action: 'USER_REGISTERED',
      target: insertResult?.insertId ? `user:${insertResult.insertId}` : cleanEmail,
      details: {
        role: assignedRole,
        isApproved,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: isApproved === 0
          ? 'Registration successful! Your account is pending admin approval. Please wait.'
          : 'User registered successfully! Please login.'
      },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );

  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500, headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  }
}