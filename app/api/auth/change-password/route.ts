import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const oldPassword = typeof body?.oldPassword === 'string' ? body.oldPassword : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

    if (!email || !oldPassword || !newPassword) {
      return NextResponse.json(
        { success: false, message: 'Email, old password, and new password are required.' },
        { status: 400 }
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { success: false, message: 'New password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    const [users]: any = await db.query(
      'SELECT id, email, password FROM users WHERE LOWER(email) = ? LIMIT 1',
      [email]
    );

    if (!users || users.length === 0) {
      return NextResponse.json(
        { success: false, message: 'User account not found.' },
        { status: 404 }
      );
    }

    const user = users[0];
    const isOldPasswordValid =
      typeof user.password === 'string' && user.password.length > 0
        ? await bcrypt.compare(oldPassword, user.password)
        : false;

    if (!isOldPasswordValid) {
      return NextResponse.json(
        { success: false, message: 'Old password is incorrect.' },
        { status: 401 }
      );
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    await db.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedNewPassword, user.id]
    );

    return NextResponse.json({
      success: true,
      message: 'Password updated successfully in database.',
    });
  } catch (error: any) {
    console.error('POST /api/auth/change-password Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update password.' },
      { status: 500 }
    );
  }
}