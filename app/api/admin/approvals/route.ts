import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminRole, verifySessionFromRequest } from '@/lib/auth-session';
import { recordAuditLog } from '@/lib/audit-log';

export async function GET(req: NextRequest) {
  try {
    const session = verifySessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ success: false, message: 'Unauthorized: Valid session required' }, { status: 401 });
    }
    if (!isAdminRole(session.role)) {
      return NextResponse.json({ success: false, message: 'Forbidden: Admin or Principal access required' }, { status: 403 });
    }

    const [users]: any = await db.query('SELECT id, username as name, email, role, is_approved FROM users WHERE is_approved = 0 OR is_approved = FALSE');
    return NextResponse.json({ success: true, users });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = verifySessionFromRequest(req);
    if (!session) {
      return NextResponse.json({ success: false, message: 'Unauthorized: Valid session required' }, { status: 401 });
    }
    if (!isAdminRole(session.role)) {
      return NextResponse.json({ success: false, message: 'Forbidden: Admin or Principal access required' }, { status: 403 });
    }

    const { userId, action } = await req.json(); // action: 'approve' | 'reject'

    const numericUserId = Number(userId);
    if (!Number.isInteger(numericUserId) || numericUserId <= 0) {
      return NextResponse.json({ success: false, message: 'Valid userId is required' }, { status: 400 });
    }

    if (action !== 'approve' && action !== 'reject') {
      return NextResponse.json({ success: false, message: "Invalid action. Expected 'approve' or 'reject'" }, { status: 400 });
    }

    if (action === 'approve') {
      await db.query('UPDATE users SET is_approved = 1 WHERE id = ?', [numericUserId]);
    } else if (action === 'reject') {
      await db.query('DELETE FROM users WHERE id = ?', [numericUserId]);
    }

    await recordAuditLog({
      actorId: session.id ?? null,
      actorEmail: session.email ?? null,
      actorRole: session.role || 'unknown',
      action: action === 'approve' ? 'USER_APPROVED' : 'USER_REJECTED',
      target: `user:${numericUserId}`,
      details: {
        userId: numericUserId,
        decision: action,
      },
    });

    return NextResponse.json({ success: true, message: `User successfully ${action}d!` });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}